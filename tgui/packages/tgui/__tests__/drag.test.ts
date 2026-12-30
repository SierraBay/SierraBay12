jest.mock('common/storage', () => ({
  storage: {
    get: jest.fn().mockResolvedValue(undefined),
    set: jest.fn(),
    remove: jest.fn(),
  },
}));

const mockWinset = jest.fn();
const mockWinget = jest.fn();

Object.assign(globalThis, {
  Byond: {
    windowId: 'tgui-window-1',
    winset: mockWinset,
    winget: mockWinget,
  },
});

import { storage } from 'common/storage';

const mockStorage = storage as unknown as {
  get: jest.Mock;
  set: jest.Mock;
  remove: jest.Mock;
};

const {
  cancelDrag,
  dragStartHandler,
  resizeStartHandler,
  setWindowKey,
} = require('../drag');

function createPointerEvent(
  type: string,
  props: Partial<{
    button: number;
    isPrimary: boolean;
    pointerId: number;
    screenX: number;
    screenY: number;
  }> = {},
) {
  const event = new Event(type, { bubbles: true, cancelable: true }) as any;
  event.button = props.button ?? 0;
  event.isPrimary = props.isPrimary ?? true;
  event.pointerId = props.pointerId ?? 1;
  event.screenX = props.screenX ?? 0;
  event.screenY = props.screenY ?? 0;
  return event;
}

