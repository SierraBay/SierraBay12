const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(
  path.resolve(
    __dirname,
    '../../../../../../code/modules/goonchat/browserassets/js/browserOutput.js'
  ),
  'utf8'
);
const chat = { window: { navigator: {} }, document, $: () => undefined };
vm.runInNewContext(source, chat);

test('keeps staff formatting, game links and local icons', () => {
  const entry = document.createElement('div');
  entry.innerHTML = chat.sanitizeChatMarkup(
    '<span class="pm"><font face="Arial" color="#2468ac">Ёж &amp; чай</font>' +
      '<a href="?src=[0x1];ticket=2">Ticket</a>' +
      '<a href="https://example.invalid/?a=1&amp;b=2">Help</a>' +
      '<img src="asset.fixture.png"></span>'
  );

  expect(entry.querySelector('.pm font').textContent).toBe('Ёж & чай');
  expect(entry.querySelector('font').getAttribute('face')).toBe('Arial');
  expect(entry.querySelector('a').getAttribute('href')).toBe(
    '?src=[0x1];ticket=2'
  );
  expect(entry.querySelectorAll('a')[1].getAttribute('href')).toBe(
    'https://example.invalid/?a=1&b=2'
  );
  expect(entry.querySelector('img').getAttribute('src')).toBe(
    'asset.fixture.png'
  );
});

test('removes unsupported markup and external images before rendering', () => {
  const entry = document.createElement('div');
  entry.innerHTML = chat.sanitizeChatMarkup(
    '<article>Чертёж</article>' +
      '<img src="https://example.invalid/diagram.png">' +
      '<span style="color: blue; position: fixed" data-preview="example">Описание</span>'
  );

  expect(entry.querySelector('article')).toBeNull();
  expect(entry.textContent).toBe('ЧертёжОписание');
  expect(entry.querySelector('img').getAttribute('src')).toBeNull();
  expect(entry.querySelector('span').getAttribute('data-preview')).toBeNull();
  expect(entry.querySelector('span').getAttribute('style')).toBe('color:blue');
});
