import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import {
  NtosDeckManagement,
  NtosDeckManagementData,
} from '../interfaces/NtosDeckManagement';

let mockData: NtosDeckManagementData;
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
  const Window = (props: { theme?: string; children?: React.ReactNode }) => (
    <div data-theme={props.theme}>{props.children}</div>
  );
  Window.Content = (props: { children?: React.ReactNode }) => (
    <div>{props.children}</div>
  );
  return { Window };
});

function baseData(
  overrides: Partial<NtosDeckManagementData> = {},
): NtosDeckManagementData {
  return {
    PC_device_theme: 'ntos',
    PC_ntneticon: 'good',
    PC_stationtime: '12:00',
    PC_programheaders: [],
    prog_state: 1,
    default_access: true,
    shuttles: [],
    shuttle_access: false,
    shuttle_name: null,
    mission_data: null,
    queued_data: [],
    flight_plan: null,
    crew: null,
    other_reports: [],
    report_data: null,
    view_only: false,
    ...overrides,
  };
}

function clickButton(container: HTMLElement, label: string) {
  const btn = Array.from(container.querySelectorAll('.Button')).find(
    (el) => el.textContent?.trim() === label,
  );
  expect(btn).toBeTruthy();
  act(() => {
    btn!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
}

describe('NtosDeckManagement', () => {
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

  it('denies access when default_access is false', () => {
    mockData = baseData({ default_access: false });
    act(() => root.render(<NtosDeckManagement />));

    expect(container.textContent).toContain('You do not have program access.');
  });

  it('renders shuttle home list and triggers shuttle actions', () => {
    mockData = baseData({
      prog_state: 1,
      shuttles: [
        {
          name: 'Charon',
          access: true,
          mission: true,
          mission_name: 'Supply Run',
          mission_ID: 7,
          flight_plan: true,
          status: 'Mission Preparing.',
          departure: '12:30 (PLANNED)',
        },
      ],
    });

    act(() => root.render(<NtosDeckManagement />));

    expect(container.textContent).toContain('Charon');
    expect(container.textContent).toContain('Supply Run');
    expect(container.textContent).toContain('Mission Preparing.');
    expect(container.textContent).toContain('12:30 (PLANNED)');

    clickButton(container, 'Create Mission');
    expect(mockAct).toHaveBeenCalledWith('new_mission', { shuttle: 'Charon' });

    clickButton(container, 'View Mission Details');
    expect(mockAct).toHaveBeenCalledWith('details', {
      shuttle: 'Charon',
      mission: 7,
    });

    clickButton(container, 'View All Missions');
    expect(mockAct).toHaveBeenCalledWith('history', { shuttle: 'Charon' });

    clickButton(container, 'Edit Flight Plan');
    expect(mockAct).toHaveBeenCalledWith('report', {
      flight_plan: 1,
      shuttle: 'Charon',
      mission: 7,
    });
  });

  it('renders mission history and queued missions with reorder actions', () => {
    mockData = baseData({
      prog_state: 2,
      shuttle_name: 'Charon',
      shuttle_access: true,
      mission_data: [
        {
          ID: 1,
          name: 'Recon Alpha',
          status: 'Mission Complete.',
          departure: '10:00',
          return_time: '11:00',
          is_current: false,
        },
      ],
      queued_data: [
        {
          ID: 2,
          name: 'Cargo Beta',
          status: 'Mission Scheduled.',
          departure: 'N/A',
          return_time: 'N/A',
          queued: true,
        },
      ],
    });

    act(() => root.render(<NtosDeckManagement />));

    expect(container.textContent).toContain('Mission History (1)');
    expect(container.textContent).toContain('Recon Alpha');
    expect(container.textContent).toContain('Scheduled Missions (1)');
    expect(container.textContent).toContain('Cargo Beta');

    clickButton(container, 'Home');
    expect(mockAct).toHaveBeenCalledWith('home');

    clickButton(container, 'Create Mission');
    expect(mockAct).toHaveBeenCalledWith('new_mission', { shuttle: 'Charon' });

    clickButton(container, 'Details');
    expect(mockAct).toHaveBeenCalledWith('details', {
      shuttle: 'Charon',
      mission: 2,
    });
  });

  it('renders mission details, flight plan, crew actions, and other reports', () => {
    mockData = baseData({
      prog_state: 3,
      shuttle_name: 'Charon',
      shuttle_access: true,
      mission_data: {
        ID: 7,
        name: 'Supply Run',
        status: 'Mission Underway.',
        departure: '12:30',
        return_time: 'N/A',
        is_current: true,
        queued: false,
      },
      crew: 'Jane Doe, John Smith',
      flight_plan: {
        name: 'Form FP1: Flight Plan',
        uid: 100,
        creator: 'Jane Doe',
        fields: [
          {
            ID: 1,
            name: 'Destination',
            value: '<b>Outpost 4</b><script>alert(1)</script>',
            access: 1,
          },
        ],
      },
      other_reports: [
        {
          name: 'Form SR1: After-Action Report',
          index: 1,
          exists: true,
          access_edit: true,
        },
      ],
    });

    act(() => root.render(<NtosDeckManagement />));

    expect(container.textContent).toContain('Supply Run');
    expect(container.textContent).toContain('(ACTIVE MISSION)');
    expect(container.textContent).toContain('Submitted by Jane Doe.');
    expect(container.textContent).toContain('Outpost 4');
    expect(container.innerHTML).not.toContain('<script>');
    expect(container.textContent).toContain('Form SR1: After-Action Report');

    clickButton(container, 'Rename Mission');
    expect(mockAct).toHaveBeenCalledWith('modify', {
      modify: 'rename',
      shuttle: 'Charon',
      mission: 7,
    });

    clickButton(container, 'Summon Crew');
    expect(mockAct).toHaveBeenCalledWith('summon_crew', {
      shuttle: 'Charon',
      mission: 7,
    });

    clickButton(container, 'Email Crew');
    expect(mockAct).toHaveBeenCalledWith('email_crew', {
      shuttle: 'Charon',
      mission: 7,
    });

    clickButton(container, 'View Report');
    expect(mockAct).toHaveBeenCalledWith('report', {
      view: 1,
      index: 1,
      shuttle: 'Charon',
      mission: 7,
    });

    clickButton(container, 'Edit Report');
    expect(mockAct).toHaveBeenCalledWith('report', {
      index: 1,
      shuttle: 'Charon',
      mission: 7,
    });
  });

  it('renders report editor with unsaved-changes warning and sanitizes HTML', () => {
    mockData = baseData({
      prog_state: 4,
      shuttle_name: 'Charon',
      mission_data: {
        ID: 7,
        name: 'Supply Run',
        status: 'Mission Underway.',
      },
      view_only: false,
      report_data: {
        name: 'Form FP1: Flight Plan',
        uid: 100,
        access: 1,
        access_edit: 1,
        fields: [
          {
            ID: 1,
            name: 'Notes',
            value: '<i>All clear</i><script>alert(1)</script>',
            access: 1,
            access_edit: 1,
            can_edit: 1,
            needs_big_box: 1,
          },
          {
            ID: 2,
            name: 'Classified',
            value: 'Secret',
            access: 0,
            access_edit: 0,
            can_edit: 1,
            needs_big_box: 0,
          },
        ],
      },
    });

    act(() => root.render(<NtosDeckManagement />));

    expect(container.textContent).toContain('EDITING');
    expect(container.textContent).toContain('Form FP1: Flight Plan');
    expect(container.textContent).toContain('All clear');
    expect(container.textContent).toContain('Access Denied.');
    expect(container.innerHTML).not.toContain('<script>');

    clickButton(container, 'Home');
    expect(mockAct).toHaveBeenCalledWith('home', { warning: 1 });

    clickButton(container, 'All Missions');
    expect(mockAct).toHaveBeenCalledWith('history', {
      shuttle: 'Charon',
      warning: 1,
    });

    clickButton(container, 'Mission Details');
    expect(mockAct).toHaveBeenCalledWith('details', {
      shuttle: 'Charon',
      mission: 7,
      warning: 1,
    });

    clickButton(container, 'Edit');
    expect(mockAct).toHaveBeenCalledWith('edit', { ID: 1 });

    clickButton(container, 'Submit Report');
    expect(mockAct).toHaveBeenCalledWith('submit');

    clickButton(container, 'Discard Changes');
    expect(mockAct).toHaveBeenCalledWith('discard', { warning: 1 });
  });
});
