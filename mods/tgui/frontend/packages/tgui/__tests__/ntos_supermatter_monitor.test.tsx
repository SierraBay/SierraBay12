import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import {
  NtosSupermatterMonitor,
  type NtosSupermatterMonitorData,
} from '../interfaces/NtosSupermatterMonitor';

let mockData: Partial<NtosSupermatterMonitorData>;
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

describe('NtosSupermatterMonitor', () => {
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

  test('renders empty list notice and triggers refresh', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      active: 0,
      supermatters: [],
    };

    act(() => {
      root.render(<NtosSupermatterMonitor />);
    });

    expect(container.textContent).toContain(
      'No supermatter crystals detected within sensor range.',
    );

    const refreshBtn = findButton('Refresh');
    expect(refreshBtn).toBeDefined();
    act(() => {
      refreshBtn!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('refresh');
  });

  test('renders crystal list and selects a crystal', () => {
    mockData = {
      PC_device_theme: 'ntos_darkmode',
      PC_programheaders: [],
      active: 0,
      supermatters: [
        {
          area_name: 'Engine Core',
          integrity: 98.5,
          ref: '0x3001',
        },
      ],
    };

    act(() => {
      root.render(<NtosSupermatterMonitor />);
    });

    expect(container.textContent).toContain('Engine Core');
    expect(container.textContent).toContain('98.5%');

    const detailsBtn = findButton('View Details');
    expect(detailsBtn).toBeDefined();
    act(() => {
      detailsBtn!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('set', { ref: '0x3001' });
  });

  test('renders active core telemetry and gas composition', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      active: 1,
      screen: 'main',
      SM_area_name: 'Engine Core',
      SM_integrity: 100,
      SM_power: 425.25,
      SM_power_label: 'good',
      SM_ambienttemp: 1200.5,
      SM_ambienttemp_label: 'good',
      SM_ambientpressure: 3100,
      SM_ambientpressure_label: 'average',
      SM_EPR: 1.85,
      SM_EPR_label: 'good',
      SM_shutdown_phase: 'READY',
      SM_shutdown_phase_color: 'good',
      SM_gas_O2: 0,
      SM_gas_CO2: 20,
      SM_gas_N2: 75.5,
      SM_gas_PH: 4.5,
      SM_gas_H2: 0,
      SM_gas_N2O: 0,
      threshholds: [],
    };

    act(() => {
      root.render(<NtosSupermatterMonitor />);
    });

    expect(container.textContent).toContain('Core Telemetry');
    expect(container.textContent).toContain('Engine Core');
    expect(container.textContent).toContain('100%');
    expect(container.textContent).toContain('425.25 MeV/cm3');
    expect(container.textContent).toContain('1200.50 K');
    expect(container.textContent).toContain('3100 kPa');
    expect(container.textContent).toContain('1.85');
    expect(container.textContent).toContain('READY');
    expect(container.textContent).toContain('75.50%');
    expect(container.textContent).toContain('4.50%');

    act(() => {
      findButton('Configure')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('screen_threshholds');

    act(() => {
      findButton('Back to List')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('clear');
  });

  test('renders thresholds configuration screen and dispatches edits', () => {
    mockData = {
      PC_device_theme: 'ntos_terminal',
      PC_programheaders: [],
      active: 1,
      screen: 'threshholds',
      SM_area_name: 'Engine Core',
      threshholds: [
        {
          name: 'EER',
          min_h: -1,
          min_l: -1,
          max_l: 1100,
          max_h: 1300,
        },
      ],
    };

    act(() => {
      root.render(<NtosSupermatterMonitor />);
    });

    expect(container.textContent).toContain('Alert Thresholds');
    expect(container.textContent).toContain('Engine Core');
    expect(container.textContent).toContain('EER');
    expect(container.textContent).toContain('Off');
    expect(container.textContent).toContain('1100');
    expect(container.textContent).toContain('1300');

    act(() => {
      findButton('1100')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('set_threshhold', {
      threshhold: 'EER',
      category: 'max_l',
    });

    act(() => {
      findButton('Monitor')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('screen_main');
  });
});
