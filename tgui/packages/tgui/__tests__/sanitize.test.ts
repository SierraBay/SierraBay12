import { assetMiddleware } from '../assets';
import { sanitizePencodeHtml, sanitizeText } from '../sanitize';

describe('sanitizeText', () => {
  test('strips dangerous tags and event handlers', () => {
    const dirty =
      '<b>ok</b><script>alert(1)</script><img src=x onerror="alert(2)">' +
      '<iframe src="https://example.com"></iframe>' +
      '<a href="javascript:alert(3)">click</a>';
    const clean = sanitizeText(dirty);
    expect(clean).toContain('<b>ok</b>');
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('<img');
    expect(clean).not.toContain('<iframe');
    expect(clean).not.toContain('<a');
    expect(clean).not.toContain('javascript:');
  });

  test('strips class, style, and background attributes', () => {
    const dirty =
      '<div class="evil" style="color:red">hi</div>' +
      '<table background="https://example.com/x.png">' +
      '<tr><td background="https://example.com/y.png">ok</td></tr></table>';
    const clean = sanitizeText(dirty);
    expect(clean).not.toContain('class=');
    expect(clean).not.toContain('style=');
    expect(clean).not.toContain('background=');
    expect(clean).toContain('<div>hi</div>');
    expect(clean).toContain('<td>ok</td>');
  });

  test('preserves safe formatting tags', () => {
    const input = '<b>bold</b><i>italic</i><span>text</span>';
    expect(sanitizeText(input)).toBe(input);
  });
});

describe('sanitizePencodeHtml', () => {
  test('preserves paper logo images and resolves mapped asset URLs', () => {
    const next = jest.fn();
    assetMiddleware({} as any)(next)({
      type: 'asset/mappings',
      payload: {
        'ntlogo.png': 'https://cdn.example.invalid/ntlogo.abc123.png',
        'fleetlogo.png': 'https://cdn.example.invalid/fleetlogo.def456.png',
      },
    });

    const html =
      '<center><img src = ntlogo.png><img src="FleetLogo.png"><img src="sierralogo.png"></center>';
    const clean = sanitizePencodeHtml(html);

    expect(clean).toContain(
      'src="https://cdn.example.invalid/ntlogo.abc123.png"',
    );
    expect(clean).toContain(
      'src="https://cdn.example.invalid/fleetlogo.def456.png"',
    );
    expect(clean).toContain('src="sierralogo.png"');
  });

  test('allows https and base64 image sources while stripping unsafe img sources and handlers', () => {
    const html =
      '<img src="https://images.example.invalid/doc.png" onerror="alert(1)">' +
      '<img src="data:image/png;base64,AAAA">' +
      '<img src="javascript:alert(2)">' +
      '<img src="http://insecure.example.invalid/a.png">' +
      '<img src="../secret.png">' +
      '<script>alert(3)</script>';
    const clean = sanitizePencodeHtml(html);

    expect(clean).toContain('src="https://images.example.invalid/doc.png"');
    expect(clean).toContain('src="data:image/png;base64,AAAA"');
    expect(clean).not.toContain('onerror');
    expect(clean).not.toContain('javascript:');
    expect(clean).not.toContain('http://insecure');
    expect(clean).not.toContain('secret.png');
    expect(clean).not.toContain('<script');
  });
});
