import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { CharacterSetup } from '../interfaces/CharacterSetup';
import type { CharacterSetupData } from '../interfaces/CharacterSetup/types';
import { SkillInfo, type SkillInfoData } from '../interfaces/SkillInfo';

let mockData: CharacterSetupData | SkillInfoData;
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

jest.mock('../layouts', () => {
  const Window = (props: any) => (
    <div data-theme={props.theme} data-title={props.title}>
      {props.children}
    </div>
  );
  Window.Content = (props: any) => (
    <div className={props.className}>{props.children}</div>
  );
  return { Window };
});

const baseData = (
  overrides: Partial<CharacterSetupData> = {},
): CharacterSetupData => ({
  mapRef: 'tgui_char_preview_1_map',
  tabs: [
    { id: 'physical', name: 'Physical' },
    { id: 'background', name: 'Background' },
    { id: 'occupation', name: 'Occupation' },
    { id: 'roles', name: 'Roles' },
    { id: 'cybernetics', name: 'Cybernetics' },
    { id: 'loadout', name: 'Loadout' },
    { id: 'global', name: 'Global' },
    { id: 'laws', name: 'Laws' },
    { id: 'controls', name: 'Controls' },
    { id: 'psionics', name: 'Psionics' },
  ],
  maxSlots: 10,
  maxQueued: 3,
  maxLoadoutSlots: 5,
  maxGearCost: 30,
  starmapInfo: {
    Sol: {
      title: 'Sol System',
      faction: 'SCG',
      color: '#4c88c4',
      desc: 'Cradle of human civilization.',
      worlds: 'Earth, Mars',
    },
    TauCeti: {
      title: 'Tau Ceti',
      faction: 'SCG',
      color: '#4c88c4',
      desc: 'Urban core world Ceti Epsilon.',
      worlds: 'Ceti Epsilon',
    },
  },
  hasDonLoadout: 0,
  activeTab: 'physical',
  isGuest: 0,
  loadFailed: null,
  preview: {
    bgState: '000',
    bgColor: '#000000',
    isTall: 0,
    showJob: 1,
    showGear: 1,
  },
  initialModal: null,
  modalNonce: 0,
  slots: {
    currentSlot: 1,
    maxQueued: 3,
    slots: [
      { index: 1, name: 'Arnie Robinson', current: 1, active: 1 },
      { index: 2, name: 'Character 2', current: 0, active: 0 },
    ],
    priority: [{ pos: 1, slot: 1, name: 'Arnie Robinson' }],
  },
  persistLocked: 0,
  persistMedLocked: 0,
  skillModal: null,
  picker: null,
  ...overrides,
});

