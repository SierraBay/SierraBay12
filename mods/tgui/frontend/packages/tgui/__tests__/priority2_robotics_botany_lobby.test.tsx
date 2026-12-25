import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import { AccountsDatabase } from '../interfaces/AccountsDatabase';
import { AiCard } from '../interfaces/AiCard';
import { Biogenerator } from '../interfaces/Biogenerator';
import { CrewManifest } from '../interfaces/CrewManifest';
import { DnaForensics } from '../interfaces/DnaForensics';
import { JanitorCart } from '../interfaces/JanitorCart';
import { JoinPanel } from '../interfaces/JoinPanel';
import { RobotControl } from '../interfaces/RobotControl';
import { RoboticsFabricator } from '../interfaces/RoboticsFabricator';
import { SeedStorage } from '../interfaces/SeedStorage';

let mockData: Record<string, unknown>;
const mockAct = jest.fn();

jest.mock('../backend', () => {
  Object.assign(globalThis, {
    Byond: { windowId: 'tgui-window-p2-a', winset: jest.fn() },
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

jest.mock('../layouts/NtosWindow', () => {
  const NtosWindow = (props) => <div>{props.children}</div>;
  NtosWindow.Content = (props) => <div>{props.children}</div>;
  return { NtosWindow };
});

function findButton(container: HTMLElement, text: string): HTMLElement {
  const buttons = Array.from(container.querySelectorAll('.Button, button'));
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

function setInputValue(input: HTMLInputElement, value: string): void {
  const setter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value',
  )?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('Priority 2 TGUI interfaces (Robotics, AI, Botany, Economy, Lobby)', () => {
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

  it('RobotControl handles empty state, lockdown/hack confirms, message, and robot read-only', () => {
    mockData = { robots: [], is_robot: false };
    act(() => root.render(<RobotControl />));
    expect(container.textContent).toContain('No linked synthetics detected.');

    mockData = {
      is_ai: true,
      is_robot: false,
      robots: [
        {
          ref: '[0x1]',
          name: 'Cyborg-1',
          location: 'Robotics (10, 12)',
          status: 'Operational',
          locked_down: false,
          responding: true,
          cell: true,
          cell_capacity: 15000,
          cell_current: 12000,
          cell_percentage: 80,
          module: 'Engineering',
          master_ai: 'SHODAN',
          can_lockdown: true,
          hackable: true,
          hacked: false,
        },
        {
          ref: '[0x2]',
          name: 'Cyborg-2',
          location: 'Unknown',
          status: 'Not Responding',
          locked_down: false,
          responding: false,
          cell: false,
          cell_capacity: 0,
          cell_current: 0,
          cell_percentage: 0,
          module: 'None',
          master_ai: 'None',
          can_lockdown: false,
          hackable: false,
          hacked: false,
        },
      ],
    };
    act(() => root.render(<RobotControl />));
    expect(container.textContent).toContain('Not Installed');
    expect(container.textContent).toContain('80%');

    act(() => findButton(container, 'Message').click());
    expect(mockAct).toHaveBeenCalledWith('message', { ref: '[0x1]' });

    mockAct.mockClear();
    act(() => findButton(container, 'Lockdown').click());
    expect(mockAct).not.toHaveBeenCalled();
    act(() => findButton(container, 'Lock down?').click());
    expect(mockAct).toHaveBeenCalledWith('lockdown', { ref: '[0x1]' });

    mockAct.mockClear();
    act(() => findButton(container, 'Hack').click());
    expect(mockAct).not.toHaveBeenCalled();
    act(() => findButton(container, 'Hack unit?').click());
    expect(mockAct).toHaveBeenCalledWith('hack', { ref: '[0x1]' });

    const filterInput = container.querySelector('input') as HTMLInputElement;
    act(() => setInputValue(filterInput, 'nomatch'));
    expect(container.textContent).toContain(
      'No units match the current filter.',
    );
  });

  it('RoboticsFabricator handles unlinked files, categories, build queue, and eject', () => {
    mockData = { has_files: false, buildable: [], materials: [], queue: [] };
    act(() => root.render(<RoboticsFabricator />));
    expect(container.textContent).toContain('No research database linked.');

    mockData = {
      machine_name: 'Exosuit Fabricator',
      has_files: true,
      busy: true,
      speed: 2,
      mat_efficiency_percent: 75,
      current: 'Ripley Torso',
      builtperc: 40,
      queue: [{ index: 2, name: 'Ripley Arm' }],
      categories: ['Ripley', 'Tools'],
      category: 'Ripley',
      manufacturers: [{ id: 'nt', company: 'NanoTrasen' }],
      manufacturer: 'nt',
      buildable: [
        {
          id: '[0xd1]',
          name: 'Ripley Torso',
          category: 'Ripley',
          costs: [{ name: 'Steel', amount: 2000 }],
          time: '00:20',
          can_build: true,
        },
        {
          id: '[0xd2]',
          name: 'Flash',
          category: 'Tools',
          costs: [{ name: 'Steel', amount: 500 }],
          time: '00:05',
          can_build: false,
        },
      ],
      materials: [{ id: 'steel', name: 'Steel', amount: 25000 }],
      maxres: 200000,
      sync: 'Sync complete.',
    };
    act(() => root.render(<RoboticsFabricator />));
    expect(container.textContent).toContain('Ripley Torso');
    expect(container.textContent).not.toContain('Flash');
    expect(container.textContent).toContain('40%');

    act(() => findButton(container, 'Sync').click());
    expect(mockAct).toHaveBeenCalledWith('sync');
    act(() => findButton(container, 'Tools').click());
    expect(mockAct).toHaveBeenCalledWith('category', { category: 'Tools' });
    act(() => findButton(container, 'Queue').click());
    expect(mockAct).toHaveBeenCalledWith('build', { id: '[0xd1]' });
    act(() => findButton(container, 'Cancel').click());
    expect(mockAct).toHaveBeenCalledWith('remove', { index: 1 });
    act(() => findButton(container, 'x5').click());
    expect(mockAct).toHaveBeenCalledWith('eject', {
      material: 'steel',
      amount: 5,
    });
    act(() => findButton(container, 'NanoTrasen').click());
    expect(mockAct).toHaveBeenCalledWith('manufacturer', {
      manufacturer: 'nt',
    });
  });

  it('AiCard handles empty, active laws, toggles, wipe confirm, and flushing states', () => {
    mockData = { has_ai: false };
    act(() => root.render(<AiCard />));
    expect(container.textContent).toContain('No AI detected on storage card.');

    mockData = {
      has_ai: true,
      name: 'ORACLE',
      hardware_integrity: 92,
      backup_capacitor: 100,
      radio: true,
      wireless: false,
      operational: true,
      flushing: false,
      laws: [{ index: 1, law: 'Protect the crew.' }],
    };
    act(() => root.render(<AiCard />));
    expect(container.textContent).toContain('Protect the crew.');
    expect(container.textContent).toContain('92%');

    act(() => findButton(container, 'Enabled').click());
    expect(mockAct).toHaveBeenCalledWith('radio', { enable: 0 });
    act(() => findButton(container, 'Disabled').click());
    expect(mockAct).toHaveBeenCalledWith('wireless', { enable: 1 });

    mockAct.mockClear();
    act(() => findButton(container, 'Wipe AI').click());
    expect(mockAct).not.toHaveBeenCalled();
    act(() => findButton(container, 'Wipe AI?').click());
    expect(mockAct).toHaveBeenCalledWith('wipe');

    mockData = { ...mockData, flushing: true };
    act(() => root.render(<AiCard />));
    expect(container.textContent).toContain('AI wipe in progress...');
  });

  it('SeedStorage renders scanner columns, filters, vend, and purge confirm', () => {
    mockData = { scanner: [], seeds: [] };
    act(() => root.render(<SeedStorage />));
    expect(container.textContent).toContain('No seeds available in storage.');

    mockData = {
      scanner: ['stats', 'temperature', 'light', 'soil'],
      seeds: [
        {
          id: 7,
          name: 'Tomato',
          variety: 12,
          amount: 5,
          traits: {
            endurance: 100,
            yield: 4,
            maturation: 6,
            production: 4,
            potency: 20,
            harvest: true,
            ideal_heat: 293,
            ideal_light: 5,
            nutrient_consumption: 'Normal',
            water_consumption: 'High',
          },
          binary_traits: [{ label: 'Bioluminescent', tone: 'info' }],
        },
      ],
    };
    act(() => root.render(<SeedStorage />));
    expect(container.textContent).toContain('Tomato');
    expect(container.textContent).toContain('Bioluminescent');
    expect(container.textContent).toContain('293K');

    act(() => findButton(container, 'Vend').click());
    expect(mockAct).toHaveBeenCalledWith('vend', { id: 7 });

    mockAct.mockClear();
    act(() => findButton(container, 'Purge').click());
    expect(mockAct).not.toHaveBeenCalled();
    act(() => findButton(container, 'Purge?').click());
    expect(mockAct).toHaveBeenCalledWith('purge', { id: 7 });
  });

  it('Biogenerator handles states, tabs, create, activate, and detach', () => {
    mockData = {
      state: 0,
      points: 80,
      ingredients: 3,
      capacity: 10,
      has_beaker: true,
      beaker_name: 'beaker',
      types: [
        {
          type_name: 'Food',
          products: [
            { product_index: 1, name: 'milk', cost: 50 },
            { product_index: 2, name: 'egg box', cost: 300 },
          ],
        },
        {
          type_name: 'Leather',
          products: [{ product_index: 1, name: 'wallet', cost: 100 }],
        },
      ],
    };
    act(() => root.render(<Biogenerator />));
    act(() => findButton(container, 'Activate').click());
    expect(mockAct).toHaveBeenCalledWith('activate');
    act(() => findButton(container, 'Detach').click());
    expect(mockAct).toHaveBeenCalledWith('detach');
    act(() => findButton(container, 'Generate').click());
    expect(mockAct).toHaveBeenCalledWith('create', {
      type: 'Food',
      product_index: 1,
    });

    mockData = { ...mockData, state: 2, has_beaker: false };
    act(() => root.render(<Biogenerator />));
    expect(container.textContent).toContain('No beaker inside.');

    mockData = { ...mockData, state: 3 };
    act(() => root.render(<Biogenerator />));
    expect(container.textContent).toContain('Creation is complete.');
    act(() => findButton(container, 'Return to Menu').click());
    expect(mockAct).toHaveBeenCalledWith('return');
  });

  it('AccountsDatabase covers locked, list, create form, detail, and revoke payroll confirm', () => {
    mockData = {
      id_inserted: false,
      id_card: 'Insert ID Card',
      access_level: false,
      machine_id: 'AccDB #1',
    };
    act(() => root.render(<AccountsDatabase />));
    expect(container.textContent).toContain(
      'Insert an authorized Command ID card',
    );
    act(() => findButton(container, 'Insert').click());
    expect(mockAct).toHaveBeenCalledWith('insert_card');

    mockData = {
      ...mockData,
      id_inserted: true,
      id_card: 'Alice, HoP',
      access_level: true,
      station_account_number: 1000,
      station_account_money: 50000,
      fund_cap: 1000000,
      currency: '$',
      accounts: [
        {
          account_number: 1234,
          owner_name: 'Bob',
          money: 450,
          suspended: false,
          account_index: 1,
        },
      ],
    };
    act(() => root.render(<AccountsDatabase />));
    act(() => findButton(container, '#1234').click());
    expect(mockAct).toHaveBeenCalledWith('view_account_detail', {
      account_index: 1,
    });

    mockData = {
      ...mockData,
      creating_new_account: true,
    };
    act(() => root.render(<AccountsDatabase />));
    const inputs = container.querySelectorAll('input');
    act(() => setInputValue(inputs[0], 'Charlie'));
    act(() => findButton(container, 'Create Account').click());
    expect(mockAct).toHaveBeenCalledWith('finalise_create_account', {
      holder_name: 'Charlie',
      starting_funds: 0,
    });

    mockAct.mockClear();
    mockData = {
      ...mockData,
      creating_new_account: false,
      detailed_account_view: true,
      account_number: 1234,
      owner_name: 'Bob',
      money: 450,
      suspended: false,
      transactions: [],
    };
    act(() => root.render(<AccountsDatabase />));
    act(() => findButton(container, 'Suspend').click());
    expect(mockAct).toHaveBeenCalledWith('toggle_suspension');

    mockAct.mockClear();
    act(() => findButton(container, 'Revoke').click());
    expect(mockAct).not.toHaveBeenCalled();
    act(() => findButton(container, 'Revoke payroll?').click());
    expect(mockAct).toHaveBeenCalledWith('revoke_payroll');
  });

  it('JanitorCart renders bucket level and fixed slots', () => {
    mockData = {
      name: 'Janitorial Cart',
      water_volume: 90,
      water_max: 180,
      bag: 'Trash bag',
      mop: null,
      spray: 'Space cleaner',
      replacer: null,
      signs_count: 2,
      signs_max: 4,
    };
    act(() => root.render(<JanitorCart />));
    expect(container.textContent).toContain('90 / 180 u');
    expect(container.textContent).toContain('Trash bag');
    expect(container.textContent).toContain('2 / 4');

    const takeButtons = Array.from(
      container.querySelectorAll('.Button'),
    ).filter((b) => b.textContent?.includes('Take')) as HTMLElement[];
    act(() => takeButtons[0].click());
    expect(mockAct).toHaveBeenCalledWith('take', { item: 'garbage' });
    act(() => takeButtons[4].click());
    expect(mockAct).toHaveBeenCalledWith('take', { item: 'sign' });
  });

  it('DnaForensics handles unpowered, closed sample scan, halt, and complete', () => {
    mockData = { powered: false };
    act(() => root.render(<DnaForensics />));
    expect(container.textContent).toContain('Scanner unpowered.');

    mockData = {
      powered: true,
      scan_progress: 0,
      scanning: false,
      bloodsamp: 'swab',
      bloodsamp_desc: 'Red blood trace',
      lidstate: true,
    };
    act(() => root.render(<DnaForensics />));
    act(() => findButton(container, 'Begin Scan').click());
    expect(mockAct).toHaveBeenCalledWith('scanItem');
    act(() => findButton(container, 'Open Lid').click());
    expect(mockAct).toHaveBeenCalledWith('toggleLid');
    act(() => findButton(container, 'Eject').click());
    expect(mockAct).toHaveBeenCalledWith('ejectItem');

    mockData = { ...mockData, scanning: false, scan_progress: 100 };
    act(() => root.render(<DnaForensics />));
    expect(container.textContent).toContain('Scan completed successfully.');
  });

  it('JoinPanel renders departments, evac banner, submaps, and exact act payloads', () => {
    mockData = {
      duration: '01:15',
      code: 'The SEV Torch is currently undergoing crew transfer procedures.',
      jobs: [
        {
          name: 'Command',
          color: '#aac1ee',
          jobs: [
            {
              title: 'Captain',
              head: true,
              positions: 0,
              total: 1,
              active: 0,
              canpick: true,
            },
          ],
        },
        {
          name: 'Engineering',
          color: '#ffd699',
          colBreak: 1,
          jobs: [
            {
              title: 'Engineer',
              head: false,
              positions: 2,
              total: 2,
              active: 2,
              canpick: false,
            },
          ],
        },
      ],
      otherJobs: [
        {
          name: 'Outpost (Away)',
          ref: '[0xsub1]',
          jobs: [
            {
              title: 'Scout',
              job_key: 'scout',
              head: false,
              positions: 0,
              total: 1,
              active: 0,
              canpick: true,
            },
          ],
        },
      ],
    };
    act(() => root.render(<JoinPanel />));
    expect(container.textContent).toContain('01:15');
    expect(container.textContent).toContain('crew transfer procedures');

    act(() => findButton(container, 'Captain').click());
    expect(mockAct).toHaveBeenCalledWith('select_job', { title: 'Captain' });
    act(() => findButton(container, 'Scout').click());
    expect(mockAct).toHaveBeenCalledWith('join_submap', {
      submap_ref: '[0xsub1]',
      job_key: 'scout',
    });
  });

  it('CrewManifest reuses CrewManifestBody cleanly for lobby and ghost views', () => {
    mockData = {
      station_name: 'SEV Torch',
      ooc: true,
      departments: [
        {
          id: 'command',
          name: 'Heads of Staff',
          entries: [{ name: 'Jane Doe', rank: 'Captain', status: 'Active' }],
        },
      ],
    };
    act(() => root.render(<CrewManifest />));
    expect(container.textContent).toContain('Heads of Staff');
    expect(container.textContent).toContain('Jane Doe');
    expect(container.textContent).toContain('Captain');
  });
});
