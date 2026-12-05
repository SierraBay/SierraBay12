/* eslint-env jest */

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(
  path.resolve(__dirname, '../../../public/tgui.html'),
  'utf8'
);
const scripts = [];
const scriptPattern = /<script[^>]*>([\s\S]*?)<\/script>/g;
let match;
while ((match = scriptPattern.exec(html))) {
  scripts.push(match[1]);
}
const bootstrap = scripts[0];
const fatalErrorSetup = scripts.find((script) =>
  script.includes('FatalError__copy')
);
const ready = scripts.find((script) =>
  script.includes("Byond.sendMessage('ready')")
);

const loadPage = ({
  userAgent,
  window = {},
  hostname = '127.0.0.1',
  search = '',
  document = {},
}) => {
  const context = {
    window,
    navigator: { userAgent },
    location: { hostname, search, href: 'initial' },
    document: {
      getElementById: (id) => ({
        getAttribute: () => (id === 'tgui:windowId' ? 'tgui-window-1' : '1'),
      }),
      ...document,
    },
    cef_to_byond: window.cef_to_byond,
  };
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
    'byond://?type=ready&payload=&tgui=1&window_id=tgui-window-1'
  );
});

test('Trident retains its existing ready handshake', () => {
  const browser = loadPage({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Trident/7.0; rv:11.0) like Gecko',
  });
  expect(browser.location.href).toContain('byond://?type=ready&');
});

test('legacy CEF retains its native bridge', () => {
  const bridge = jest.fn();
  loadPage({
    userAgent: 'Chrome/130.0.0.0',
    window: { cef_to_byond: bridge },
  });
  expect(bridge).toHaveBeenCalledWith(
    'byond://?type=ready&payload=&tgui=1&window_id=tgui-window-1'
  );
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

test('a fatal error before the body is parsed appears in the diagnostics', async () => {
  const page = new DOMParser().parseFromString(
    html
      .replace('[tgui:windowId]', 'tgui-window-1')
      .replace('[tgui:strictMode]', '1')
      .replace('[tgui:gameYear]', '2314'),
    'text/html'
  );
  let bodyParsed = false;
  const bridge = jest.fn();
  const browser = loadPage({
    userAgent: 'Chrome/130.0.0.0',
    window: { cef_to_byond: bridge },
    document: {
      getElementById: (id) =>
        bodyParsed || id.startsWith('tgui:') ? page.getElementById(id) : null,
      createTextNode: (value) => page.createTextNode(value),
    },
  });
  browser.setInterval = jest.fn();
  browser.window.onerror('Failed <script>', 'bundle.js', 42, 7);
  bodyParsed = true;
  vm.runInContext(fatalErrorSetup, browser);
  browser.window.onerror('Follow-up failure', 'bundle.js', 45, 3);

  expect(page.getElementById('FatalError').className).toContain(
    'FatalError--visible'
  );
  expect(page.getElementById('FatalError__year').textContent).toContain('2314');
  const report = page.getElementById('FatalError__report');
  expect(report.value).toContain('Window: tgui-window-1');
  expect(report.value).toContain('Time (UTC):');
  expect(report.value).toContain('Failed <script>\n   at bundle.js:42:7');
  expect(report.value).toContain('Follow-up failure');
  expect(report.value).toContain('User Agent: Chrome/130.0.0.0');
  expect(browser.setInterval).toHaveBeenCalledTimes(1);
  expect(bridge).toHaveBeenCalledWith(
    expect.stringContaining('type=log&fatal=1')
  );
  expect(browser.window.update.listeners).toBeUndefined();

  const copy = page.getElementById('FatalError__copy');
  copy.click();
  expect(report.selectionStart).toBe(0);
  expect(report.selectionEnd).toBe(report.value.length);
  browser.navigator.clipboard = { writeText: jest.fn().mockResolvedValue() };
  copy.click();
  await Promise.resolve();
  expect(browser.navigator.clipboard.writeText).toHaveBeenCalledWith(
    report.value
  );

  page.getElementById('FatalError__issues').click();
  expect(bridge).toHaveBeenCalledWith(
    expect.stringContaining(
      'type=openLink&url=https%3A%2F%2Fgithub.com%2FSierraBay%2FSierraBay12%2Fissues'
    )
  );
});

const loadStylesheet = (styleSheet, useDocumentStyleSheets = false) => {
  const node = {};
  const parent = {
    insertBefore: jest.fn(() => {
      node.parentNode = parent;
    }),
    removeChild: jest.fn(),
  };
  const url = 'https://assets.example.org/asset.css';
  const browser = loadPage({
    userAgent: 'Chrome/130.0.0.0',
    document: {
      createElement: () => node,
      body: { childNodes: [{ parentNode: parent }] },
      styleSheets: useDocumentStyleSheets ? [styleSheet] : [],
    },
  });
  browser.setTimeout = jest.fn();
  if (!useDocumentStyleSheets) {
    node.sheet = styleSheet;
  }
  browser.Byond.loadCss(url);
  return { browser, node, parent };
};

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
      useDocumentStyleSheets
    );
    expect(() => node.onload()).not.toThrow();
    expect(node.media).toBe('all');
    expect(parent.removeChild).not.toHaveBeenCalled();
    expect(browser.setTimeout).not.toHaveBeenCalled();
  }
);

test.each([{ cssRules: [{}] }, { rules: [{}] }])(
  'same-origin CSS with rules is enabled: %o',
  (sheet) => {
    const { node } = loadStylesheet(sheet);
    node.onload();
    expect(node.media).toBe('all');
  }
);

test.each([{ rules: [] }, null])(
  'empty or missing CSS is retried: %o',
  (sheet) => {
    const { browser, node, parent } = loadStylesheet(sheet);
    node.onload();
    expect(parent.removeChild).toHaveBeenCalledWith(node);
    expect(browser.setTimeout).toHaveBeenCalledWith(expect.any(Function), 500);
    expect(node.media).toBe('only x');
  }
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
