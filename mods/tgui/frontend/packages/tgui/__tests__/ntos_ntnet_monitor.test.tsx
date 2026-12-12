import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import {
  NtosNtnetMonitor,
  type NtosNtnetMonitorData,
} from '../interfaces/NtosNtnetMonitor';

let mockData: Partial<NtosNtnetMonitorData>;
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

describe('NtosNtnetMonitor', () => {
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

  test('renders skill_fail fake diagnostics and terminal button', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      terminal: 1,
      skill_fail: [{ key: 'ERR_CODE', value: '0xDEADBEEF' }],
    };

    act(() => {
      root.render(<NtosNtnetMonitor />);
    });

    expect(container.textContent).toContain('ERR_CODE');
    expect(container.textContent).toContain('0xDEADBEEF');
    expect(container.textContent).not.toContain('Firewall Configuration');

    act(() => {
      findButton('Activate Terminal')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('PC_terminal');
  });

  test('renders unavailable warning when ntnet_global is missing', () => {
    mockData = {
      PC_device_theme: 'ntos_darkmode',
      PC_programheaders: [],
      ntnet_unavailable: 1,
    };

    act(() => {
      root.render(<NtosNtnetMonitor />);
    });

    expect(container.textContent).toContain(
      'NTNet global subsystem is currently unavailable.',
    );
  });

  test('renders full diagnostics, firewall, IDS alarm, blacklist, and logs', () => {
    mockData = {
      PC_device_theme: 'ntos_terminal',
      PC_programheaders: [],
      terminal: 1,
      ntnetrelays: 2,
      ntnetstatus: 1,
      idsstatus: 1,
      idsalarm: 1,
      config_softwaredownload: 1,
      config_peertopeer: 0,
      config_communication: 1,
      config_systemcontrol: 1,
      ntnetmaxlogs: 50,
      ntnetlogs: ['[06:00] Relay online', '[06:05] IDS alert triggered'],
      banned_nids: [101, 202],
    };

    act(() => {
      root.render(<NtosNtnetMonitor />);
    });

    expect(container.textContent).toContain('Wireless Connectivity');
    expect(container.textContent).toContain('Firewall Configuration');
    expect(container.textContent).toContain('NETWORK INCURSION DETECTED');
    expect(container.textContent).toContain('101');
    expect(container.textContent).toContain('202');
    expect(container.textContent).toContain('[06:05] IDS alert triggered');

    act(() => {
      findButton('Disable')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('toggleWireless');

    act(() => {
      findButton('Toggle')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('toggle_function', { function: 1 });

    act(() => {
      findButton('Reset IDS')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('resetIDS');

    act(() => {
      findButton('Toggle IDS')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('toggleIDS');

    act(() => {
      findButton('Set Log Limit')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('updatemaxlogs');

    act(() => {
      findButton('Purge Logs')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('purgelogs');

    act(() => {
      findButton('101')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('unban_nid', { nid: 101 });
  });
});
