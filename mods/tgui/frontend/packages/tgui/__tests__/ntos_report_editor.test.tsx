import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import {
  NtosReportEditor,
  NtosReportEditorData,
} from '../interfaces/NtosReportEditor';

let mockData: NtosReportEditorData;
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
  overrides: Partial<NtosReportEditorData> = {},
): NtosReportEditorData {
  return {
    PC_device_theme: 'ntos',
    PC_ntneticon: 'good',
    PC_stationtime: '12:00',
    PC_programheaders: [],
    prog_state: 1,
    view_only: false,
    has_printer: true,
    has_hdd: true,
    report_data: null,
    reports: [],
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

describe('NtosReportEditor', () => {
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

  it('renders empty state and triggers load and download without warning', () => {
    mockData = baseData();
    act(() => root.render(<NtosReportEditor />));

    expect(container.textContent).toContain('No report is currently open');

    clickButton(container, 'Load Report');
    expect(mockAct).toHaveBeenCalledWith('load', { warning: 0 });

    clickButton(container, 'New Report');
    expect(mockAct).toHaveBeenCalledWith('download', { warning: 0 });
  });

  it('renders editable report fields, sanitizes HTML, and triggers actions', () => {
    mockData = baseData({
      report_data: {
        name: 'Form AB1: Incident Report',
        uid: 42,
        creator: 'Jane Doe',
        file_time: '12:34',
        access: 1,
        access_edit: 1,
        fields: [
          {
            ID: 1,
            name: '<h3>Section One</h3>',
            value: null,
            ignore_value: 1,
          },
          {
            ID: 2,
            name: 'Author',
            value: '<b>Jane Doe</b><script>alert(1)</script>',
            access: 1,
            access_edit: 1,
            can_edit: 1,
            needs_big_box: 0,
            ignore_value: 0,
          },
          {
            ID: 3,
            name: 'Classified Note',
            value: 'Secret',
            access: 0,
            access_edit: 0,
            can_edit: 1,
            needs_big_box: 0,
            ignore_value: 0,
          },
          {
            ID: 4,
            name: 'Summary',
            value: 'Detailed <i>incident</i> log',
            access: 1,
            access_edit: 1,
            can_edit: 1,
            needs_big_box: 1,
            ignore_value: 0,
          },
        ],
      },
    });

    act(() => root.render(<NtosReportEditor />));

    expect(container.textContent).toContain('Form AB1: Incident Report');
    expect(container.textContent).toContain('EDITING');
    expect(container.textContent).toContain('Section One');
    expect(container.textContent).toContain('Jane Doe');
    expect(container.textContent).toContain('Access Denied.');
    expect(container.textContent).toContain('Detailed incident log');
    expect(container.innerHTML).not.toContain('<script>');

    clickButton(container, 'Edit');
    expect(mockAct).toHaveBeenCalledWith('edit', { ID: 4 });

    clickButton(container, 'Save Report');
    expect(mockAct).toHaveBeenCalledWith('save', { save_as: 0 });

    clickButton(container, 'Save Copy');
    expect(mockAct).toHaveBeenCalledWith('save', { save_as: 1 });

    clickButton(container, 'Print Copy');
    expect(mockAct).toHaveBeenCalledWith('print', { print_mode: 0 });

    clickButton(container, 'Print With Fields');
    expect(mockAct).toHaveBeenCalledWith('print', { print_mode: 1 });

    clickButton(container, 'Export to Text');
    expect(mockAct).toHaveBeenCalledWith('export');

    clickButton(container, 'Submit Report');
    expect(mockAct).toHaveBeenCalledWith('submit');

    clickButton(container, 'Discard Changes');
    expect(mockAct).toHaveBeenCalledWith('discard', { warning: 1 });
  });

  it('renders view-only mode without edit buttons and closes without warning', () => {
    mockData = baseData({
      view_only: true,
      report_data: {
        name: 'Form AB1: Incident Report',
        uid: 42,
        access: 1,
        access_edit: 1,
        fields: [
          {
            ID: 2,
            name: 'Author',
            value: 'Jane Doe',
            access: 1,
            access_edit: 1,
            can_edit: 1,
            needs_big_box: 0,
            ignore_value: 0,
          },
        ],
      },
    });

    act(() => root.render(<NtosReportEditor />));

    expect(container.textContent).toContain('VIEW ONLY');
    expect(container.textContent).not.toContain('Submit Report');

    clickButton(container, 'Close Report');
    expect(mockAct).toHaveBeenCalledWith('discard');
  });

  it('renders downloadable reports list and triggers download and back actions', () => {
    mockData = baseData({
      prog_state: 2,
      reports: [
        { name: 'Form AB1: Incident Report', uid: 10 },
        { name: 'Form SEC2: Arrest Warrant', uid: 20 },
      ],
    });

    act(() => root.render(<NtosReportEditor />));

    expect(container.textContent).toContain('Available Forms (2)');
    expect(container.textContent).toContain('Form AB1: Incident Report');
    expect(container.textContent).toContain('Form SEC2: Arrest Warrant');

    const downloadButtons = Array.from(
      container.querySelectorAll('.Button'),
    ).filter((el) => el.textContent?.trim() === 'Download');
    expect(downloadButtons.length).toBe(2);

    act(() => {
      downloadButtons[1].dispatchEvent(
        new MouseEvent('click', { bubbles: true }),
      );
    });
    expect(mockAct).toHaveBeenCalledWith('get_report', { report: 20 });

    clickButton(container, 'Back');
    expect(mockAct).toHaveBeenCalledWith('home');
  });
});
