import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import {
  CameraConsole,
  prevNextCamera,
  selectCameras,
} from '../interfaces/CameraConsole';

let mockData: any;
const mockAct = jest.fn();
const mockWinset = jest.fn();

jest.mock('../backend', () => {
  (globalThis as any).Byond = {
    IS_LTE_IE10: false,
    IS_LTE_IE8: false,
    windowId: 'tgui-window-1',
    winset: (...args) => mockWinset(...args),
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

describe('CameraConsole', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    jest.useFakeTimers();
    mockAct.mockClear();
    mockWinset.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    root = createRoot(container);
  });

  afterEach(() => {
    jest.clearAllTimers();
    act(() => root.unmount());
    container.remove();
    jest.useRealTimers();
  });

  test('selectCameras filters unnamed entries, matches search, and sorts by name', () => {
    const cameras = [
      { name: 'Medbay', ref: '0x2' },
      { name: '', ref: '0x0' },
      { name: 'Brig', ref: '0x1' },
      { name: 'Bridge', ref: '0x3' },
    ];
    expect(selectCameras(cameras)).toEqual([
      { name: 'Bridge', ref: '0x3' },
      { name: 'Brig', ref: '0x1' },
      { name: 'Medbay', ref: '0x2' },
    ]);
    expect(selectCameras(cameras, 'bri')).toEqual([
      { name: 'Bridge', ref: '0x3' },
      { name: 'Brig', ref: '0x1' },
    ]);
  });

  test('prevNextCamera handles empty, pair, wrap-around, and missing active', () => {
    const three = [
      { name: 'A', ref: '1' },
      { name: 'B', ref: '2' },
      { name: 'C', ref: '3' },
    ];
    const two = [
      { name: 'A', ref: '1' },
      { name: 'B', ref: '2' },
    ];
    expect(prevNextCamera(three, null)).toEqual([]);
    expect(
      prevNextCamera([three[0]], { name: 'A', ref: '1', status: 1 }),
    ).toEqual([]);
    expect(prevNextCamera(two, { name: 'A', ref: '1', status: 1 })).toEqual([
      '2',
      '2',
    ]);
    expect(prevNextCamera(two, { name: 'B', ref: '2', status: 1 })).toEqual([
      '1',
      '1',
    ]);
    expect(prevNextCamera(three, { name: 'A', ref: '1', status: 1 })).toEqual([
      '3',
      '2',
    ]);
    expect(prevNextCamera(three, { name: 'C', ref: '3', status: 1 })).toEqual([
      '2',
      '1',
    ]);
    expect(prevNextCamera(three, { name: 'Z', ref: '9', status: 1 })).toEqual([
      '3',
      '1',
    ]);
  });

  test('renders No input signal when inactive and mounts ByondUi map', () => {
    mockData = {
      activeCamera: null,
      cameras: [
        { name: 'Medbay', ref: '0x2' },
        { name: 'Armory', ref: '0x1' },
      ],
      can_spy: 0,
      mapRef: 'camera_console_0x1_map',
    };
    act(() => root.render(<CameraConsole />));
    expect(container.querySelector('.NtosWindow')).toBeNull();
    expect(container.textContent).toContain('No input signal');
    expect(mockWinset).toHaveBeenCalledWith(
      'camera_console_0x1_map',
      expect.objectContaining({
        parent: 'tgui-window-1',
        type: 'map',
      }),
    );
    jest.advanceTimersByTime(100);
    expect(mockAct).toHaveBeenCalledWith('refresh_map');
  });

  test('uses the NTOS theme and taskbar actions for the installed program', () => {
    mockData = {
      PC_activeprogram: 'cammon',
      PC_device_theme: 'ntos_terminal',
      PC_hasheader: 1,
      PC_showexitprogram: 1,
      PC_showshutdown: 0,
      PC_stationtime: '12:34',
      activeCamera: null,
      cameras: [],
      can_spy: 0,
      mapRef: 'camera_console_0x1_map',
    };
    act(() => root.render(<CameraConsole />));

    const header = container.querySelector('.NtosWindow__header')!;
    expect(header.textContent).toContain('12:34');
    expect(container.querySelector('[data-theme="ntos_terminal"]')).toBeTruthy();
    expect(header.querySelector('.fa-power-off')).toBeNull();
    for (const [icon, action] of [
      ['window-minimize', 'PC_minimize'],
      ['window-close', 'PC_exit'],
    ]) {
      const button = header.querySelector(`.fa-${icon}`)?.closest('.Button');
      expect(button).toBeTruthy();
      (button as HTMLElement).click();
      expect(mockAct).toHaveBeenLastCalledWith(action, { name: 'cammon' });
    }

    mockData = { ...mockData, PC_hasheader: 0 };
    act(() => root.render(<CameraConsole />));
    expect(container.querySelector('.NtosWindow__header')).toBeNull();
    expect(container.querySelector('.NtosWindow__content--noHeader')).toBeTruthy();
    expect(container.textContent).toContain('No input signal');
  });

  test('renders active camera name, tracking button when can_spy, and switches camera on click', () => {
    mockData = {
      activeCamera: { name: 'Armory', ref: '0x1', status: 1 },
      cameras: [
        { name: 'Medbay', ref: '0x2' },
        { name: 'Armory', ref: '0x1' },
      ],
      can_spy: 1,
      mapRef: 'camera_console_0x1_map',
      networks: [
        { tag: 'Security', has_access: 1 },
        { tag: 'Engineering', has_access: 0 },
      ],
      current_network: 'Security',
    };
    act(() => root.render(<CameraConsole />));
    expect(container.textContent).toContain('Armory');
    expect(container.textContent).not.toContain('No input signal');
    const medbayButton = Array.from(container.querySelectorAll('.Button')).find(
      (el) => el.textContent === 'Medbay',
    ) as HTMLElement;
    medbayButton.click();
    expect(mockAct).toHaveBeenCalledWith('switch_camera', { camera: '0x2' });
  });
});
