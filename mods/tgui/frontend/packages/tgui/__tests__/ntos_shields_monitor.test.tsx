import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import {
  NtosShieldsMonitor,
  type NtosShieldsMonitorData,
} from '../interfaces/NtosShieldsMonitor';

let mockData: Partial<NtosShieldsMonitorData>;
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

describe('NtosShieldsMonitor', () => {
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

  test('renders empty list notice and dispatches refresh', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      active: 0,
      shields: [],
    };

    act(() => {
      root.render(<NtosShieldsMonitor />);
    });

    expect(container.textContent).toContain(
      'No shield generators detected within connected Z-levels.',
    );

    const refreshBtn = findButton('Refresh');
    expect(refreshBtn).toBeDefined();
    act(() => {
      refreshBtn!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('refresh');
  });

  test('renders shield list with per-shield status and selects generator', () => {
    mockData = {
      PC_device_theme: 'ntos_darkmode',
      PC_programheaders: [],
      active: 0,
      shields: [
        {
          shield_status: 2,
          overloaded: 0,
          shield_ref: '0x6001',
          area: 'Fore Shield Generator',
        },
        {
          shield_status: 2,
          overloaded: 1,
          shield_ref: '0x6002',
          area: 'Aft Shield Generator',
        },
      ],
    };

    act(() => {
      root.render(<NtosShieldsMonitor />);
    });

    expect(container.textContent).toContain('Fore Shield Generator');
    expect(container.textContent).toContain('ACTIVE');
    expect(container.textContent).toContain('Aft Shield Generator');
    expect(container.textContent).toContain('RECOVERING');

    act(() => {
      findButton('Details')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('ref', { ref: '0x6001' });
  });

  test('renders active generator telemetry and field settings', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      active: 1,
      area_name: 'Third Deck - Shield Generator',
      pos_x: 120,
      pos_y: 84,
      pos_z: 3,
      running: 2,
      overloaded: 0,
      current_energy: 80,
      max_energy: 100,
      percentage_energy: 80,
      mitigation_em: 65.5,
      mitigation_physical: 50,
      mitigation_heat: 70.2,
      mitigation_max: 90,
      upkeep_power_usage: 12.5,
      power_usage: 40,
      input_cap_kw: 100,
      functional_segments: 120,
      total_segments: 128,
      field_radius: 10,
      offline_for: 0,
      modes: [
        { name: 'Hull Shielding', status: 1 },
        { name: 'Atmospheric Containment', status: 0 },
      ],
    };

    act(() => {
      root.render(<NtosShieldsMonitor />);
    });

    expect(container.textContent).toContain('System Status');
    expect(container.textContent).toContain('Third Deck - Shield Generator');
    expect(container.textContent).toContain('120 - 84 - 3');
    expect(container.textContent).toContain('Active');
    expect(container.textContent).toContain('80 / 100 MJ (80%)');
    expect(container.textContent).toContain('40 / 100 kW');
    expect(container.textContent).toContain('120 / 128 m2 (Radius 10)');
    expect(container.textContent).toContain('Hull Shielding');
    expect(container.textContent).toContain('Enabled');
    expect(container.textContent).toContain('Atmospheric Containment');
    expect(container.textContent).toContain('Disabled');

    act(() => {
      findButton('Back to Menu')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('return');
  });

  test('renders emergency shutdown notice when offline_for > 0', () => {
    mockData = {
      PC_device_theme: 'ntos_terminal',
      PC_programheaders: [],
      active: 1,
      area_name: 'Fore Shield Generator',
      pos_x: 10,
      pos_y: 20,
      pos_z: 1,
      offline_for: 42,
      modes: [],
    };

    act(() => {
      root.render(<NtosShieldsMonitor />);
    });

    expect(container.textContent).toContain('Emergency Shutdown');
    expect(container.textContent).toContain('42 seconds');
    expect(container.textContent).not.toContain('Field Settings');
  });
});
