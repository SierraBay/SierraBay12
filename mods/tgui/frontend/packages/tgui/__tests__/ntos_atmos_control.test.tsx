import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import {
  NtosAtmosControl,
  type NtosAtmosControlData,
} from '../interfaces/NtosAtmosControl';

let mockData: Partial<NtosAtmosControlData>;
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

describe('NtosAtmosControl', () => {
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

  test('renders empty notice when no air alarms are available', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      alarms: [],
      alarmsAlert: [],
      alarmsDanger: [],
    };

    act(() => {
      root.render(<NtosAtmosControl />);
    });

    expect(container.textContent).toContain(
      'No air alarms detected within connected Z-levels.',
    );
    expect(container.textContent).toContain('Critical: 0');
    expect(container.textContent).toContain('Warning: 0');
    expect(container.textContent).toContain('Nominal: 0');
  });

  test('renders grouped alarms by severity and dispatches alarm action', () => {
    mockData = {
      PC_device_theme: 'ntos_darkmode',
      PC_programheaders: [],
      alarmsAlert: [
        { name: 'Reactor Core Air Alarm', ref: '0x4001', danger: 2 },
      ],
      alarmsDanger: [
        { name: 'Cargo Bay Air Alarm', ref: '0x4002', danger: 1 },
      ],
      alarms: [
        { name: 'Bridge - Command - Office Air Alarm', ref: '0x4003', danger: 0 },
      ],
    };

    act(() => {
      root.render(<NtosAtmosControl />);
    });

    expect(container.textContent).toContain('Critical Alerts (1)');
    expect(container.textContent).toContain('Warnings (1)');
    expect(container.textContent).toContain('Nominal (1)');
    expect(container.textContent).toContain('Reactor Core');
    expect(container.textContent).toContain('Cargo Bay');
    expect(container.textContent).toContain('Command - Office');

    act(() => {
      findButton('Reactor Core')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('alarm', { alarm: '0x4001' });

    act(() => {
      findButton('Cargo Bay')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('alarm', { alarm: '0x4002' });

    act(() => {
      findButton('Command - Office')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('alarm', { alarm: '0x4003' });
  });

  test('supports deck filtering and sort toggle', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      alarmsAlert: [],
      alarmsDanger: [],
      alarms: [
        { name: 'Bridge - Substation Air Alarm', ref: '0x5001', danger: 0 },
        {
          name: 'First Deck - Hallway - Aft Air Alarm',
          ref: '0x5002',
          danger: 0,
        },
        {
          name: 'First Deck - Infirmary Air Alarm',
          ref: '0x5003',
          danger: 0,
        },
      ],
    };

    act(() => {
      root.render(<NtosAtmosControl />);
    });

    expect(findButton('All Decks')).toBeDefined();
    expect(findButton('Bridge')).toBeDefined();
    expect(findButton('First Deck')).toBeDefined();

    act(() => {
      findButton('First Deck')!.click();
    });

    expect(container.textContent).toContain('Hallway - Aft');
    expect(container.textContent).toContain('Infirmary');
    expect(container.textContent).not.toContain('Substation');

    act(() => {
      findButton('A–Z')!.click();
    });
    expect(findButton('Z–A')).toBeDefined();
  });
});
