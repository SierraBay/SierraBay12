import { CSSProperties, useState } from 'react';
import {
  Box,
  Button,
  Icon,
  Input,
  NoticeBox,
  Section,
  Stack,
  Table,
  Tooltip,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NTOSData, NtosWindow } from '../layouts/NtosWindow';

export type ManifestEntry = {
  name: string;
  rank: string;
  status: string;
  mil_rank?: string | null;
  mil_rank_title?: string | null;
  mil_rank_job_prefix?: BooleanLike;
};

export type ManifestDepartment = {
  id: string;
  name: string;
  entries: ManifestEntry[];
};

export type NtosCrewManifestData = NTOSData & {
  station_name?: string | null;
  has_printer?: BooleanLike;
  departments?: ManifestDepartment[];
};

const DEPARTMENT_COLORS: Record<string, string> = {
  command: '#526aff',
  support: '#78789b',
  science: '#c084fc',
  security: '#ef4444',
  medical: '#14b8a6',
  engineering: '#f59e0b',
  supply: '#c49a52',
  exploration: '#22c55e',
  service: '#84cc16',
  civilian: '#94a3b8',
  misc: '#c38312',
  silicon: '#a855f7',
};

const CAPTAIN_ROLES = new Set(['Captain', 'Commanding Officer']);

const HEAD_ROLES = new Set([
  'Executive Officer',
  'Head of Personnel',
  'Head of Security',
  'Chief Engineer',
  'Research Director',
  'Chief Medical Officer',
  'Quartermaster',
]);

function getStatusColor(status?: string | null): string {
  switch (status) {
    case 'Active':
      return 'good';
    case 'Disabled':
    case 'SSD':
      return 'average';
    case 'Deceased':
    case 'MIA':
      return 'bad';
    default:
      return 'label';
  }
}

const MilRankPrefix = (props: {
  milRank?: string | null;
  milRankTitle?: string | null;
}) => {
  const { milRank, milRankTitle } = props;
  if (!milRank) {
    return null;
  }
  const badge = (
    <Box as="span" color="label">
      {milRank}{' '}
    </Box>
  );
  if (!milRankTitle) {
    return badge;
  }
  return <Tooltip content={milRankTitle}>{badge}</Tooltip>;
};

const RoleIcon = (props: { rank: string }) => {
  const { rank } = props;
  if (CAPTAIN_ROLES.has(rank)) {
    return (
      <Tooltip content={rank} position="bottom">
        <Icon className="CrewManifest__Icon--Command" name="star" />
      </Tooltip>
    );
  }
  if (HEAD_ROLES.has(rank)) {
    return (
      <Tooltip content="Member of command" position="bottom">
        <Icon className="CrewManifest__Icon--Command" name="chevron-up" />
      </Tooltip>
    );
  }
  return null;
};

export const NtosCrewManifest = () => {
  const { act, data } = useBackend<NtosCrewManifestData>();
  const [filterText, setFilterText] = useState('');
  const [hideStored, setHideStored] = useState(false);

  const { station_name, has_printer, departments = [] } = data;

  const query = filterText.trim().toLowerCase();

  const filteredDepartments = departments
    .map((dept) => {
      const entries = (dept.entries ?? []).filter((entry) => {
        if (hideStored && entry.status === 'Stored') {
          return false;
        }
        if (!query) {
          return true;
        }
        return (
          entry.name?.toLowerCase().includes(query) ||
          entry.rank?.toLowerCase().includes(query) ||
          entry.status?.toLowerCase().includes(query) ||
          entry.mil_rank?.toLowerCase().includes(query) ||
          dept.name?.toLowerCase().includes(query)
        );
      });
      return { ...dept, entries };
    })
    .filter((dept) => dept.entries.length > 0);

  const totalCrew = departments.reduce(
    (sum, dept) => sum + (dept.entries?.length ?? 0),
    0,
  );
  const shownCrew = filteredDepartments.reduce(
    (sum, dept) => sum + dept.entries.length,
    0,
  );

  const windowTitle = station_name
    ? `${station_name} — Crew Manifest`
    : 'Crew Manifest';

  return (
    <NtosWindow width={530} height={620} title={windowTitle}>
      <NtosWindow.Content scrollable>
        <Stack vertical g={1}>
          <Stack.Item>
            <Section>
              <Stack align="center" g={1}>
                <Stack.Item grow>
                  <Input
                    fluid
                    placeholder="Filter by name, position, rank, or status..."
                    value={filterText}
                    onInput={(_, value) => setFilterText(value)}
                    onChange={(_, value) => setFilterText(value)}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon={hideStored ? 'eye-slash' : 'eye'}
                    selected={hideStored}
                    tooltip="Toggle stored personnel"
                    onClick={() => setHideStored((prev) => !prev)}
                  >
                    Hide Stored
                  </Button>
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="print"
                    disabled={!has_printer}
                    tooltip={
                      has_printer
                        ? 'Print crew manifest'
                        : 'No printer installed'
                    }
                    onClick={() => act('print')}
                  >
                    Print
                  </Button>
                </Stack.Item>
              </Stack>
              <Box mt={0.5} color="label" fontSize={0.9}>
                {query || hideStored
                  ? `Showing ${shownCrew} of ${totalCrew} personnel`
                  : `Total personnel: ${totalCrew}`}
              </Box>
            </Section>
          </Stack.Item>

          {filteredDepartments.length === 0 ? (
            <Stack.Item>
              <NoticeBox info>
                {totalCrew === 0
                  ? 'No crew records are currently registered.'
                  : 'No crew members match the current filter.'}
              </NoticeBox>
            </Stack.Item>
          ) : (
            filteredDepartments.map((dept) => {
              const deptColor = DEPARTMENT_COLORS[dept.id] ?? '#94a3b8';
              return (
                <Stack.Item key={dept.id}>
                  <Section
                    className="CrewManifest__Section"
                    style={
                      {
                        '--department-color': deptColor,
                      } as CSSProperties
                    }
                    title={dept.name}
                    buttons={<Box color="label">{dept.entries.length}</Box>}
                  >
                    <Table>
                      {dept.entries.map((entry, idx) => (
                        <Table.Row
                          key={`${dept.id}-${idx}-${entry.name}-${entry.rank}`}
                          className="candystripe"
                        >
                          <Table.Cell
                            className="CrewManifest__Cell"
                            width="44%"
                          >
                            {!entry.mil_rank_job_prefix && (
                              <MilRankPrefix
                                milRank={entry.mil_rank}
                                milRankTitle={entry.mil_rank_title}
                              />
                            )}
                            {entry.name}
                          </Table.Cell>
                          <Table.Cell
                            className="CrewManifest__Icons"
                            collapsing
                            width="24px"
                          >
                            <RoleIcon rank={entry.rank} />
                          </Table.Cell>
                          <Table.Cell
                            className="CrewManifest__Cell CrewManifest__Cell--Rank"
                            width="38%"
                          >
                            {Boolean(entry.mil_rank_job_prefix) && (
                              <MilRankPrefix
                                milRank={entry.mil_rank}
                                milRankTitle={entry.mil_rank_title}
                              />
                            )}
                            {entry.rank}
                          </Table.Cell>
                          <Table.Cell
                            className="CrewManifest__Cell"
                            collapsing
                            textAlign="right"
                          >
                            <Box color={getStatusColor(entry.status)}>
                              {entry.status || '—'}
                            </Box>
                          </Table.Cell>
                        </Table.Row>
                      ))}
                    </Table>
                  </Section>
                </Stack.Item>
              );
            })
          )}
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
