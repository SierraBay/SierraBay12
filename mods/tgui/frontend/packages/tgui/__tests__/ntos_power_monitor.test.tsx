import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import {
  NtosPowerMonitor,
  type NtosPowerMonitorData,
} from '../interfaces/NtosPowerMonitor';

let mockData: Partial<NtosPowerMonitorData>;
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

describe('NtosPowerMonitor', () => {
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

  test('renders no sensors warning and dispatches refresh', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      all_sensors: [],
      focus: null,
    };

    act(() => {
      root.render(<NtosPowerMonitor />);
    });

    expect(container.textContent).toContain('WARN: No Sensors Detected!');

    const scanBtn = findButton('Scan For Sensors');
    expect(scanBtn).toBeDefined();
    act(() => {
      scanBtn!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('refresh');
  });

  test('renders sensor list with alarm status and selects sensor', () => {
    mockData = {
      PC_device_theme: 'ntos_darkmode',
      PC_programheaders: [],
      all_sensors: [
        { name: 'Primary Grid', alarm: 0 },
        { name: 'Engine Grid', alarm: 1 },
      ],
      focus: null,
    };

    act(() => {
      root.render(<NtosPowerMonitor />);
    });

    expect(container.textContent).toContain('Primary Grid');
    expect(container.textContent).toContain('Normal');
    expect(container.textContent).toContain('Engine Grid');
    expect(container.textContent).toContain('Alarm');

    const monitorBtn = findButton('Monitor');
    expect(monitorBtn).toBeDefined();
    act(() => {
      monitorBtn!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('setsensor', {
      setsensor: 'Primary Grid',
    });
  });

  test('renders focused sensor error state and returns to list', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      all_sensors: [{ name: 'Broken Grid', alarm: 0 }],
      focus: {
        name: 'Broken Grid',
        error: '# SYSTEM ERROR - NO POWERNET #',
        alarm: 0,
      },
    };

    act(() => {
      root.render(<NtosPowerMonitor />);
    });

    expect(container.textContent).toContain('Network Information');
    expect(container.textContent).toContain('Broken Grid');
    expect(container.textContent).toContain('# SYSTEM ERROR - NO POWERNET #');

    act(() => {
      findButton('Show List')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('clear');
  });

  test('renders focused sensor telemetry and APC table', () => {
    mockData = {
      PC_device_theme: 'ntos_terminal',
      PC_programheaders: [],
      all_sensors: [{ name: 'Third Deck Power', alarm: 1 }],
      focus: {
        name: 'Third Deck Power',
        alarm: 1,
        load_percentage: 96,
        total_avail: '500 kW',
        total_used_apc: '320 kW',
        total_used_other: '160 kW',
        total_used_all: '480 kW',
        apc_data: [
          {
            name: 'Engineering Bay',
            s_equipment: 'A-ON',
            s_lighting: 'M-ON',
            s_environment: 'A-OFF',
            cell_charge: 65,
            cell_status: 'C',
            total_load: '42 kW',
          },
          {
            name: 'Storage Room',
            s_equipment: 'M-OFF',
            s_lighting: 'DC-OFF',
            s_environment: 'A-ON',
            cell_charge: 'NO CELL',
            cell_status: 'N',
            total_load: '0 W',
          },
        ],
      },
    };

    act(() => {
      root.render(<NtosPowerMonitor />);
    });

    expect(container.textContent).toContain('Third Deck Power');
    expect(container.textContent).toContain('DANGER: Overload');
    expect(container.textContent).toContain(
      'WARNING: Abnormal activity detected!',
    );
    expect(container.textContent).toContain('96%');
    expect(container.textContent).toContain('500 kW');
    expect(container.textContent).toContain('320 kW');
    expect(container.textContent).toContain('160 kW');
    expect(container.textContent).toContain('480 kW');
    expect(container.textContent).toContain('Engineering Bay');
    expect(container.textContent).toContain('65%');
    expect(container.textContent).toContain('42 kW');
    expect(container.textContent).toContain('Storage Room');
    expect(container.textContent).toContain('NO CELL');
  });
});
