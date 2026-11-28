import { render } from 'inferno';
import '../backend';
import { Radio } from '../interfaces/Radio';
import { Tank } from '../interfaces/Tank';
import { Wires } from '../interfaces/Wires';
import { SuitStorageUnit } from '../interfaces/SuitStorageUnit';
import { SuitCycler } from '../interfaces/SuitCycler';
import { UniformVendor } from '../interfaces/UniformVendor';
import { Newscaster } from '../interfaces/Newscaster';
import { RequestsConsole } from '../interfaces/RequestsConsole';
import { AppearanceChanger } from '../interfaces/AppearanceChanger';

let mockData: any;
let mockState: Record<string, any>;
const mockAct = jest.fn();

jest.mock('../backend', () => {
  (globalThis as any).Byond = { IS_LTE_IE10: false, IS_LTE_IE8: false };
  return {
    useBackend: () => ({ data: mockData, act: mockAct }),
    useLocalState: (_context, key, initial) => [
      key in mockState ? mockState[key] : initial,
      (value) => {
        mockState[key] = value;
      },
    ],
  };
});

jest.mock('../layouts', () => {
  const { createVNode } = require('inferno');
  const Window = (props) => createVNode(1, 'div', null, props.children, 0);
  Window.Content = (props) => createVNode(1, 'div', null, props.children, 0);
  return { Window };
});

