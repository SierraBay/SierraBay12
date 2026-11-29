import { captureExternalLinks } from '../links';

test('opens external web links and leaves internal actions in the browser', () => {
  const sendMessage = jest.fn();
  window.Byond = { sendMessage };
  captureExternalLinks();

  for (const href of [
    'www.example.invalid/page',
    'https://example.invalid/?a=1&b=2',
    'www',
    'https:///page',
    'https://example.invalid/with space',
    '?src=fixture',
    'byond://?src=fixture',
  ]) {
    const link = document.createElement('a');
    link.setAttribute('href', href);
    document.body.appendChild(link);
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    click.preventDefault();
    link.dispatchEvent(click);
    link.remove();
  }

  expect(sendMessage.mock.calls).toEqual([
    [{ type: 'openLink', url: 'https://www.example.invalid/page' }],
    [{ type: 'openLink', url: 'https://example.invalid/?a=1&b=2' }],
  ]);
});
