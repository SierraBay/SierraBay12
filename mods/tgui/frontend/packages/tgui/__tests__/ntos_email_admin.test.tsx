import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import {
  NtosEmailAdmin,
  NtosEmailAdminData,
} from '../interfaces/NtosEmailAdmin';

const mockAct = jest.fn();
let mockData: NtosEmailAdminData;

jest.mock('../backend', () => ({
  useBackend: () => ({ data: mockData, act: mockAct }),
}));

jest.mock('../layouts/Window', () => {
  const Window = (props: any) => (
    <div data-theme={props.theme}>{props.children}</div>
  );
  Window.Content = (props: any) => <div>{props.children}</div>;
  return { Window };
});

describe('NtosEmailAdmin', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    mockAct.mockClear();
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
    act(() => root.render(<NtosEmailAdmin />));
  }

  function clickButton(label: string) {
    const button = Array.from(
      container.querySelectorAll<HTMLElement>('.Button'),
    ).find((el) => el.textContent?.trim() === label);
    expect(button).toBeDefined();
    act(() => button!.click());
  }

  test('lists accounts and navigates to account and sanitized message view', () => {
    mockData = {
      PC_hasheader: false,
      authorized: true,
      view: 'accounts',
      domains: ['freemail.net'],
      accounts: [{ login: 'captain@freemail.net', uid: 11, suspended: false }],
    };
    render();
    clickButton('Manage');
    expect(mockAct).toHaveBeenCalledWith('viewaccount', { uid: 11 });

    mockData.view = 'account';
    mockData.current_account = 'captain@freemail.net';
    mockData.cur_uid = 11;
    mockData.messages = [
      {
        uid: 77,
        title: 'Report',
        source: 'hop@freemail.net',
        recipient: 'captain@freemail.net',
        timestamp: '12:00',
      },
    ];
    render();
    clickButton('Suspend');
    expect(mockAct).toHaveBeenCalledWith('ban', { uid: 11 });

    mockData.view = 'message';
    mockData.msg_title = 'Report';
    mockData.msg_body = '<script>alert(1)</script><b>All clear</b>';
    render();
    expect(container.textContent).toContain('All clear');
    expect(container.querySelector('script')).toBeNull();
  });
});
