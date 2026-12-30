/* eslint-env jest */

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(
  path.resolve(__dirname, '../../../public/tgui.html'),
  'utf8',
);
const scripts = [];
const scriptPattern = /<script[^>]*>([\s\S]*?)<\/script>/g;
let match;
while ((match = scriptPattern.exec(html))) {
  scripts.push(match[1]);
}
const bootstrap = scripts[0];
const ready = scripts.find((script) =>
  script.includes("Byond.sendMessage('ready')"),
);

const loadPage = ({
  userAgent,
  window = {},
  hostname = '127.0.0.1',
  search = '',
  document = {},
}) => {
  let nextTimerId = 1;
  const timers = new Map();
  const context = {
    window,
    navigator: { userAgent },
    location: { hostname, search, href: 'initial' },
    setTimeout: jest.fn((fn, delay) => {
      const id = nextTimerId++;
      timers.set(id, { id, fn, delay, cleared: false });
      return id;
    }),
    clearTimeout: jest.fn((id) => {
      const entry = timers.get(id);
      if (entry) {
        entry.cleared = true;
      }
    }),
    document: {
      getElementById: (id) => ({
        getAttribute: () => (id === 'tgui:windowId' ? 'tgui-window-1' : '1'),
      }),
      ...document,
    },
  };
  context.__timers = timers;
  vm.createContext(context);
  vm.runInContext(bootstrap, context);
  context.Byond = window.Byond;
  vm.runInContext(ready, context);
  return context;
};

test('WebView2 sends the ready handshake through the BYOND URL', () => {
  const browser = loadPage({
    userAgent: 'Mozilla/5.0 Chrome/130.0.0.0 Edg/130.0.0.0',
    window: { chrome: { webview: {} } },
  });
  expect(browser.Byond.IS_BYOND).toBe(true);
  expect(browser.location.href).toBe(
    'byond://?type=ready&payload=&tgui=1&window_id=tgui-window-1',
  );
});

test('Trident is treated as an external browser', () => {
  const browser = loadPage({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Trident/7.0; rv:11.0) like Gecko',
  });
  expect(browser.Byond.IS_BYOND).toBe(false);
  expect(browser.location.href).toBe('initial');
});

test('legacy CEF is treated as an external browser', () => {
  const bridge = jest.fn();
  const browser = loadPage({
    userAgent: 'Chrome/130.0.0.0',
    window: { cef_to_byond: bridge },
  });
  expect(browser.Byond.IS_BYOND).toBe(false);
  expect(bridge).not.toHaveBeenCalled();
});

test.each([
  { userAgent: 'Chrome/130.0.0.0' },
  {
    userAgent: 'Chrome/130.0.0.0',
    window: { chrome: { webview: {} } },
    hostname: 'example.com',
  },
  {
    userAgent: 'Chrome/130.0.0.0',
    window: { chrome: { webview: {} } },
    search: '?external',
  },
])('external pages do not send a BYOND handshake: %o', (options) => {
  const browser = loadPage(options);
  expect(browser.Byond.IS_BYOND).toBe(false);
  expect(browser.location.href).toBe('initial');
});

const loadAssetNode = (
  type,
  url,
  { styleSheet = null, useDocumentStyleSheets = false } = {},
) => {
  const nodes = [];
  let currentNode;
  const parent = {
    insertBefore: jest.fn((el) => {
      el.parentNode = parent;
      nodes.push(el);
      currentNode = el;
    }),
    removeChild: jest.fn(),
  };
  const browser = loadPage({
    userAgent: 'Mozilla/5.0 Chrome/130.0.0.0 Edg/130.0.0.0',
    window: { chrome: { webview: {} } },
    document: {
      createElement: () => {
        const el = { sheet: useDocumentStyleSheets ? undefined : styleSheet };
        currentNode = el;
        return el;
      },
      body: { childNodes: [{ parentNode: parent }] },
      styleSheets: useDocumentStyleSheets ? [styleSheet] : [],
    },
  });
  browser.Byond.sendMessage = jest.fn();
  browser.setTimeout.mockClear();
  browser.clearTimeout.mockClear();
  browser.__timers.clear();
  if (type === 'css') {
    browser.Byond.loadCss(url);
  } else {
    browser.Byond.loadJs(url);
  }
  return {
    browser,
    node: currentNode,
    nodes,
    parent,
    getLatestNode: () => nodes[nodes.length - 1],
  };
};

const loadStylesheet = (styleSheet, useDocumentStyleSheets = false) =>
  loadAssetNode('css', 'https://assets.example.org/asset.css', {
    styleSheet,
    useDocumentStyleSheets,
  });

const getTimersByDelay = (browser, delay) =>
  Array.from(browser.__timers.values()).filter((t) => t.delay === delay);

