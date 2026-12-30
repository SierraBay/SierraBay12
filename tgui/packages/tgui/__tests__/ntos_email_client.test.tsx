import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import {
  NtosEmailClient,
  NtosEmailClientData,
} from '../interfaces/NtosEmailClient';

const mockAct = jest.fn();
let mockData: NtosEmailClientData;

jest.mock('../backend', () => ({
  useBackend: () => ({ data: mockData, act: mockAct }),
}));

jest.mock('../layouts/Window', () => {
  const Window = (props) => (
    <div data-theme={props.theme}>{props.children}</div>
  );
  Window.Content = (props) => <div>{props.children}</div>;
  return { Window };
});

describe('NtosEmailClient', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    mockAct.mockClear();
    mockData = {
      PC_hasheader: false,
      PC_device_theme: 'ntos_terminal',
      online: 1,
      can_use_disk: 1,
      folders: ['Inbox', 'Sent', 'Spam', 'Deleted'],
    };
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  function render() {
    act(() => root.render(<NtosEmailClient />));
  }

  function button(label: string) {
    return Array.from(container.querySelectorAll<HTMLElement>('.Button')).find(
      (element) => element.textContent?.trim() === label,
    );
  }

  function click(label: string) {
    const element = button(label);
    expect(element).toBeDefined();
    act(() => element!.click());
  }

  test('shows login status and invokes the separate manual and ID actions', () => {
    mockData.login_name = 'crew@example.net';
    mockData.has_password = 1;
    mockData.can_use_id = 1;
    render();

    expect(
      container.querySelector('[data-theme="ntos_terminal"]'),
    ).not.toBeNull();
    expect(container.textContent).toContain('Password Set');
    click('Log In');
    click('Log In with ID');
    expect(mockAct).toHaveBeenNthCalledWith(1, 'login');
    expect(mockAct).toHaveBeenNthCalledWith(2, 'login_id');

    mockData.online = 0;
    render();
    expect(container.textContent).toContain('NTNet connection unavailable');
    expect(button('Log In')).toBeUndefined();
  });

  test('opens, replies to and forwards a message using its file ID', () => {
    mockData.account = 'crew@example.net';
    mockData.view = {
      page: 'folder',
      folder: 'Sent',
      messages: [
        {
          id: 42,
          title: 'Supply update',
          address: 'cargo@example.net',
          time: '12:00',
        },
      ],
    };
    render();

    expect(container.textContent).toContain('To cargo@example.net');
    click('Supply update');
    click('Reply');
    click('Forward');
    click('Spam');
    expect(mockAct).toHaveBeenNthCalledWith(1, 'view', { id: 42 });
    expect(mockAct).toHaveBeenNthCalledWith(2, 'reply', { id: 42 });
    expect(mockAct).toHaveBeenNthCalledWith(3, 'forward', { id: 42 });
    expect(mockAct).toHaveBeenNthCalledWith(4, 'set_folder', {
      folder: 'Spam',
    });
  });

  test('sanitizes formatted mail and limits attachment actions to NTOS devices', () => {
    mockData.account = 'crew@example.net';
    mockData.view = {
      page: 'message',
      folder: 'Inbox',
      message: {
        id: 7,
        title: 'Manifest',
        address: 'cargo@example.net',
        time: '12:00',
        body: '<b>Manifest</b><br><a href="https://example.net">Link</a><img src="x" onerror="alert(1)">',
        attachment: { name: 'manifest.TXT', size: 4 },
      },
    };
    render();

    expect(container.querySelector('b')?.textContent).toBe('Manifest');
    expect(container.querySelector('br')).not.toBeNull();
    expect(container.querySelector('a, img, [onerror]')).toBeNull();
    expect(container.textContent).toContain('manifest.TXT (4 GQ)');
    click('Save to Disk');
    click('Save Attachment');
    expect(mockAct).toHaveBeenNthCalledWith(1, 'save', { id: 7 });
    expect(mockAct).toHaveBeenNthCalledWith(2, 'download_attachment', {
      id: 7,
    });

    mockData.can_use_disk = 0;
    render();
    expect(button('Save to Disk')).toBeUndefined();
    expect(button('Save Attachment')).toBeUndefined();
  });

  test('selects a contact and cancels an attachment download', () => {
    mockData.account = 'crew@example.net';
    mockData.view = {
      page: 'addressbook',
      accounts: [
        { name: 'Jane Doe', job: 'Engineer', login: 'jane@example.net' },
      ],
    };
    render();

    click('Jane Doe · Engineer · jane@example.net');
    expect(mockAct).toHaveBeenCalledWith('select_recipient', {
      login: 'jane@example.net',
    });

    mockData.view = {
      page: 'download',
      file: { name: 'manifest.TXT', size: 4 },
      progress: 2,
      speed: 1,
    };
    render();
    expect(container.textContent).toContain('2 / 4 GQ');
    expect(button('New Message')).toBeUndefined();
    click('Cancel Download');
    expect(mockAct).toHaveBeenCalledWith('cancel_download');
  });
});