describe('CharacterSetup', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    jest.useFakeTimers();
    mockAct.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    jest.useRealTimers();
  });

  const findBtn = (label: string) =>
    Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === label,
    );

  test('renders physical tab, command bar, and switches tabs', () => {
    mockData = baseData({
      physical: {
        name: 'Arnie Robinson',
        species: 'Human',
        gender: 'male',
        pronouns: 'she/her',
        age: 60,
        minAge: 18,
        maxAge: 85,
        bloodType: 'O+',
        glasses: 0,
        descriptors: [
          { id: 'height', label: 'Height', value: 3, display: 'average' },
        ],
        hasEyeColor: 1,
        eyeColor: '#552200',
        hasHair: 1,
        hasHairColor: 1,
        hairStyle: 'Half-Shaved Alt',
        hairColor: '#ffaa00',
        hasFacialHair: 1,
        facialStyle: 'Goat 3',
        facialColor: '#ffaa00',
        hasBaseSkin: 0,
        baseSkin: '',
        hasSkinColor: 0,
        skinColor: '#000000',
        hasSkinTone: 1,
        skinTone: 46,
        maxSkinTone: 220,
        markings: [],
        altOrgans: ['Synthetic heart'],
        traits: [],
        raceTraits: [],
        underwear: [{ category: 'Underwear, top', value: 'None', tweaks: [] }],
        backpack: 'Rucksack',
        backpackTweaks: [],
        sensorSetting: 'Off',
        sensorsLocked: 0,
        flavor: [{ key: 'general', label: 'General', value: '' }],
        robotFlavor: [{ key: 'Default', value: '' }],
        oocNotes: '',
        persistEnabled: 0,
        persistMedAutofill: 1,
        persistLocked: 0,
        persistHelp: 0,
        medHelp: 0,
        persistShifts: 0,
        persistPay: 0,
        persistSavedAt: null,
        chatColor: null,
      },
    });

    act(() => {
      root.render(<CharacterSetup />);
    });

    expect(container.textContent).toContain('Arnie Robinson');
    expect(container.textContent).toContain('Synthetic heart');
    expect(container.textContent).toContain('Persistence:');
    expect(container.querySelector('[data-theme="character_setup"]')).not.toBeNull();

    act(() => {
      findBtn('Save slot')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('save_slot');

    act(() => {
      findBtn('Occupation')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('switch_tab', { tab: 'occupation' });
  });

  test('renders Onyx-style Loadout tab without duplicate thumbnail and filters search', () => {
    mockData = baseData({
      activeTab: 'loadout',
      loadout: {
        slot: 1,
        maxSlots: 5,
        totalCost: 4,
        maxCost: 30,
        hideUnavailable: 0,
        hideDonate: 0,
        donationTier: 'None',
        categories: [
          { name: 'General', cost: 4 },
          { name: 'Headwear', cost: 0 },
        ],
        selectedCategory: 'General',
        gears: [
          {
            name: 'Flashlight',
            cost: 2,
            ticked: 1,
            allowed: 1,
            canEquip: 1,
            donationTier: 0,
          },
          {
            name: 'Wristwatch',
            cost: 2,
            ticked: 0,
            allowed: 1,
            canEquip: 1,
            donationTier: 0,
          },
        ],
        selectedGear: {
          name: 'Flashlight',
          icon: null,
          desc: 'A handy torch.',
          slot: 'Belt',
          cost: 2,
          ticked: 1,
          canSee: 1,
          canEquip: 1,
          donationTier: 0,
          tryingOn: 0,
          roleRestrictions: [],
          branchRestrictions: [],
          skillRestrictions: [],
          factionRestrictions: [],
          speciesRestrictions: [],
          tweaks: [],
        },
      },
    });

    act(() => {
      root.render(<CharacterSetup />);
    });

    expect(container.textContent).toContain('4/30 pts');
    expect(container.textContent).toContain('Flashlight');
    expect(container.textContent).toContain('A handy torch.');
    expect(container.textContent).not.toContain('Support us!');
    expect(findBtn('Drop')).toBeDefined();
  });

  test('renders Global tab sub-navigation and search', () => {
    mockData = baseData({
      activeTab: 'global',
      global: {
        ui: {
          style: 'Midnight',
          styles: ['Midnight', 'White'],
          color: '#ffffff',
          alpha: 255,
          tooltipStyle: 'Midnight',
          tooltipStyles: ['Midnight'],
          maptextFont: '',
          outlinesEnabled: 1,
          outlineReachable: '#00ff00',
          outlineUnreachable: '#ff0000',
          outlineAlpha: 255,
          canSelectOocColor: 0,
          oocColor: '#010000',
          oocIsDefault: 1,
          clientFps: 100,
          minFps: 30,
          maxFps: 200,
          uiScale: 100,
          windowSize: 100,
        },
        prefixes: [
          {
            name: 'Radio, main',
            key: ';',
            defaultKey: ';',
            locked: 0,
            isDefault: 1,
          },
        ],
        pai: null,
        ignoredPlayers: [],
        preferences: [
          {
            key: 'SOUND_LOBBY',
            desc: 'Play lobby music',
            options: ['Yes', 'No'],
            value: 'Yes',
            category: 'audio_alerts',
          },
        ],
      },
    });

    act(() => {
      root.render(<CharacterSetup />);
    });

    act(() => {
      findBtn('Audio & Alerts')!.click();
    });
    expect(container.textContent).toContain('Play lobby music');

    act(() => {
      findBtn('Prefixes')!.click();
    });
    expect(container.textContent).toContain('Radio, main');
  });

  test('renders Background tab, opens native StarMap modal, searches and selects world', () => {
    mockData = baseData({
      activeTab: 'background',
      background: {
        tokens: [
          {
            tag: 'culture',
            label: 'Culture',
            value: 'Martian, Surfacer',
            description: 'Born under the Martian dome.',
          },
          {
            tag: 'home_system',
            label: 'Residence',
            value: 'Earth',
            description: 'Cradle world.',
          },
        ],
        languages: [
          { index: 1, name: 'Schechi', required: 0, warning: '' },
        ],
        remainingLanguages: 1,
        availableLanguages: ['Tradeband'],
        recordsBanned: 0,
        records: {
          public: '',
          medical: '',
          employment: '',
          security: '',
          memory: '',
        },
        persistMedSnapshot: null,
        showPersistMed: 0,
        emailAddr: '',
        emailPass: '',
        emailBranches: [{ name: 'Employee', allowed: 0 }],
      },
      starmap: {
        currentHomeworld: 'Earth',
        currentSystem: 'Sol',
        availableSystems: { Sol: 1, TauCeti: 1 },
        planetsBySystem: { Sol: ['Earth', 'Mars'], TauCeti: ['Ceti Epsilon'] },
      },
    });

    act(() => {
      root.render(<CharacterSetup />);
    });

    expect(container.textContent).toContain('Martian, Surfacer');
    act(() => {
      findBtn('Open Star Map')!.click();
    });
    expect(mockAct).not.toHaveBeenCalledWith('open_starmap');
    expect(container.textContent).toContain('Sol System');
    expect(container.textContent).toContain('Selectable Worlds');

    const marsBtn = Array.from(
      container.querySelectorAll<HTMLButtonElement>('.CsStarMapWorldBtn'),
    ).find((b) => b.textContent?.includes('Mars'));
    expect(marsBtn).toBeTruthy();
    act(() => {
      marsBtn!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('set_homeworld', {
      homeworld: 'Mars',
    });

    act(() => {
      findBtn('Systems (44)')!.click();
    });
    expect(container.textContent).toContain('Tau Ceti');
  });

  test('blocks Ctrl+wheel window zoom and zooms StarMap viewBox on wheel', () => {
    mockData = baseData({
      activeTab: 'background',
      background: {
        tokens: [],
        languages: [],
        remainingLanguages: 0,
        availableLanguages: [],
        recordsBanned: 0,
        records: {
          public: '',
          medical: '',
          employment: '',
          security: '',
          memory: '',
        },
        persistMedSnapshot: null,
        showPersistMed: 0,
        emailAddr: '',
        emailPass: '',
        emailBranches: [],
      },
      starmap: {
        currentHomeworld: 'Earth',
        currentSystem: 'Sol',
        availableSystems: { Sol: 1 },
        planetsBySystem: { Sol: ['Earth'] },
      },
    });

    act(() => {
      root.render(<CharacterSetup />);
    });

    const plainWheel = new WheelEvent('wheel', {
      deltaY: -100,
      cancelable: true,
      bubbles: true,
    });
    window.dispatchEvent(plainWheel);
    expect(plainWheel.defaultPrevented).toBe(false);

    const ctrlWheel = new WheelEvent('wheel', {
      deltaY: -100,
      ctrlKey: true,
      cancelable: true,
      bubbles: true,
    });
    window.dispatchEvent(ctrlWheel);
    expect(ctrlWheel.defaultPrevented).toBe(true);

    act(() => {
      findBtn('Open Star Map')!.click();
    });

    const viewport = container.querySelector(
      '.CsStarMapViewport',
    ) as HTMLDivElement;
    const svg = viewport.querySelector('svg') as SVGSVGElement;
    const readVbWidth = () =>
      Number((svg.getAttribute('viewBox') || '').split(/\s+/)[2]);
    const beforeWidth = readVbWidth();

    const mapWheel = new WheelEvent('wheel', {
      deltaY: -120,
      ctrlKey: true,
      cancelable: true,
      bubbles: true,
    });
    act(() => {
      viewport.dispatchEvent(mapWheel);
    });
    expect(mapWheel.defaultPrevented).toBe(true);
    expect(readVbWidth()).toBeLessThan(beforeWidth);
  });

  test('syncs preview map background color and triggers refresh_preview after mount', () => {
    const winsetMock = (globalThis as any).Byond.winset as jest.Mock;
    winsetMock.mockClear();
    mockData = baseData({
      preview: {
        bgState: 'white',
        bgColor: '#ffffff',
        isTall: 0,
        showJob: 1,
        showGear: 1,
      },
    });

    act(() => {
      root.render(<CharacterSetup />);
    });

    const mountCall = winsetMock.mock.calls.find(
      (call) => call[0] === 'tgui_char_preview_1_map' && call[1]?.type === 'map',
    );
    expect(mountCall).toBeDefined();
    expect(mountCall[1]['background-color']).toBeUndefined();
    expect(winsetMock).toHaveBeenCalledWith('tgui_char_preview_1_map', {
      'background-color': '#ffffff',
    });

    act(() => {
      jest.advanceTimersByTime(150);
    });
    expect(mockAct).toHaveBeenCalledWith('refresh_preview');
  });

  test('renders full-width SkillModal without sidebar or footer, supports filter, tooltips, prereq highlight, reset confirm, and opens SkillInfo', () => {
    const fireMouse = (el: Element, type: 'mouseenter' | 'mouseleave' | 'mouseover' | 'mouseout') => {
      el.dispatchEvent(new MouseEvent(type, { bubbles: true }));
    };

    mockData = baseData({
      skillModal: {
        jobTitle: 'Medical Doctor',
        pointsRemaining: 5,
        totalPoints: 10,
        categories: [
          {
            name: 'General',
            rows: [
              {
                ref: 'eva',
                parentRef: null,
                name: 'Внешнекорабельная деятельность',
                isPerk: 0,
                minLevel: 1,
                maxLevel: 3,
                currentLevel: 1,
                spent: 0,
                prereqOk: 1,
                prereqs: [],
                desc: 'Работа в космосе.',
                levelDescs: [
                  {
                    level: 1,
                    name: 'Необученный',
                    cost: 0,
                    desc: 'Базовая подготовка по безопасности.\n— Вы можете снимать ИКС.',
                  },
                  {
                    level: 2,
                    name: 'Базовый',
                    cost: 1,
                    desc: 'Уверенная работа в вакууме.',
                  },
                  {
                    level: 3,
                    name: 'Тренированный',
                    cost: 1,
                    desc: 'Полный контроль. — Вы можете управлять джетпаком.',
                  },
                  {
                    level: 4,
                    name: 'Опытный',
                    cost: 2,
                    desc: 'Опытный оператор.',
                  },
                  {
                    level: 5,
                    name: 'Мастер',
                    cost: 2,
                    desc: 'Вакуум — ваш второй дом.',
                  },
                ],
                buttons: [
                  {
                    level: 1,
                    label: 'Необученный',
                    cost: 0,
                    pathDelta: 0,
                    state: 'current',
                    isMin: 1,
                    isCurrent: 1,
                    clickable: 0,
                  },
                  {
                    level: 2,
                    label: 'Базовый',
                    cost: 1,
                    pathDelta: 1,
                    state: 'selectable',
                    isMin: 0,
                    isCurrent: 0,
                    clickable: 1,
                  },
                  {
                    level: 3,
                    label: 'Тренированный',
                    cost: 1,
                    pathDelta: 2,
                    state: 'selectable',
                    isMin: 0,
                    isCurrent: 0,
                    clickable: 1,
                  },
                  {
                    level: 4,
                    label: 'Опытный',
                    cost: 2,
                    pathDelta: 4,
                    state: 'role_locked',
                    isMin: 0,
                    isCurrent: 0,
                    clickable: 0,
                  },
                  {
                    level: 5,
                    label: 'Мастер',
                    cost: 2,
                    pathDelta: 6,
                    state: 'role_locked',
                    isMin: 0,
                    isCurrent: 0,
                    clickable: 0,
                  },
                ],
              },
              {
                ref: 'mech',
                parentRef: 'eva',
                name: 'Пилотирование меха',
                isPerk: 1,
                minLevel: 1,
                maxLevel: 3,
                currentLevel: 1,
                spent: 0,
                prereqOk: 1,
                prereqs: [],
                desc: 'Управление мехами.',
                levelDescs: [
                  { level: 1, name: 'Необученный', cost: 0, desc: 'Базовый опыт.' },
                  { level: 2, name: 'Гражданский опыт', cost: 2, desc: 'Полная управляемость.' },
                  { level: 3, name: 'Боевой опыт', cost: 4, desc: 'Боевые модули.' },
                ],
                buttons: [
                  { level: 1, label: 'Необученный', cost: 0, pathDelta: 0, state: 'current', isMin: 1, isCurrent: 1, clickable: 0 },
                  { level: 2, label: 'Гражданский опыт', cost: 2, pathDelta: 2, state: 'selectable', isMin: 0, isCurrent: 0, clickable: 1 },
                  { level: 3, label: 'Боевой опыт', cost: 4, pathDelta: 6, state: 'too_expensive', isMin: 0, isCurrent: 0, clickable: 0 },
                ],
              },
            ],
          },
          {
            name: 'Medical',
            rows: [
              {
                ref: 'chem',
                parentRef: null,
                name: 'Химия',
                isPerk: 0,
                minLevel: 1,
                maxLevel: 5,
                currentLevel: 2,
                spent: 2,
                prereqOk: 1,
                prereqs: [],
                desc: 'Работа с реагентами.',
                levelDescs: [
                  {
                    level: 1,
                    name: 'Необученный',
                    cost: 0,
                    desc: 'Вы знаете, что химики смешивают вещества.\n- Индустриальный блендер может травмировать руки.',
                  },
                  {
                    level: 2,
                    name: 'Базовый',
                    cost: 2,
                    desc: 'Безопасная работа с базовыми реагентами.',
                  },
                ],
                buttons: [
                  {
                    level: 1,
                    label: 'Необученный',
                    cost: 0,
                    pathDelta: -2,
                    state: 'below_current',
                    isMin: 1,
                    isCurrent: 0,
                    clickable: 1,
                  },
                  {
                    level: 2,
                    label: 'Базовый',
                    cost: 2,
                    pathDelta: 0,
                    state: 'current',
                    isMin: 0,
                    isCurrent: 1,
                    clickable: 0,
                  },
                  {
                    level: 3,
                    label: 'Тренированный',
                    cost: 2,
                    pathDelta: 2,
                    state: 'selectable',
                    isMin: 0,
                    isCurrent: 0,
                    clickable: 1,
                  },
                  {
                    level: 4,
                    label: 'Опытный',
                    cost: 4,
                    pathDelta: 6,
                    state: 'too_expensive',
                    isMin: 0,
                    isCurrent: 0,
                    clickable: 0,
                  },
                  {
                    level: 5,
                    label: 'Мастер',
                    cost: 4,
                    pathDelta: 10,
                    state: 'too_expensive',
                    isMin: 0,
                    isCurrent: 0,
                    clickable: 0,
                  },
                ],
              },
              {
                ref: 'viro',
                parentRef: 'chem',
                name: 'Вирусология',
                isPerk: 1,
                minLevel: 1,
                maxLevel: 2,
                currentLevel: 2,
                spent: 3,
                prereqOk: 1,
                prereqs: [
                  {
                    ref: 'chem',
                    name: 'Химия',
                    level: 2,
                    levelName: 'Базовый',
                    met: 1,
                  },
                ],
                desc: 'Работа с вирусами.',
                levelDescs: [
                  { level: 1, name: 'Необученный', cost: 0, desc: 'Базовая теория.' },
                  { level: 2, name: 'Тренированный', cost: 3, desc: 'Безопасная работа.' },
                ],
                buttons: [
                  null,
                  {
                    level: 1,
                    label: 'Необученный',
                    cost: 0,
                    pathDelta: -3,
                    state: 'below_current',
                    isMin: 1,
                    isCurrent: 0,
                    clickable: 1,
                  },
                  {
                    level: 2,
                    label: 'Тренированный',
                    cost: 3,
                    pathDelta: 0,
                    state: 'current',
                    isMin: 0,
                    isCurrent: 1,
                    clickable: 0,
                  },
                  null,
                  null,
                ],
              },
            ],
          },
        ],
      },
    });

    act(() => {
      root.render(<CharacterSetup />);
    });

    // No right sidebar, no footer, no search/filter, no middle dots, no instruction copy
    expect(container.querySelector('.CsSkillInspector')).toBeNull();
    expect(container.querySelector('.CharacterSetup__modalFoot')).toBeNull();
    expect(container.querySelector('.CsSkillSearch')).toBeNull();
    expect(container.querySelector('.CsSkillFilterBtn')).toBeNull();
    expect(container.textContent).not.toContain('Сводка билда');
    expect(container.textContent).not.toContain('Нажмите на навык');
    expect(container.textContent).not.toContain('·');
    expect(container.textContent).not.toContain('•');
    expect(container.textContent).toContain('Выбор навыков: Medical Doctor');
    expect(container.textContent).toContain('Осталось очков: 5 / 10');
    expect(container.textContent).toContain('Общие');
    expect(container.textContent).toContain('Медицина');

    // Untouched skill has neutral default (not purchased green) and no "(0)" suffix on name
    const rows = Array.from(container.querySelectorAll('.CsSkillRow'));
    const evaRow = rows[0];
    const mechRow = rows[1];
    const chemRow = rows[2];
    const viroRow = rows[3];
    expect(evaRow.querySelector('.CsSkillNameBtn')?.textContent).not.toContain('(0)');
    expect(evaRow.querySelector('.CsSkillNameBtn__spent')).toBeNull();
    expect(evaRow.querySelector('.CsSkillLvlBtn--neutralCurrent')).not.toBeNull();

    // Independent perk (mech with no prerequisites) has NO branch glyph or indent
    expect(mechRow.textContent).not.toContain('↳');
    expect(mechRow.classList.contains('CsSkillRow--dependent')).toBe(false);

    // Dependent skill (viro) keeps branch glyph, prereq label, and starts in column 1
    expect(viroRow.firstElementChild?.textContent).toContain('↳ Вирусология');
    expect(viroRow.textContent).toContain('треб. Химия: Базовый');
    expect(viroRow.children[1].tagName).toBe('BUTTON');
    expect(viroRow.children[1].textContent).toContain('Необученный');

    // Tooltip shows level effects without middle dots
    const evaTrainedBtn = Array.from(
      evaRow.querySelectorAll('.CsSkillLvlBtn'),
    ).find((b) => b.textContent?.includes('Тренированный'))!;
    const evaTrainedTip = evaTrainedBtn.getAttribute('title') || '';
    expect(evaTrainedTip).toContain('Вы можете управлять джетпаком.');
    expect(evaTrainedTip).toContain('Переход: -2 очк.');
    expect(evaTrainedTip).not.toContain('·');

    // Hovering far upgrade button previews intermediate path and budget delta
    act(() => {
      fireMouse(evaTrainedBtn, 'mouseover');
    });
    expect(container.textContent).toContain('5 / 10 → 3');
    expect(evaRow.querySelectorAll('.CsSkillLvlBtn--previewBuy').length).toBe(2);
    act(() => {
      fireMouse(evaTrainedBtn, 'mouseout');
    });

    // Hovering lowering Chemistry previews cascading Virology refund
    const chemUnskilledBtn = chemRow.querySelector('.CsSkillLvlBtn')!;
    act(() => {
      fireMouse(chemUnskilledBtn, 'mouseover');
    });
    expect(container.textContent).toContain('→ 10');
    expect(viroRow.classList.contains('CsSkillRow--cascaded')).toBe(true);
    act(() => {
      fireMouse(chemUnskilledBtn, 'mouseout');
    });

    // Clicking skill name opens standalone SkillInfo TGUI window
    const chemNameBtn = chemRow.querySelector('.CsSkillNameBtn') as HTMLButtonElement;
    act(() => {
      chemNameBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('open_skill_info', {
      job: 'Medical Doctor',
      skill: 'chem',
    });

    // Two-click Reset All button reverts after 3s and fires on second click
    act(() => {
      findBtn('Сбросить всё')!.click();
    });
    expect(findBtn('Точно?')).toBeDefined();
    expect(mockAct).not.toHaveBeenCalledWith('reset_skills', expect.anything());

    act(() => {
      jest.advanceTimersByTime(3000);
    });
    expect(findBtn('Сбросить всё')).toBeDefined();

    act(() => {
      findBtn('Сбросить всё')!.click();
    });
    act(() => {
      findBtn('Точно?')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('reset_skills', {
      job: 'Medical Doctor',
    });

    // Clicking unaffordable button does not call set_skill and explains reason
    mockAct.mockClear();
    const chemExpBtn = Array.from(
      chemRow.querySelectorAll('.CsSkillLvlBtn'),
    ).find((b) => b.textContent?.includes('Опытный')) as HTMLButtonElement;
    expect(chemExpBtn.classList.contains('CsSkillLvlBtn--expensive')).toBe(true);
    expect(chemExpBtn.getAttribute('title')).toContain('нужно 6, осталось 5');
    act(() => {
      chemExpBtn.click();
    });
    expect(mockAct).not.toHaveBeenCalledWith('set_skill', expect.anything());
  });

  test('renders standalone SkillInfo window without default min/max noise and supports level actions and Escape', () => {
    mockData = {
      ref: 'med',
      parentRef: null,
      jobTitle: 'Medical Doctor',
      pointsRemaining: 8,
      name: 'Медицина',
      isPerk: 0,
      minLevel: 1,
      maxLevel: 3,
      currentLevel: 2,
      spent: 4,
      prereqOk: 1,
      prereqs: [],
      desc: 'Понимание человеческого тела и медицины.',
      levelDescs: [
        {
          level: 1,
          name: 'Необученный',
          cost: 0,
          desc: 'Базовые знания.\n— Первая помощь.',
        },
        {
          level: 2,
          name: 'Базовый',
          cost: 4,
          desc: 'Работа медбратом.\n— Слипер делает диализ.',
        },
        {
          level: 3,
          name: 'Тренированный',
          cost: 4,
          desc: 'Опытный врач.\n— Слипер: полное управление.\n— Хирургия: базовый доступ.',
        },
        {
          level: 4,
          name: 'Опытный',
          cost: 8,
          desc: 'Специалист.',
        },
        {
          level: 5,
          name: 'Мастер',
          cost: 8,
          desc: 'Эксперт.',
        },
      ],
      buttons: [
        { level: 1, label: 'Необученный', cost: 0, pathDelta: -4, state: 'below_current', isMin: 1, isCurrent: 0, clickable: 1 },
        { level: 2, label: 'Базовый', cost: 4, pathDelta: 0, state: 'current', isMin: 0, isCurrent: 1, clickable: 0 },
        { level: 3, label: 'Тренированный', cost: 4, pathDelta: 4, state: 'selectable', isMin: 0, isCurrent: 0, clickable: 1 },
        { level: 4, label: 'Опытный', cost: 8, pathDelta: 12, state: 'role_locked', isMin: 0, isCurrent: 0, clickable: 0 },
        { level: 5, label: 'Мастер', cost: 8, pathDelta: 20, state: 'role_locked', isMin: 0, isCurrent: 0, clickable: 0 },
      ],
    };

    act(() => {
      root.render(<SkillInfo />);
    });

    // No duplicate title, no default min noise, real ceiling shown cleanly, no middle dots
    expect(container.querySelector('.SkillInfo__title')).toBeNull();
    expect(container.querySelector('.SkillInfo__levelCost')).toBeNull();
    expect(container.textContent).not.toContain('Старт профессии:');
    expect(container.textContent).toContain('Потолок профессии:');
    expect(container.textContent).toContain('Тренированный');
    expect(container.textContent).toContain('Недоступно для роли');
    expect(container.querySelectorAll('.SkillInfo__level--roleLocked').length).toBe(2);
    expect(container.textContent).not.toContain('·');
    expect(container.textContent).not.toContain('•');
    expect(container.querySelector('.SkillInfo__level--bought')).not.toBeNull();
    expect(container.querySelector('.SkillInfo__level--bought .SkillInfo__flavor')?.textContent).toContain('Работа медбратом.');
    expect(container.querySelector('.SkillInfo__level--bought .SkillInfo__effects')?.textContent).toContain('Слипер делает диализ.');
    expect(container.querySelector('.SkillInfo__effectLabel')?.textContent).toContain('Слипер:');
    expect(findBtn('Вернуть')?.textContent).toBe('Вернуть');

    act(() => {
      findBtn('Выбрать (4)')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('set_skill', { value: 3 });

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    });
    expect(mockAct).toHaveBeenCalledWith('close');
  });

  test('delegates text/list/slot-reset prompts directly to built-in DM TGUI inputs without custom overlay modals', () => {
    mockData = baseData({
      activeTab: 'roles',
      roles: {
        roles: [],
        pai: 0,
        uplinkSources: [],
        availableSources: [{ name: 'PDA', desc: 'Hidden in PDA.' }],
        recordsBanned: 0,
        exploitable: '',
      },
    });

    act(() => {
      root.render(<CharacterSetup />);
    });

    act(() => {
      findBtn('[...]')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('set_exploitable');
    expect(container.querySelector('.CharacterSetup__modal')).toBeNull();

    act(() => {
      findBtn('Add')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('add_uplink_source');
    expect(container.querySelector('.CharacterSetup__modal')).toBeNull();

    act(() => {
      findBtn('Reset slot')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('reset_slot');
    expect(container.querySelector('.CharacterSetup__modal')).toBeNull();
  });
});
