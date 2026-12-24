import { loadMappings, loadStyleSheet } from 'common/assets';
import { render } from 'inferno';
import { assetMiddleware, loadedMappings, resolveAsset } from '../assets';
import { Direction, DmIcon } from '../components/DmIcon';
import { Image } from '../components/Image';
import { handleLoadAssets } from '../events/handlers/assets';

describe('TGUI assets and icon components', () => {
  let container: HTMLDivElement;
  let originalFetch: typeof globalThis.fetch;

  beforeEach(() => {
    jest.useFakeTimers();
    originalFetch = (globalThis as any).fetch;
    (globalThis as any).Byond = {
      iconRefMap: {},
      loadCss: jest.fn(),
      loadJs: jest.fn(),
    };
    for (const key of Object.keys(loadedMappings)) {
      delete loadedMappings[key];
    }
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    jest.clearAllTimers();
    render(null, container);
    container.remove();
    jest.useRealTimers();
    (globalThis as any).fetch = originalFetch;
  });

  test('loadStyleSheet and loadMappings register assets and skip v4shim', () => {
    loadStyleSheet('https://cdn.example/style.css');
    expect(Byond.loadCss).toHaveBeenCalledWith('https://cdn.example/style.css');

    const map: Record<string, string> = {};
    loadMappings(
      {
        'sheet.css': '/cdn/sheet.css',
        'script.js': '/cdn/script.js',
        'v4shim.css': '/cdn/v4shim.css',
        'sprite.png': '/cdn/sprite.png',
      },
      map
    );

    expect(map).toEqual({
      'sheet.css': '/cdn/sheet.css',
      'script.js': '/cdn/script.js',
      'sprite.png': '/cdn/sprite.png',
    });
    expect(Byond.loadCss).toHaveBeenCalledWith('/cdn/sheet.css');
    expect(Byond.loadJs).toHaveBeenCalledWith('/cdn/script.js');
  });

  test('handleLoadAssets and assetMiddleware populate iconRefMap once', async () => {
    const refMap = { 'icons/obj/ash.dmi': '[0xc000001]' };
    const fetchMock = jest.fn().mockResolvedValue({
      json: () => Promise.resolve(refMap),
    });
    (globalThis as any).fetch = fetchMock;

    const middleware = assetMiddleware(null as any)(jest.fn());
    middleware({
      type: 'asset/mappings',
      payload: {
        'icon_ref_map.json': '/assets/icon_ref_map.json',
        'test.png': '/assets/test.png',
      },
    });

    for (let i = 0; i < 6; i++) {
      await Promise.resolve();
    }

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      '/assets/icon_ref_map.json',
      undefined
    );
    expect(Byond.iconRefMap).toEqual(refMap);
    expect(resolveAsset('test.png')).toBe('/assets/test.png');

    handleLoadAssets({
      'icon_ref_map.json': '/assets/icon_ref_map.json',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test('Image applies blur styles, retries on error when fixErrors=true, and cleans up timer', () => {
    render(
      <Image
        fixErrors
        objectFit="contain"
        src="https://cdn.example/test.png#hash"
      />,
      container
    );

    const img = container.querySelector('img') as HTMLImageElement;
    expect(img).not.toBeNull();
    expect(img.getAttribute('style')).toMatch(/image-rendering:\s*pixelated/);
    expect(img.getAttribute('style')).toMatch(/object-fit:\s*contain/);

    img.dispatchEvent(new Event('error'));
    jest.advanceTimersByTime(1000);
    expect(img.getAttribute('src')).toBe(
      'https://cdn.example/test.png?attempt=0#hash'
    );

    render(<Image fixBlur={false} />, container);
    const fallbackImg = container.querySelector('img') as HTMLImageElement;
    expect(fallbackImg.getAttribute('src')).toContain('data:image/png;base64,');
    expect(fallbackImg.getAttribute('style')).toMatch(
      /image-rendering:\s*auto/
    );
  });

  test('DmIcon renders fallback when unmapped and RSC query when mapped', () => {
    render(
      <DmIcon
        fallback={<span className="fallback">missing</span>}
        icon="icons/obj/ash.dmi"
        icon_state="ash"
      />,
      container
    );
    expect(container.querySelector('.fallback')?.textContent).toBe('missing');

    Byond.iconRefMap = { 'icons/obj/ash.dmi': '[0xc000010]' };
    render(
      <DmIcon
        direction={Direction.NORTH}
        frame={2}
        icon="icons/obj/ash.dmi"
        icon_state="ash"
        movement
      />,
      container
    );
    const img = container.querySelector('img') as HTMLImageElement;
    expect(img).not.toBeNull();
    expect(img.getAttribute('src')).toBe(
      '[0xc000010]?state=ash&dir=1&movement=true&frame=2'
    );
  });
});
