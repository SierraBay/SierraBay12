import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import { NtosConfiguration } from '../interfaces/NtosConfiguration';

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

describe('NtosConfiguration', () => {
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

  test('renders power, disk, printer, updates, and triggers hardware/update/language actions', () => {
    mockData = {
      PC_stationtime: '12:34',
      PC_stationdate: '2563-01-01',
      PC_hasheader: 1,
      PC_showexitprogram: 1,
      PC_showshutdown: 1,
      PC_activeprogram: 'compconfig',
      PC_device_theme: 'ntOS95',
      battery_exists: 1,
      battery_rating: 650,
      battery_percent: 72,
      power_usage: 180,
      disk_used: 24,
      disk_size: 128,
      printer_exists: 1,
      print_language: 'Sol Common',
      receives_updates: 1,
      hardware: [
        {
          name: 'hard drive',
          desc: 'Standard HDD',
          enabled: 1,
          critical: 1,
          powerusage: 25,
          ref: '[0x2000010]',
        },
        {
          name: 'network card',
          desc: 'Wireless transceiver',
          enabled: 0,
          critical: 0,
          powerusage: 50,
          ref: '[0x2000011]',
        },
        {
          name: 'nano printer',
          desc: 'Thermal printer',
          enabled: 1,
          critical: 0,
          powerusage: 50,
          ref: '[0x2000012]',
        },
      ],
    };

    act(() => root.render(<NtosConfiguration />));

    expect(container.textContent).toContain('Active');
    expect(container.textContent).toContain('650');
    expect(container.textContent).toContain('72%');
    expect(container.textContent).toContain('180W');
    expect(container.textContent).toContain('24 GQ / 128 GQ');
    expect(container.textContent).toContain('Sol Common');
    expect(container.textContent).toContain('hard drive');
    expect(container.textContent).toContain('(Critical)');
    expect(container.textContent).toContain('network card');
    expect(container.textContent).toContain('nano printer');

    const buttons = Array.from(
      container.querySelectorAll('.Button'),
    ) as HTMLElement[];

    const langBtn = buttons.find((b) => b.textContent?.includes('Sol Common'))!;
    langBtn.click();
    expect(mockAct).toHaveBeenCalledWith('edit_language');

    const onButtons = buttons.filter((b) => b.textContent?.trim() === 'ON');
    const offButtons = buttons.filter((b) => b.textContent?.trim() === 'OFF');
    // 1 Auto-Updater + 2 non-critical hardware parts = 3 ON/OFF pairs
    expect(onButtons.length).toBe(3);
    expect(offButtons.length).toBe(3);

    // Auto-Updater is enabled: ON disabled, OFF enabled
    expect(onButtons[0].className).toContain('Button--disabled');
    expect(offButtons[0].className).not.toContain('Button--disabled');
    offButtons[0].click();
    expect(mockAct).toHaveBeenCalledWith('PC_disable_update');

    // Network card is disabled: ON enabled, OFF disabled
    expect(onButtons[1].className).not.toContain('Button--disabled');
    expect(offButtons[1].className).toContain('Button--disabled');
    onButtons[1].click();
    expect(mockAct).toHaveBeenCalledWith('PC_enable_component', {
      ref: '[0x2000011]',
    });

    // Nano printer is enabled: ON disabled, OFF enabled
    offButtons[2].click();
    expect(mockAct).toHaveBeenCalledWith('PC_disable_component', {
      ref: '[0x2000012]',
    });
  });

  test('renders missing battery, missing printer, zero disk, and empty hardware states safely', () => {
    mockData = {
      PC_hasheader: 1,
      battery_exists: 0,
      battery_rating: null,
      battery_percent: null,
      power_usage: 0,
      disk_used: 0,
      disk_size: 0,
      printer_exists: 0,
      print_language: null,
      receives_updates: 0,
      hardware: [],
    };

    act(() => root.render(<NtosConfiguration />));

    expect(container.textContent).toContain('Not Available');
    expect(container.textContent).toContain('No storage capacity available');
    expect(container.textContent).toContain('No printer installed');
    expect(container.textContent).toContain('Disabled');
    expect(container.textContent).toContain('No hardware components detected.');

    const enableUpdateBtn = Array.from(
      container.querySelectorAll('.Button'),
    ).find((b) => b.textContent?.trim() === 'ON') as HTMLElement;
    enableUpdateBtn.click();
    expect(mockAct).toHaveBeenCalledWith('PC_enable_update');
  });
});
