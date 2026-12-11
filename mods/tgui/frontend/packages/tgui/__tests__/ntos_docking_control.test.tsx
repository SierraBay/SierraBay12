import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import {
  NtosDockingControl,
  type NtosDockingControlData,
} from '../interfaces/NtosDockingControl';

let mockData: Partial<NtosDockingControlData>;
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

describe('NtosDockingControl', () => {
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

  test('renders empty state notice and refreshes ports', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      docks: [],
    };

    act(() => {
      root.render(<NtosDockingControl />);
    });

    expect(container.textContent).toContain('0 ports');
    expect(container.textContent).toContain(
      'No controllable docking ports detected on connected sectors.',
    );

    const refreshBtn = findButton('Refresh');
    expect(refreshBtn).toBeDefined();
    act(() => {
      refreshBtn!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('refresh');
  });

  test('renders ports and dispatches dock and undock actions', () => {
    mockData = {
      PC_device_theme: 'ntos_darkmode',
      PC_programheaders: [],
      docks: [
        {
          tag: 'dock_port_1',
          location: 'Starboard Airlock (42, 18)',
          status: 'Undocked',
          status_key: 'undocked',
          docking_attempt: 1,
          docked: 0,
          codes: null,
        },
        {
          tag: 'dock_port_2',
          location: 'Port Cargo Dock (10, 22)',
          status: 'Docked',
          status_key: 'docked',
          docking_attempt: 0,
          docked: 1,
          codes: 'ALPHA1',
        },
        {
          tag: 'dock_port_3',
          location: 'Aft Shuttle Bay (30, 5)',
          status: 'Undocked',
          status_key: 'undocked',
          docking_attempt: 0,
          docked: 0,
          codes: 'Unset',
        },
      ],
    };

    act(() => {
      root.render(<NtosDockingControl />);
    });

    expect(container.textContent).toContain('3 ports');
    expect(container.textContent).toContain('1 docked');
    expect(container.textContent).toContain('1 pending');
    expect(container.textContent).toContain('Starboard Airlock (42, 18)');
    expect(container.textContent).toContain('Port Cargo Dock (10, 22)');
    expect(container.textContent).toContain('ALPHA1');
    expect(container.textContent).toContain('Unset');

    const grantDockBtn = findButton('Grant Dock');
    expect(grantDockBtn).toBeDefined();
    act(() => {
      grantDockBtn!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('dock', { tag: 'dock_port_1' });

    const undockBtn = findButton('Undock');
    expect(undockBtn).toBeDefined();
    act(() => {
      undockBtn!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('undock', { tag: 'dock_port_2' });
  });

  test('supports inline editing and clearing of docking codes', () => {
    mockData = {
      PC_device_theme: 'ntos_terminal',
      PC_programheaders: [],
      docks: [
        {
          tag: 'dock_port_2',
          location: 'Port Cargo Dock (10, 22)',
          status: 'Docked',
          status_key: 'docked',
          docking_attempt: 0,
          docked: 1,
          codes: 'ALPHA1',
        },
      ],
    };

    act(() => {
      root.render(<NtosDockingControl />);
    });

    const editBtn = container
      .querySelector('.fa-edit')!
      .closest('.Button') as HTMLElement;
    act(() => {
      editBtn.click();
    });

    const input = container.querySelector('input') as HTMLInputElement;
    expect(input).not.toBeNull();
    expect(input.value).toBe('ALPHA1');

    act(() => {
      const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value',
      )!.set!;
      setter.call(input, 'bravo9');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });

    const saveBtn = container
      .querySelector('.fa-check')!
      .closest('.Button') as HTMLElement;
    act(() => {
      saveBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('edit_code', {
      tag: 'dock_port_2',
      code: 'bravo9',
    });

    // Re-open editor and clear code
    const editBtnAgain = container
      .querySelector('.fa-edit')!
      .closest('.Button') as HTMLElement;
    act(() => {
      editBtnAgain.click();
    });

    const clearBtn = container
      .querySelector('.fa-eraser')!
      .closest('.Button') as HTMLElement;
    act(() => {
      clearBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('edit_code', {
      tag: 'dock_port_2',
      clear: 1,
    });
  });

  test('renders optional notice message and dispatches clear_message', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      message: 'Docking handshake timed out.',
      docks: [],
    };

    act(() => {
      root.render(<NtosDockingControl />);
    });

    expect(container.textContent).toContain('Docking handshake timed out.');

    const dismissBtn = container
      .querySelector('.fa-times')!
      .closest('.Button') as HTMLElement;
    act(() => {
      dismissBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('clear_message');
  });
});