test.each([
  ['cssRules', false],
  ['rules', false],
  ['rules', true],
])(
  'CDN CSS loads with protected %s (document fallback: %s)',
  (property, useDocumentStyleSheets) => {
    const styleSheet = { href: 'https://assets.example.org/asset.css' };
    Object.defineProperty(styleSheet, property, {
      get() {
        const error = new Error('Cannot access rules');
        error.name = 'SecurityError';
        error.code = 18;
        throw error;
      },
    });
    const { browser, node, parent } = loadStylesheet(
      styleSheet,
      useDocumentStyleSheets,
    );
    expect(() => node.onload()).not.toThrow();
    expect(node.media).toBe('all');
    expect(parent.removeChild).not.toHaveBeenCalled();
    expect(getTimersByDelay(browser, 500)).toHaveLength(0);
    const fallbackTimers = getTimersByDelay(browser, 5000);
    expect(fallbackTimers).toHaveLength(1);
    expect(fallbackTimers[0].cleared).toBe(true);
    fallbackTimers[0].fn();
    expect(browser.Byond.sendMessage).not.toHaveBeenCalled();
  },
);

test.each([{ cssRules: [{}] }, { rules: [{}] }])(
  'same-origin CSS with rules is enabled: %o',
  (sheet) => {
    const { node } = loadStylesheet(sheet);
    node.onload();
    expect(node.media).toBe('all');
  },
);

test.each([{ rules: [] }, null])(
  'empty or missing CSS is retried: %o',
  (sheet) => {
    const { browser, node, parent } = loadStylesheet(sheet);
    node.onload();
    expect(parent.removeChild).toHaveBeenCalledWith(node);
    expect(browser.setTimeout).toHaveBeenCalledWith(expect.any(Function), 500);
    expect(node.media).toBe('only x');
  },
);

test('a CSS network failure still retries', () => {
  const { browser, node, parent } = loadStylesheet(null);
  node.onerror();
  expect(parent.removeChild).toHaveBeenCalledWith(node);
  expect(browser.setTimeout).toHaveBeenCalledWith(expect.any(Function), 500);
});

test('unrelated stylesheet errors are not swallowed', () => {
  const error = new TypeError('Unexpected stylesheet failure');
  const styleSheet = {};
  Object.defineProperty(styleSheet, 'rules', {
    get() {
      throw error;
    },
  });
  const { node } = loadStylesheet(styleSheet);
  expect(() => node.onload()).toThrow(error);
});

test.each([
  ['js', 'https://assets.example.org/tgui.bundle.js'],
  ['css', 'https://assets.example.org/tgui.bundle.css'],
])('external %s sends cdnFallback once after one fast retry', (type, url) => {
  const { browser, node, getLatestNode } = loadAssetNode(type, url);
  node.onerror();
  expect(browser.Byond.sendMessage).not.toHaveBeenCalled();
  expect(getTimersByDelay(browser, 5000)[0].cleared).toBe(true);

  // Run attempt 1 after the first 500ms retry.
  const retry0 = getTimersByDelay(browser, 500)[0];
  retry0.fn();
  getLatestNode().onerror();
  expect(browser.Byond.sendMessage).toHaveBeenCalledTimes(1);
  expect(browser.Byond.sendMessage).toHaveBeenCalledWith('cdnFallback', {
    url,
  });

  // Subsequent failure for the same URL must not duplicate cdnFallback.
  const retry1 = getTimersByDelay(browser, 1000)[0];
  retry1.fn();
  getLatestNode().onerror();
  expect(browser.Byond.sendMessage).toHaveBeenCalledTimes(1);
});

test.each([
  ['js', 'https://assets.example.org/tgui.bundle.js'],
  ['css', 'https://assets.example.org/tgui.bundle.css'],
])(
  'external %s sends cdnFallback once on silent timeout and cancels on onload',
  (type, url) => {
    const timedOut = loadAssetNode(type, url);
    const timeoutTimers = getTimersByDelay(timedOut.browser, 5000);
    expect(timeoutTimers).toHaveLength(1);
    timeoutTimers[0].fn();
    timeoutTimers[0].fn();
    expect(timedOut.browser.Byond.sendMessage).toHaveBeenCalledTimes(1);
    expect(timedOut.browser.Byond.sendMessage).toHaveBeenCalledWith(
      'cdnFallback',
      { url },
    );

    const loaded = loadAssetNode(type, url, { styleSheet: { cssRules: [{}] } });
    const loadedTimeout = getTimersByDelay(loaded.browser, 5000)[0];
    loaded.node.onload();
    expect(loadedTimeout.cleared).toBe(true);
    loadedTimeout.fn();
    expect(loaded.browser.Byond.sendMessage).not.toHaveBeenCalled();
  },
);

test.each([
  ['js', 'tgui.bundle.js'],
  ['css', 'tgui.bundle.css'],
])(
  'local %s URL keeps legacy retries and never sends cdnFallback',
  (type, url) => {
    const { browser, getLatestNode } = loadAssetNode(type, url);
    expect(getTimersByDelay(browser, 5000)).toHaveLength(0);
    for (let attempt = 0; attempt < 5; attempt++) {
      getLatestNode().onerror();
      expect(browser.Byond.sendMessage).not.toHaveBeenCalled();
      const retryTimer = getTimersByDelay(browser, 500 + attempt * 500)[0];
      retryTimer.fn();
    }
    expect(() => getLatestNode().onerror()).toThrow(
      `Failed to load the asset '${url}'`,
    );
    expect(browser.Byond.sendMessage).not.toHaveBeenCalled();
  },
);
