import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import { AirControlConsole } from '../interfaces/AirControlConsole';
import { BrigTimer } from '../interfaces/BrigTimer';
import { Gps } from '../interfaces/Gps';
import { HardsuitController } from '../interfaces/HardsuitController';
import { ShieldWallGen } from '../interfaces/ShieldWallGen';
import { StasisPod } from '../interfaces/StasisPod';
import { TurretControl } from '../interfaces/TurretControl';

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

function findButtonByIcon(
  container: HTMLElement,
  iconClass: string,
): HTMLElement {
  const match = Array.from(container.querySelectorAll('.Button')).find((el) =>
    el.querySelector(`.${iconClass}`),
  );
  if (!match) {
    throw new Error(`Button with icon "${iconClass}" not found`);
  }
  return match as HTMLElement;
}

function setInputValue(input: HTMLInputElement, value: string): void {
  const setter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value',
  )?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('Priority 1 upstream-adapted TGUI interfaces', () => {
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

  it('AirControlConsole renders empty sensor state cleanly', () => {
    mockData = {
      sensor_present: false,
      refreshing_sensor: false,
      has_control: false,
      gasses: [],
    };
    act(() => root.render(<AirControlConsole />));
    expect(container.textContent).toContain(
      'No connected gas sensors reporting.',
    );
  });

  it('AirControlConsole renders two-column controls, fuel injection, and settings', () => {
    mockData = {
      sensor_present: true,
      sensor_name: 'N2 Mix Tank',
      sensor_pressure: 101.3,
      sensor_temperature: 293.15,
      gasses: [
        { symbol: 'N2', percent: 79.0 },
        { symbol: 'O2', percent: 21.0 },
      ],
      has_control: true,
      automation: 0,
      is_fuel_injection: true,
      device_tag: 'inj_1',
      device_present: true,
      device_power: false,
      on_temperature: 1200,
      cutoff_temperature: 2000,
      input_tag: 'in_1',
      input_present: true,
      in_power: true,
      atmos_volume: 700,
      input_flow_setting: 200,
      input_flow_rate: 185.5,
      output_tag: 'out_1',
      output_present: true,
      out_power: false,
      out_pressure_mode: false,
      max_pump_pressure: 4500,
      out_pressure_setting: 2500,
      default_pressure_setting: 4559.6,
      frequency: 1441,
      frequency_display: '144.1',
      sensor_tag: 'sens_1',
    };

    act(() => root.render(<AirControlConsole />));
    expect(container.textContent).toContain('N2 Mix Tank');
    expect(container.textContent).toContain('101 kPa');
    expect(container.textContent).toContain('N2');
    expect(container.textContent).toContain('79.00%');
    expect(container.textContent).toContain('O2');
    expect(container.textContent).toContain('21.00%');
    expect(container.textContent).not.toContain('<sub>');

    act(() => findButton(container, 'Auto: Offline').click());
    expect(mockAct).toHaveBeenCalledWith('toggle_automation');

    act(() => findButton(container, 'Injecting').click());
    expect(mockAct).toHaveBeenCalledWith('in_toggle_injector');

    act(() => findButton(container, 'Hold').click());
    expect(mockAct).toHaveBeenCalledWith('out_toggle_power');

    const settingsTab = Array.from(container.querySelectorAll('.Tab')).find(
      (el) => el.textContent?.includes('Settings'),
    ) as HTMLElement;
    act(() => settingsTab.click());
    expect(container.textContent).toContain('144.1 MHz');
    expect(container.textContent).toContain('Device Tag');

    act(() => findButton(container, 'Toggle').click());
    expect(mockAct).toHaveBeenCalledWith('toggle_pressure_mode');

    const freqInput = container.querySelector('input') as HTMLInputElement;
    act(() => setInputValue(freqInput, '1438'));
    act(() => findButton(container, 'Set').click());
    expect(mockAct).toHaveBeenCalledWith('set_frequency', { value: 1438 });
  });

  it('AirControlConsole handles external pressure mode default button', () => {
    mockData = {
      sensor_present: true,
      sensor_name: 'Supermatter Core',
      sensor_pressure: 3200,
      sensor_temperature: 420,
      gasses: [{ symbol: 'CO2', percent: 100 }],
      has_control: true,
      output_tag: 'core_out',
      output_present: true,
      out_power: true,
      out_pressure_mode: true,
      external_pressure: 4500,
      default_pressure_setting: 4559.6,
      max_pump_pressure: 10000,
    };
    act(() => root.render(<AirControlConsole />));
    expect(container.textContent).toContain('3200 kPa');
    act(() => findButton(container, 'Default').click());
    expect(mockAct).toHaveBeenCalledWith('s_set_default');
  });

  it('TurretControl renders locked and emagged states', () => {
    mockData = {
      mode: 'panel',
      area_name: 'Armory',
      access: false,
      locked: true,
      emagged: true,
      enabled: false,
      lethal: false,
      settings: [],
    };
    act(() => root.render(<TurretControl />));
    expect(container.textContent).toContain('Behavior controls are locked');
    expect(container.textContent).toContain('Armory');
    expect(container.textContent).toContain('compromised');
  });

  it('TurretControl uses segmented confirms and checkbox targeting rules', () => {
    mockData = {
      mode: 'turret',
      access: true,
      locked: false,
      enabled: false,
      is_lethal: true,
      lethal: false,
      settings: [
        {
          category: 'Check Arrest Status',
          setting: 'check_arrest',
          value: true,
        },
        {
          category: 'Attack Robots and Drones',
          setting: 'attack_robots',
          value: false,
        },
      ],
    };
    act(() => root.render(<TurretControl />));

    act(() => findButton(container, 'Enable').click());
    expect(mockAct).not.toHaveBeenCalledWith('command', {
      command: 'enable',
      value: 1,
    });
    act(() => findButton(container, 'Arm Turrets?').click());
    expect(mockAct).toHaveBeenCalledWith('command', {
      command: 'enable',
      value: 1,
    });

    act(() => findButton(container, 'Lethal').click());
    expect(mockAct).not.toHaveBeenCalledWith('command', {
      command: 'lethal',
      value: 1,
    });
    act(() => findButton(container, 'Arm Lethal?').click());
    expect(mockAct).toHaveBeenCalledWith('command', {
      command: 'lethal',
      value: 1,
    });

    act(() => findButton(container, 'Check Arrest Status').click());
    expect(mockAct).toHaveBeenCalledWith('command', {
      command: 'check_arrest',
      value: 0,
    });
    act(() => findButton(container, 'Attack Robots and Drones').click());
    expect(mockAct).toHaveBeenCalledWith('command', {
      command: 'attack_robots',
      value: 1,
    });
  });

  it('TurretControl disarms active lethal turret in one click', () => {
    mockData = {
      mode: 'panel',
      access: true,
      locked: false,
      enabled: true,
      is_lethal: true,
      lethal: true,
      settings: [],
    };
    act(() => root.render(<TurretControl />));
    act(() => findButton(container, 'Disabled').click());
    expect(mockAct).toHaveBeenCalledWith('command', {
      command: 'enable',
      value: 0,
    });
    act(() => findButton(container, 'Stun').click());
    expect(mockAct).toHaveBeenCalledWith('command', {
      command: 'lethal',
      value: 0,
    });
  });

  it('HardsuitController renders offline and AI override states', () => {
    mockData = { interfacelock: true, malf: 0 };
    act(() => root.render(<HardsuitController />));
    expect(container.textContent).toContain('Hardsuit Interface Offline');

    mockData = { interfacelock: false, malf: 0, aicontrol: true, ai: false };
    act(() => root.render(<HardsuitController />));
    expect(container.textContent).toContain(
      'Hardsuit Control Overridden by AI',
    );
  });

  it('HardsuitController renders MODsuit-style sections and module table', () => {
    mockData = {
      primarysystem: 'Chem Injector',
      unsealed: false,
      sealing: false,
      helmet: 'engineering hardsuit helmet',
      helmet_deployed: true,
      gauntlets: 'engineering hardsuit gauntlets',
      gauntlets_deployed: true,
      boots: 'engineering hardsuit boots',
      boots_deployed: true,
      chest: 'engineering hardsuit chestpiece',
      chest_deployed: true,
      charge: 8500,
      maxcharge: 10000,
      coverlock: true,
      securitycheck: true,
      emagged: false,
      aioverride: false,
      tank: true,
      tankPressure: 820,
      releasePressure: 101,
      defaultReleasePressure: 101,
      maxReleasePressure: 202,
      valveOpen: false,
      maskConnected: true,
      modules: [
        {
          index: 1,
          name: 'Chem Injector',
          desc: 'Dispenses medical reagents.',
          can_use: true,
          can_select: true,
          can_toggle: true,
          is_active: false,
          is_primary: true,
          engagecost: 50,
          activecost: 10,
          passivecost: 0,
          engagestring: 'Inject',
          activatestring: 'Activate',
          deactivatestring: 'Deactivate',
          damage: 1,
          charges: [
            { caption: 'tricordrazine (30)', index: 'tricordrazine' },
            { caption: 'inaprovaline (20)', index: 'inaprovaline' },
          ],
          chargetype: 'tricordrazine',
        },
      ],
    };

    act(() => root.render(<HardsuitController />));
    expect(container.textContent).toContain('8500 / 10000');
    expect(container.textContent).toContain('820 kPa');
    expect(container.textContent).toContain('Chem Injector (Damaged)');

    act(() => findButton(container, 'Active').click());
    expect(mockAct).toHaveBeenCalledWith('toggle_seals');

    act(() => findButton(container, 'Valve Shut').click());
    expect(mockAct).toHaveBeenCalledWith('toggle_valve');

    act(() => findButton(container, 'Inject').click());
    expect(mockAct).toHaveBeenCalledWith('interact_module', {
      index: 1,
      mode: 'engage',
    });

    act(() => findButton(container, 'Selected').click());
    expect(mockAct).toHaveBeenCalledWith('interact_module', {
      index: 1,
      mode: 'select',
    });

    act(() => findButton(container, 'Activate').click());
    expect(mockAct).toHaveBeenCalledWith('interact_module', {
      index: 1,
      mode: 'activate',
    });

    act(() => findButton(container, 'inaprovaline (20)').click());
    expect(mockAct).toHaveBeenCalledWith('interact_module', {
      index: 1,
      mode: 'select_charge_type',
      charge_type: 'inaprovaline',
    });

    act(() => findButton(container, 'Retract').click());
    expect(mockAct).toHaveBeenCalledWith('toggle_piece', { piece: 'helmet' });
  });

  it('ShieldWallGen handles two-column telemetry and confirmed shutdown', () => {
    mockData = {
      active: 0,
      online: false,
      initializing: false,
      powered: true,
      anchored: true,
      locked: false,
      draw: 30000,
      current_draw: 1200,
      power: 50000,
      maxpower: 50000,
    };
    act(() => root.render(<ShieldWallGen />));
    expect(container.textContent).toContain('50.0 / 50.0 kW');
    act(() => findButton(container, 'Activate').click());
    expect(mockAct).toHaveBeenCalledWith('toggle');

    mockAct.mockClear();
    mockData = { ...mockData, active: 2, online: true, current_draw: 25200 };
    act(() => root.render(<ShieldWallGen />));
    act(() => findButton(container, 'Shut Down').click());
    expect(mockAct).not.toHaveBeenCalled();
    act(() => findButton(container, 'Shut Down?').click());
    expect(mockAct).toHaveBeenCalledWith('toggle');
  });

  it('StasisPod renders Sleeper-style vitals, damage breakdown, and plain lines', () => {
    mockData = {
      power: true,
      stasis_multiplier: 20,
      has_occupant: false,
      trained: true,
      scan_lines: [],
    };
    act(() => root.render(<StasisPod />));
    expect(container.textContent).toContain('The stasis pod is unoccupied.');

    mockData = {
      power: false,
      stasis_multiplier: 20,
      has_occupant: true,
      occupant_name: 'Jane Doe',
      occupant_stat: 1,
      trained: true,
      scan_lines: [],
    };
    act(() => root.render(<StasisPod />));
    expect(container.textContent).toContain('Stasis field offline');
    expect(container.textContent).toContain('Unconscious');
    act(() => findButton(container, 'Eject').click());
    expect(mockAct).toHaveBeenCalledWith('eject');

    mockAct.mockClear();
    mockData = {
      power: true,
      stasis_multiplier: 20,
      has_occupant: true,
      occupant_name: 'John Smith',
      occupant_dead: false,
      occupant_stat: 1,
      health: 62,
      max_health: 100,
      oxy_loss: 12.5,
      tox_loss: 0,
      burn_loss: 15,
      brute_loss: 10.5,
      trained: true,
      scan_lines: [
        { text: 'Brain activity: normal.', tone: 'plain', bold: false },
        { text: 'Severe blood loss detected.', tone: 'bad', bold: true },
      ],
    };
    act(() => root.render(<StasisPod />));
    expect(container.textContent).toContain('62%');
    expect(container.textContent).toContain('OXY 12.5');
    expect(container.textContent).toContain('BRN 15.0');
    expect(container.textContent).toContain('Severe blood loss detected.');
    expect(container.innerHTML).not.toContain('scan_danger');
    act(() => findButton(container, 'Eject').click());
    expect(mockAct).not.toHaveBeenCalled();
    act(() => findButton(container, 'Eject?').click());
    expect(mockAct).toHaveBeenCalledWith('eject');

    mockData = { ...mockData, trained: false };
    act(() => root.render(<StasisPod />));
    expect(container.textContent).toContain('Trained medical skill required');
  });

  it('Gps groups signals into Collapsible tables with direction arrows and waypoint actions', () => {
    mockData = { tracking: false, emped: true, gps_tag: 'MED1' };
    act(() => root.render(<Gps />));
    expect(container.textContent).toContain('electromagnetic pulse');

    mockData = {
      tracking: true,
      emped: false,
      gps_tag: 'MED1',
      my_area_name: 'Medbay',
      hide_signal: false,
      can_hide_signal: true,
      has_location: true,
      curr_x: 100,
      curr_y: 120,
      curr_z: 2,
      local_mode: false,
      gps_list: [
        {
          gps_ref: '[0x1]',
          gps_tag: 'ENG0',
          is_special_gps_marker: false,
          being_tracked: true,
          showing_label: true,
          color: '#00ffff',
          area_name: 'Engineering',
          direction: 'NE',
          degrees: 45,
          distX: 10,
          distY: 10,
          distance: 10,
          local: true,
          x: 110,
          y: 130,
          z: 2,
        },
        {
          gps_ref: '[0x2]',
          gps_tag: 'MIN1',
          is_special_gps_marker: true,
          being_tracked: false,
          showing_label: false,
          color: '#00ffff',
          area_name: 'Mining Outpost',
          direction: 'W',
          degrees: 270,
          distX: -50,
          distY: 0,
          distance: 50,
          local: false,
          x: 50,
          y: 120,
          z: 4,
        },
      ],
    };
    act(() => root.render(<Gps />));
    expect(container.textContent).toContain('Detected Signals (2)');
    expect(container.textContent).toContain('Tracked Waypoints (1)');
    expect(container.textContent).toContain('Beacons & Markers (1)');
    expect(container.textContent).toContain('Z-Lvl 4');

    act(() => findButton(container, 'Broad Band').click());
    expect(mockAct).toHaveBeenCalledWith('range');

    act(() => findButton(container, 'Visible').click());
    expect(mockAct).toHaveBeenCalledWith('hide');

    act(() => findButton(container, 'Label On').click());
    expect(mockAct).toHaveBeenCalledWith('track_label', { ref: '[0x1]' });

    act(() => findButton(container, 'Track').click());
    expect(mockAct).toHaveBeenCalledWith('start_track', { ref: '[0x2]' });

    act(() => findButton(container, 'Tracking').click());
    expect(mockAct).toHaveBeenCalledWith('stop_track', { ref: '[0x1]' });

    act(() => findButtonByIcon(container, 'fa-palette').click());
    expect(mockAct).toHaveBeenCalledWith('track_color', { ref: '[0x1]' });

    const inputs = container.querySelectorAll('input');
    act(() => setInputValue(inputs[0], 'SEC9'));
    act(() => findButton(container, 'Set').click());
    expect(mockAct).toHaveBeenCalledWith('tag', { tag: 'SEC9' });

    act(() => setInputValue(inputs[1], 'nomatch'));
    expect(container.textContent).toContain('No signals match filter.');
    act(() => findButton(container, 'Reset').click());
    expect(container.textContent).toContain('Detected Signals (2)');
  });

  it('BrigTimer renders knob, presets, adjust, flashers, read-only, and SecMate linking', () => {
    mockData = {
      id: 'Cell 1',
      timing: false,
      minutes: 5,
      seconds: 0,
      time_left: 300,
      has_access: true,
      inoperable: false,
      flashes: [
        { ref: '[0x10]', name: 'Cell 1 Flasher', ready: true },
        { ref: '[0x11]', name: 'Cell 1 Backup Flash', ready: false },
      ],
      has_case_dossier: true,
      linked_offender: 'Alex Mercer',
      linked_minutes: 5,
      active_sentences: 2,
    };
    act(() => root.render(<BrigTimer />));
    expect(container.textContent).toContain('05:00');
    expect(container.textContent).toContain('Alex Mercer');

    act(() => findButton(container, '+1m').click());
    expect(mockAct).toHaveBeenCalledWith('adjust', { adjust: 600 });

    act(() => findButton(container, '-10s').click());
    expect(mockAct).toHaveBeenCalledWith('adjust', { adjust: -100 });

    act(() => findButton(container, 'Short (3m)').click());
    expect(mockAct).toHaveBeenCalledWith('preset', { preset: 'short' });

    act(() => findButton(container, 'Long (10m)').click());
    expect(mockAct).toHaveBeenCalledWith('preset', { preset: 'long' });

    act(() => findButton(container, 'Start').click());
    expect(mockAct).toHaveBeenCalledWith('toggle');

    act(() => findButton(container, 'Flash').click());
    expect(mockAct).toHaveBeenCalledWith('flash', { ref: '[0x10]' });

    act(() => findButton(container, 'Load (2)').click());
    expect(mockAct).toHaveBeenCalledWith('load_punishment');

    act(() => findButton(container, 'Clear').click());
    expect(mockAct).toHaveBeenCalledWith('clear_punishment');

    mockData = { ...mockData, timing: true, has_access: false };
    act(() => root.render(<BrigTimer />));
    expect(container.textContent).toContain('read-only');
  });
});
