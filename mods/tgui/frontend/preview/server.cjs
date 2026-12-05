const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const webpack = require('webpack');
const createWebpackConfig = require('../webpack.config.js');

const publicDir = path.resolve(__dirname, '../public');
const outputDir = path.join(publicDir, '.tmp', 'preview');
const fontDir = path.resolve(__dirname, '../../resources/html/font-awesome');
const port = Number(process.env.TGUI_PREVIEW_PORT || 3816);
const config = createWebpackConfig({}, { mode: 'development' });
config.entry.preview = './preview/client.js';
config.output.path = outputDir;
config.cache.cacheLocation = path.resolve(__dirname, '../.yarn/webpack/preview');

const clients = new Set();
let build = { revision: 0, error: '' };

const sendBuild = (client) => {
  client.write(`data: ${JSON.stringify(build)}\n\n`);
};

const send = (res, type, body, status = 200) => {
  res.writeHead(status, {
    'Content-Type': type,
    'Cache-Control': 'no-store',
  });
  res.end(body);
};

const html = 'text/html; charset=utf-8';
const server = http.createServer((req, res) => {
  const pathname = req.url.split('?')[0];
  if (pathname === '/events') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-store',
    });
    clients.add(res);
    res.on('close', () => clients.delete(res));
    sendBuild(res);
    return;
  }
  if (pathname === '/') {
    send(res, html, fs.readFileSync(path.join(__dirname, 'index.html')));
    return;
  }
  if (pathname === '/window') {
    const template = fs.readFileSync(path.join(publicDir, 'tgui.html'), 'utf8');
    const page = template
      .replace('[tgui:windowId]', 'preview')
      .replace('[tgui:strictMode]', '0')
      .replace(
        '<!-- tgui:inline-css -->',
        '<link rel="stylesheet" href="/tgui.bundle.css">'
      )
      .replace(
        '<!-- tgui:assets -->',
        '<link rel="stylesheet" href="/font-awesome.css">'
      )
      .replace(
        '<!-- tgui:inline-js -->',
        '<script src="/preview.bundle.js"></script><script src="/tgui.bundle.js"></script>'
      );
    send(res, html, page);
    return;
  }
  if (pathname === '/font-awesome.css') {
    send(res, 'text/css', fs.readFileSync(path.join(fontDir, 'css/all.min.css')));
    return;
  }
  if (/^\/fa-(?:brands-400|regular-400|solid-900|v4compatibility)\.ttf$/.test(pathname)) {
    send(res, 'font/ttf', fs.readFileSync(path.join(fontDir, 'webfonts', pathname.slice(1))));
    return;
  }
  const asset = /^\/(tgui\.bundle\.(?:js|css)|preview\.bundle\.js)(\.map)?$/.exec(
    pathname
  );
  if (asset) {
    const filename = path.join(outputDir, pathname.slice(1));
    if (fs.existsSync(filename)) {
      const type = asset[2] ? 'application/json' : asset[1].endsWith('.css')
        ? 'text/css' : 'text/javascript';
      send(res, type, fs.readFileSync(filename));
      return;
    }
  }
  send(res, 'text/plain; charset=utf-8', 'Not found', 404);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`TGUI preview: http://127.0.0.1:${server.address().port}`);
  const compiler = webpack(config);
  compiler.watch({}, (error, stats) => {
    const diagnostics = error?.message || (stats.hasErrors()
      ? stats.toString({ all: false, errors: true, errorDetails: true })
      : '');
    build = diagnostics
      ? { ...build, error: diagnostics }
      : { revision: build.revision + 1, error: '' };
    console.log(diagnostics || `TGUI preview build ${build.revision} ready`);
    for (const client of clients) {
      sendBuild(client);
    }
  });
});
