import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import { NtosComm } from '../interfaces/NtosComm';

let mockData: any;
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

describe('NtosComm', () => {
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

  test('renders unauthorized notice when access is denied', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      authenticated: 0,
    };

    act(() => {
      root.render(<NtosComm />);
    });

    expect(container.textContent).toContain('You are unauthorized.');
  });

  test('renders overview controls and triggers command/evac actions', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      authenticated: 1,
      net_comms: 1,
      net_syscont: 1,
      emagged: 0,
      isAI: 0,
      state: 1,
      boss_short: 'Central Command',
      relay_online: 1,
      current_security_level_title: 'Green',
      messages: [{ id: 1, title: 'Orders', contents: 'Hold position.' }],
      evac_options: [
        {
          option_text: 'Call Emergency Shuttle',
          option_target: 'call_shuttle',
          needs_syscontrol: 1,
          silicon_allowed: 0,
        },
      ],
    };

    act(() => {
      root.render(<NtosComm />);
    });

    expect(container.textContent).toContain('Command');
    expect(container.textContent).toContain('Green');
    expect(container.textContent).toContain('Message List (1)');
    expect(container.textContent).toContain(
      'Send an Emergency Message to Central Command',
    );
    expect(container.textContent).toContain('Call Emergency Shuttle');

    const buttons = Array.from(container.querySelectorAll('.Button'));
    const clickByText = (text: string) => {
      const btn = buttons.find((el) =>
        el.textContent?.includes(text),
      ) as HTMLElement;
      act(() => btn.click());
    };

    clickByText('Make an Announcement');
    expect(mockAct).toHaveBeenCalledWith('announce');

    clickByText('Send an Emergency Message to Central Command');
    expect(mockAct).toHaveBeenCalledWith('message', { target: 'regular' });

    clickByText('Unbolt Saferoom Doors');
    expect(mockAct).toHaveBeenCalledWith('unbolt_doors');

    clickByText('Bolt Saferoom Doors');
    expect(mockAct).toHaveBeenCalledWith('bolt_doors');

    clickByText('Call Emergency Shuttle');
    expect(mockAct).toHaveBeenCalledWith('evac', { target: 'call_shuttle' });
  });

  test('renders message list and message detail with print button', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      authenticated: 1,
      net_comms: 1,
      net_syscont: 1,
      have_printer: 1,
      state: 2,
      messages: [{ id: 42, title: 'Status Check', contents: 'All clear.' }],
    };

    act(() => {
      root.render(<NtosComm />);
    });

    expect(container.textContent).toContain('Incoming Messages');
    expect(container.textContent).toContain('Status Check');

    const viewBtn = Array.from(container.querySelectorAll('.Button')).find(
      (el) => el.textContent?.includes('View'),
    ) as HTMLElement;
    act(() => viewBtn.click());
    expect(mockAct).toHaveBeenCalledWith('viewmessage', { target: 42 });

    mockData = {
      ...mockData,
      state: 3,
      message_current: {
        id: 42,
        title: 'Status Check',
        contents: 'All clear.<script>alert(1)</script>',
      },
    };

    act(() => {
      root.render(<NtosComm />);
    });

    expect(container.textContent).toContain('All clear.');
    expect(container.querySelector('script')).toBeNull();

    const printBtn = Array.from(container.querySelectorAll('.Button')).find(
      (el) => el.textContent?.includes('Print'),
    ) as HTMLElement;
    act(() => printBtn.click());
    expect(mockAct).toHaveBeenCalledWith('printmessage');
  });

  test('renders status display and alert level views', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      authenticated: 1,
      net_comms: 1,
      net_syscont: 1,
      state: 4,
      message_line1: 'Hello',
      message_line2: 'World',
    };

    act(() => {
      root.render(<NtosComm />);
    });

    expect(container.textContent).toContain('Status Display Control');
    const buttons = Array.from(container.querySelectorAll('.Button'));
    const biohazardBtn = buttons.find((el) =>
      el.textContent?.includes('Biohazard'),
    ) as HTMLElement;
    act(() => biohazardBtn.click());
    expect(mockAct).toHaveBeenCalledWith('setstatus', {
      target: 'image',
      image: 'biohazard',
    });

    const toggleBorderBtn = buttons.find((el) =>
      el.textContent?.includes('Toggle'),
    ) as HTMLElement;
    act(() => toggleBorderBtn.click());
    expect(mockAct).toHaveBeenCalledWith('toggle_alert_border');

    mockData = {
      ...mockData,
      state: 5,
      current_security_level_ref: '[0x1]',
      current_security_level_title: 'Green',
      cannot_change_security_level: 0,
      current_security_level_is_high_security_level: 0,
      security_levels: [
        { title: 'Green', ref: '[0x1]' },
        { title: 'Blue', ref: '[0x2]' },
      ],
    };

    act(() => {
      root.render(<NtosComm />);
    });

    expect(container.textContent).toContain('Alert Level Control');
    const blueBtn = Array.from(container.querySelectorAll('.Button')).find(
      (el) => el.textContent?.trim() === 'Blue',
    ) as HTMLElement;
    act(() => blueBtn.click());
    expect(mockAct).toHaveBeenCalledWith('setalert', { target: '[0x2]' });
  });
});
