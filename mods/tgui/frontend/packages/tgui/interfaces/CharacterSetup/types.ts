import type { BooleanLike } from 'tgui-core/react';

export type TabInfo = {
  id: string;
  name: string;
};

export type SlotEntry = {
  index: number;
  name: string;
  current: BooleanLike;
  active: BooleanLike;
};

export type PrioritySlot = {
  pos: number;
  slot: number;
  name: string;
};

export type SlotsData = {
  currentSlot: number;
  slots: SlotEntry[];
  priority: PrioritySlot[];
  maxQueued: number;
};

export type TweakDesc = {
  ref: string;
  key: string;
  kind: 'color' | 'list' | 'text' | 'number' | 'server' | 'info';
  label: string;
  value: string;
  color: string | null;
  options: string[];
  multiline: BooleanLike;
  min: number | null;
  max: number | null;
  display: string;
};

export type PhysicalDescriptor = {
  id: string;
  label: string;
  value: number;
  display: string;
};

export type BodyMarking = {
  name: string;
  canColor: BooleanLike;
  color: string;
};

export type PhysicalTrait = {
  label: string;
  desc: string;
};

export type RaceTrait = {
  name: string;
  desc: string;
};

export type UnderwearEntry = {
  category: string;
  value: string;
  tweaks: TweakDesc[];
};

export type BackpackTweak = {
  ref: string;
  display: string;
};

export type FlavorEntry = {
  key: string;
  label?: string;
  value: string;
};

export type PhysicalData = {
  name: string;
  species: string;
  gender: string;
  pronouns: string;
  age: number;
  minAge: number;
  maxAge: number;
  bloodType: string;
  glasses: BooleanLike;
  descriptors: PhysicalDescriptor[];
  hasEyeColor: BooleanLike;
  eyeColor: string;
  hasHair: BooleanLike;
  hasHairColor: BooleanLike;
  hairStyle: string;
  hairColor: string;
  hasFacialHair: BooleanLike;
  facialStyle: string;
  facialColor: string;
  hasBaseSkin: BooleanLike;
  baseSkin: string;
  hasSkinColor: BooleanLike;
  skinColor: string;
  hasSkinTone: BooleanLike;
  skinTone: number;
  maxSkinTone: number;
  markings: BodyMarking[];
  altOrgans: string[];
  traits: PhysicalTrait[];
  raceTraits: RaceTrait[];
  underwear: UnderwearEntry[];
  backpack: string;
  backpackTweaks: BackpackTweak[];
  sensorSetting: string;
  sensorsLocked: BooleanLike;
  flavor: FlavorEntry[];
  robotFlavor: FlavorEntry[];
  oocNotes: string;
  persistEnabled: BooleanLike;
  persistMedAutofill: BooleanLike;
  persistLocked: BooleanLike;
  persistHelp: BooleanLike;
  medHelp: BooleanLike;
  persistShifts: number;
  persistPay: number;
  persistSavedAt: string | null;
  chatColor: string | null;
};

export type CultureToken = {
  tag: string;
  label: string;
  value: string;
  description: string;
};

export type LanguageEntry = {
  index: number;
  name: string;
  required: BooleanLike;
  warning: string;
};

export type EmailBranch = {
  name: string;
  allowed: BooleanLike;
};

export type BackgroundData = {
  tokens: CultureToken[];
  languages: LanguageEntry[];
  remainingLanguages: number;
  availableLanguages: string[];
  recordsBanned: BooleanLike;
  records: Record<
    'public' | 'medical' | 'employment' | 'security' | 'memory',
    string
  >;
  persistMedSnapshot: string | null;
  showPersistMed: BooleanLike;
  emailAddr: string;
  emailPass: string;
  emailBranches: EmailBranch[];
};

export type StarmapSystemInfo = {
  title: string;
  faction: string;
  color: string;
  desc: string;
  worlds: string;
};

export type StarmapDynamic = {
  currentHomeworld: string;
  currentSystem: string;
  availableSystems: Record<string, BooleanLike>;
  planetsBySystem: Record<string, string[]>;
};

export type OccupationJob = {
  title: string;
  displayTitle: string;
  hasAltTitles: BooleanLike;
  isHead: BooleanLike;
  color: string;
  branch: string;
  branchFull: string;
  branchEditable: BooleanLike;
  rank: string;
  rankFull: string;
  rankEditable: BooleanLike;
  badMessage: string;
  assistantDimmed: BooleanLike;
  isAssistant: BooleanLike;
  availableByDefault: BooleanLike;
  level: number;
  needsSkills: BooleanLike;
  skillPoints: number;
  desc: string;
};

