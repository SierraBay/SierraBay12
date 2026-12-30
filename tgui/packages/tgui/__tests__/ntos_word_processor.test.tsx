import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import {
  NtosWordProcessor,
  NtosWordProcessorData,
} from '../interfaces/NtosWordProcessor';

let mockData: NtosWordProcessorData;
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
  overrides: Partial<NtosWordProcessorData> = {},
): NtosWordProcessorData {
  return {
    PC_device_theme: 'ntos',
    PC_ntneticon: 'good',
    PC_stationtime: '12:00',
    has_hdd: true,
    has_printer: true,
    browsing: false,
    open_file: 'manifesto',
    is_edited: false,
    filename: 'manifesto',
    max_length: 4096,
    raw_data: '[b]Hello[/b] world',
    filedata: '<b>Hello</b> world',
    files: [],
    usbconnected: false,
    usbfiles: [],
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

describe('NtosWordProcessor', () => {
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

  it('renders document header, editor content, and sanitized preview', () => {
    mockData = baseData({
      filedata: '<b>Safe</b><script>alert(1)</script>',
    });
    act(() => root.render(<NtosWordProcessor />));

    expect(container.textContent).toContain('Document: manifesto');
    expect(container.textContent).toContain('Safe');
    expect(container.innerHTML).not.toContain('<script>');

    const textarea = container.querySelector('textarea');
    expect(textarea).toBeTruthy();
    expect(textarea?.value).toBe('[b]Hello[/b] world');
  });

  it('triggers Save, Save As, Print, Load, New, and Help actions', () => {
    mockData = baseData();
    act(() => root.render(<NtosWordProcessor />));

    clickButton(container, 'Save');
    expect(mockAct).toHaveBeenCalledWith('PRG_savefile', {
      content: '[b]Hello[/b] world',
    });

    clickButton(container, 'Save As');
    expect(mockAct).toHaveBeenCalledWith('PRG_saveasfile', {
      content: '[b]Hello[/b] world',
    });

    clickButton(container, 'Print');
    expect(mockAct).toHaveBeenCalledWith('PRG_printfile', {
      content: '[b]Hello[/b] world',
    });

    clickButton(container, 'Load');
    expect(mockAct).toHaveBeenCalledWith('PRG_loadmenu');

    clickButton(container, 'New');
    expect(mockAct).toHaveBeenCalledWith('PRG_newfile');

    clickButton(container, 'Formatting Help');
    expect(mockAct).toHaveBeenCalledWith('PRG_taghelp');
  });

  it('renders local and portable drive file browser and opens files', () => {
    mockData = baseData({
      browsing: true,
      files: [{ name: 'report', size: 2, read_only: false }],
      usbconnected: true,
      usbfiles: [{ name: 'usb_note', size: 1, read_only: true }],
    });
    act(() => root.render(<NtosWordProcessor />));

    expect(container.textContent).toContain('Local Drive Documents (1)');
    expect(container.textContent).toContain('report.TXT');
    expect(container.textContent).toContain('Portable Drive Documents (1)');
    expect(container.textContent).toContain('usb_note.TXT');

    const openButtons = Array.from(container.querySelectorAll('.Button')).filter(
      (el) => el.textContent?.trim() === 'Open',
    );
    expect(openButtons.length).toBe(2);

    act(() => {
      openButtons[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(mockAct).toHaveBeenCalledWith('PRG_openfile', { name: 'report' });

    act(() => {
      openButtons[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(mockAct).toHaveBeenCalledWith('PRG_openfile', {
      name: 'usb_note',
      usb: 1,
    });
  });

  it('renders error notice and triggers PRG_backtomenu', () => {
    mockData = baseData({
      error: 'I/O error: Unable to save file.',
    });
    act(() => root.render(<NtosWordProcessor />));

    expect(container.textContent).toContain('An error has occurred');
    expect(container.textContent).toContain('I/O error: Unable to save file.');

    clickButton(container, 'Back to Editor');
    expect(mockAct).toHaveBeenCalledWith('PRG_backtomenu');
  });
});
