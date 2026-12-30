import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import { SecMate } from '../interfaces/SecMate';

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

describe('SecMate', () => {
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

  test('renders overview and hides Force Auth tab when unauthorized', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      active_tab: 'overview',
      has_printer: 1,
      permissions: {
        operator_name: 'Officer Test',
        operator_job: 'Security Guard',
        has_id: 1,
        can_edit_security: 1,
        can_view_cases: 1,
        can_view_personnel: 1,
        can_authorize_warrant: 1,
        can_grant_warrant_access: 0,
        can_sync_criminal_status: 0,
        can_manage_force_auth: 0,
        force_auth_device_ok: 1,
      },
      cases: [
        {
          uid: 1,
          case_code: 'CASE-001',
          title: 'Vault Trespass',
          status: 'Open',
          lead_officer: 'Officer Test',
          created_at: '01.01 12:00',
          participant_count: 1,
          warrant_count: 1,
          punishment_count: 0,
          version: 1,
        },
      ],
      warrants: [
        {
          uid: 10,
          namewarrant: 'John Doe',
          jobwarrant: 'Assistant',
          charges_short: 'Trespassing',
          arrestsearch: 'arrest',
          auth: 'Unauthorized',
          idauth: 'Unauthorized',
          archived: 0,
          linked_case_uid: 1,
          version: 1,
        },
      ],
      punishments: [],
      activity_log: [],
      active_brig_timers: [],
    };

    act(() => {
      root.render(<SecMate />);
    });

    expect(container.textContent).toContain('Quick Actions');
    expect(container.textContent).toContain('CASE-001');
    expect(container.textContent).toContain('John Doe');
    expect(container.textContent).not.toContain('Force Auth');
  });

  test('renders Force Auth tab and triggers weapon authorization', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      active_tab: 'force_auth',
      has_printer: 1,
      permissions: {
        operator_name: 'Warden Test',
        operator_job: 'Warden',
        has_id: 1,
        can_edit_security: 1,
        can_view_cases: 1,
        can_view_personnel: 1,
        can_authorize_warrant: 1,
        can_grant_warrant_access: 0,
        can_sync_criminal_status: 1,
        can_manage_force_auth: 1,
        force_auth_device_ok: 1,
      },
      force_auth: {
        registered_guns: [
          {
            name: 'secure energy gun',
            ref: '0x1234',
            owner: 'Officer Test',
            area: 'Brig',
            out_of_range: 0,
            modes: [
              {
                index: 1,
                mode_name: 'stun',
                authorized: 1,
                always_authorized: 1,
              },
              {
                index: 2,
                mode_name: 'lethal',
                authorized: 0,
                always_authorized: 0,
              },
            ],
          },
        ],
        unregistered_guns: [],
      },
      force_auth_log: [],
    };

    act(() => {
      root.render(<SecMate />);
    });

    expect(container.textContent).toContain('Force Auth');
    expect(container.textContent).toContain('secure energy gun');
    expect(container.textContent).toContain('lethal: Locked');

    const buttons = Array.from(container.querySelectorAll('.Button'));
    const lethalBtn = buttons.find((el) =>
      el.textContent?.includes('lethal: Locked'),
    ) as HTMLElement;
    expect(lethalBtn).toBeTruthy();

    act(() => {
      lethalBtn.click();
    });

    expect(mockAct).toHaveBeenCalledWith('authorize_weapon', {
      gun: '0x1234',
      mode: 2,
      authorize: 1,
    });
  });

  test('renders warrant details and allows printing', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      active_tab: 'warrants',
      has_printer: 1,
      permissions: {
        operator_name: 'No ID',
        operator_job: '',
        has_id: 0,
        can_edit_security: 0,
        can_view_cases: 0,
        can_view_personnel: 0,
        can_authorize_warrant: 0,
        can_grant_warrant_access: 0,
        can_sync_criminal_status: 0,
        can_manage_force_auth: 0,
        force_auth_device_ok: 0,
      },
      warrants: [],
      selected_warrant: {
        uid: 5,
        namewarrant: 'Jane Suspect',
        jobwarrant: 'Cargo Technician',
        charges: 'Contraband possession',
        arrestsearch: 'arrest',
        auth: 'HoS Test - Head of Security',
        idauth: 'Unauthorized',
        access_names: [],
        archived: 0,
        linked_case_uid: 0,
        version: 1,
      },
    };

    act(() => {
      root.render(<SecMate />);
    });

    expect(container.textContent).toContain('Jane Suspect');
    expect(container.textContent).toContain('Contraband possession');
    expect(container.textContent).toContain('Document Preview');
  });

  test('opens linked warrant and punishment forms from Case details without crashing', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      active_tab: 'cases',
      has_printer: 1,
      case_statuses: ['Open', 'Closed'],
      case_roles: ['Suspect'],
      material_types: ['Statement'],
      punishment_types: ['Warning', 'Fine'],
      punishment_statuses: ['Active', 'Served'],
      security_statuses: ['None', '*Arrest*'],
      permissions: {
        operator_name: 'Officer Test',
        operator_job: 'Security Guard',
        has_id: 1,
        can_edit_security: 1,
        can_view_cases: 1,
        can_view_personnel: 1,
        can_authorize_warrant: 1,
        can_grant_warrant_access: 0,
        can_sync_criminal_status: 0,
        can_manage_force_auth: 0,
        force_auth_device_ok: 1,
      },
      cases: [
        {
          uid: 1,
          case_code: 'CASE-001',
          title: 'Vault Trespass',
          status: 'Open',
          lead_officer: 'Officer Test',
          created_at: '01.01 12:00',
          participant_count: 0,
          warrant_count: 0,
          punishment_count: 0,
          version: 1,
        },
      ],
      selected_case: {
        uid: 1,
        case_code: 'CASE-001',
        title: 'Vault Trespass',
        created_at: '01.01 12:00',
        author_name: 'Officer Test',
        lead_officer: 'Officer Test',
        status: 'Open',
        summary: 'Test summary',
        alleged_violations: 'Trespass',
        notes: '',
        version: 1,
        participants: [],
        materials: [],
        linked_warrants: [],
        linked_punishments: [],
        activity_log: [],
      },
      crew_list: [],
      warrants: [],
      punishments: [],
    };

    act(() => {
      root.render(<SecMate />);
    });

    const newWarrantBtn = Array.from(
      container.querySelectorAll('.Button'),
    ).find((el) => el.textContent?.includes('New Warrant')) as HTMLElement;
    expect(newWarrantBtn).toBeTruthy();

    act(() => {
      newWarrantBtn.click();
    });

    expect(mockAct).toHaveBeenCalledWith('set_tab', { tab: 'warrants' });

    mockData = { ...mockData, active_tab: 'warrants' };
    act(() => {
      root.render(<SecMate />);
    });

    expect(container.textContent).toContain('New Warrant');
    expect(container.textContent).toContain('Save Warrant');
  });

  test('renders sanitized HTML with styles and strips scripts in Personnel dossier', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      active_tab: 'personnel',
      has_printer: 1,
      security_statuses: ['None', 'Arrest'],
      permissions: {
        operator_name: 'Officer Test',
        operator_job: 'Security Guard',
        has_id: 1,
        can_edit_security: 1,
        can_view_cases: 1,
        can_view_personnel: 1,
        can_authorize_warrant: 1,
        can_grant_warrant_access: 0,
        can_sync_criminal_status: 1,
        can_manage_force_auth: 0,
        force_auth_device_ok: 1,
      },
      selected_person: {
        uid: 42,
        name: 'Michael Farnest',
        job: 'Assistant',
        criminal_status: 'None',
        sec_record:
          '<center><img src="bluentlogo.png"></center><b>Threat:</b> <span style="color: green">Low</span><script>alert(1)</script>',
        photo_front: null,
        cases: [],
        warrants: [],
        punishments: [],
        active_timers: [],
      },
    };

    act(() => {
      root.render(<SecMate />);
    });

    const content = container.querySelector('.PencodeContent');
    expect(content).toBeTruthy();
    expect(content?.querySelector('b')?.textContent).toBe('Threat:');
    expect(
      (content?.querySelector('span') as HTMLElement | null)?.style.color,
    ).toBe('green');
    expect(content?.querySelector('img')?.getAttribute('src')).toBe(
      'bluentlogo.png',
    );
    expect(content?.querySelector('script')).toBeNull();
  });

  test('requires confirmation before deleting case materials and cases', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      active_tab: 'cases',
      has_printer: 1,
      case_statuses: ['Open', 'Closed'],
      case_roles: ['Suspect'],
      material_types: ['Physical Evidence'],
      permissions: {
        operator_name: 'Officer Test',
        operator_job: 'Security Guard',
        has_id: 1,
        can_edit_security: 1,
        can_view_cases: 1,
        can_view_personnel: 1,
        can_authorize_warrant: 1,
        can_grant_warrant_access: 0,
        can_sync_criminal_status: 0,
        can_manage_force_auth: 0,
        force_auth_device_ok: 1,
      },
      cases: [],
      selected_case: {
        uid: 7,
        case_code: 'CASE-007',
        title: 'Armory Break-In',
        created_at: '2026-12-19 16:50',
        author_name: 'John Williams',
        lead_officer: 'Officer Test',
        status: 'Open',
        summary: 'Test summary',
        alleged_violations: 'Breaking and Entering',
        notes: '',
        version: 2,
        participants: [],
        materials: [
          {
            uid: 99,
            material_type: 'Physical Evidence',
            title: 'Katana',
            content: 'Steel blade.',
            author_name: 'John Williams - Head of Personnel',
            created_at: '2314-12-19 17:00',
          },
        ],
        linked_warrants: [],
        linked_punishments: [],
        activity_log: [],
      },
      crew_list: [],
      warrants: [],
      punishments: [],
    };

    act(() => {
      root.render(<SecMate />);
    });

    const deleteMatBtn = container.querySelector(
      '[title="Delete material"], .Button.Button--color--bad',
    ) as HTMLElement | null;
    const allBadBtns = Array.from(
      container.querySelectorAll<HTMLElement>('.Button.Button--color--bad'),
    );
    const caseDeleteBtn = allBadBtns.find((el) =>
      el.textContent?.includes('Delete Case'),
    )!;
    const matDeleteBtn = allBadBtns.find((el) => el !== caseDeleteBtn)!;
    expect(deleteMatBtn).toBeTruthy();
    expect(caseDeleteBtn).toBeTruthy();
    expect(matDeleteBtn).toBeTruthy();

    act(() => matDeleteBtn.click());
    expect(mockAct).not.toHaveBeenCalled();
    act(() => matDeleteBtn.click());
    expect(mockAct).toHaveBeenCalledWith('remove_case_material', {
      case_uid: 7,
      material_uid: 99,
    });

    mockAct.mockClear();
    act(() => caseDeleteBtn.click());
    expect(mockAct).not.toHaveBeenCalled();
    act(() => caseDeleteBtn.click());
    expect(mockAct).toHaveBeenCalledWith('delete_case', { uid: 7 });
  });
});
