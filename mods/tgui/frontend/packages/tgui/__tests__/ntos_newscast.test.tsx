import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import { NtosNewscast } from '../interfaces/NtosNewscast';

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

describe('NtosNewscast', () => {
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

  test('renders offline notice when no network is available', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      has_network: 0,
    };

    act(() => {
      root.render(<NtosNewscast />);
    });

    expect(container.textContent).toContain('NO NETWORK FOUND');
  });

  test('renders channel list and triggers view_channel and toggle_notifs', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      PC_stationdate: '2560-01-01',
      PC_stationtime: '12:34',
      has_network: 1,
      notifs_enabled: 1,
      prog_state: 1,
      channels: [
        {
          ref: '0x1',
          id: 0,
          name: 'Announcements',
          author: 'SS13',
          admin: 1,
          censored: 0,
          story_count: 2,
        },
        {
          ref: '0x2',
          id: 1,
          name: 'Gossip Daily',
          author: 'Reporter',
          admin: 0,
          censored: 1,
          story_count: 1,
        },
      ],
    };

    act(() => {
      root.render(<NtosNewscast />);
    });

    expect(container.textContent).toContain('Connected Channels (2)');
    expect(container.textContent).toContain('Announcements');
    expect(container.textContent).toContain('2 stories');
    expect(container.textContent).toContain('Gossip Daily');
    expect(container.textContent).toContain('[D-NOTICE]');

    const buttons = Array.from(container.querySelectorAll('.Button'));
    const channelBtn = buttons.find((el) =>
      el.textContent?.includes('Announcements'),
    ) as HTMLElement;
    act(() => {
      channelBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('view_channel', { ref: '0x1' });

    const notifBtn = buttons.find((el) =>
      el.textContent?.includes('Notifications: On'),
    ) as HTMLElement;
    act(() => {
      notifBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('toggle_notifs');
  });

  test('renders active channel stories and handles return_to_home', () => {
    mockData = {
      PC_device_theme: 'ntos_darkmode',
      PC_programheaders: [],
      has_network: 1,
      notifs_enabled: 0,
      prog_state: 2,
      company_name: 'Nanotrasen',
      station_name: 'NSS Sierra',
      active_channel: {
        ref: '0x1',
        id: 0,
        name: 'Announcements',
        author: 'Command',
        admin: 1,
        censored: 0,
      },
      active_stories: [
        {
          story_ref: '0x10',
          author: 'Captain',
          body: 'Station inspection at 14:00.',
          timestamp: '12:00',
          message_type: 'Story',
          caption: 'Main Hallway',
          photo: 'AAAA',
        },
      ],
    };

    act(() => {
      root.render(<NtosNewscast />);
    });

    expect(container.textContent).toContain('Announcements');
    expect(container.textContent).toContain('Created by Command');
    expect(container.textContent).toContain('Story by Captain');
    expect(container.textContent).toContain('Station inspection at 14:00.');
    expect(container.textContent).toContain('Main Hallway');

    const img = container.querySelector('img[src^="data:image/png;base64,"]');
    expect(img).not.toBeNull();
    expect(img?.classList.contains('Newscaster__photo')).toBe(true);
    expect(img?.getAttribute('alt')).toBe('Main Hallway');

    const buttons = Array.from(container.querySelectorAll('.Button'));
    const returnBtn = buttons.find((el) =>
      el.textContent?.includes('Return'),
    ) as HTMLElement;
    act(() => {
      returnBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('return_to_home');
  });

  test('renders D-Notice lock message for censored active channel', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      has_network: 1,
      notifs_enabled: 1,
      prog_state: 2,
      company_name: 'Nanotrasen',
      station_name: 'NSS Sierra',
      active_channel: {
        ref: '0x2',
        id: 1,
        name: 'Gossip Daily',
        author: 'Reporter',
        admin: 0,
        censored: 1,
      },
      active_stories: [],
    };

    act(() => {
      root.render(<NtosNewscast />);
    });

    expect(container.textContent).toContain('CHANNEL LOCKED');
    expect(container.textContent).toContain('Nanotrasen D-Notice');
  });
});
