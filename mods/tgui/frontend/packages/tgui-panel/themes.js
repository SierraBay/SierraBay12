/**
 * @file
 * @copyright 2020 Aleksej Komarov
 * @license MIT
 */

export const THEMES = ['light', 'dark', 'ntos', 'syndicate', 'paradise'];

const COLOR_DARK_BG = '#202020';
const COLOR_DARK_BG_DARKER = '#131313';
const COLOR_DARK_BG_BUTTON = '#4C4C4D';
const COLOR_DARK_TEXT = '#A4BAD6';

const COLOR_LIGHT_BG = '#EEEEEE';
const COLOR_LIGHT_BG_LIGHTER = '#FFFFFF';
const COLOR_LIGHT_BUTTON = '#EEEEEE';
const COLOR_LIGHT_TEXT = '#000000';

const COLOR_NTOS_BG = '#1b2633';
const COLOR_NTOS_BG_DARKER = '#121922';
const COLOR_NTOS_BUTTON = '#384e68';
const COLOR_NTOS_TEXT = '#b8cbe6';

const COLOR_SYNDICATE_BG = '#400202';
const COLOR_SYNDICATE_BG_DARKER = '#230101';
const COLOR_SYNDICATE_BUTTON = '#397439';
const COLOR_SYNDICATE_TEXT = '#ffffff';

const COLOR_PARADISE_BG = '#800448';
const COLOR_PARADISE_BG_DARKER = '#400125';
const COLOR_PARADISE_BUTTON = '#208080';
const COLOR_PARADISE_TEXT = '#ffffff';

const RPANE_BUTTONS = [
  'rpane.textb',
  'rpane.infob',
  'rpane.linkrules',
  'rpane.linklore',
  'rpane.linkwiki',
  'rpane.linkforum',
  'rpane.linkdiscord',
  'rpane.changelog',
  'rpane.linksource',
  'rpane.linkissue',
];

const THEME_CONFIGS = {
  light: {
    buttonBg: COLOR_LIGHT_BUTTON,
    buttonText: COLOR_LIGHT_TEXT,
    mainBg: COLOR_LIGHT_BG,
    mainVsplitBg: '#EFEEEE',
    panelBg: COLOR_LIGHT_BG,
    textColor: COLOR_LIGHT_TEXT,
    infoBg: COLOR_LIGHT_BG_LIGHTER,
    infoHighlight: '#009900',
    controlBg: COLOR_LIGHT_BG,
    inputBg: COLOR_LIGHT_BG_LIGHTER,
  },
  dark: {
    buttonBg: COLOR_DARK_BG_BUTTON,
    buttonText: COLOR_DARK_TEXT,
    mainBg: COLOR_DARK_BG_DARKER,
    mainVsplitBg: '#212020',
    panelBg: COLOR_DARK_BG,
    textColor: COLOR_DARK_TEXT,
    infoBg: COLOR_DARK_BG_DARKER,
    infoHighlight: '#009900',
    controlBg: COLOR_DARK_BG_DARKER,
    inputBg: COLOR_DARK_BG_DARKER,
  },
  ntos: {
    buttonBg: COLOR_NTOS_BUTTON,
    buttonText: COLOR_NTOS_TEXT,
    mainBg: COLOR_NTOS_BG,
    mainVsplitBg: COLOR_NTOS_BG,
    panelBg: COLOR_NTOS_BG,
    textColor: COLOR_NTOS_TEXT,
    infoBg: COLOR_NTOS_BG_DARKER,
    infoHighlight: '#1c71b1',
    controlBg: COLOR_NTOS_BG,
    inputBg: COLOR_NTOS_BG_DARKER,
  },
  syndicate: {
    buttonBg: COLOR_SYNDICATE_BUTTON,
    buttonText: COLOR_SYNDICATE_TEXT,
    mainBg: COLOR_SYNDICATE_BG,
    mainVsplitBg: COLOR_SYNDICATE_BG,
    panelBg: COLOR_SYNDICATE_BG,
    textColor: COLOR_SYNDICATE_TEXT,
    infoBg: COLOR_SYNDICATE_BG_DARKER,
    infoHighlight: '#ff0000',
    controlBg: COLOR_SYNDICATE_BG,
    inputBg: COLOR_SYNDICATE_BG_DARKER,
  },
  paradise: {
    buttonBg: COLOR_PARADISE_BUTTON,
    buttonText: COLOR_PARADISE_TEXT,
    mainBg: COLOR_PARADISE_BG,
    mainVsplitBg: COLOR_PARADISE_BG,
    panelBg: COLOR_PARADISE_BG,
    textColor: COLOR_PARADISE_TEXT,
    infoBg: COLOR_PARADISE_BG_DARKER,
    infoHighlight: '#ffd319',
    controlBg: COLOR_PARADISE_BG,
    inputBg: COLOR_PARADISE_BG_DARKER,
  },
};

