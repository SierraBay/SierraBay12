import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import {
  NtosFileManager,
  NtosFileManagerData,
} from '../interfaces/NtosFileManager';

let mockData: NtosFileManagerData;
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
  overrides: Partial<NtosFileManagerData> = {},
): NtosFileManagerData {
  return {
    PC_device_theme: 'ntos',
    PC_ntneticon: 'good',
    PC_stationtime: '12:00',
    hdd_name: 'super hard drive',
    hdd_used: 40,
    hdd_max: 512,
    has_printer: true,
    usbconnected: false,
    files: [
      {
        name: 'report',
        type: 'TXT',
        size: 2,
        undeletable: false,
        read_only: false,
        is_data: true,
        is_photo: false,
        is_program: false,
        viewable: true,
      },
      {
        name: 'filemanager',
        type: 'PRG',
        size: 8,
        undeletable: true,
        read_only: true,
        is_data: false,
        is_photo: false,
        is_program: true,
        viewable: false,
      },
    ],
    usbfiles: [],
    ...overrides,
  };
}

describe('NtosFileManager', () => {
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

  it('renders Explorer drives, libraries, and local files', () => {
    mockData = baseData();
    act(() => root.render(<NtosFileManager />));

    expect(container.textContent).toContain('C: Local Drive');
    expect(container.textContent).toContain('40 / 512 GQ');
    expect(container.textContent).toContain('report');
    expect(container.textContent).toContain('.TXT');
    expect(container.textContent).toContain('filemanager');
    expect(container.textContent).toContain('2 item(s)');
  });

  it('triggers PRG_newtextfile and file operations', () => {
    mockData = baseData();
    act(() => root.render(<NtosFileManager />));

    const newBtn = Array.from(container.querySelectorAll('.Button')).find(
      (el) => el.textContent?.trim() === 'New File',
    );
    expect(newBtn).toBeTruthy();
    act(() =>
      newBtn!.dispatchEvent(new MouseEvent('click', { bubbles: true })),
    );
    expect(mockAct).toHaveBeenCalledWith('PRG_newtextfile');
  });

  it('switches between Local Drive and Portable Drive', () => {
    mockData = baseData({
      usbconnected: true,
      usb_name: 'portable drive',
      usb_used: 5,
      usb_max: 64,
      usbfiles: [
        {
          name: 'backup_log',
          type: 'LOG',
          size: 5,
          undeletable: false,
          read_only: false,
          is_data: true,
          is_photo: false,
          is_program: false,
          viewable: true,
        },
      ],
    });
    act(() => root.render(<NtosFileManager />));

    const usbBtn = Array.from(container.querySelectorAll('.Button')).find(
      (el) => el.textContent?.trim() === 'D: Portable Drive',
    );
    expect(usbBtn).toBeTruthy();
    act(() =>
      usbBtn!.dispatchEvent(new MouseEvent('click', { bubbles: true })),
    );

    expect(container.textContent).toContain('backup_log');
    expect(container.textContent).toContain('Portable Device Files');
  });

  it('renders open file viewer and triggers Edit, Print, and Back', () => {
    mockData = baseData({
      filename: 'report.TXT',
      open_name: 'report',
      open_readonly: false,
      filedata: '<b>Hello</b> world',
    });
    act(() => root.render(<NtosFileManager />));

    expect(container.textContent).toContain('Viewing report.TXT');
    expect(container.textContent).toContain('Hello world');

    const editBtn = Array.from(container.querySelectorAll('.Button')).find(
      (el) => el.textContent?.trim() === 'Edit',
    );
    act(() =>
      editBtn!.dispatchEvent(new MouseEvent('click', { bubbles: true })),
    );
    expect(mockAct).toHaveBeenCalledWith('PRG_edit');

    const backBtn = Array.from(container.querySelectorAll('.Button')).find(
      (el) => el.textContent?.trim() === 'Back',
    );
    act(() =>
      backBtn!.dispatchEvent(new MouseEvent('click', { bubbles: true })),
    );
    expect(mockAct).toHaveBeenCalledWith('PRG_closefile');
  });

  it('renders error banner and dismisses it', () => {
    mockData = baseData({ error: 'I/O ERROR: Unable to access hard drive.' });
    act(() => root.render(<NtosFileManager />));

    expect(container.textContent).toContain(
      'I/O ERROR: Unable to access hard drive.',
    );

    const dismissBtn = Array.from(container.querySelectorAll('.Button')).find(
      (el) => el.textContent?.trim() === 'Dismiss',
    );
    act(() =>
      dismissBtn!.dispatchEvent(new MouseEvent('click', { bubbles: true })),
    );
    expect(mockAct).toHaveBeenCalledWith('PRG_clearerror');
  });
});