describe('Stage 1 ported TGUI interfaces', () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    mockState = {};
    mockAct.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    render(null, container);
    container.remove();
  });

  const clickButton = (label: string) => {
    const btn = Array.from(container.querySelectorAll('.Button')).find(
      (el) => el.textContent?.includes(label)
    );
    expect(btn).toBeTruthy();
    btn!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  };

  const clickTab = (label: string) => {
    const tab = Array.from(container.querySelectorAll('.Tab')).find(
      (el) => el.textContent?.includes(label)
    );
    expect(tab).toBeTruthy();
    tab!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  };

  test('Radio renders portable, headset and borg controls and dispatches acts', () => {
    mockData = {
      has_power: true,
      power: true,
      has_cell: true,
      charge: 85,
      mic_status: false,
      speaker: true,
      mic_cut: false,
      spk_cut: false,
      freq: '145.9',
      default_freq: '145.9',
      rawfreq: '1459',
      use_synd_mode: false,
      has_loudspeaker: true,
      loudspeaker: false,
      has_subspace: true,
      subspace: true,
      channels: [
        { chan: '1459', display_name: 'Common', chan_span: 'radio' },
        {
          chan: 'Engineering',
          display_name: 'Engineering',
          secure_channel: 1,
          sec_channel_listen: 0,
          chan_span: 'engradio',
        },
      ],
    };
    render(<Radio />, container);
    const frequency = container.querySelector('.NumberInput')!;
    frequency.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    const input = container.querySelector<HTMLInputElement>(
      '.NumberInput__input'
    )!;
    input.value = '146.9';
    input.dispatchEvent(
      new KeyboardEvent('keydown', { keyCode: 13, bubbles: true })
    );
    expect(mockAct).toHaveBeenCalledWith('freq', { delta: 10 });
    clickButton('Common');
    expect(mockAct).toHaveBeenCalledWith('spec_freq', { freq: '1459' });
    clickButton('Engineering');
    expect(mockAct).toHaveBeenCalledWith('listen', { ch_name: 'Engineering' });
  });

  test('Tank renders mask status, regulator controls and toggles valve', () => {
    mockData = {
      tankPressure: 607,
      releasePressure: 21,
      defaultReleasePressure: 21,
      maxReleasePressure: 303,
      valveOpen: false,
      maskConnected: true,
    };
    render(<Tank />, container);
    expect(container.querySelector('.RoundGauge')).toBeTruthy();
    clickButton('Max');
    expect(mockAct).toHaveBeenCalledWith('pressure', { pressure: 'max' });
    clickButton('Closed');
    expect(mockAct).toHaveBeenCalledWith('valve');
  });

  test('Wires renders wires, colorblind display color, indicators and cell removal', () => {
    mockData = {
      wires: [
        {
          key: 1,
          color: 'red',
          display_color: 'green',
          cut: false,
          attached: false,
          label: 'Power',
        },
      ],
      statuses: ['The test light is on.'],
      tamper_resistant: true,
      holder_name: 'shortwave radio',
      can_remove_cell: true,
    };
    render(<Wires />, container);
    expect(container.textContent).toContain('Green');
    expect(container.textContent).toContain('The test light is on.');
    clickButton('Cut');
    expect(mockAct).toHaveBeenCalledWith('cut', { wire: 'red' });
    clickButton('Pulse');
    expect(mockAct).toHaveBeenCalledWith('pulse', { wire: 'red' });
    clickButton('Remove Cell');
    expect(mockAct).toHaveBeenCalledWith('remove_cell');
  });

  test('SuitStorageUnit renders slots, occupant warning and controls', () => {
    mockData = {
      powered: true,
      panelopen: false,
      open: true,
      locked: false,
      uv: false,
      superuv: false,
      safeties: true,
      has_occupant: true,
      occupant_name: 'Test Human',
      helmet: 'void helmet',
      suit: null,
      boots: null,
      tank: null,
      mask: null,
    };
    render(<SuitStorageUnit />, container);
    expect(container.textContent).toContain('Test Human');
    clickButton('Close Hatch');
    expect(mockAct).toHaveBeenCalledWith('toggle_open');
  });

  test('SuitCycler renders unlocked controls and triggers paintjob', () => {
    mockData = {
      model_text: 'Engineering',
      active: false,
      locked: false,
      safeties: true,
      emagged: false,
      can_repair: true,
      radiation_level: 2,
      max_radiation_level: 3,
      target_department: 'Engineering',
      target_species: 'Human',
      departments: ['Engineering', 'Atmospherics'],
      species: ['Human', 'Skrell'],
      helmet: 'void helmet',
      suit: 'voidsuit',
      suit_damage: 10,
      has_occupant: false,
      occupant_name: null,
    };
    render(<SuitCycler />, container);
    clickButton('Repair');
    expect(mockAct).toHaveBeenCalledWith('repair_suit');
    clickButton('Apply Refit');
    expect(mockAct).toHaveBeenCalledWith('apply_paintjob');
  });

  test('UniformVendor renders categories and dispenses selection', () => {
    mockData = {
      has_id: true,
      id_info: 'Test, Captain, SCG Fleet',
      selected_count: 1,
      categories: [
        {
          name: 'Uniform Suits',
          items: [
            {
              name: 'dress uniform',
              path: '/obj/item/clothing/under/dress',
              icon: null,
              selected: true,
              issued: false,
            },
          ],
        },
      ],
    };
    render(<UniformVendor />, container);
    clickButton('Selected');
    expect(mockAct).toHaveBeenCalledWith('toggle_piece', {
      path: '/obj/item/clothing/under/dress',
    });
    clickButton('Dispense');
    expect(mockAct).toHaveBeenCalledWith('vend');
  });

  test('Newscaster renders channels, wanted banner and print tab', () => {
    mockData = {
      unit_no: 1,
      security_caster: true,
      scanned_user: 'Test Officer',
      paper_remaining: 5,
      company_name: 'NanoTrasen',
      station_name: 'NSV Sierra',
      has_photo: false,
      photo_preview: null,
      wanted_issue: {
        criminal: 'Suspect',
        description: 'Wanted for testing',
        prosecutor: 'HoS',
        is_admin: false,
        photo: null,
      },
      channels: [
        {
          ref: '[0x1]',
          id: 1,
          name: 'Station News',
          author: 'Editor',
          locked: false,
          censored: false,
          is_admin: false,
          views: 3,
          can_post: true,
          author_censored: false,
          messages: [],
        },
      ],
      total_messages: 0,
      active_channels: 1,
    };
    render(<Newscaster />, container);
    clickButton('Station News');
    expect(mockAct).toHaveBeenCalledWith('view_channel', {
      channel_ref: '[0x1]',
    });
    clickTab('Print');
    render(<Newscaster />, container);
    clickButton('Print Newspaper');
    expect(mockAct).toHaveBeenCalledWith('print_paper');
  });

  test('RequestsConsole renders main menu, logs and reply button', () => {
    mockData = {
      department: 'Cargo Bay',
      screen: 6,
      message_log: [
        {
          header: 'High Priority message from Bridge',
          lines: ['Need crates'],
          high_priority: true,
          reply_to: 'Bridge',
        },
      ],
      newmessagepriority: 0,
      silent: false,
      announcementConsole: true,
      assist_dept: ['Bridge'],
      supply_dept: ['Research'],
      info_dept: ['Bridge'],
      message: '',
      recipient: '',
      priority: 1,
      msgStamped: null,
      msgVerified: null,
      announceAuth: false,
    };
    render(<RequestsConsole />, container);
    clickButton('Reply to Bridge');
    expect(mockAct).toHaveBeenCalledWith('select_recipient', {
      department: 'Bridge',
      priority: 1,
    });
    clickTab('Write Message');
    expect(mockAct).toHaveBeenCalledWith('setScreen', { screen: 1 });
  });

  test('AppearanceChanger renders species, gender, hair and languages', () => {
    mockData = {
      specimen: 'Human',
      gender: 'male',
      pronouns: 'he/him',
      change_skin_tone: true,
      skin_tone: 35,
      max_skin_tone: 220,
      change_skin_color: false,
      skin_color: '#000000',
      change_eye_color: true,
      eye_color: '#112233',
      change_hair_color: true,
      hair_color: '#445566',
      change_facial_hair_color: false,
      facial_hair_color: '#000000',
      change_race: true,
      species: ['Human', 'Skrell'],
      change_gender: true,
      genders: [{ name: 'Male', key: 'male' }],
      change_pronouns: true,
      pronouns_list: ['he/him', 'they/them'],
      change_hair: true,
      hair_styles: ['Bald', 'Business'],
      hair_style: 'Bald',
      change_facial_hair: true,
      facial_hair_styles: ['Shaved'],
      facial_hair_style: 'Shaved',
      change_languages: true,
      languages: [{ name: 'Sol Common', selected: true }],
    };
    render(<AppearanceChanger />, container);
    clickButton('Choose species');
    render(<AppearanceChanger />, container);
    clickButton('Skrell');
    expect(mockAct).toHaveBeenCalledWith('race', { race: 'Skrell' });
    render(<AppearanceChanger />, container);
    clickButton('Choose hairstyle');
    render(<AppearanceChanger />, container);
    clickButton('Business');
    expect(mockAct).toHaveBeenCalledWith('hair', { hair: 'Business' });
    clickButton('Sol Common');
    expect(mockAct).toHaveBeenCalledWith('language', {
      language: 'Sol Common',
      language_mode: 'rem',
    });
  });
});
