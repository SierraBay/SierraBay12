import { useId, useState } from 'react';
import {
  Box,
  Button,
  Icon,
  Input,
  NoticeBox,
  Section,
  Table,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { sanitizeText } from '../sanitize';

type Entry = { id: string; name: string };
type Design = Entry & { banned?: BooleanLike; on_disk?: BooleanLike };
type Cost = Entry & { req: number };
const labResultText = (value: string) =>
  sanitizeText(value.replace(/<br\s*\/?\s*>/gi, '\n'), []);

type NodeDetail = {
  name: string;
  desc: string;
  price: number;
  isresearched: BooleanLike;
  can_buy: BooleanLike;
  requirements: { text: string; isgood: BooleanLike }[];
  unlocks: { text: string }[];
  required_reputation?: number;
  current_reputation?: number;
  reputation_met?: BooleanLike;
  corp_id?: string;
};
export type NtosDesignConsoleData = NTOSData & {
  lite: BooleanLike;
  program_title?: string;
  can_purchase_designs?: BooleanLike;
  screen?: string;
  dt_screen?: string;
  has_server: BooleanLike;
  server_name: string;
  can_switch_server: BooleanLike;
  can_switch_account: BooleanLike;
  has_account?: BooleanLike;
  has_science_account?: BooleanLike;
  account_name?: string;
  science_account_name?: string;
  balance?: number;
  science_balance?: number;
  linked_account_number: number;
  currency_short: string;
  has_disk: BooleanLike;
  disk_size?: number;
  disk_used?: number;
  disk_read_only?: BooleanLike;
  has_robotics_fab?: BooleanLike;
  has_mech_fab?: BooleanLike;
  has_circuit_imprinter?: BooleanLike;
  has_protolathe?: BooleanLike;
  has_dest_analyzer?: BooleanLike;
  show_settings?: BooleanLike;
  show_link_menu?: BooleanLike;
  linked_drone_pad_id?: number;
  search_text?: string;
  categories?: string[] | Entry[];
  selected_category?: string;
  selected_category_id?: string;
  disk_design_categories?: string[];
  selected_disk_category?: string;
  terminal_designs?: Design[];
  known_designs?: Design[];
  disk_designs?: Design[];
  robotics_designs?: Entry[];
  mech_designs?: Entry[];
  robotics_queue?: string[];
  mech_queue?: string[];
  corp_categories?: Entry[];
  corp_trees?: Entry[];
  selected_corp_logo?: string | null;
  corp_nodes?: (Entry & {
    icon?: string;
    x: number;
    y: number;
    isresearched: BooleanLike;
    canunlock: BooleanLike;
  })[];
  corp_lines?: {
    line_x: number;
    line_y: number;
    width: number;
    height: number;
    istop: BooleanLike;
    isright: BooleanLike;
  }[];
  selected_corp?: string;
  selected_node_id?: string;
  selected_node?: NodeDetail;
  corporations?: (Entry & { reputation: number })[];
  selected_dialogue_corp_id?: string;
  selected_corp_dialogue?: { name: string; reputation: number; info: string };
  all_categories?: string[];
  hdd_capacities?: Record<string, { used: number; max: number }>;
  possible_designs?: {
    id: string;
    data: {
      name: string;
      desc: string;
      adjust_materials: BooleanLike;
      materials?: Cost[];
      chemicals?: Cost[];
    };
    can_create: number;
    banned: BooleanLike;
    missing_materials: string[];
    missing_chemicals: string[];
  }[];
  manufacturers?: { id: string; company: string }[];
  manufacturer?: string;
  device_current?: string;
  device_error?: string;
  queue?: string[];
  materials_data?: {
    speed: number;
    mat_efficiency: number;
    mat_efficiency_percent: number;
    mat_capacity: number;
    materials: (Entry & { amount: number; ejectable: BooleanLike })[];
    reagents?: { name: string; amount: number }[];
  };
  destroy_data?: {
    has_item: BooleanLike;
    item_name?: string;
    can_spectral?: BooleanLike;
    tech_data?: (Entry & { level: number })[];
  };
  spectral_active?: BooleanLike;
  spectral_phase?: string;
  spectral_flash?: string;
  spectral_index?: number;
  spectral_total?: number;
  spectral_result_text?: string;
  catalog_active?: BooleanLike;
  catalog_step?: number;
  catalog_step_name?: string;
  catalog_step_hint?: string;
  catalog_result_text?: string;
  catalog_files?: { name: string; ref: string }[];
  report_tech_data?: {
    name: string;
    level: number;
    compiled: number;
    new_levels: number;
    value: number;
  }[];
  report_value?: number;
  report_collapsed?: BooleanLike;
  can_compile?: BooleanLike;
};

export const NtosDesignConsole = ({ fallbackTitle = 'Design Console' }) => {
  const { act, data } = useBackend<NtosDesignConsoleData>();
  const screen = data.lite ? data.dt_screen : data.screen;
  const navigate = (value: string) => act('go_screen', { value });

  return (
    <NtosWindow
      title={sanitizeText(data.program_title || fallbackTitle, [])}
      width={900}
      height={720}
    >
      <NtosWindow.Content scrollable>
        {screen === 'locked' ? (
          <NoticeBox>
            Console locked.{' '}
            <Button onClick={() => act('unlock')}>Unlock</Button>
          </NoticeBox>
        ) : screen === 'working' ? (
          <NoticeBox>Operation in progress…</NoticeBox>
        ) : (
          <>
            <Box mb={1}>
              <Button
                selected={screen === 'main' || screen === 'designs'}
                onClick={() => navigate(data.lite ? 'designs' : 'main')}
              >
                {data.lite ? 'Designs' : 'Lab'}
              </Button>
              <Button
                selected={screen === 'tech_trees'}
                onClick={() => navigate('tech_trees')}
                disabled={!!data.lite}
              >
                Technology
              </Button>
              <Button
                selected={screen === 'corps'}
                onClick={() => navigate('corps')}
              >
                Corporations
              </Button>
            </Box>
            <Connection />
            {screen === 'tech_trees' || (data.lite && screen === 'corps') ? (
              <Technology />
            ) : screen === 'corps' ? (
              <Corporations />
            ) : screen === 'designs' || screen === 'disk_management_designs' ? (
              <DesignCatalog key={screen} />
            ) : screen === 'main' ? (
              <Lab />
            ) : (
              <Fabricator key={screen} />
            )}
          </>
        )}
      </NtosWindow.Content>
    </NtosWindow>
  );
};

export const Connection = () => {
  const { act, data } = useBackend<NtosDesignConsoleData>();
  const hasAccount = data.has_account ?? data.has_science_account;
  return (
    <Section title="R&D connection">
      <Box>
        {data.has_server
          ? sanitizeText(data.server_name)
          : 'No R&D server connected'}
        {!!data.can_switch_server && (
          <Button ml={1} icon="network-wired" onClick={() => act('togglesync')}>
            {data.has_server ? 'Disconnect' : 'Connect'}
          </Button>
        )}
      </Box>
      <Box>
        {hasAccount
          ? sanitizeText(data.account_name ?? data.science_account_name ?? '') +
            ' · ' +
            (data.balance ?? data.science_balance) +
            ' ' +
            sanitizeText(data.currency_short)
          : 'No billing account'}
        {!!data.can_switch_account && (
          <Button ml={1} onClick={() => act('link_account')}>
            Link account
          </Button>
        )}
        {!!data.can_switch_account && !!data.linked_account_number && (
          <Button onClick={() => act('unlink_account')}>Unlink</Button>
        )}
        {!data.lite &&
          !!(data.can_purchase_designs ?? data.can_switch_account) &&
          !!hasAccount && (
            <Button onClick={() => act('print_invoice')}>Print invoice</Button>
          )}
      </Box>
      <Box>
        {data.has_disk
          ? `Disk · ${data.disk_used}/${data.disk_size} GQ`
          : 'No disk inserted'}
        {!!data.disk_read_only && ' · Read only'}
        {!!data.has_disk && (
          <>
            <Button ml={1} icon="eject" onClick={() => act('eject_disk')}>
              Eject
            </Button>
            <Button disabled={!data.has_server} onClick={() => act('sync')}>
              Sync disk to server
            </Button>
          </>
        )}
      </Box>
    </Section>
  );
};

const Search = () => {
  const { act, data } = useBackend<NtosDesignConsoleData>();
  const [search, setSearch] = useState(data.search_text ?? '');
  const submit = () => act('search', { value: sanitizeText(search) });
  return (
    <Box mb={1}>
      <Input
        placeholder="Find a design"
        value={search}
        onChange={(_, value) => setSearch(value)}
        onEnter={submit}
      />
      <Button ml={1} icon="search" onClick={submit}>
        Search
      </Button>
      <Button
        icon="times"
        onClick={() => {
          setSearch('');
          act('clear_search');
        }}
      >
        Clear
      </Button>
    </Box>
  );
};

export const DesignCatalog = () => {
  const { act, data } = useBackend<NtosDesignConsoleData>();
  const categories = (
    data.lite ? data.categories : data.disk_design_categories
  ) as string[] | undefined;
  const currentCategory = data.lite
    ? data.selected_category
    : data.selected_disk_category;
  const serverDesigns = data.lite ? data.terminal_designs : data.known_designs;
  const selectCategory = (value: string) =>
    act(data.lite ? 'set_category' : 'select_disk_category', { value });
  return (
    <>
      <Section title="Design catalog">
        <Search />
        <Box mb={1}>
          <Button
            selected={!currentCategory}
            onClick={() => selectCategory(data.lite ? 'all' : '__all__')}
          >
            All
          </Button>
          {categories?.map((category) => (
            <Button
              key={category}
              selected={category === currentCategory}
              onClick={() => selectCategory(category)}
            >
              {sanitizeText(category)}
            </Button>
          ))}
        </Box>
        {!serverDesigns?.length && (
          <NoticeBox>No matching server designs.</NoticeBox>
        )}
        {serverDesigns?.map((design) => (
          <Box key={design.id} mb={0.5}>
            <Button
              icon="save"
              disabled={
                !data.has_disk ||
                !!data.disk_read_only ||
                !!design.on_disk ||
                !!design.banned
              }
              onClick={() =>
                act(data.lite ? 'save_to_disk' : 'upload_disk_design', {
                  value: design.id,
                })
              }
            >
              Save to disk
            </Button>
            {sanitizeText(design.name)} {!!design.banned && '· Restricted'}
          </Box>
        ))}
      </Section>
      <Section title="Disk designs">
        {!data.disk_designs?.length && (
          <NoticeBox>No disk designs available.</NoticeBox>
        )}
        {data.disk_designs?.map((design) => (
          <Box key={design.id} mb={0.5}>
            <Button
              icon="upload"
              disabled={!data.has_server || !!design.banned}
              onClick={() =>
                act(data.lite ? 'load_from_disk' : 'download_disk_design', {
                  value: design.id,
                })
              }
            >
              Send to server
            </Button>
            {!data.lite && (
              <Button
                icon="trash"
                disabled={!!data.disk_read_only}
                onClick={() => act('delete_disk_file', { value: design.id })}
              >
                Delete
              </Button>
            )}
            {sanitizeText(design.name)} {!!design.banned && '· Restricted'}
          </Box>
        ))}
      </Section>
      {!!data.lite && !!data.has_robotics_fab && (
        <PortableFabricator
          target="robotics"
          designs={data.robotics_designs}
          queue={data.robotics_queue}
        />
      )}
      {!!data.lite && !!data.has_mech_fab && (
        <PortableFabricator
          target="mech"
          designs={data.mech_designs}
          queue={data.mech_queue}
        />
      )}
    </>
  );
};

const PortableFabricator = (props: {
  target: 'robotics' | 'mech';
  designs?: Entry[];
  queue?: string[];
}) => {
  const { act } = useBackend<NtosDesignConsoleData>();
  const { target, designs, queue } = props;
  return (
    <Section title={target === 'mech' ? 'Mech fabricator' : 'Robofabricator'}>
      {designs?.map((design) => (
        <Button
          key={design.id}
          icon="plus"
          onClick={() =>
            act('build_to_fab', {
              value: design.id,
              fab_target: target,
              amount: 1,
            })
          }
        >
          {sanitizeText(design.name)}
        </Button>
      ))}
      <Box my={1}>
        Queue:{' '}
        {queue?.length
          ? queue.map((name) => sanitizeText(name)).join(', ')
          : 'Empty'}
      </Box>
      <Button
        disabled={!queue?.length}
        onClick={() => act('clear_fab_queue', { fab_target: target })}
      >
        Clear queue
      </Button>
    </Section>
  );
};

export const Technology = () => {
  const { act, data } = useBackend<NtosDesignConsoleData>();
  const category = data.lite
    ? data.selected_category_id
    : data.selected_category;
  const categories = data.lite
    ? data.corp_categories
    : (data.categories as Entry[] | undefined);
  const node = data.selected_node;
  return (
    <>
      <Section title="Technology categories">
        {categories?.map((entry) => (
          <Button
            key={entry.id}
            selected={entry.id === category}
            onClick={() => act('select_tech_category', { value: entry.id })}
          >
            {sanitizeText(entry.name)}
          </Button>
        ))}
        <Box mt={1}>
          {data.corp_trees?.map((entry) => (
            <Button
              key={entry.id}
              selected={entry.id === data.selected_corp}
              onClick={() => act('select_corp', { value: entry.id })}
            >
              {sanitizeText(entry.name)}
            </Button>
          ))}
        </Box>
      </Section>
      <Section title="Unlocks">
        <TechnologyTree />
      </Section>
      {node && (
        <Section title={sanitizeText(node.name)}>
          <CorporationMark className="RndTree__corporation" />
          <Box>{sanitizeText(node.desc)}</Box>
          {node.requirements.map(({ text, isgood }, index) => (
            <Box key={index} color={isgood ? 'good' : 'bad'}>
              {sanitizeText(text)}
            </Box>
          ))}
          {node.required_reputation !== undefined && (
            <Box color={node.reputation_met ? 'good' : 'bad'}>
              {sanitizeText(node.corp_id ?? '')} · Reputation{' '}
              {node.current_reputation}/{node.required_reputation}
            </Box>
          )}
          {node.unlocks.length > 0 && (
            <Box my={1}>
              Designs:{' '}
              {node.unlocks.map(({ text }) => sanitizeText(text)).join(', ')}
            </Box>
          )}
          {!!(data.can_purchase_designs ?? data.can_switch_account) && (
            <Button
              icon="cart-shopping"
              disabled={
                !node.can_buy ||
                !!node.isresearched ||
                !data.has_server ||
                !(data.has_account ?? data.has_science_account)
              }
              onClick={() =>
                act('buy_corp_node', { value: data.selected_node_id })
              }
            >
              {node.isresearched
                ? 'Unlocked'
                : `Purchase · ${node.price} ${sanitizeText(data.currency_short)}`}
            </Button>
          )}
        </Section>
      )}
    </>
  );
};

const CorporationMark = ({ className }: { className: string }) => {
  const { data } = useBackend<NtosDesignConsoleData>();
  const logo = data.selected_corp_logo?.replace(/\.png$/, '');
  return logo ? (
    <div aria-hidden className={`${className} RndTree__logo--${logo}`} />
  ) : null;
};

const TechnologyTree = () => {
  const { act, data } = useBackend<NtosDesignConsoleData>();
  const gridId = useId();
  if (!data.corp_nodes?.length) {
    return <NoticeBox>No unlocks in this category.</NoticeBox>;
  }
  return (
    <Box mx={2} my={2}>
      <div className="RndTree">
        <svg aria-hidden className="RndTree__grid">
          <defs>
            <pattern
              id={gridId}
              width="96"
              height="96"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M0 24H96 M0 48H96 M0 72H96 M24 0V96 M48 0V96 M72 0V96"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.065"
              />
              <path
                d="M0 0H96 M0 0V96"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.18"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={'url(#' + gridId + ')'} />
        </svg>
        <CorporationMark className="RndTree__watermark" />
        {data.corp_lines?.map((line, index) => (
          <div
            key={index}
            aria-hidden
            style={{
              position: 'absolute',
              left: `${line.line_x}%`,
              bottom: `${line.line_y}%`,
              width: `${line.width}%`,
              height: `${line.height}%`,
              borderStyle: 'solid',
              borderWidth: 0,
              [line.istop ? 'borderTopWidth' : 'borderBottomWidth']: 1,
              [line.isright ? 'borderRightWidth' : 'borderLeftWidth']: 1,
              opacity: 0.4,
            }}
          />
        ))}
        {data.corp_nodes.map((entry) => (
          <div
            key={entry.id}
            style={{
              position: 'absolute',
              left: `${entry.x}%`,
              bottom: `${entry.y}%`,
              transform: 'translate(-50%, 50%)',
            }}
          >
            <Button
              aria-label={sanitizeText(entry.name)}
              tooltip={sanitizeText(entry.name)}
              selected={entry.id === data.selected_node_id}
              color={
                entry.isresearched ? 'good' : entry.canunlock ? 'blue' : 'bad'
              }
              onClick={() => act('select_corp_node', { value: entry.id })}
            >
              <span
                aria-hidden
                className={`RndTree__sprite RndTree__sprite--${entry.icon}`}
              />
              <span aria-hidden className="RndTree__fallback">
                <Icon
                  name={
                    entry.isresearched
                      ? 'check'
                      : entry.canunlock
                        ? 'lock-open'
                        : 'lock'
                  }
                />
              </span>
            </Button>
          </div>
        ))}
      </div>
    </Box>
  );
};

export const Corporations = () => {
  const { act, data } = useBackend<NtosDesignConsoleData>();
  const corporation = data.selected_corp_dialogue;
  return (
    <Section title="Corporations">
      {data.corporations?.map((entry) => (
        <Button
          key={entry.id}
          selected={entry.id === data.selected_dialogue_corp_id}
          onClick={() => act('select_corp_dialogue', { value: entry.id })}
        >
          {sanitizeText(entry.name)} ({entry.reputation})
        </Button>
      ))}
      {corporation && (
        <Box mt={1} preserveWhitespace>
          <Box bold>
            {sanitizeText(corporation.name)} · Reputation{' '}
            {corporation.reputation}/50
          </Box>
          {sanitizeText(corporation.info.replace(/<br\s*\/?\s*>/gi, '\n'))}
        </Box>
      )}
    </Section>
  );
};

export const Fabricator = () => {
  const { act, data } = useBackend<NtosDesignConsoleData>();
  const materials = data.materials_data;
  if (!materials) {
    return <NoticeBox>Fabricator unavailable.</NoticeBox>;
  }
  return (
    <>
      <Section title="Fabrication designs">
        <Search />
        <Box mb={1}>
          {data.all_categories?.map((category) => (
            <Button
              key={category}
              selected={category === data.selected_category}
              onClick={() => act('select_category', { value: category })}
            >
              {sanitizeText(category)}
            </Button>
          ))}
        </Box>
        {data.selected_category &&
          data.hdd_capacities?.[data.selected_category] && (
            <Box mb={1}>
              Server storage ·{' '}
              {data.hdd_capacities[data.selected_category].used}/
              {data.hdd_capacities[data.selected_category].max} GQ
            </Box>
          )}
        {!data.possible_designs?.length && (
          <NoticeBox>No matching designs.</NoticeBox>
        )}
        {data.possible_designs?.map((design) => (
          <Box key={design.id} mb={1}>
            <Button
              icon="plus"
              disabled={!!design.banned || design.can_create < 1}
              onClick={() => act('build', { value: design.id, amount: 1 })}
            >
              {sanitizeText(design.data.name)}
            </Button>
            {data.screen === 'protolathe' &&
              !design.banned &&
              [3, 5]
                .filter((amount) => design.can_create >= amount)
                .map((amount) => (
                  <Button
                    key={amount}
                    onClick={() => act('build', { value: design.id, amount })}
                  >
                    ×{amount}
                  </Button>
                ))}
            {!!design.banned && (
              <Box inline color="bad">
                Restricted
              </Box>
            )}
            <Box>{sanitizeText(design.data.desc)}</Box>
            {design.data.materials?.map(({ id, name, req }) => (
              <Box
                inline
                key={id}
                mr={1}
                color={
                  design.missing_materials.includes(id) ? 'bad' : undefined
                }
              >
                {Math.round(
                  req *
                    (design.data.adjust_materials
                      ? materials.mat_efficiency
                      : 1) *
                    100,
                ) / 100}{' '}
                {sanitizeText(name)}
              </Box>
            ))}
            {design.data.chemicals?.map(({ id, name, req }) => (
              <Box
                inline
                key={id}
                mr={1}
                color={
                  design.missing_chemicals.includes(id) ? 'bad' : undefined
                }
              >
                {req} {sanitizeText(name)}
              </Box>
            ))}
          </Box>
        ))}
      </Section>
      <Section title="Fabricator supplies">
        <Box>
          Speed ×{materials.speed} · Material cost{' '}
          {materials.mat_efficiency_percent}% · Capacity{' '}
          {materials.mat_capacity}
        </Box>
        {data.manufacturers?.map(({ id, company }) => (
          <Button
            key={id}
            selected={id === data.manufacturer}
            onClick={() => act('manufacturer', { value: id })}
          >
            {sanitizeText(company)}
          </Button>
        ))}
        {materials.materials.map(({ id, name, amount, ejectable }) => (
          <Box key={id} mt={0.5}>
            {sanitizeText(name)} · {amount}
            {!!ejectable &&
              [1, 5, 1000].map((count) => (
                <Button
                  key={count}
                  ml={0.5}
                  icon="eject"
                  disabled={count === 5 && amount < 5}
                  onClick={() =>
                    act('eject_sheet', { value: id, amount: count })
                  }
                >
                  {count === 1000 ? 'All' : count}
                </Button>
              ))}
          </Box>
        ))}
        {materials.reagents?.map(({ name, amount }) => (
          <Box key={name}>
            {sanitizeText(name)} · {amount}
          </Box>
        ))}
      </Section>
      <Section title="Production queue">
        {!!data.device_error && (
          <NoticeBox danger>{sanitizeText(data.device_error)}</NoticeBox>
        )}
        {!!data.device_current && (
          <Box>Printing {sanitizeText(data.device_current)}</Box>
        )}
        <Box>
          {data.queue?.length
            ? data.queue.map((name) => sanitizeText(name)).join(', ')
            : 'Queue empty'}
        </Box>
        <Button
          disabled={!data.queue?.length}
          onClick={() => act('clear_queue')}
        >
          Clear queue
        </Button>
      </Section>
    </>
  );
};

const Lab = () => (
  <>
    <LabEquipment />
    <Analyzer />
    <Research />
  </>
);

export const LabEquipment = ({ researchConsole = false }) => {
  const { act, data } = useBackend<NtosDesignConsoleData>();
  const fabrication = researchConsole
    ? [
        {
          value: 'protolathe',
          name: 'Protolathe',
          enabled: data.has_protolathe,
        },
      ]
    : [
        {
          value: 'robotics_fabricator',
          name: 'Robofabricator',
          enabled: data.has_robotics_fab,
        },
        {
          value: 'mech_fabricator',
          name: 'Mech fabricator',
          enabled: data.has_mech_fab,
        },
      ];
  const destinations = [
    ...fabrication,
    {
      value: 'circuit_imprinter',
      name: 'Circuit imprinter',
      enabled: data.has_circuit_imprinter,
    },
    {
      value: 'disk_management_designs',
      name: 'Manage disk designs',
      enabled: data.has_disk,
    },
  ];
  const devices = [
    { value: 'destroy', name: 'Analyzer', enabled: data.has_dest_analyzer },
    { value: 'lathe', name: 'Protolathe', enabled: data.has_protolathe },
    {
      value: 'imprinter',
      name: 'Circuit imprinter',
      enabled: data.has_circuit_imprinter,
    },
  ];
  return (
    <Section title="Lab equipment">
      {destinations.map(({ value, name, enabled }) => (
        <Button
          key={value}
          disabled={!enabled}
          onClick={() => act('go_screen', { value })}
        >
          {name}
        </Button>
      ))}
      <Box mt={1}>
        <Button
          selected={!!data.show_settings}
          onClick={() => act('toggle_settings')}
        >
          Settings
        </Button>
        <Button
          selected={!!data.show_link_menu}
          onClick={() => act('toggle_link_menu')}
        >
          Devices
        </Button>
      </Box>
      {!!data.show_settings && (
        <Box mt={1}>
          <Button icon="lock" onClick={() => act('lock')}>
            Lock console
          </Button>
          <Button onClick={() => act('reset')}>Reset database</Button>
        </Box>
      )}
      {!!data.show_link_menu && (
        <Box mt={1}>
          <Button icon="link" onClick={() => act('find_device')}>
            Reconnect devices
          </Button>
          {devices.map(({ value, name, enabled }) => (
            <Button
              key={value}
              disabled={!enabled}
              onClick={() => act('disconnect', { value })}
            >
              Disconnect {name}
            </Button>
          ))}
          {researchConsole && (
            <Button icon="link" onClick={() => act('link_drone_pad')}>
              {data.linked_drone_pad_id
                ? `Drone pad #${data.linked_drone_pad_id}`
                : 'Link drone pad'}
            </Button>
          )}
        </Box>
      )}
    </Section>
  );
};

export const Analyzer = () => {
  const { act, data } = useBackend<NtosDesignConsoleData>();
  const analyzer = data.destroy_data;
  return (
    <Section title="Destructive analyzer">
      {analyzer?.has_item ? (
        <>
          <Box bold>{sanitizeText(analyzer.item_name ?? '')}</Box>
          {analyzer.tech_data?.map(({ id, name, level }) => (
            <Box inline key={id} mr={1}>
              {sanitizeText(name)} · {level}
            </Box>
          ))}
          <Box>
            <Button
              disabled={!data.has_disk || !!data.disk_read_only}
              onClick={() => act('extract_design')}
            >
              Extract design
            </Button>
            <Button onClick={() => act('deconstruct')}>Deconstruct</Button>
            <Button
              disabled={!analyzer.can_spectral || !!data.spectral_active}
              onClick={() => act('start_spectral')}
            >
              Spectral analysis
            </Button>
            <Button icon="eject" onClick={() => act('eject_item')}>
              Eject item
            </Button>
          </Box>
        </>
      ) : (
        <Box>{analyzer ? 'No item loaded' : 'Analyzer unavailable'}</Box>
      )}
      {!!data.spectral_active && (
        <>
          <Box>
            Step {data.spectral_index}/{data.spectral_total} ·{' '}
            {data.spectral_phase === 'input'
              ? 'Repeat the sequence'
              : 'Watch the sequence'}
          </Box>
          {data.spectral_phase === 'playback' && data.spectral_flash && (
            <Box bold color="label">
              {sanitizeText(data.spectral_flash, [])}
            </Box>
          )}
          {['red', 'green', 'blue', 'yellow'].map((value) => (
            <Button
              key={value}
              selected={value === data.spectral_flash}
              disabled={data.spectral_phase !== 'input'}
              onClick={() => act('spectral_choice', { value })}
            >
              {value}
            </Button>
          ))}
          <Button onClick={() => act('cancel_spectral')}>Cancel</Button>
        </>
      )}
      {!!data.spectral_result_text && (
        <Box preserveWhitespace>
          {labResultText(data.spectral_result_text)}{' '}
          <Button onClick={() => act('clear_spectral')}>Dismiss</Button>
        </Box>
      )}
    </Section>
  );
};

const catalogChoices = [
  [
    'Unidentified',
    'Energetic',
    'Psionic',
    'Electromagnetic',
    'Corpuscular',
    'Organic',
    'Bluespace',
    'Synthetic',
  ],
  ['Touch', 'Aura', 'Pulse'],
  ['Short (1–2)', 'Medium (3–4)', 'Long (5+)'],
];

export const Research = () => {
  const { act, data } = useBackend<NtosDesignConsoleData>();
  const step = data.catalog_step ?? 0;
  return (
    <>
      {data.report_tech_data && (
        <Section
          title="Research report"
          buttons={
            <Button onClick={() => act('toggle_report_collapse')}>
              {data.report_collapsed ? 'Expand' : 'Collapse'}
            </Button>
          }
        >
          {!data.report_collapsed && (
            <>
              {data.report_tech_data.length ? (
                <Table>
                  <Table.Row header>
                    <Table.Cell>Technology</Table.Cell>
                    <Table.Cell textAlign="right">Level</Table.Cell>
                    <Table.Cell textAlign="right">Compiled</Table.Cell>
                    <Table.Cell textAlign="right">New</Table.Cell>
                    <Table.Cell textAlign="right">Value</Table.Cell>
                  </Table.Row>
                  {data.report_tech_data.map(
                    ({ name, level, compiled, new_levels, value }) => (
                      <Table.Row key={name}>
                        <Table.Cell>{sanitizeText(name)}</Table.Cell>
                        <Table.Cell textAlign="right">{level}</Table.Cell>
                        <Table.Cell textAlign="right">{compiled}</Table.Cell>
                        <Table.Cell
                          textAlign="right"
                          color={new_levels ? 'good' : undefined}
                        >
                          {new_levels}
                        </Table.Cell>
                        <Table.Cell textAlign="right">
                          {value * 15} {sanitizeText(data.currency_short)}
                        </Table.Cell>
                      </Table.Row>
                    ),
                  )}
                </Table>
              ) : (
                <Box>No deconstruction data.</Box>
              )}
              <Button
                disabled={!data.can_compile}
                onClick={() => act('compile_report')}
              >
                Compile report ({data.report_value})
              </Button>
            </>
          )}
        </Section>
      )}
      {(!!data.catalog_active ||
        !!data.catalog_files?.length ||
        !!data.catalog_result_text) && (
        <Section title="Artifact catalog">
          {data.catalog_active ? (
            <>
              <Box bold>{sanitizeText(data.catalog_step_name ?? '')}</Box>
              <Box>{sanitizeText(data.catalog_step_hint ?? '', [])}</Box>
              {catalogChoices[step - 1]?.map((name, index) => (
                <Button
                  key={name}
                  onClick={() =>
                    act('catalog_choice', {
                      value:
                        step === 3
                          ? ['short', 'medium', 'long'][index]
                          : String(index),
                    })
                  }
                >
                  {name}
                </Button>
              ))}
              <Button onClick={() => act('cancel_catalog')}>Cancel</Button>
            </>
          ) : (
            data.catalog_files?.map((file) => (
              <Box key={file.ref}>
                <Button
                  onClick={() => act('start_catalog', { value: file.ref })}
                >
                  Catalog
                </Button>
                {sanitizeText(file.name)}
              </Box>
            ))
          )}
          {!!data.catalog_result_text && (
            <Box preserveWhitespace>
              {labResultText(data.catalog_result_text)}{' '}
              <Button onClick={() => act('clear_catalog')}>Dismiss</Button>
            </Box>
          )}
        </Section>
      )}
    </>
  );
};
