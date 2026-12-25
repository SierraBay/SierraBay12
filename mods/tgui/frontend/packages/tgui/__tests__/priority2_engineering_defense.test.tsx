import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import { DisperserControl } from '../interfaces/DisperserControl';
import { FusionCoreControl } from '../interfaces/FusionCoreControl';
import { FusionGyrotronControl } from '../interfaces/FusionGyrotronControl';
import { FusionInjectorControl } from '../interfaces/FusionInjectorControl';
import { KineticHarvester } from '../interfaces/KineticHarvester';
import { NtnetRelay } from '../interfaces/NtnetRelay';
import { PointDefenseControl } from '../interfaces/PointDefenseControl';
import { SupermatterCrystal } from '../interfaces/SupermatterCrystal';

let mockData: Record<string, unknown>;
const mockAct = jest.fn();

jest.mock('../backend', () => {
  Object.assign(globalThis, {
    Byond: { windowId: 'tgui-window-p2-b', winset: jest.fn() },
  });
  return {
    useBackend: () => ({ data: mockData, act: mockAct }),
  };
});

jest.mock('../layouts', () => {
  const Window = (props) => (
    <div
      data-title={props.title}
      data-width={props.width}
      data-height={props.height}
    >
      {props.children}
    </div>
  );
  Window.Content = (props) => <div>{props.children}</div>;
  return { Window };
});

function findButton(container: HTMLElement, text: string): HTMLElement {
  const buttons = Array.from(container.querySelectorAll('.Button'));
  const exact = buttons.find((el) => el.textContent?.trim() === text);
  if (exact) {
    return exact as HTMLElement;
  }
  const match = buttons.find((el) => el.textContent?.includes(text));
  if (!match) {
    throw new Error(`Button "${text}" not found in: ${container.textContent}`);
  }
  return match as HTMLElement;
}

