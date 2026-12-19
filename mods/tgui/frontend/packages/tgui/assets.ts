/**
 * @file
 * @copyright 2020 Aleksej Komarov
 * @license MIT
 */

import { loadStyleSheet } from 'common/assets';
import { handleLoadAssets } from './events/handlers/assets';

export const loadedMappings: Record<string, string> = {};

export const resolveAsset = (name: string) => loadedMappings[name] || name;

type Action =
  | {
      type: 'asset/stylesheet';
      payload: string;
    }
  | {
      type: 'asset/mappings';
      payload: Record<string, string>;
    };

export const assetMiddleware = (store) => (next) => (action: Action) => {
  const { type, payload } = action;
  if (type === 'asset/stylesheet') {
    loadStyleSheet(payload);
    return;
  }
  if (type === 'asset/mappings') {
    handleLoadAssets(payload);
    return;
  }
  return next(action);
};