export type OccupationMap = {
  name: string;
  label: string;
  hidden: BooleanLike;
  jobs: OccupationJob[];
};

export type OccupationData = {
  maps: OccupationMap[];
  alternateOption: number;
};

export type SkillButtonState =
  | 'below_min'
  | 'below_current'
  | 'current'
  | 'selectable'
  | 'too_expensive'
  | 'role_locked'
  | 'prereq_locked';

export type SkillPrereq = {
  ref: string;
  name: string;
  level: number;
  levelName: string;
  met: BooleanLike;
};

export type SkillButton = {
  level: number;
  label: string;
  cost: number;
  pathDelta: number;
  state: SkillButtonState;
  isMin: BooleanLike;
  isCurrent: BooleanLike;
  clickable: BooleanLike;
};

export type SkillLevelDesc = {
  level: number;
  name: string;
  cost: number;
  desc: string;
};

export type SkillRow = {
  ref: string;
  parentRef: string | null;
  name: string;
  isPerk: BooleanLike;
  minLevel: number;
  maxLevel: number;
  currentLevel: number;
  spent: number;
  prereqOk: BooleanLike;
  prereqs: SkillPrereq[];
  desc: string;
  levelDescs: SkillLevelDesc[];
  buttons: (SkillButton | null)[];
};

export type SkillModalData = {
  jobTitle: string;
  pointsRemaining: number;
  totalPoints: number;
  categories: { name: string; rows: SkillRow[] }[];
};

export type SpecialRole = {
  id: string;
  name: string;
  banned: BooleanLike;
  level: 'high' | 'low' | 'never';
};

export type UplinkSource = {
  name: string;
  desc: string;
};

export type RolesData = {
  roles: SpecialRole[];
  pai: BooleanLike;
  uplinkSources: UplinkSource[];
  availableSources: UplinkSource[];
  recordsBanned: BooleanLike;
  exploitable: string;
};

export type RobolimbCard = {
  company: string;
  parts: string;
  desc: string;
  armor: { label: string; value: number }[];
  speedMod: number;
  coolingText: string;
  coolingTone: string;
  siemens: number;
  durability: number;
  noEyes: BooleanLike;
  canEat: BooleanLike;
  synthSkin: BooleanLike;
  hasScreen: BooleanLike;
  feelsPain: BooleanLike;
};

export type CyberPart = {
  state: string;
  mfr: string | null;
};

export type AugmentEntry = {
  name: string;
  cost: number;
  desc: string;
  ticked: BooleanLike;
  jobOk: BooleanLike;
  jobChecks: { title: string; ok: BooleanLike | null }[];
  tweaks: TweakDesc[];
};

export type SelectedAugmentEntry = {
  name: string;
  cost: number;
  region: string | null;
};

export type CyberneticsData = {
  cards: RobolimbCard[];
  parts: Record<string, CyberPart>;
  loadoutSlot: number;
  maxLoadoutSlots?: number;
  totalCost: number;
  augCost?: number;
  loadoutCost?: number;
  maxCost: number | null;
  regionHas: Record<string, BooleanLike>;
  selectedRegion: string | null;
  regionAugments: AugmentEntry[];
  selectedAugments?: SelectedAugmentEntry[];
};

export type LoadoutRestriction = {
  name: string;
  ok: BooleanLike;
};

export type LoadoutSelectedGear = {
  name: string;
  icon: string | null;
  desc: string;
  slot: string | null;
  cost: number;
  ticked: BooleanLike;
  canSee: BooleanLike;
  canEquip: BooleanLike;
  donationTier: number;
  tryingOn: BooleanLike;
  roleRestrictions: LoadoutRestriction[];
  branchRestrictions: LoadoutRestriction[];
  skillRestrictions: LoadoutRestriction[];
  factionRestrictions: LoadoutRestriction[];
  speciesRestrictions: LoadoutRestriction[];
  tweaks: TweakDesc[];
};

export type LoadoutData = {
  slot: number;
  maxSlots: number;
  totalCost: number;
  maxCost: number | null;
  hideUnavailable: BooleanLike;
  hideDonate: BooleanLike;
  donationTier: string;
  categories: { name: string; cost: number }[];
  selectedCategory: string;
  gears: {
    name: string;
    cost: number;
    ticked: BooleanLike;
    allowed: BooleanLike;
    canEquip: BooleanLike;
    donationTier: number;
  }[];
  selectedGear: LoadoutSelectedGear | null;
};

export type PrefixEntry = {
  name: string;
  key: string;
  defaultKey: string;
  locked: BooleanLike;
  isDefault: BooleanLike;
};

