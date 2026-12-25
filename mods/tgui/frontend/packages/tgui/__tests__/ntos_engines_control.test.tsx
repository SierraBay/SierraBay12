import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import {
  NtosEnginesControl,
  type NtosEnginesControlData,
} from '../interfaces/NtosEnginesControl';

let mockData: Partial<NtosEnginesControlData>;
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

describe('NtosEnginesControl', () => {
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

  test('renders disconnect notice and triggers sync on reconnect', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      synced: 0,
      state: 'status',
      global_state: 0,
      global_limit: 0,
      total_thrust: 0,
      engines_info: [],
    };

    act(() => {
      root.render(<NtosEnginesControl />);
    });

    expect(container.textContent).toContain(
      'Unable to connect to engine control systems.',
    );

    const reconnectBtn = findButton('Reconnect');
    expect(reconnectBtn).toBeDefined();
    act(() => {
      reconnectBtn!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('sync');
  });

  test('renders empty engines notice when synced with no engines', () => {
    mockData = {
      PC_device_theme: 'ntos_darkmode',
      PC_programheaders: [],
      synced: 1,
      ship_name: 'SEV Torch',
      state: 'status',
      global_state: 0,
      global_limit: 100,
      total_thrust: 0,
      engines_info: [],
    };

    act(() => {
      root.render(<NtosEnginesControl />);
    });

    expect(container.textContent).toContain('SEV Torch — Global Controls');
    expect(container.textContent).toContain(
      'No engines detected on this vessel.',
    );
  });

  test('renders overall info view and dispatches global and per-engine actions', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      synced: 1,
      ship_name: 'NDV Icarus',
      state: 'status',
      global_state: 1,
      global_limit: 80,
      total_thrust: 15.5,
      engines_info: [
        {
          eng_type: 'gas thruster',
          eng_on: 1,
          eng_thrust: 10,
          eng_thrust_limiter: 80,
          eng_status: [],
          eng_reference: '0x1001',
        },
        {
          eng_type: 'gas thruster',
          eng_on: -1,
          eng_thrust: 5.5,
          eng_thrust_limiter: 80,
          eng_status: [],
          eng_reference: '0x1002',
        },
        {
          eng_type: 'ion thruster',
          eng_on: 0,
          eng_thrust: 0,
          eng_thrust_limiter: 50,
          eng_status: [],
          eng_reference: '0x1003',
        },
      ],
    };

    act(() => {
      root.render(<NtosEnginesControl />);
    });

    expect(container.textContent).toContain('Engines Overview');
    expect(container.textContent).toContain('15.50');
    expect(container.textContent).toContain('(1 / 3 online)');
    expect(container.textContent).toContain('Online');
    expect(container.textContent).toContain('Booting');
    expect(container.textContent).toContain('Offline');

    act(() => {
      findButton('Details')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('state', { state: 'engines' });

    act(() => {
      findButton('Shut all down')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('global_toggle');

    const plusBtn = container.querySelector('.fa-plus')!.closest('.Button') as HTMLElement;
    act(() => {
      plusBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('global_limit', { delta: 0.1 });

    const minusBtn = container.querySelector('.fa-minus')!.closest('.Button') as HTMLElement;
    act(() => {
      minusBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('global_limit', { delta: -0.1 });

    act(() => {
      findButton('Power up')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('toggle', { engine: '0x1003' });
  });

  test('renders details view with sanitized status lines and engine limit controls', () => {
    mockData = {
      PC_device_theme: 'ntos_terminal',
      PC_programheaders: [],
      synced: 1,
      state: 'engines',
      global_state: 0,
      global_limit: 100,
      total_thrust: 0,
      engines_info: [
        {
          eng_type: 'gas thruster',
          eng_on: 0,
          eng_thrust: 0,
          eng_thrust_limiter: 60,
          eng_status: [
            { text: 'Location: Aft Port Thruster Bay.', warning: false },
            { text: 'Insufficient fuel for a burn.', warning: true },
          ],
          eng_reference: '0x2001',
        },
      ],
    };

    act(() => {
      root.render(<NtosEnginesControl />);
    });

    expect(container.textContent).toContain('Engine #1');
    expect(container.textContent).toContain('gas thruster');
    expect(container.textContent).toContain('Location: Aft Port Thruster Bay.');
    expect(container.textContent).toContain('Insufficient fuel for a burn.');

    const plusButtons = container.querySelectorAll('.fa-plus');
    const enginePlusBtn = plusButtons[1].closest('.Button') as HTMLElement;
    act(() => {
      enginePlusBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('limit', {
      delta: 0.1,
      engine: '0x2001',
    });

    act(() => {
      findButton('Overall info')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('state', { state: 'status' });
  });
});
