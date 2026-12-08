/**
 * @file
 * @copyright 2020 Aleksej Komarov
 * @license MIT
 */

import { storage } from 'common/storage';
import { setClientTheme } from '../themes';
import {
  loadSettings,
  updateSettings,
  addHighlightSetting,
  removeHighlightSetting,
  updateHighlightSetting,
} from './actions';
import { selectSettings } from './selectors';
import { FONTS_DISABLED } from './constants';

let statFontSizeTimer;
let statFontFamilyTimer;
let statTabsTimer;

const setGlobalFontSize = (fontSize, statFontSize, statLinked) => {
  document.documentElement.style.setProperty('font-size', fontSize + 'px');
  document.body.style.setProperty('font-size', fontSize + 'px');

  clearTimeout(statFontSizeTimer);
  const targetSize = `${statLinked ? fontSize : statFontSize}px`;
  Byond.command(`.output statbrowser:set_font_size ${targetSize}`);
  statFontSizeTimer = setTimeout(() => {
    Byond.command(`.output statbrowser:set_font_size ${targetSize}`);
  }, 1500);
};

const setGlobalFontFamily = (fontFamily, statFontFamily, statLinked) => {
  if (fontFamily === FONTS_DISABLED) fontFamily = null;
  if (statFontFamily === FONTS_DISABLED) statFontFamily = null;

  document.documentElement.style.setProperty('font-family', fontFamily);
  document.body.style.setProperty('font-family', fontFamily);

  clearTimeout(statFontFamilyTimer);
  const targetFamily = statLinked ? fontFamily : statFontFamily;
  Byond.command(`.output statbrowser:set_font_style ${targetFamily}`);
  statFontFamilyTimer = setTimeout(() => {
    Byond.command(`.output statbrowser:set_font_style ${targetFamily}`);
  }, 1500);
};

const setStatTabsStyle = (style) => {
  clearTimeout(statTabsTimer);
  Byond.command(`.output statbrowser:set_tabs_style ${style}`);
  statTabsTimer = setTimeout(() => {
    Byond.command(`.output statbrowser:set_tabs_style ${style}`);
  }, 1500);
};

export const settingsMiddleware = (store) => {
  let initialized = false;
  return (next) => (action) => {
    const { type, payload } = action;
    if (!initialized) {
      initialized = true;
      storage.get('panel-settings').then((settings) => {
        store.dispatch(loadSettings(settings));
      });
    }
    if (type === 'statpanel/ready') {
      const settings = selectSettings(store.getState());
      setClientTheme(settings.theme);
      setStatTabsStyle(settings.statTabsStyle);
      setGlobalFontSize(
        settings.fontSize,
        settings.statFontSize,
        settings.statLinked
      );
      setGlobalFontFamily(
        settings.fontFamily,
        settings.statFontFamily,
        settings.statLinked
      );
      return next(action);
    }
    if (
      type === updateSettings.type ||
      type === loadSettings.type ||
      type === addHighlightSetting.type ||
      type === removeHighlightSetting.type ||
      type === updateHighlightSetting.type
    ) {
      // Pass action to get an updated state
      next(action);
      const settings = selectSettings(store.getState());
      // Set client theme (including initial default theme on empty storage)
      if (type === loadSettings.type || payload?.theme) {
        setClientTheme(settings.theme);
      }
      // Update stat panel personal settings
      setStatTabsStyle(settings.statTabsStyle);
      // Update global UI font size
      setGlobalFontSize(
        settings.fontSize,
        settings.statFontSize,
        settings.statLinked
      );
      setGlobalFontFamily(
        settings.fontFamily,
        settings.statFontFamily,
        settings.statLinked
      );
      // Save settings to the web storage
      storage.set('panel-settings', settings);
      return;
    }
    return next(action);
  };
};
