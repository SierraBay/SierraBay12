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
});
