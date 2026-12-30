import { BooleanLike } from 'tgui-core/react';

import { NTOSData } from '../../layouts/NtosWindow';

export type SecMateTab =
  | 'overview'
  | 'cases'
  | 'warrants'
  | 'punishments'
  | 'personnel'
  | 'force_auth'
  | 'archive';

export type SecMatePermissions = {
  operator_name: string;
  operator_job: string;
  has_id: BooleanLike;
  can_edit_security: BooleanLike;
  can_view_cases: BooleanLike;
  can_view_personnel: BooleanLike;
  can_authorize_warrant: BooleanLike;
  can_grant_warrant_access: BooleanLike;
  can_sync_criminal_status: BooleanLike;
  can_manage_force_auth: BooleanLike;
  force_auth_device_ok: BooleanLike;
};

export type CrewSummary = {
  uid: number;
  name: string;
  job: string;
  criminal_status?: string | null;
};

export type CaseSummary = {
  uid: number;
  case_code: string;
  title: string;
  status: string;
  lead_officer: string;
  created_at: string;
  participant_count: number;
  warrant_count: number;
  punishment_count: number;
  version: number;
};

export type CaseParticipant = {
  uid: number;
  crew_record_uid: number;
  name: string;
  job: string;
  role: string;
  notes: string;
};

export type CaseMaterial = {
  uid: number;
  material_type: string;
  title: string;
  content: string;
  author_name: string;
  created_at: string;
};

export type CaseLinkedWarrant = {
  uid: number;
  namewarrant: string;
  arrestsearch: string;
  auth: string;
  archived: BooleanLike;
};

export type CaseLinkedPunishment = {
  uid: number;
  offender_name: string;
  type: string;
  status: string;
  authorized_by: string;
};

export type ActivityEntry = {
  timestamp: string;
  author: string;
  action: string;
  details: string;
  case_code?: string | null;
};

export type CaseDetail = {
  uid: number;
  case_code: string;
  title: string;
  created_at: string;
  author_name: string;
  lead_officer: string;
  status: string;
  summary: string;
  alleged_violations: string;
  notes: string;
  version: number;
  participants: CaseParticipant[];
  materials: CaseMaterial[];
  linked_warrants: CaseLinkedWarrant[];
  linked_punishments: CaseLinkedPunishment[];
  activity_log: ActivityEntry[];
};

export type WarrantSummary = {
  uid: number;
  namewarrant: string;
  jobwarrant: string;
  charges_short: string;
  arrestsearch: 'arrest' | 'search' | string;
  auth: string;
  idauth: string;
  archived: BooleanLike;
  linked_case_uid: number;
  version: number;
};

export type WarrantDetail = {
  uid: number;
  namewarrant: string;
  jobwarrant: string;
  charges: string;
  arrestsearch: 'arrest' | 'search' | string;
  auth: string;
  idauth: string;
  access_names: string[];
  archived: BooleanLike;
  linked_case_uid: number;
  linked_case_code?: string | null;
  version: number;
};

export type PunishmentSummary = {
  uid: number;
  offender_name: string;
  offender_job: string;
  type: string;
  charges_short: string;
  brig_minutes: string;
  fine_amount: string;
  fine_paid: BooleanLike;
  fine_payment_status: string;
  authorized_by: string;
  issued: string;
  status: string;
  linked_case_uid: number;
  version: number;
};

export type PunishmentDetail = {
  uid: number;
  offender_name: string;
  offender_job: string;
  type: string;
  charges: string;
  brig_minutes: string;
  fine_amount: string;
  fine_paid: BooleanLike;
  fine_payment_status: string;
  notes: string;
  criminal_status: string;
  authorized_by: string;
  issued: string;
  status: string;
  linked_case_uid: number;
  linked_case_code?: string | null;
  version: number;
};

export type PersonDetail = {
  uid: number;
  name: string;
  job: string;
  criminal_status: string;
  sec_record: string;
  photo_front?: string | null;
  cases: {
    uid: number;
    case_code: string;
    title: string;
    role: string;
    status: string;
  }[];
  warrants: {
    uid: number;
    arrestsearch: string;
    charges: string;
    auth: string;
    archived: BooleanLike;
  }[];
  punishments: {
    uid: number;
    type: string;
    charges: string;
    status: string;
    issued: string;
  }[];
  active_timers: {
    cell: string;
    timeleft: number;
  }[];
};

export type GunMode = {
  index: number;
  mode_name: string;
  authorized: BooleanLike;
  always_authorized: BooleanLike;
};

export type SecureGun = {
  name: string;
  ref: string;
  owner?: string | null;
  modes: GunMode[];
  area: string;
  out_of_range: BooleanLike;
};

export type ForceAuthLogEntry = {
  timestamp: string;
  operator: string;
  weapon: string;
  owner: string;
  mode: string;
  action: string;
};

export type BrigTimerSummary = {
  cell: string;
  timeleft: number;
  offender: string;
};

export type SecMateData = NTOSData & {
  case_statuses?: string[];
  case_roles?: string[];
  material_types?: string[];
  punishment_types?: string[];
  punishment_statuses?: string[];
  security_statuses?: string[];
  station_name?: string;
  system_name?: string;
  currency_symbol?: string;
  permissions: SecMatePermissions;
  active_tab: SecMateTab;
  has_printer: BooleanLike;
  feedback_message?: string | null;
  feedback_type?: 'good' | 'bad' | 'info';
  crew_list?: CrewSummary[];
  cases?: CaseSummary[];
  selected_case?: CaseDetail | null;
  warrants?: WarrantSummary[];
  selected_warrant?: WarrantDetail | null;
  punishments?: PunishmentSummary[];
  selected_punishment?: PunishmentDetail | null;
  selected_person?: PersonDetail | null;
  force_auth?: {
    registered_guns: SecureGun[];
    unregistered_guns: SecureGun[];
  } | null;
  force_auth_log?: ForceAuthLogEntry[] | null;
  activity_log?: ActivityEntry[];
  active_brig_timers?: BrigTimerSummary[];
};
