import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import {
  NtosCrusherControl,
  type NtosCrusherControlData,
} from '../interfaces/NtosCrusherControl';

let mockData: Partial<NtosCrusherControlData>;
const mockAct = jest.fn();

jest.mock('../backend', () => {
  (globalThis as any).Byond = {
    IS_LTE_IE10: false,
    IS_LTE_IE8: false,
    windowId: 'tgui-window-1',
    winset: jest.fn(),
  };
  return {
    useBackend: () => ({ data: mockData, act: mockAct }),
  };
});

jest.mock('../layouts/Window', () => {
  const Window = (props) => (
    <div data-theme={props.theme}>{props.children}</div>
  );
  Window.Content = (props) => <div>{props.children}</div>;
  return { Window };
});

describe('NtosCrusherControl', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    mockAct.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  const findButton = (label: string) =>
    Array.from(container.querySelectorAll('.Button')).find((el) =>
      el.textContent?.includes(label),
    ) as HTMLElement | undefined;

  test('renders uninitialized state and initializes crusher', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      airlock_count: 0,
      piston_count: 0,
      extending: 0,
      status_pistons: [],
      status_airlocks: [],
    };

    act(() => {
      root.render(<NtosCrusherControl />);
    });

    const initButton = findButton('Initialize');
    expect(initButton).toBeDefined();
    expect(findButton('Open')).toBeUndefined();
    expect(findButton('Start')).toBeUndefined();

    act(() => {
      initButton!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('initialize');
  });

  test('controls linked airlocks and pistons when idle', () => {
    mockData = {
      PC_device_theme: 'ntos_darkmode',
      PC_programheaders: [],
      airlock_count: 1,
      piston_count: 2,
      extending: 0,
      status_pistons: [
        { piston: 1, progress: 0, blocked: 0, action: 'idle' },
        { piston: 2, progress: 33, blocked: 1, action: 'idle' },
      ],
      status_airlocks: [
        { airlock: 1, name: 'Compactor Zone', open: 1, locked: 0 },
      ],
    };

    act(() => {
      root.render(<NtosCrusherControl />);
    });

    expect(container.textContent).toContain('Piston 1');
    expect(container.textContent).toContain('Piston 2');
    expect(container.textContent).toContain('Blocked');
    expect(container.textContent).toContain('Compactor Zone');
    expect(container.textContent).toContain('Open');

    const abortButton = findButton('Abort');
    expect(abortButton?.classList.contains('Button--disabled')).toBe(true);

    act(() => {
      findButton('Open')!.click();
      findButton('Close')!.click();
      findButton('Start')!.click();
    });

    expect(mockAct).toHaveBeenCalledWith('hatch_open');
    expect(mockAct).toHaveBeenCalledWith('hatch_close');
    expect(mockAct).toHaveBeenCalledWith('crush');
  });

  test('enables abort while extending and dismisses status message', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      message: 'Crushing',
      airlock_count: 1,
      piston_count: 1,
      extending: 1,
      status_pistons: [
        { piston: 1, progress: 66, blocked: 0, action: 'extend' },
      ],
      status_airlocks: [
        { airlock: 1, name: 'Compactor Zone', open: 0, locked: 1 },
      ],
    };

    act(() => {
      root.render(<NtosCrusherControl />);
    });

    expect(container.textContent).toContain('Crushing');
    expect(container.textContent).toContain('Extending');
    expect(container.textContent).toContain('66%');
    expect(container.textContent).toContain('Bolted');

    const abortButton = findButton('Abort');
    expect(abortButton).toBeDefined();
    expect(abortButton?.classList.contains('Button--disabled')).toBe(false);

    act(() => {
      abortButton!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('abort');

    const dismissButton = container.querySelector('.NoticeBox .Button') as
      | HTMLElement
      | null;
    expect(dismissButton).not.toBeNull();
    act(() => {
      dismissButton!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('close');
  });
});