let setClientThemeTimer;

/**
 * Darkmode preference, originally by Kmc2000.
 *
 * This lets you switch client themes by using winset.
 *
 * If you change ANYTHING in interface/skin.dmf you need to change it here.
 *
 * There's no way round it. We're essentially changing the skin by hand.
 * It's painful but it works, and is the way Lummox suggested.
 */
export const setClientTheme = (name) => {
  const cfg = THEME_CONFIGS[name];
  if (!cfg) {
    return;
  }

  // Transmit once for fast updates and again in case we won the race against statbrowser init.
  clearTimeout(setClientThemeTimer);
  Byond.command(`.output statbrowser:set_theme ${name}`);
  setClientThemeTimer = setTimeout(() => {
    Byond.command(`.output statbrowser:set_theme ${name}`);
  }, 1500);

  const params = {
    /* Mainwindow */
    'mainwindow.background-color': cfg.mainBg,
    'mainwindow.mainvsplit.background-color': cfg.mainVsplitBg,
    'mainwindow.tooltip.background-color': cfg.mainBg,
    /* Outputwindow & panes */
    'outputwindow.background-color': cfg.panelBg,
    'outputwindow.text-color': cfg.textColor,
    'output_legacy.background-color': cfg.panelBg,
    'output_legacy.output.background-color': cfg.infoBg,
    'output_legacy.output.text-color': cfg.textColor,
    'output_browser.background-color': cfg.panelBg,
    'output_browser.browseroutput.background-color': cfg.panelBg,
    'output_browser.browseroutput.text-color': cfg.textColor,
    /* Rpane */
    'rpane.background-color': cfg.panelBg,
    'rpane.rpanewindow.background-color': cfg.panelBg,
    /* Infowindow */
    'infowindow.background-color': cfg.panelBg,
    'infowindow.text-color': cfg.textColor,
    'infowindow.statbrowser.background-color': cfg.infoBg,
    'infowindow.statbrowser.text-color': cfg.textColor,
    /* Say, Hotkey, Input & Browsers */
    'outputwindow.saybutton.background-color': cfg.controlBg,
    'outputwindow.saybutton.text-color': cfg.textColor,
    'outputwindow.hotkeytoggle.background-color': cfg.controlBg,
    'outputwindow.hotkeytoggle.text-color': cfg.textColor,
    'outputwindow.input.background-color': cfg.inputBg,
    'outputwindow.input.text-color': cfg.textColor,
    'asset_cache_browser.background-color': cfg.controlBg,
    'asset_cache_browser.text-color': cfg.textColor,
    'tooltip.background-color': cfg.controlBg,
    'tooltip.text-color': cfg.textColor,
  };

  for (const button of RPANE_BUTTONS) {
    params[`${button}.background-color`] = cfg.buttonBg;
    params[`${button}.text-color`] = cfg.buttonText;
  }

  return Byond.winset(params);
};
