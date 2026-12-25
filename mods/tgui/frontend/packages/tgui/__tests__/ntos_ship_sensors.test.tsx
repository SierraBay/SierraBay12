import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import {
  NtosShipSensors,
  type NtosShipSensorsData,
} from '../interfaces/NtosShipSensors';

let mockData: Partial<NtosShipSensorsData>;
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

describe('NtosShipSensors', () => {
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

  test('renders vessel disconnect notice and reconnect action', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      synced: 0,
      allowchange: 1,
      viewing: 0,
      muted: 0,
      sound_off: 0,
      status: 'MISSING',
      range: 'N/A',
      on: 0,
    };

    act(() => {
      root.render(<NtosShipSensors />);
    });

    expect(container.textContent).toContain('Connection to vessel lost.');
    const reconnectBtn = Array.from(container.querySelectorAll('.Button')).find(
      (el) => el.textContent?.includes('Reconnect'),
    ) as HTMLElement;
    act(() => {
      reconnectBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('sync');
  });

  test('renders missing sensor suite state and link button', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      synced: 1,
      allowchange: 1,
      viewing: 0,
      muted: 0,
      sound_off: 0,
      status: 'MISSING',
      range: 'N/A',
      on: 0,
      heat: 0,
      critical_heat: 50,
    };

    act(() => {
      root.render(<NtosShipSensors />);
    });

    expect(container.textContent).toContain('Not linked');
    expect(container.textContent).toContain('NO LINK');
    expect(container.textContent).toContain('No contacts detected.');
    expect(container.textContent).toContain('No scan recorded.');

    const linkBtn = Array.from(container.querySelectorAll('.Button')).find(
      (el) => el.textContent?.includes('Link Sensor Suite'),
    ) as HTMLElement;
    act(() => {
      linkBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('link');
  });

  test('renders sensors off state with no contacts', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      synced: 1,
      allowchange: 1,
      viewing: 0,
      muted: 0,
      sound_off: 0,
      status: 'OK',
      range: 2,
      max_range: 7,
      on: 0,
      health: 200,
      max_health: 200,
      heat: 0,
      critical_heat: 50,
    };

    act(() => {
      root.render(<NtosShipSensors />);
    });

    expect(container.textContent).toContain('Online');
    expect(container.textContent).toContain('Standby');
    expect(container.textContent).toContain('OFFLINE');
    expect(container.textContent).toContain('0 contacts');
    expect(container.textContent).toContain('No contacts detected.');
  });

  test('renders telemetry, bearing plot, contacts, structured scan data, and actions', () => {
    mockData = {
      PC_device_theme: 'ntos_darkmode',
      PC_programheaders: [],
      synced: 1,
      allowchange: 1,
      viewing: 1,
      muted: 1,
      sound_off: 1,
      status: 'OK',
      range: 5,
      max_range: 7,
      on: 1,
      health: 40,
      max_health: 200,
      heat: 40,
      critical_heat: 50,
      known_contacts: [
        {
          name: 'SEV Torch',
          color: '#00ff00',
          ref: '0x123',
          bearing: 90,
        },
        {
          name: 'NSS Charon',
          color: '#3399ff',
          ref: '0x456',
          bearing: 90,
        },
      ],
      unknown_contacts: [
        {
          name: 'Alpha-420',
          progress: 60,
          bearing: 180,
          variability: 15,
        },
      ],
      last_scan: {
        name: 'SEV Torch',
        ref: '0x123',
        location: '10,12',
        timestamp: '12:34 2562-01-01',
        data: ['Mass: 1200 tons.'],
        structured: {
          contact_name: 'SEV Torch',
          contact_type: 'Vessel',
          registration: 'SEV Torch',
          transponder: 'Transmitting (SCI), NanoTrasen',
          classification: 'Research Cruiser',
          mass: 1200,
          moving: 1,
          heading: 90,
          speed: 25,
          distress: 1,
          life_signs: 14,
          notes: ['Auxiliary beacon active.'],
        },
      },
    };

    act(() => {
      root.render(<NtosShipSensors />);
    });

    expect(container.textContent).toContain('40/50 (80%)');
    expect(container.textContent).toContain('20%');
    expect(container.textContent).toContain('3 contacts (2 id / 1 tr)');
    expect(container.textContent).toContain('SEV Torch');
    expect(container.textContent).toContain('NSS Charon');
    expect(container.textContent).toContain('090° E');
    expect(container.textContent).toContain('180° ± 015°');
    expect(container.textContent).toContain('12:34 2562-01-01');
    expect(container.textContent).toContain('Grid: 10,12');
    expect(container.textContent).toContain('Research Cruiser');
    expect(container.textContent).toContain('1200 tons');
    expect(container.textContent).toContain('Heading 090°, speed 25');
    expect(container.textContent).toContain('Broadcasting distress signal.');
    expect(container.textContent).toContain('Auxiliary beacon active.');
    expect(container.querySelector('svg')).not.toBeNull();
    expect(container.querySelector('svg path')).not.toBeNull();

    // Selecting NSS Charon warns that last_scan is for SEV Torch
    const rows = Array.from(
      container.querySelectorAll('.NtosShipSensors__contactRow'),
    );
    const charonRow = rows.find((row) =>
      row.textContent?.includes('NSS Charon'),
    ) as HTMLElement;
    act(() => {
      charonRow.click();
    });
    expect(container.textContent).toContain(
      'Selected contact NSS Charon has not been scanned.',
    );

    // Losing selected contact shows contact lost notice
    mockData = {
      ...mockData,
      known_contacts: [
        {
          name: 'SEV Torch',
          color: '#00ff00',
          ref: '0x123',
          bearing: 90,
        },
      ],
    };
    act(() => {
      root.render(<NtosShipSensors />);
    });
    expect(container.textContent).toContain('Contact lost: NSS Charon');

    const buttons = Array.from(container.querySelectorAll('.Button'));

    const powerBtn = buttons.find((el) =>
      el.textContent?.includes('Power: On'),
    ) as HTMLElement;
    act(() => {
      powerBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('toggle');

    const mapBtn = buttons.find((el) =>
      el.textContent?.includes('Sector Map: On'),
    ) as HTMLElement;
    act(() => {
      mapBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('viewing');

    const muteBtn = buttons.find((el) =>
      el.textContent?.includes('Readout: Muted'),
    ) as HTMLElement;
    act(() => {
      muteBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('mute');

    const scanBtn = buttons.find((el) =>
      el.textContent?.includes('Scan'),
    ) as HTMLElement;
    act(() => {
      scanBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('scan', { ref: '0x123' });

    const printBtn = buttons.find((el) =>
      el.textContent?.includes('Print'),
    ) as HTMLElement;
    act(() => {
      printBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('print');
  });

  test('safely renders legacy BBCode scan data without raw tags or script injection', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      synced: 1,
      allowchange: 1,
      viewing: 0,
      muted: 0,
      sound_off: 0,
      status: 'OK',
      range: 3,
      on: 1,
      last_scan: {
        name: 'Unknown Vessel',
        location: '4,9',
        data: [
          '[i]Registration[/i]: <script>alert(1)</script>USS Test<br>[b]Notice[/b]: Unregistered',
        ],
      },
    };

    act(() => {
      root.render(<NtosShipSensors />);
    });

    expect(container.querySelector('script')).toBeNull();
    expect(container.textContent).not.toContain('[i]');
    expect(container.textContent).not.toContain('[/i]');
    expect(container.textContent).toContain('Registration');
    expect(container.textContent).toContain('USS Test');
    expect(container.querySelector('em')?.textContent).toBe('Registration');
    expect(container.querySelector('strong')?.textContent).toBe('Notice');
  });

  test('handles many contacts and long designations cleanly', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      synced: 1,
      allowchange: 1,
      viewing: 0,
      muted: 0,
      sound_off: 0,
      status: 'OK',
      range: 7,
      on: 1,
      known_contacts: Array.from({ length: 12 }, (_, idx) => ({
        name: `Very Long Vessel Designation Number ${idx + 1} With Extended Registry`,
        color: '#aabbcc',
        ref: `0x${idx}`,
        bearing: (idx * 30) % 360,
      })),
    };

    act(() => {
      root.render(<NtosShipSensors />);
    });

    expect(container.textContent).toContain('12 contacts (12 id / 0 tr)');
    expect(
      container.querySelectorAll('.NtosShipSensors__contactRow').length,
    ).toBe(12);
  });

  test('hides hardware controls when allowchange is false and shows silicon notice', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      synced: 1,
      viewing_silicon: 1,
      allowchange: 0,
      viewing: 0,
      muted: 0,
      sound_off: 0,
      status: 'OK',
      range: 3,
      on: 1,
    };

    act(() => {
      root.render(<NtosShipSensors />);
    });

    expect(container.textContent).toContain(
      'Remote AI systems detected. Firewall protections forbid remote AI control.',
    );
    expect(container.textContent).toContain('Thermal Load');
    expect(container.textContent).not.toContain('Power: On');
    expect(container.textContent).toContain('Sector Map');
    expect(container.textContent).toContain('Readout:');
  });
});