export type ClientPrefEntry = {
  key: string;
  desc: string;
  options: string[];
  value: string;
  category: 'ui_display' | 'audio_alerts' | 'chat_ghost' | 'gameplay_other' | 'staff';
};

export type PaiData = {
  name: string;
  description: string;
  role: string;
  comments: string;
  chassis: string;
  sayVerb: string;
  chassisOptions: string[];
  sayOptions: string[];
  preview: string | null;
  bgState: string;
};

export type GlobalData = {
  ui: {
    style: string;
    styles: string[];
    color: string;
    alpha: number;
    tooltipStyle: string;
    tooltipStyles: string[];
    maptextFont: string;
    outlinesEnabled: BooleanLike;
    outlineReachable: string;
    outlineUnreachable: string;
    outlineAlpha: number;
    canSelectOocColor: BooleanLike;
    oocColor: string;
    oocIsDefault: BooleanLike;
    clientFps: number;
    minFps: number;
    maxFps: number;
    uiScale: number;
    windowSize: number;
  };
  prefixes: PrefixEntry[];
  pai: PaiData | null;
  ignoredPlayers: string[];
  preferences: ClientPrefEntry[];
};

export type LawsData = {
  hasPosibrain: BooleanLike;
  isShackled: BooleanLike;
  laws: string[];
  lawsets: string[];
};

export type KeybindEntry = {
  name: string;
  fullName: string;
  desc: string;
  keys: { raw: string; label: string }[];
  isDefault: BooleanLike;
};

export type ControlsData = {
  hotkeys: BooleanLike;
  focusChatNag: BooleanLike;
  maxKeys: number;
  categories: { name: string; bindings: KeybindEntry[] }[];
  blacklistedKeys?: Record<string, string>;
  warnKeys?: Record<string, string>;
};

export type PsiData = {
  whitelisted: BooleanLike;
  threatLevel?: number;
  openness?: BooleanLike;
  speciesAllowed?: BooleanLike;
  freePoints?: number;
  faculties?: {
    id: string;
    name: string;
    color: string;
    levels: {
      index: number;
      name: string;
      cost: number;
      current: BooleanLike;
      selectable: BooleanLike;
    }[];
    slotsUsed: number;
    slotsMax: number;
    powers: {
      id: string;
      name: string;
      desc: string;
      required: string;
      chosen: BooleanLike;
      selectable: BooleanLike;
    }[];
  }[];
  disorderGroups?: {
    id: string;
    name: string;
    color: string;
    current: string;
    options: { id: string; name: string; desc: string }[];
  }[];
  customName?: string;
  customDesc?: string;
};

export type PickerData = {
  key: string;
  extra?: string;
  title: string;
  current?: any;
  options?: any[];
  flesh?: string[];
  robotic?: { value: string; label: string; part: string }[];
  remainingBudget?: number;
  isOrgan?: BooleanLike;
  states?: string[];
  currentMfr?: string | null;
  manufacturers?: { company: string; desc: string; stats?: RobolimbCard }[];
};

export type PreviewData = {
  bgState: string;
  bgColor: string;
  isTall: BooleanLike;
  showJob: BooleanLike;
  showGear: BooleanLike;
};

export type CharacterSetupData = {
  mapRef: string;
  tabs: TabInfo[];
  maxSlots: number;
  maxQueued: number;
  maxLoadoutSlots: number;
  maxGearCost: number | null;
  starmapInfo: Record<string, StarmapSystemInfo>;
  hasDonLoadout: BooleanLike;
  activeTab: string;
  isGuest: BooleanLike;
  loadFailed: string | null;
  preview: PreviewData;
  initialModal: string | null;
  modalNonce: number;
  slots: SlotsData;
  persistLocked: BooleanLike;
  persistMedLocked: BooleanLike;
  skillModal: SkillModalData | null;
  picker: PickerData | null;
  physical?: PhysicalData;
  background?: BackgroundData;
  starmap?: StarmapDynamic;
  occupation?: OccupationData;
  roles?: RolesData;
  cybernetics?: CyberneticsData;
  loadout?: LoadoutData;
  global?: GlobalData;
  laws?: LawsData;
  controls?: ControlsData;
  psionics?: PsiData;
};

export type LocalModal =
  | null
  | { kind: 'load_slot' }
  | { kind: 'slot_priority' }
  | { kind: 'starmap' }
  | { kind: 'flavor_list' }
  | { kind: 'robot_flavor_list' }
  | {
      kind: 'job_info';
      title: string;
      color: string;
      desc: string;
    }
  | {
      kind: 'key_capture';
      keybinding: string;
      fullName: string;
      desc: string;
      oldKey: string;
    };
