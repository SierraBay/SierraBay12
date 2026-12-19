import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import {
  NtosAlarmMonitor,
  type NtosAlarmMonitorData,
} from '../interfaces/NtosAlarmMonitor';

let mockData: Partial<NtosAlarmMonitorData>;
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

describe('NtosAlarmMonitor', () => {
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

  test('renders nominal status when categories have no alarms', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      categories: [
        { category: 'Atmosphere', alarms: [] },
        { category: 'Power', alarms: [] },
      ],
    };

    act(() => {
      root.render(<NtosAlarmMonitor />);
    });

    expect(container.textContent).toContain('All Systems Nominal');
    expect(container.textContent).toContain('Atmosphere (0)');
    expect(container.textContent).toContain('Power (0)');
    expect(container.textContent).toContain('-- All Systems Nominal');
  });

  test('renders active alarms, lost sources, and camera switch buttons', () => {
    mockData = {
      PC_device_theme: 'ntos_darkmode',
      PC_programheaders: [],
      categories: [
        {
          category: 'Fire',
          alarms: [
            {
              name: 'Engineering Bay Fire',
              origin_lost: 1,
              lost_sources: 'Fire Alarm 1, Sensor 2',
              has_cameras: 1,
              cameras: [
                { name: 'Eng Cam 1', deact: 0, camera: '0x7001' },
                { name: 'Eng Cam 2', deact: 1, camera: '0x7002' },
              ],
            },
          ],
        },
        { category: 'Power', alarms: [] },
      ],
    };

    act(() => {
      root.render(<NtosAlarmMonitor />);
    });

    expect(container.textContent).toContain('1 Active');
    expect(container.textContent).toContain('Engineering Bay Fire');
    expect(container.textContent).toContain('Alarm Origin Lost');
    expect(container.textContent).toContain(
      'Lost Alarm Sources: Fire Alarm 1, Sensor 2',
    );
    expect(container.textContent).toContain('Eng Cam 2 (deactivated)');

    act(() => {
      findButton('Eng Cam 1')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('switchTo', { ref: '0x7001' });

    const deactivatedCam = findButton('Eng Cam 2');
    expect(deactivatedCam?.className).toContain('Button--disabled');
  });
});
