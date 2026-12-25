import { useState } from 'react';
import {
  Box,
  Button,
  Icon,
  Input,
  NoticeBox,
  Stack,
  Table,
} from 'tgui-core/components';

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
          onInput={(_, value) => setSearch(value)}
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
          tooltip="Clear search"
          onClick={() => {
            setSearch('');
            act('clear_search');
          }}
        />
      </Stack.Item>
    </Stack>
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
}) => {
  const hasQueued = !!items?.length;
  const hasCurrent = !!current;

  return (
    <Stack vertical g={0.75}>
      {!!error && (
        <Stack.Item>
          <NoticeBox danger mb={0}>
            {sanitizeText(error)}
          </NoticeBox>
        </Stack.Item>
      )}
      {hasCurrent && (
        <Stack.Item>
          <Box color="good" bold>
            <Icon name="cog" spin mr={0.5} />
            Printing {sanitizeText(current!)}
          </Box>
        </Stack.Item>
      )}
      <Stack.Item>
        {hasQueued ? (
          <Table>
            {items!.map((name, index) => (
              <Table.Row key={`${name}-${index}`} className="candystripe">
                <Table.Cell collapsing color="label">
                  {index + 1}.
                </Table.Cell>
                <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                  {sanitizeText(name)}
                </Table.Cell>
              </Table.Row>
            ))}
          </Table>
        ) : !hasCurrent ? (
          <Box color="label" italic>
            Queue empty.
          </Box>
        ) : (
          <Box color="label" italic>
            No further items queued.
          </Box>
        )}
      </Stack.Item>
      <Stack.Item>
        <Button.Confirm
          fluid
          icon="trash"
          color={hasQueued ? 'bad' : undefined}
          confirmContent="Clear all?"
          disabled={!hasQueued}
          onClick={onClear}
        >
          Clear queue
        </Button.Confirm>
      </Stack.Item>
    </Stack>
  );
};