describe('Priority 2 TGUI interfaces (Engineering, Overmap, Defense)', () => {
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

  it('PointDefenseControl renders empty and active battery toggle', () => {
    mockData = { id: 'unset', turrets: [] };
    act(() => root.render(<PointDefenseControl />));
    expect(container.textContent).toContain('No weapon systems detected.');

    mockData = {
      id: 'PD-1',
      name: 'Fire Assist Mainframe',
      turrets: [
        {
          id: '#1',
          ref: '[0xpd1]',
          active: true,
          effective_range: 18,
          reaction_wheel_delay: 0.25,
          recharge_time: 1,
        },
      ],
    };
    act(() => root.render(<PointDefenseControl />));
    expect(container.textContent).toContain('18 m');
    act(() => findButton(container, 'Online').click());
    expect(mockAct).toHaveBeenCalledWith('toggle_active', { ref: '[0xpd1]' });
  });

  it('DisperserControl handles faillink, compass vector, calibration, reset, and fire confirm', () => {
    mockData = { unlinked: false, faillink: true };
    act(() => root.render(<DisperserControl />));
    expect(container.textContent).toContain(
      'incomplete, out of range, or misaligned',
    );

    mockData = {
      unlinked: false,
      faillink: false,
      calibration: [1, 2, 3, 4],
      overmapdir: 1,
      t_x: 120,
      t_y: 80,
      t_z: 3,
      max_x: 240,
      max_y: 240,
      max_z: 10,
      cal_accuracy: 75,
      strength: 3,
      range: 2,
      next_shot: 45,
      cooldown_fail_chance: 38,
      nopower: false,
      skill: true,
      charge_loaded: true,
      chargeload: 'EMP pulse charge',
    };
    act(() => root.render(<DisperserControl />));
    expect(container.textContent).toContain('EMP pulse charge');
    expect(container.textContent).toContain('38% breach risk');

    act(() => findButton(container, 'NE').click());
    expect(mockAct).toHaveBeenCalledWith('choose', { dir: 5 });
    act(() => findButton(container, 'Reset').click());
    expect(mockAct).toHaveBeenCalledWith('reset');
    act(() => findButton(container, 'Pre-Cal').click());
    expect(mockAct).toHaveBeenCalledWith('skill_calibration');

    mockAct.mockClear();
    act(() => findButton(container, 'Fire').click());
    expect(mockAct).not.toHaveBeenCalled();
    act(() => findButton(container, 'Risk breach?').click());
    expect(mockAct).toHaveBeenCalledWith('fire');
  });

  it('FusionCoreControl covers empty, offline start, online telemetry, deltas, and unsafe force shutdown', () => {
    mockData = { id: 'R-UST-1', cores: [] };
    act(() => root.render(<FusionCoreControl />));
    expect(container.textContent).toContain(
      'No electromagnetic field generators connected.',
    );

    mockData = {
      id: 'R-UST-1',
      cores: [
        {
          id: '#1',
          ref: '[0xc1]',
          field: false,
          core_ready: true,
          field_strength: 10,
          field_strength_tesla: 1,
          min_field_str: 1,
          max_field_str: 10000,
          size: 0,
          instability: 0,
          temperature: 0,
          shutdown_safe: true,
          power_avail: 5000,
          power_usage: 500,
          reactants: [],
        },
        {
          id: '#2',
          ref: '[0xc2]',
          field: true,
          core_ready: true,
          field_strength: 500,
          field_strength_tesla: 50,
          min_field_str: 1,
          max_field_str: 10000,
          size: 5,
          instability: 72,
          temperature: 4500,
          shutdown_safe: false,
          power_avail: 5000,
          power_usage: 2500,
          reactants: [{ name: 'deuterium', amount: 120 }],
        },
      ],
    };
    act(() => root.render(<FusionCoreControl />));
    expect(container.textContent).toContain('deuterium');
    expect(container.textContent).toContain('72%');

    act(() => findButton(container, 'Start Up').click());
    expect(mockAct).toHaveBeenCalledWith('toggle_active', {
      machine: '[0xc1]',
    });

    act(() => findButton(container, '+10').click());
    expect(mockAct).toHaveBeenCalledWith('str', {
      machine: '[0xc2]',
      delta: 100,
    });

    mockAct.mockClear();
    act(() => findButton(container, 'Shut Down').click());
    expect(mockAct).not.toHaveBeenCalled();
    act(() => findButton(container, 'Force shutdown?').click());
    expect(mockAct).toHaveBeenCalledWith('toggle_active', {
      machine: '[0xc2]',
      force: 1,
    });
  });

  it('FusionGyrotronControl handles empty and toggle', () => {
    mockData = { id: 'R-UST-1', gyrotrons: [] };
    act(() => root.render(<FusionGyrotronControl />));
    expect(container.textContent).toContain('No gyrotrons connected.');

    mockData = {
      id: 'R-UST-1',
      gyrotrons: [
        { id: '#1', ref: '[0xg1]', active: false, firedelay: 3, energy: 10 },
      ],
    };
    act(() => root.render(<FusionGyrotronControl />));
    act(() => findButton(container, 'Offline').click());
    expect(mockAct).toHaveBeenCalledWith('toggle', { machine: '[0xg1]' });
  });

  it('FusionInjectorControl handles empty, global toggle, global rate, and per-injector toggle', () => {
    mockData = { id: 'R-UST-1', injectors: [] };
    act(() => root.render(<FusionInjectorControl />));
    expect(container.textContent).toContain('No fuel injectors connected.');

    mockData = {
      id: 'R-UST-1',
      injectors: [
        {
          id: '#1',
          ref: '[0xi1]',
          injecting: true,
          has_fuel: true,
          fueltype: 'deuterium',
          depletion: 30,
          injection_rate: 50,
        },
      ],
    };
    act(() => root.render(<FusionInjectorControl />));
    expect(container.textContent).toContain('70% (30% depleted)');

    act(() => findButton(container, 'Toggle All').click());
    expect(mockAct).toHaveBeenCalledWith('global_toggle');
    act(() => findButton(container, 'Apply All').click());
    expect(mockAct).toHaveBeenCalledWith('global_rate', { value: 50 });
    act(() => findButton(container, 'Online').click());
    expect(mockAct).toHaveBeenCalledWith('toggle_injecting', {
      machine: '[0xi1]',
    });
  });

  it('KineticHarvester handles empty, power toggle, harvest toggle, and eject', () => {
    mockData = { id: 'unset', linked: false, status: false, materials: [] };
    act(() => root.render(<KineticHarvester />));
    expect(container.textContent).toContain('No materials available.');

    mockData = {
      id: 'R-UST-1',
      linked: true,
      status: true,
      materials: [
        { material: 'iron', rawamount: 5000, amount: 2, harvest: true },
      ],
    };
    act(() => root.render(<KineticHarvester />));
    act(() => findButton(container, 'Online').click());
    expect(mockAct).toHaveBeenCalledWith('toggle_power');
    act(() => findButton(container, 'Collecting').click());
    expect(mockAct).toHaveBeenCalledWith('toggle_harvest', {
      material: 'iron',
    });
    act(() => findButton(container, 'Eject').click());
    expect(mockAct).toHaveBeenCalledWith('remove_mat', { material: 'iron' });
  });

  it('SupermatterCrystal renders nominal gauges and detonating hazard banner', () => {
    mockData = {
      integrity_percentage: 95,
      ambient_temp: 3200,
      ambient_pressure: 101,
      critical_temperature: 5000,
      detonating: false,
      energy: 420.5,
      shutdown_phase: 0,
    };
    act(() => root.render(<SupermatterCrystal />));
    expect(container.textContent).toContain('95%');
    expect(container.textContent).toContain('3200 K');
    expect(container.textContent).toContain('420.5 MeV/cm³');

    mockData = { ...mockData, detonating: true };
    act(() => root.render(<SupermatterCrystal />));
    expect(container.textContent).toContain('CRYSTAL DELAMINATING');
  });

  it('NtnetRelay handles DoS crash recovery confirm and normal controls', () => {
    mockData = {
      relay_id: 42,
      enabled: true,
      dos_capacity: 500,
      dos_overload: 510,
      dos_crashed: true,
      portable_drive: true,
      banned_count: 2,
    };
    act(() => root.render(<NtnetRelay />));
    expect(container.textContent).toContain('NETWORK BUFFERS OVERLOADED');
    act(() => findButton(container, 'Purge Buffered Traffic').click());
    expect(mockAct).not.toHaveBeenCalled();
    act(() => findButton(container, 'Purge buffers?').click());
    expect(mockAct).toHaveBeenCalledWith('restart');

    mockAct.mockClear();
    mockData = { ...mockData, dos_crashed: false, dos_overload: 100 };
    act(() => root.render(<NtnetRelay />));
    act(() => findButton(container, 'Enabled').click());
    expect(mockAct).toHaveBeenCalledWith('toggle');
    act(() => findButton(container, 'Eject').click());
    expect(mockAct).toHaveBeenCalledWith('eject_drive');
    mockAct.mockClear();
    act(() => findButton(container, 'Purge Blacklist').click());
    expect(mockAct).not.toHaveBeenCalled();
    act(() => findButton(container, 'Purge blacklist?').click());
    expect(mockAct).toHaveBeenCalledWith('purge');
  });
});
