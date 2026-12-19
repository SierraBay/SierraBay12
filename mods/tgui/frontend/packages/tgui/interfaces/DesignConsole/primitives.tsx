import { useState } from 'react';
import { Box, Button, Icon, Input, Stack } from 'tgui-core/components';
import { classes } from 'tgui-core/react';

import { useBackend } from '../../backend';
import { sanitizeText } from '../../sanitize';
import type { NtosDesignConsoleData } from '../NtosDesignConsole';

export const labResultText = (value: string) =>
  sanitizeText(value.replace(/<br\s*\/?\s*>/gi, '\n'), []);

export const catalogChoices = [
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

const MATERIAL_COLORS: Record<string, string> = {
  steel: '#7d8fa3',
  iron: '#8b7e74',
  glass: '#5bc0de',
  rglass: '#3b9ebd',
  silver: '#cfd8dc',
  gold: '#e0b341',
  plasteel: '#7c8ce0',
  phoron: '#c766d1',
  plasma: '#c766d1',
  diamond: '#7be3f6',
  uranium: '#6fd160',
  plastic: '#b8c4cc',
  wood: '#a67b5b',
  osmium: '#5f76a8',
  platinum: '#a8b8c8',
  titanium: '#96a6b8',
};

const FALLBACK_COLORS = [
  '#4db6ac',
  '#ffb74d',
  '#9575cd',
  '#64b5f6',
  '#81c784',
  '#e57373',
  '#4dd0e1',
  '#a1887f',
];

export const getMaterialColor = (id: string, index: number) => {
  const key = id.toLowerCase();
  if (MATERIAL_COLORS[key]) {
    return MATERIAL_COLORS[key];
  }
  const match = Object.keys(MATERIAL_COLORS).find((name) => key.includes(name));
  return match
    ? MATERIAL_COLORS[match]
    : FALLBACK_COLORS[index % FALLBACK_COLORS.length];
};

export const formatCost = (
  req: number,
  efficiency: number,
  adjust: unknown,
) => {
  const multiplier = adjust ? efficiency : 1;
  return Math.round(req * multiplier * 100) / 100;
};

export const getDiskBarColor = (used: number, max: number) => {
  const ratio = used / max;
  if (ratio >= 0.9) return 'bad';
  if (ratio >= 0.7) return 'average';
  return 'good';
};

export const StatusPill = ({
  tone = 'muted',
  label,
  icon,
}: {
  tone?: 'good' | 'average' | 'bad' | 'info' | 'muted';
  label: string;
  icon?: string;
}) => (
  <span className={classes(['DesignConsole__pill', `is-${tone}`])}>
    {icon ? <Icon name={icon} /> : <span className="DesignConsole__dot" />}
    <span>{label}</span>
  </span>
);

export const ConsoleSearchBar = ({
  placeholder = 'Find a design',
}: {
  placeholder?: string;
}) => {
  const { act, data } = useBackend<NtosDesignConsoleData>();
  const [search, setSearch] = useState(data.search_text ?? '');
  const submit = () => act('search', { value: sanitizeText(search) });

  return (
    <Stack align="center" g={0.5}>
      <Stack.Item grow minWidth={0}>
        <Input
          fluid
          placeholder={placeholder}
          value={search}
          onChange={(_, value) => setSearch(value)}
          onEnter={submit}
        />
      </Stack.Item>
      <Stack.Item>
        <Button icon="search" onClick={submit}>
          Search
        </Button>
      </Stack.Item>
      <Stack.Item>
        <Button
          icon="times"
          onClick={() => {
            setSearch('');
            act('clear_search');
          }}
        >
          Clear
        </Button>
      </Stack.Item>
    </Stack>
  );
};

export const SlimMeter = ({
  value,
  max,
  tone = 'info',
}: {
  value: number;
  max: number;
  tone?: 'good' | 'average' | 'bad' | 'info';
}) => {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div className="DesignConsole__slimTrack" aria-hidden>
      <div
        className={classes(['DesignConsole__slimFill', `is-${tone}`])}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
};

export const DiskBayGauge = ({ compact = false }: { compact?: boolean }) => {
  const { act, data } = useBackend<NtosDesignConsoleData>();
  const hasDisk = !!data.has_disk;
  const diskSize = data.disk_size ?? 0;
  const diskUsed = data.disk_used ?? 0;
  const hasCapacity = hasDisk && diskSize > 0;

  return (
    <div className="DesignConsole__bay">
      <Stack align="center" justify="space-between" g={0.4}>
        <Stack.Item minWidth={0}>
          <span className="DesignConsole__microLabel">
            Disk
            {hasCapacity ? (
              <span className="DesignConsole__diskInline DesignConsole__num">
                {' '}
                · {diskUsed}/{diskSize} GQ
              </span>
            ) : null}
          </span>
        </Stack.Item>
        <Stack.Item>
          <StatusPill
            tone={!hasDisk ? 'muted' : data.disk_read_only ? 'average' : 'good'}
            label={!hasDisk ? 'Empty' : data.disk_read_only ? 'RO' : 'RW'}
          />
        </Stack.Item>
      </Stack>

      <div className="DesignConsole__bayMeter">
        {hasCapacity ? (
          <SlimMeter
            value={diskUsed}
            max={diskSize}
            tone={getDiskBarColor(diskUsed, diskSize)}
          />
        ) : hasDisk ? (
          <div className="DesignConsole__bayEmpty">
            <Icon name="compact-disc" mr={0.5} />
            <span className="DesignConsole__num">{diskUsed} GQ used</span>
          </div>
        ) : (
          <div className="DesignConsole__bayEmpty">
            <Icon name="circle" mr={0.5} />
            No disk inserted
          </div>
        )}
      </div>

      <Stack g={0.5} wrap={!compact} vertical={compact}>
        <Stack.Item grow={1} basis={compact ? undefined : 0}>
          <Button
            fluid
            icon="eject"
            disabled={!hasDisk}
            onClick={() => act('eject_disk')}
          >
            Eject
          </Button>
        </Stack.Item>
        <Stack.Item grow={1} basis={compact ? undefined : 0}>
          <Button
            fluid
            icon="sync"
            disabled={!hasDisk || !data.has_server}
            tooltip={
              !hasDisk
                ? 'Insert a data disk'
                : !data.has_server
                  ? 'Connect to an R&D server first'
                  : 'Upload disk designs to the R&D server'
            }
            onClick={() => act('sync')}
          >
            Sync disk to server
          </Button>
        </Stack.Item>
      </Stack>
    </div>
  );
};

export const QueueList = ({
  items,
  current,
  error,
  onClear,
}: {
  items?: string[];
  current?: string;
  error?: string;
  onClear: () => void;
}) => (
  <Stack vertical g={0.75}>
    {!!error && (
      <Stack.Item>
        <Box className="DesignConsole__alert" color="bad">
          <Icon name="triangle-exclamation" mr={0.5} />
          {sanitizeText(error)}
        </Box>
      </Stack.Item>
    )}
    {current !== undefined && (
      <Stack.Item>
        <div
          className={classes([
            'DesignConsole__activeJob',
            current ? 'is-running' : 'is-idle',
          ])}
        >
          <Icon
            name={current ? 'cog' : 'pause-circle'}
            spin={!!current}
            mr={0.75}
          />
          <Box minWidth={0} style={{ overflowWrap: 'anywhere' }}>
            {current ? `Printing ${sanitizeText(current)}` : 'Idle'}
          </Box>
        </div>
      </Stack.Item>
    )}
    <Stack.Item>
      {items?.length ? (
        <ol className="DesignConsole__queue">
          {items.map((name, index) => (
            <li key={`${name}-${index}`}>
              <span className="DesignConsole__queueIdx">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="DesignConsole__queueName">
                {sanitizeText(name)}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <div className="DesignConsole__emptySlot">Queue empty</div>
      )}
    </Stack.Item>
    <Stack.Item>
      <Button.Confirm
        fluid
        icon="trash"
        color="bad"
        confirmContent="Clear all?"
        disabled={!items?.length}
        onClick={onClear}
      >
        Clear queue
      </Button.Confirm>
    </Stack.Item>
  </Stack>
);
