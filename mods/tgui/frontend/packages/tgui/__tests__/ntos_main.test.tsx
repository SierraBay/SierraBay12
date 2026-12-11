import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import { NtosMain } from '../interfaces/NtosMain';
import { NtosWindow } from '../layouts/NtosWindow';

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
  };
});

jest.mock('../layouts/Window', () => {
  const Window = (props) => (
    <div data-theme={props.theme}>{props.children}</div>
  );
  Window.Content = (props) => <div>{props.children}</div>;
  return { Window };
});

describe('NtosMain & NtosWindow', () => {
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

  test('renders program list and triggers launch, kill, new window, autorun, and header actions', () => {
    mockData = {
      PC_stationtime: '12:34',
      PC_stationdate: '2563-01-01',
      PC_ntneticon: 'sig_high.gif',
      PC_batteryicon: 'batt_80.gif',
      PC_batterypercent: '80 %',
      PC_showbatteryicon: 1,
      PC_apclinkicon: 'charging.gif',
      PC_hasheader: 1,
      PC_showshutdown: 1,
      PC_showexitprogram: 0,
      PC_hascamera: 1,
      in_camera_mode: 0,
      PC_device_theme: 'ntos',
      allow_multiple_windows: 1,
      has_hdd: 1,
      disk_used: 16,
      disk_size: 64,
      cpu_used: 1,
      cpu_max: 2,
      updating: 0,
      update_progress: 0,
      updates: 0,
      programs: [
        {
          name: 'compconfig',
          desc: 'Computer Configuration Tool',
          extended_desc: 'Configure hardware',
          icon: 'gear',
          autorun: 1,
          running: 1,
          extra_window: 1,
        },
        {
          name: 'filemanager',
          desc: 'File Browser',
          extended_desc: 'N/A',
          icon: 'folder-collapsed',
          autorun: 0,
          running: 0,
          extra_window: 0,
        },
      ],
    };

    act(() => root.render(<NtosMain />));

    expect(container.textContent).toContain('12:34');
    expect(container.textContent).toContain('80 %');
    expect(container.textContent).toContain('CPU 1/2 | HDD 16/64 GQ');
    expect(container.textContent).toContain('Computer Configuration Tool');
    expect(container.textContent).toContain('File Browser');

    const buttons = Array.from(
      container.querySelectorAll('.Button'),
    ) as HTMLElement[];

    const launchBtn = buttons.find((b) =>
      b.textContent?.includes('File Browser'),
    )!;
    launchBtn.click();
    expect(mockAct).toHaveBeenCalledWith('PC_runprogram', {
      name: 'filemanager',
    });

    const killButtons = buttons.filter((b) => b.querySelector('.fa-times'));
    expect(killButtons[0].className).not.toContain('Button--disabled');
    expect(killButtons[1].className).toContain('Button--disabled');
    killButtons[0].click();
    expect(mockAct).toHaveBeenCalledWith('PC_killprogram', {
      name: 'compconfig',
    });

    const newWinButtons = buttons.filter((b) =>
      b.querySelector('.fa-external-link-alt'),
    );
    expect(newWinButtons.length).toBe(2);
    newWinButtons[1].click();
    expect(mockAct).toHaveBeenCalledWith('PC_runprogram_newwindow', {
      name: 'filemanager',
    });

    const arButtons = buttons.filter((b) => b.textContent?.trim() === 'AR');
    arButtons[1].click();
    expect(mockAct).toHaveBeenCalledWith('PC_setautorun', {
      name: 'filemanager',
    });

    const terminalBtn = buttons.find((b) => b.querySelector('.fa-terminal'))!;
    terminalBtn.click();
    expect(mockAct).toHaveBeenCalledWith('PC_terminal');

    const cameraBtn = buttons.find((b) => b.querySelector('.fa-camera'))!;
    cameraBtn.click();
    expect(mockAct).toHaveBeenCalledWith('PC_camera');

    const powerBtn = buttons.find((b) => b.querySelector('.fa-power-off'))!;
    powerBtn.click();
    expect(mockAct).toHaveBeenCalledWith('PC_shutdown');
  });

  test('hides multi-window controls when allow_multiple_windows is false and handles empty states', () => {
    mockData = {
      PC_hasheader: 1,
      allow_multiple_windows: 0,
      has_hdd: 0,
      updating: 0,
      programs: [],
    };

    act(() => root.render(<NtosMain />));

    expect(container.textContent).toContain('DISK ERROR');
    expect(container.textContent).toContain(
      'No programs installed on hard drive.',
    );
    expect(container.querySelector('.fa-external-link-alt')).toBeNull();
  });

  test('renders update progress screen and hides header when updating', () => {
    mockData = {
      PC_hasheader: 0,
      updating: 1,
      update_progress: 3500,
      updates: 10000,
      programs: [],
    };

    act(() => root.render(<NtosMain />));

    expect(container.textContent).toContain('Installing System Update');
    expect(container.textContent).toContain('Installing update 3500 / 10000');
    expect(container.querySelector('.NtosWindow__header')).toBeNull();
    expect(
      container.querySelector('.NtosWindow__content--noHeader'),
    ).not.toBeNull();
  });

  test('renders program exit/minimize controls in NtosWindow when PC_showexitprogram is set', () => {
    mockData = {
      PC_hasheader: 1,
      PC_showexitprogram: 1,
      PC_showshutdown: 1,
      PC_activeprogram: 'cammon',
      PC_showbatteryicon: 0,
      PC_batteryicon: 'batt_5.gif',
      PC_batterypercent: 'N/C',
      PC_programheaders: [{ icon: 'alarm_green.gif' }],
    };

    act(() =>
      root.render(
        <NtosWindow>
          <NtosWindow.Content>Child</NtosWindow.Content>
        </NtosWindow>,
      ),
    );

    expect(container.textContent).not.toContain('N/C');
    const minBtn = container
      .querySelector('.fa-window-minimize')
      ?.closest('.Button') as HTMLElement;
    const closeBtn = container
      .querySelector('.fa-window-close')
      ?.closest('.Button') as HTMLElement;
    expect(minBtn).toBeTruthy();
    expect(closeBtn).toBeTruthy();
    minBtn.click();
    expect(mockAct).toHaveBeenCalledWith('PC_minimize', { name: 'cammon' });
    closeBtn.click();
    expect(mockAct).toHaveBeenCalledWith('PC_exit', { name: 'cammon' });
  });
});
