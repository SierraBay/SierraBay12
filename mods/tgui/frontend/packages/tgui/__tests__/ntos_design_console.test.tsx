import { act } from 'react';
import { createRoot } from 'react-dom/client';

import { NtosDesignConsole } from '../interfaces/NtosDesignConsole';
import { NtosRoboticsDesign } from '../interfaces/NtosRoboticsDesign';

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

jest.mock('../layouts/Window', () => {
  const Window = (props) => (
    <div data-theme={props.theme} data-title={props.title}>
      {props.children}
    </div>
  );
  Window.Content = (props) => <div>{props.children}</div>;
  return { Window };
});

describe('NtosDesignConsole', () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;

  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    mockAct.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    mockData = {
      PC_device_theme: 'ntos_terminal',
      currency_short: 'Th',
      can_purchase_designs: 1,
      program_title: 'Robotics Design Console',
    };
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  const button = (label: string) =>
    Array.from(container.querySelectorAll<HTMLElement>('.Button')).find(
      (element) => element.textContent?.trim() === label,
    )!;

  it('uses the NTOS theme and keeps laptop orders on the selected fabricator', () => {
    Object.assign(mockData, {
      lite: 1,
      dt_screen: 'designs',
      has_server: 1,
      server_name: 'Science R&D',
      has_disk: 1,
      disk_read_only: 1,
      terminal_designs: [{ id: 'design', name: 'Manipulator' }],
      has_mech_fab: 1,
      mech_designs: [{ id: 'design', name: 'Manipulator' }],
    });
    act(() => root.render(<NtosDesignConsole />));
    expect(
      container.querySelector('[data-theme="ntos_terminal"]'),
    ).toBeTruthy();
    act(() => button('Save to disk').click());
    expect(mockAct).not.toHaveBeenCalled();
    act(() => button('Manipulator').click());
    expect(mockAct).toHaveBeenCalledWith('build_to_fab', {
      value: 'design',
      fab_target: 'mech',
      amount: 1,
    });
  });

  it('gates technology purchases and sends the selected node ID', () => {
    const node = {
      name: 'Chassis',
      price: 500,
      requirements: [],
      unlocks: [],
      can_buy: 0,
    };
    Object.assign(mockData, {
      screen: 'tech_trees',
      has_server: 1,
      has_science_account: 1,
      selected_corp_logo: 'ntlogo.png',
      corp_nodes: [
        {
          id: 'chassis',
          name: 'Chassis',
          icon: 'wrench',
          x: 20,
          y: 30,
          canunlock: 1,
        },
      ],
      selected_node_id: 'chassis',
      selected_node: node,
    });
    act(() => root.render(<NtosDesignConsole />));
    const techButton = container.querySelector<HTMLElement>(
      '[aria-label="Chassis"]',
    )!;
    expect(techButton.querySelector('.RndTree__sprite--wrench')).toBeTruthy();
    expect(container.querySelector('svg.RndTree__grid pattern')).toBeTruthy();
    expect(
      container.querySelector('.RndTree__watermark.RndTree__logo--ntlogo'),
    ).toBeTruthy();
    act(() => techButton.click());
    expect(mockAct).toHaveBeenCalledWith('select_corp_node', {
      value: 'chassis',
    });
    mockAct.mockClear();
    act(() => button('Purchase · 500 Th').click());
    expect(mockAct).not.toHaveBeenCalled();
    mockData.selected_node = { ...node, can_buy: 1 };
    act(() => root.render(<NtosDesignConsole />));
    act(() => button('Purchase · 500 Th').click());
    expect(mockAct).toHaveBeenCalledWith('buy_corp_node', { value: 'chassis' });
  });

  it('keeps navigation hidden while locked', () => {
    mockData.screen = 'locked';
    act(() => root.render(<NtosDesignConsole />));
    expect(button('Lab')).toBeUndefined();
    act(() => button('Unlock').click());
    expect(mockAct).toHaveBeenCalledWith('unlock');
  });

  it('renders the same catalog under the augmentation program title', () => {
    Object.assign(mockData, {
      program_title: 'Augmentation Design Console',
      lite: 1,
      dt_screen: 'designs',
      terminal_designs: [{ id: 'implant', name: 'Augmentation design' }],
    });
    act(() => root.render(<NtosDesignConsole />));
    expect(
      container.querySelector('[data-title="Augmentation Design Console"]'),
    ).toBeTruthy();
    expect(container.textContent).toContain('Augmentation design');
  });

  it('keeps the old robotics route usable with an already-running DM build', () => {
    delete mockData.program_title;
    delete mockData.can_purchase_designs;
    Object.assign(mockData, {
      screen: 'tech_trees',
      has_server: 1,
      has_science_account: 1,
      can_switch_account: 1,
      selected_node: {
        name: 'Chassis',
        price: 500,
        requirements: [],
        unlocks: [],
        can_buy: 1,
      },
    });
    act(() => root.render(<NtosRoboticsDesign />));
    expect(
      container.querySelector('[data-title="Robotics Design Console"]'),
    ).toBeTruthy();
    expect(button('Purchase · 500 Th')).toBeDefined();
  });

  it('omits purchase, account linking, and server switching on the public console', () => {
    Object.assign(mockData, {
      program_title: 'Common Design Console',
      screen: 'tech_trees',
      has_server: 1,
      server_name: 'Public R&D',
      has_science_account: 1,
      can_purchase_designs: 0,
      can_switch_account: 0,
      can_switch_server: 0,
      selected_node_id: 'published',
      selected_node: {
        name: 'Published designs',
        price: 500,
        requirements: [],
        unlocks: [{ text: 'Public design' }],
        can_buy: 1,
      },
    });
    act(() => root.render(<NtosDesignConsole />));
    expect(
      container.querySelector('[data-title="Common Design Console"]'),
    ).toBeTruthy();
    expect(container.textContent).toContain('Public design');
    expect(button('Purchase · 500 Th')).toBeUndefined();
    expect(button('Link account')).toBeUndefined();
    expect(button('Disconnect')).toBeUndefined();
    expect(button('Print invoice')).toBeUndefined();
  });

  it('shows tech level bars on Lab and guards Deconstruct with confirmation', () => {
    Object.assign(mockData, {
      screen: 'main',
      has_server: 1,
      server_name: 'core R&D server',
      has_disk: 1,
      disk_used: 83,
      disk_size: 128,
      has_robotics_fab: 1,
      has_mech_fab: 0,
      has_circuit_imprinter: 0,
      has_dest_analyzer: 1,
      tech_trees: [
        {
          id: 'mat',
          name: 'Materials',
          shortname: 'Materials',
          level: 3,
          maxlevel: 5,
        },
      ],
      destroy_data: {
        has_item: 1,
        item_name: 'Laser capacitor',
        can_spectral: 1,
        tech_data: [{ id: 'power', name: 'Power', level: 4 }],
      },
      report_tech_data: [
        { name: 'Materials', level: 3, compiled: 2, new_levels: 1, value: 5 },
      ],
      report_value: 75,
      can_compile: 1,
    });
    act(() => root.render(<NtosDesignConsole />));
    expect(container.textContent).toContain('Materials');
    expect(container.textContent).toContain('3/5');
    expect(container.textContent).toContain('83/128 GQ');
    expect(container.textContent).toContain('Online');
    expect(container.textContent).toContain('Offline');
    expect(container.textContent).toContain('Laser capacitor');

    act(() => button('Deconstruct').click());
    expect(mockAct).not.toHaveBeenCalledWith('deconstruct');
    act(() => button('Destroy item?').click());
    expect(mockAct).toHaveBeenCalledWith('deconstruct');
  });

  it('does not falsely label stations offline outside the Lab tab', () => {
    Object.assign(mockData, {
      screen: 'tech_trees',
      has_server: 1,
      has_disk: 0,
    });
    act(() => root.render(<NtosDesignConsole />));
    const roboTab = Array.from(
      container.querySelectorAll<HTMLElement>('.Tab'),
    ).find((el) => el.textContent?.includes('Robofabricator'))!;
    expect(roboTab.classList.contains('is-disabled')).toBe(false);
    const diskTab = Array.from(
      container.querySelectorAll<HTMLElement>('.Tab'),
    ).find((el) => el.textContent?.includes('Disk'))!;
    expect(diskTab.classList.contains('is-disabled')).toBe(true);
  });

  it('renders material hopper proportions and confirms Clear queue on fabricator', () => {
    Object.assign(mockData, {
      screen: 'robotics_fabricator',
      has_server: 1,
      queue: ['Left arm', 'Right arm'],
      device_current: 'Chassis',
      materials_data: {
        speed: 2,
        mat_efficiency: 1,
        mat_efficiency_percent: 100,
        mat_capacity: 100,
        materials: [
          { id: 'steel', name: 'Steel', amount: 20, ejectable: 1 },
          { id: 'glass', name: 'Glass', amount: 10, ejectable: 1 },
        ],
      },
      possible_designs: [
        {
          id: 'arm',
          data: {
            name: 'Cyborg arm',
            desc: 'Standard limb',
            adjust_materials: 1,
            materials: [{ id: 'steel', name: 'Steel', req: 5 }],
          },
          can_create: 4,
          banned: 0,
          missing_materials: [],
          missing_chemicals: [],
        },
      ],
    });
    act(() => root.render(<NtosDesignConsole />));
    expect(container.textContent).toContain('Used: 30');
    expect(container.textContent).toContain('Free: 70');
    const segs = container.querySelectorAll<HTMLElement>(
      '.DesignConsole__hopperSeg',
    );
    expect(segs.length).toBe(2);
    expect(segs[0].style.width).toBe('20%');
    expect(segs[1].style.width).toBe('10%');

    act(() => button('Build').click());
    expect(mockAct).toHaveBeenCalledWith('build', { value: 'arm', amount: 1 });
    mockAct.mockClear();

    act(() => button('Clear queue').click());
    expect(mockAct).not.toHaveBeenCalled();
    act(() => button('Clear all?').click());
    expect(mockAct).toHaveBeenCalledWith('clear_queue');
  });

  it('guards disk Delete with confirmation and displays corporations dossier', () => {
    Object.assign(mockData, {
      screen: 'disk_management_designs',
      has_disk: 1,
      has_server: 1,
      disk_designs: [{ id: 'd1', name: 'Servo' }],
    });
    act(() => root.render(<NtosDesignConsole />));
    act(() => button('Delete').click());
    expect(mockAct).not.toHaveBeenCalled();
    act(() => button('Delete?').click());
    expect(mockAct).toHaveBeenCalledWith('delete_disk_file', { value: 'd1' });

    mockAct.mockClear();
    mockData = {
      PC_device_theme: 'ntos',
      currency_short: 'Th',
      screen: 'corps',
      corporations: [{ id: 'nt', name: 'NanoTrasen', reputation: 35 }],
      selected_dialogue_corp_id: 'nt',
      selected_corp_dialogue: {
        name: 'NanoTrasen',
        reputation: 35,
        info: 'Priority contractor.',
      },
    };
    act(() => root.render(<NtosDesignConsole />));
    expect(container.textContent).toContain('Priority contractor.');
    expect(container.textContent).toContain('35/50');
  });

  it('renders preview icons for fabricator designs', () => {
    Object.assign(mockData, {
      screen: 'protolathe',
      has_server: 1,
      has_protolathe: 1,
      all_categories: ['Tools'],
      selected_category: 'Tools',
      materials_data: {
        speed: 1,
        mat_efficiency: 1,
        mat_efficiency_percent: 100,
        mat_capacity: 100,
        materials: [],
      },
      possible_designs: [
        {
          id: 'wrench',
          can_create: 1,
          banned: 0,
          missing_materials: [],
          missing_chemicals: [],
          data: {
            name: 'Wrench',
            desc: 'A basic tool.',
            icon: 'obj_item_tool_wrench.png',
            adjust_materials: 0,
            materials: [],
            chemicals: [],
          },
        },
      ],
    });
    act(() => root.render(<NtosDesignConsole />));
    const img = container.querySelector(
      '.DesignConsole__designIcon img',
    ) as HTMLImageElement | null;
    expect(img).toBeTruthy();
    expect(img?.getAttribute('src')).toBe('obj_item_tool_wrench.png');
  });

  it('hides navigation while an operation is in progress', () => {
    mockData.screen = 'working';
    act(() => root.render(<NtosDesignConsole />));
    expect(button('Lab')).toBeUndefined();
    expect(container.textContent).toContain('Operation in progress…');
  });

  it('reports No account instead of Ready and hides 0/0 reputation', () => {
    Object.assign(mockData, {
      screen: 'tech_trees',
      has_server: 1,
      has_science_account: 0,
      selected_node_id: 'relay',
      selected_node: {
        name: 'NTNet Relay',
        desc: 'Relay tech.',
        price: 1000,
        can_buy: 1,
        isresearched: 0,
        requirements: [],
        unlocks: [{ text: 'Relay' }],
        corp_id: 'DAIS',
        current_reputation: 0,
        required_reputation: 0,
        reputation_met: 1,
      },
    });
    act(() => root.render(<NtosDesignConsole />));
    expect(container.textContent).toContain('No account');
    expect(container.textContent).not.toContain('Ready');
    expect(container.textContent).not.toContain('0/0');
  });
});
