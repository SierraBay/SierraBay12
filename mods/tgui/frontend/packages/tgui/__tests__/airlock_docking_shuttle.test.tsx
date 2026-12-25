import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import { AirlockController } from '../interfaces/AirlockController';
import { AirlockElectronics } from '../interfaces/AirlockElectronics';
import {
  getDockingMeta,
  getPressureColor,
} from '../interfaces/common/AirlockInstruments';
import { DockingAirlockController } from '../interfaces/DockingAirlockController';
import { DoorControl } from '../interfaces/DoorControl';
import { EmergencyShuttleConsole } from '../interfaces/EmergencyShuttleConsole';
import { EscapePodBerthConsole } from '../interfaces/EscapePodBerthConsole';
import { EscapePodConsole } from '../interfaces/EscapePodConsole';
import { MultiDockingConsole } from '../interfaces/MultiDockingConsole';
import { SimpleDockingConsole } from '../interfaces/SimpleDockingConsole';
import { TinCanController } from '../interfaces/TinCanController';

let mockData: Record<string, unknown>;
const mockAct = jest.fn();

jest.mock('../backend', () => {
  Object.assign(globalThis, {
    Byond: { windowId: 'tgui-window-1', winset: jest.fn() },
  });
  return {
    useBackend: () => ({ data: mockData, act: mockAct }),
  };
});

jest.mock('../layouts', () => {
  const Window = (props) => (
    <div data-title={props.title}>{props.children}</div>
  );
  Window.Content = (props) => <div>{props.children}</div>;
  return { Window };
});

function findButton(container: HTMLElement, text: string): HTMLElement {
  const match = Array.from(container.querySelectorAll('.Button')).find((el) =>
    el.textContent?.includes(text),
  );
  if (!match) {
    throw new Error(`Button "${text}" not found in: ${container.textContent}`);
  }
  return match as HTMLElement;
}

describe('AirlockInstruments helpers', () => {
  it('classifies pressure thresholds accurately', () => {
    expect(getPressureColor(0)).toBe('bad');
    expect(getPressureColor(79)).toBe('bad');
    expect(getPressureColor(85)).toBe('average');
    expect(getPressureColor(101)).toBe('good');
    expect(getPressureColor(115)).toBe('average');
    expect(getPressureColor(125)).toBe('bad');
  });

  it('maps docking statuses to readable labels', () => {
    expect(getDockingMeta('docked').label).toBe('Docked');
    expect(getDockingMeta('docking').label).toBe('Docking');
    expect(getDockingMeta('undocking').label).toBe('Undocking');
    expect(getDockingMeta('undocked').label).toBe('Undocked');
    expect(getDockingMeta(null).label).toBe('No Link');
  });
});

