const EXCLUDED_PATTERNS = [/v4shim/i];

export const loadStyleSheet = (payload: string): void => {
  Byond.loadCss(payload);
};

export const loadMappings = (
  payload: Record<string, string>,
  /** Lets you insert your own independent asset map. */
  map: Record<string, string>
): void => {
  for (const name of Object.keys(payload)) {
    // Skip anything that matches excluded patterns
    if (EXCLUDED_PATTERNS.some((regex) => regex.test(name))) {
      continue;
    }

    const url = payload[name];
    const ext = name.split('.').pop();

    map[name] = url;

    if (ext === 'css') {
      Byond.loadCss(url);
    }
    if (ext === 'js') {
      Byond.loadJs(url);
    }
  }
};
