import { loadMappings } from 'common/assets';
import { fetchRetry } from 'common/http';
import { loadedMappings } from '../../assets';

const setIconRefMap = (map: Record<string, string>): void => {
  Byond.iconRefMap = map;
};

export const handleLoadAssets = (payload: Record<string, string>): void => {
  loadMappings(payload, loadedMappings);

  if (
    'icon_ref_map.json' in payload &&
    (!Byond.iconRefMap || Object.keys(Byond.iconRefMap).length === 0)
  ) {
    fetchRetry(payload['icon_ref_map.json'])
      .then((res) => res.json())
      .then(setIconRefMap)
      .catch(console.error);
  }
};