describe('Airlock, Docking, Pod & Shuttle TGUI interfaces', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    mockAct.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it('renders AirlockController advanced mode and sends commands', () => {
    mockData = {
      mode: 'advanced',
      chamber_pressure: 101,
      external_pressure: 0,
      internal_pressure: 101,
      exterior_status: { state: 'closed', lock: 'locked' },
      interior_status: { state: 'open', lock: 'unlocked' },
      processing: true,
      purge: false,
      secure: true,
    };

    act(() => root.render(<AirlockController />));
    expect(container.textContent).toContain('101 kPa');
    expect(container.textContent).toContain('0 kPa');
    expect(container.textContent).toContain('Cycling');

    act(() => findButton(container, 'Off').click());
    expect(mockAct).toHaveBeenCalledWith('purge');

    // Button.Confirm requires two clicks
    act(() => findButton(container, 'Force Exterior').click());
    expect(mockAct).not.toHaveBeenCalledWith('force_ext');
    act(() => findButton(container, 'Are you sure?').click());
    expect(mockAct).toHaveBeenCalledWith('force_ext');
  });

  it('renders AirlockController access mode with cycle_*_door commands', () => {
    mockData = {
      mode: 'access',
      exterior_status: { state: 'closed', lock: 'locked' },
      interior_status: { state: 'closed', lock: 'locked' },
      processing: false,
    };

    act(() => root.render(<AirlockController />));
    act(() => findButton(container, 'Cycle').click());
    expect(mockAct).toHaveBeenCalledWith('cycle_ext_door');
  });

  it('renders DockingAirlockController interlock and dock button', () => {
    mockData = {
      name: 'Port Alpha',
      chamber_pressure: 101,
      exterior_status: { state: 'open', lock: 'unlocked' },
      interior_status: { state: 'open', lock: 'unlocked' },
      processing: false,
      docking_status: 'docked',
      airlock_disabled: true,
      override_enabled: false,
      docking_codes: 'SIGMA-7',
      can_dock: true,
    };

    act(() => root.render(<DockingAirlockController />));
    expect(container.textContent).toContain('Docked');
    expect(container.textContent).toContain('Interlocked');
    expect(container.textContent).toContain('SIGMA-7');

    act(() => findButton(container, 'Undock').click());
    expect(mockAct).toHaveBeenCalledWith('undock');
  });

  it('renders MultiDockingConsole linked airlocks', () => {
    mockData = {
      docking_status: 'docked',
      airlocks: [
        { name: 'Bay 1', override_enabled: false },
        { name: 'Bay 2', override_enabled: true },
      ],
    };

    act(() => root.render(<MultiDockingConsole />));
    expect(container.textContent).toContain('Bay 1');
    expect(container.textContent).toContain('Bay 2');
    expect(container.textContent).toContain('OVERRIDE');
  });

  it('renders SimpleDockingConsole override guard', () => {
    mockData = {
      docking_status: 'undocked',
      override_enabled: true,
      door_state: 'closed',
      door_lock: 'locked',
    };

    act(() => root.render(<SimpleDockingConsole />));
    expect(container.textContent).toContain('Enabled [Manual]');
    act(() => findButton(container, 'Disable Override').click());
    expect(mockAct).toHaveBeenCalledWith('toggle_override');
  });

  it('renders TinCanController modes and pressure gauges', () => {
    mockData = {
      chamber_pressure: 99,
      external_pressure: 0,
      exterior_status: { state: 'closed', lock: 'locked' },
      door_safety: true,
      state: 2,
    };

    act(() => root.render(<TinCanController />));
    expect(container.textContent).toContain('Evacuating');
    expect(container.textContent).toContain('99 kPa');

    act(() => findButton(container, 'Seal').click());
    expect(mockAct).toHaveBeenCalledWith('seal');
  });

  it('renders DoorControl in Goonstation Airlock layout with exact activate payloads', () => {
    mockData = {
      name: 'Engineering Airlock',
      main_power_loss: 0,
      backup_power_loss: 18,
      electrified: -1,
      open: false,
      welded: false,
      locked: true,
      id_scanner: true,
      lights: true,
      safeties: true,
      normalspeed: true,
      wires: {
        main_1: true,
        main_2: true,
        backup_1: true,
        backup_2: true,
        id_scan: true,
        bolts: true,
        electrify: true,
        safety: false,
        speed: true,
        light: true,
        open: true,
      },
      airlock_ntnet_id: 'AIR-42',
    };

    act(() => root.render(<DoorControl />));
    expect(container.textContent).toContain('AIR-42');
    expect(container.textContent).toContain('Offline [18s]');
    expect(container.textContent).toContain('Electrified [Permanent]');
    expect(container.textContent).toContain('[Bolted!]');
    expect(container.textContent).toContain('[Wires cut!]');

    act(() => findButton(container, 'Enabled').click());
    expect(mockAct).toHaveBeenCalledWith('command', {
      command: 'idscan',
      activate: 0,
    });

    act(() => findButton(container, 'Lowered').click());
    expect(mockAct).toHaveBeenCalledWith('command', {
      command: 'bolts',
      activate: 0,
    });

    act(() => findButton(container, 'Disrupt').click());
    expect(mockAct).toHaveBeenCalledWith('command', {
      command: 'main_power',
      activate: 1,
    });

    // Button.Confirm requires two clicks for Restore
    act(() => findButton(container, 'Restore').click());
    expect(mockAct).not.toHaveBeenCalledWith('command', {
      command: 'electrify_permanently',
      activate: 0,
    });
    act(() => findButton(container, 'Are you sure?').click());
    expect(mockAct).toHaveBeenCalledWith('command', {
      command: 'electrify_permanently',
      activate: 0,
    });

    // Safe state shows Temporary + Permanent buttons and sends safeties/timing inverted payloads
    mockAct.mockClear();
    mockData = {
      ...mockData,
      electrified: 0,
      locked: false,
      wires: { ...(mockData.wires as Record<string, boolean>), safety: true },
    };
    act(() => root.render(<DoorControl />));
    expect(container.textContent).toContain('Safe');
    expect(container.textContent).toContain('Temporary');
    expect(container.textContent).toContain('Permanent');

    const nominalButtons = Array.from(
      container.querySelectorAll('.Button'),
    ).filter((el) => el.textContent?.includes('Nominal'));
    act(() => (nominalButtons[0] as HTMLElement).click());
    expect(mockAct).toHaveBeenCalledWith('command', {
      command: 'safeties',
      activate: 1,
    });
    act(() => (nominalButtons[1] as HTMLElement).click());
    expect(mockAct).toHaveBeenCalledWith('command', {
      command: 'timing',
      activate: 1,
    });
  });

  it('renders AirlockElectronics locked banner and toggles access IDs when unlocked', () => {
    mockData = {
      locked: true,
      lockable: true,
      oneAccess: false,
      autoset: true,
      selected_count: 1,
      regions: [
        {
          name: 'Engineering',
          accesses: [
            { id: 'ACCESS_ENGINEERING', name: 'Engineering', req: true },
            { id: 'ACCESS_ATMOS', name: 'Atmospherics', req: false },
          ],
        },
      ],
    };

    act(() => root.render(<AirlockElectronics />));
    expect(container.textContent).toContain('Access circuit is locked');
    act(() => findButton(container, 'Unlock').click());
    expect(mockAct).toHaveBeenCalledWith('unlock');

    mockData = { ...mockData, locked: false };
    act(() => root.render(<AirlockElectronics />));
    act(() => findButton(container, 'Atmospherics').click());
    expect(mockAct).toHaveBeenCalledWith('access', {
      access: 'ACCESS_ATMOS',
    });
  });

  it('renders EscapePodConsole and EscapePodBerthConsole states', () => {
    mockData = {
      docking_status: 'docked',
      override_enabled: false,
      door_state: 'closed',
      door_lock: 'locked',
      can_force: true,
      is_armed: false,
      pod_linked: true,
    };

    act(() => root.render(<EscapePodConsole />));
    expect(container.textContent).toContain('Ready');
    act(() => findButton(container, 'Manual Arm').click());
    act(() => findButton(container, 'Are you sure?').click());
    expect(mockAct).toHaveBeenCalledWith('manual_arm');

    mockData = {
      docking_status: 'docked',
      override_enabled: false,
      armed: false,
      door_state: 'closed',
      door_lock: 'locked',
    };
    act(() => root.render(<EscapePodBerthConsole />));
    expect(container.textContent).toContain('Safe');
    expect(container.textContent).toContain('Locked until evacuation is armed');
  });

  it('renders EmergencyShuttleConsole clean ERROR slots when emagged and auth actions otherwise', () => {
    mockData = {
      connected: true,
      shuttle_status: 'Standing-by at NSV Sierra.',
      shuttle_state: 'idle',
      has_docking: true,
      docking_status: 'docked',
      docking_override: false,
      can_launch: false,
      can_cancel: false,
      can_force: false,
      has_auth: false,
      emagged: true,
      auth_list: [{ auth_name: 'ERROR', auth_hash: null }],
    };

    act(() => root.render(<EmergencyShuttleConsole />));
    expect(container.textContent).toContain('TAMPERED');
    expect(container.textContent).toContain('ERROR');
    expect(container.textContent).not.toContain('<span');

    mockData = {
      ...mockData,
      emagged: false,
      has_auth: true,
      can_launch: true,
      auth_list: [
        { auth_name: 'Capt. Vance', auth_hash: 'hash-1' },
        { auth_name: '', auth_hash: null },
      ],
    };
    act(() => root.render(<EmergencyShuttleConsole />));
    act(() => findButton(container, 'Remove').click());
    expect(mockAct).toHaveBeenCalledWith('removeid', { auth_hash: 'hash-1' });
    act(() => findButton(container, 'Scan ID').click());
    expect(mockAct).toHaveBeenCalledWith('scanid');
    act(() => findButton(container, 'Launch Shuttle').click());
    expect(mockAct).toHaveBeenCalledWith('move');
  });
});