describe('drag', () => {
  let now = 1000;
  let rafId = 0;
  let rafQueue: Map<number, FrameRequestCallback>;
  let nowSpy: jest.SpyInstance;
  let rafSpy: jest.SpyInstance;
  let cancelRafSpy: jest.SpyInstance;

  const flushRaf = (advanceMs = 16) => {
    now += advanceMs;
    const callbacks = Array.from(rafQueue.entries());
    rafQueue.clear();
    for (const [, cb] of callbacks) {
      cb(now);
    }
  };

  beforeEach(() => {
    now = 1000;
    rafId = 0;
    rafQueue = new Map();
    mockWinset.mockClear();
    mockWinget.mockReset();
    mockStorage.get.mockReset().mockResolvedValue(undefined);
    mockStorage.set.mockClear();
    mockStorage.remove.mockClear();
    setWindowKey('test-window');

    Object.defineProperty(window, 'devicePixelRatio', {
      configurable: true,
      value: 1,
    });
    Object.defineProperty(window, 'screenLeft', {
      configurable: true,
      value: 100,
    });
    Object.defineProperty(window, 'screenTop', {
      configurable: true,
      value: 200,
    });
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      value: 400,
    });
    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      value: 300,
    });

    nowSpy = jest.spyOn(performance, 'now').mockImplementation(() => now);
    rafSpy = jest
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((cb) => {
        const id = ++rafId;
        rafQueue.set(id, cb);
        return id;
      });
    cancelRafSpy = jest
      .spyOn(window, 'cancelAnimationFrame')
      .mockImplementation((id) => {
        rafQueue.delete(id);
      });
  });

  afterEach(() => {
    cancelDrag();
    nowSpy.mockRestore();
    rafSpy.mockRestore();
    cancelRafSpy.mockRestore();
  });

  test('leading-edge drag sends immediately, coalesces rapid moves, and flushes on pointerup', () => {
    const handle = document.createElement('div') as any;
    handle.setPointerCapture = jest.fn();
    handle.hasPointerCapture = jest.fn().mockReturnValue(true);
    handle.releasePointerCapture = jest.fn();

    const startEvent = createPointerEvent('pointerdown', {
      pointerId: 7,
      screenX: 150,
      screenY: 220,
    });
    Object.defineProperty(startEvent, 'currentTarget', { value: handle });

    dragStartHandler(startEvent);

    // No redundant winset on pointerdown before movement
    expect(mockWinset).not.toHaveBeenCalled();
    expect(handle.setPointerCapture).toHaveBeenCalledWith(7);
    expect(
      document.documentElement.classList.contains('tgui-window-dragging'),
    ).toBe(true);

    // First real move fires immediately (leading edge, 0ms rAF wait)
    document.dispatchEvent(
      createPointerEvent('pointermove', {
        pointerId: 7,
        screenX: 170,
        screenY: 250,
      }),
    );
    expect(mockWinset).toHaveBeenCalledTimes(1);
    expect(mockWinset).toHaveBeenLastCalledWith('tgui-window-1', {
      pos: '120,230',
    });

    // Rapid moves within the same frame coalesce until the next VSync
    document.dispatchEvent(
      createPointerEvent('pointermove', {
        pointerId: 7,
        screenX: 180,
        screenY: 260,
      }),
    );
    document.dispatchEvent(
      createPointerEvent('pointermove', {
        pointerId: 7,
        screenX: 195,
        screenY: 275,
      }),
    );
    expect(mockWinset).toHaveBeenCalledTimes(1);

    // Next VSync immediately sends the latest coalesced position (no skipped frames)
    flushRaf(7);
    expect(mockWinset).toHaveBeenCalledTimes(2);
    expect(mockWinset).toHaveBeenLastCalledWith('tgui-window-1', {
      pos: '145,255',
    });

    // Final pointerup flushes immediately and persists the target geometry
    now += 2;
    document.dispatchEvent(
      createPointerEvent('pointerup', {
        pointerId: 7,
        screenX: 210,
        screenY: 290,
      }),
    );
    expect(mockWinset).toHaveBeenCalledTimes(3);
    expect(mockWinset).toHaveBeenLastCalledWith('tgui-window-1', {
      pos: '160,270',
    });
    expect(handle.releasePointerCapture).toHaveBeenCalledWith(7);
    expect(
      document.documentElement.classList.contains('tgui-window-dragging'),
    ).toBe(false);
    expect(mockStorage.set).toHaveBeenCalledWith('test-window', {
      pos: [160, 270],
      size: [400, 300],
    });
  });

  test('ignores non-primary mouse buttons and cleans up on pointercancel', () => {
    const rightClick = createPointerEvent('pointerdown', {
      button: 2,
      screenX: 150,
      screenY: 220,
    });
    dragStartHandler(rightClick);
    expect(
      document.documentElement.classList.contains('tgui-window-dragging'),
    ).toBe(false);

    const startEvent = createPointerEvent('pointerdown', {
      pointerId: 3,
      screenX: 150,
      screenY: 220,
    });
    dragStartHandler(startEvent);
    expect(
      document.documentElement.classList.contains('tgui-window-dragging'),
    ).toBe(true);

    document.dispatchEvent(
      createPointerEvent('pointercancel', {
        pointerId: 3,
        screenX: 500,
        screenY: 500,
      }),
    );
    expect(mockWinset).not.toHaveBeenCalled();
    expect(
      document.documentElement.classList.contains('tgui-window-dragging'),
    ).toBe(false);
  });

  test('resizes along matrix axes with DPI scaling and minimum bounds', () => {
    Object.defineProperty(window, 'devicePixelRatio', {
      configurable: true,
      value: 2,
    });

    const startEvent = createPointerEvent('pointerdown', {
      pointerId: 9,
      screenX: 400,
      screenY: 300,
    });
    resizeStartHandler(1, 1)(startEvent);
    expect(mockWinset).not.toHaveBeenCalled();

    // Drag +50x, +25y CSS px at 2x DPI => +100, +50 physical px (+1 cursor margin)
    // Initial physical size is 800x600
    document.dispatchEvent(
      createPointerEvent('pointermove', {
        pointerId: 9,
        screenX: 450,
        screenY: 325,
      }),
    );
    expect(mockWinset).toHaveBeenCalledTimes(1);
    expect(mockWinset).toHaveBeenLastCalledWith('tgui-window-1', {
      size: '901x651',
    });

    // Shrink past minimum bounds (150x50 CSS px => 300x100 physical px at 2x DPI)
    now += 20;
    document.dispatchEvent(
      createPointerEvent('pointerup', {
        pointerId: 9,
        screenX: 0,
        screenY: 0,
      }),
    );
    expect(mockWinset).toHaveBeenLastCalledWith('tgui-window-1', {
      size: '300x100',
    });
    expect(mockStorage.set).toHaveBeenCalledWith('test-window', {
      pos: [200, 400],
      size: [300, 100],
    });
  });
});
