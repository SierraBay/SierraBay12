import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import { NtosCardMod, NtosCardModData } from '../interfaces/NtosCardMod';

const mockAct = jest.fn();
let mockData: NtosCardModData;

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

describe('NtosCardMod', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    mockAct.mockClear();
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    mockData = {
      PC_hasheader: false,
      PC_device_theme: 'ntos',
      station_name: 'NSS Sierra',
      have_id_slot: true,
      have_printer: true,
      authenticated: true,
      authorized: true,
      mmode: 1,
      has_id: true,
      has_ranks: true,
      id_name: "Jane Doe's ID Card (Engineer)",
      id_owner: 'Jane Doe',
      id_rank: 'Engineer',
      id_account_number: 123456,
      id_email_login: 'j.doe@freemail.net',
      id_email_password: '****',
      id_military_branch: 'Unset',
      id_military_rank: 'Unset',
      id_accesses: ['ACCESS_ENGINE'],
      grantable_accesses: ['ACCESS_ENGINE', 'ACCESS_MAINT'],
      job_departments: [
        {
          id: 'engineering',
          name: 'Engineering',
          color: 'orange',
          jobs: ['Engineer', 'Chief Engineer'],
        },
      ],
      military_branches: ['Unset', 'Fleet'],
      military_ranks: [],
      access_regions: [
        {
          name: 'Engineering',
          regid: 4,
          accesses: [
            { desc: 'Engineering', ref: 'ACCESS_ENGINE' },
            { desc: 'Maintenance', ref: 'ACCESS_MAINT' },
            { desc: 'Bridge', ref: 'ACCESS_BRIDGE' },
          ],
        },
      ],
      assignments: true,
    };
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  function render() {
    act(() => root.render(<NtosCardMod />));
  }

  function clickButton(label: string) {
    const button = Array.from(
      container.querySelectorAll<HTMLElement>('.Button'),
    ).find((el) => el.textContent?.trim() === label);
    expect(button).toBeDefined();
    act(() => button!.click());
  }

  test('renders card details, jobs, and grantable accesses', () => {
    render();
    expect(container.textContent).toContain("Jane Doe's ID Card (Engineer)");
    expect(container.textContent).toContain('Chief Engineer');

    clickButton('Chief Engineer');
    expect(mockAct).toHaveBeenCalledWith('assign', {
      assign_target: 'Chief Engineer',
    });

    clickButton('Maintenance');
    expect(mockAct).toHaveBeenCalledWith('access', {
      access_target: 'ACCESS_MAINT',
    });

    const bridgeBtn = Array.from(
      container.querySelectorAll<HTMLElement>('.Button'),
    ).find((el) => el.textContent?.trim() === 'Bridge');
    expect(bridgeBtn?.className).toContain('Button--disabled');
  });

  test('switches to crew manifest mode and hides card editor', () => {
    mockData.mmode = 0;
    mockData.manifest_departments = [
      {
        id: 'engineering',
        name: 'Engineering',
        entries: [{ name: 'Jane Doe', rank: 'Engineer', status: 'Active' }],
      },
    ];
    render();

    expect(container.textContent).toContain('Jane Doe');
    expect(container.textContent).toContain('Print Manifest');
    clickButton('Print Manifest');
    expect(mockAct).toHaveBeenCalledWith('print');
  });

  test('handles BYOND null empty-list serialization safely', () => {
    mockData.id_accesses = null as any;
    mockData.grantable_accesses = null as any;
    mockData.military_ranks = null as any;
    mockData.job_departments = [
      { id: 'eng', name: 'Engineering', color: 'orange', jobs: null as any },
    ];
    render();
    expect(container.textContent).toContain('Card Details');
  });
});
