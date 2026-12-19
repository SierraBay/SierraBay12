import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import { NtosHelm, type NtosHelmData } from '../interfaces/NtosHelm';

let mockData: Partial<NtosHelmData>;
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
    useSharedState: (_key: string, defaultValue: any) => [
      defaultValue,
      jest.fn(),
    ],
  };
});

jest.mock('../layouts/Window', () => {
  const Window = (props) => (
    <div data-theme={props.theme}>{props.children}</div>
  );
  Window.Content = (props) => <div>{props.children}</div>;
  return { Window };
});

describe('NtosHelm', () => {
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

  test('renders disconnected notice and reconnect action', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      connected: 0,
      has_ship_interface: 1,
    };

    act(() => {
      root.render(<NtosHelm />);
    });

    expect(container.textContent).toContain('Helm connection lost.');
    const reconnectBtn = Array.from(container.querySelectorAll('.Button')).find(
      (el) => el.textContent?.includes('Reconnect'),
    ) as HTMLElement;
    act(() => {
      reconnectBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('reconnect');
  });

  test('renders flight telemetry, compass, route info, and dispatches helm actions', () => {
    mockData = {
      PC_device_theme: 'ntos_darkmode',
      PC_programheaders: [],
      connected: 1,
      viewing_silicon: 0,
      has_ship_interface: 1,
      max_x: 20,
      max_y: 20,
      sector: 'Tau Ceti',
      sector_info: 'Home sector',
      landed: 'This ship cannot land.',
      ship_x: 10,
      ship_y: 12,
      has_destination: 1,
      destination_x: 15,
      destination_y: 18,
      max_speed_limit: 50,
      speed_limit: 25,
      acceleration_limit: 1,
      acceleration: 1,
      heading: 90,
      autopilot: 0,
      manual_control: 0,
      can_burn: 1,
      can_throw_off: 1,
      has_pursuers: 1,
      throw_off_cooldown: 0,
      speed: 12.5,
      speed_slow: 1,
      speed_fast: 0,
      eta: '40 seconds',
      waypoints: [
        {
          key: 'LongOutpost',
          name: 'NSS Sierra Deep Space Exploratory Research Outpost Alpha-09',
          x: 5,
          y: 7,
        },
      ],
    };

    act(() => {
      root.render(<NtosHelm />);
    });

    expect(container.textContent).toContain('12.50 Gm/h');
    expect(container.textContent).toContain('090° E');
    expect(container.textContent).toContain('10 : 12');
    expect(container.textContent).toContain('1.00 Gm/h/s');
    expect(container.textContent).toContain('6 grids');
    expect(container.textContent).toContain('040° NE');
    expect(container.textContent).toContain('Direct: Standby');
    expect(container.textContent).toContain('Thrusters: Ready');
    expect(container.textContent).toContain('Throw Off: Ready');
    expect(container.textContent).toContain('Tau Ceti');
    expect(container.textContent).toContain(
      'NSS Sierra Deep Space Exploratory Research Outpost Alpha-09',
    );
    expect(container.querySelector('svg')).not.toBeNull();

    const buttons = Array.from(container.querySelectorAll('.Button'));

    const engageButtons = buttons.filter((el) => el.textContent === 'Engage');
    expect(engageButtons.length).toBe(2);

    act(() => {
      (engageButtons[0] as HTMLElement).click();
    });
    expect(mockAct).toHaveBeenCalledWith('manual_control');

    act(() => {
      (engageButtons[1] as HTMLElement).click();
    });
    expect(mockAct).toHaveBeenCalledWith('autopilot');

    const throwOffBtn = buttons.find(
      (el) => el.textContent === 'Throw Off',
    ) as HTMLElement;
    act(() => {
      throwOffBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('throw_off');

    const setCourseBtn = buttons.find((el) =>
      el.textContent?.includes('Set Course'),
    ) as HTMLElement;
    act(() => {
      setCourseBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('set_destination', { x: 15, y: 18 });

    const plotBtn = buttons.find((el) => el.textContent === 'Plot') as HTMLElement;
    act(() => {
      plotBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('plot_waypoint', {
      key: 'LongOutpost',
    });

    const saveCurrentBtn = buttons.find((el) =>
      el.textContent?.includes('Save Current Position'),
    ) as HTMLElement;
    act(() => {
      saveCurrentBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('add_waypoint', {
      name: '',
      x: 10,
      y: 12,
    });

    const newEntryBtn = buttons.find((el) =>
      el.textContent?.includes('New Entry'),
    ) as HTMLElement;
    act(() => {
      newEntryBtn.click();
    });
    expect(container.querySelector('input[placeholder="Waypoint name"]')).not.toBeNull();
  });

  test('handles stationary ship, unavailable throw-off cooldown, and no destination', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      connected: 1,
      viewing_silicon: 0,
      has_ship_interface: 1,
      ship_x: 3,
      ship_y: 4,
      speed: 0,
      heading: 0,
      acceleration: 0,
      can_burn: 0,
      can_throw_off: 1,
      has_pursuers: 1,
      throw_off_cooldown: 25,
      has_destination: 0,
      waypoints: [],
    };

    act(() => {
      root.render(<NtosHelm />);
    });

    expect(container.textContent).toContain('0.00 Gm/h');
    expect(container.textContent).toContain('---');
    expect(container.textContent).toContain('Thrusters: Unavailable');
    expect(container.textContent).toContain('Throw Off: Cooldown (25s)');
    expect(container.textContent).toContain('No course plotted');
    expect(container.textContent).toContain('No saved navigation entries.');
  });

  test('renders silicon firewall and missing hardware notices', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      connected: 1,
      viewing_silicon: 1,
      has_ship_interface: 0,
      has_destination: 1,
      destination_x: 4,
      destination_y: 8,
      waypoints: [],
    };

    act(() => {
      root.render(<NtosHelm />);
    });

    expect(container.textContent).toContain(
      'Hardware Error: Ship interface card not detected.',
    );
    expect(container.textContent).toContain(
      'Remote AI systems detected. Firewall protections forbid remote AI control.',
    );
    expect(container.textContent).toContain('4 : 8');
    expect(container.textContent).toContain('Controls Locked');
  });
});
