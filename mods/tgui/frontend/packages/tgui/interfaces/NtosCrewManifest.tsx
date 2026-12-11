import { useState } from 'react';
import {
  Box,
  Button,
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
    <NtosWindow width={580} height={660} title={windowTitle}>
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
            filteredDepartments.map((dept) => (
              <Stack.Item key={dept.id}>
                <Section
                  title={dept.name}
                  buttons={<Box color="label">{dept.entries.length}</Box>}
                >
                  <Table>
                    <Table.Row header>
                      <Table.Cell width="45%">Name</Table.Cell>
                      <Table.Cell width="38%">Position</Table.Cell>
                      <Table.Cell width="17%">Activity</Table.Cell>
                    </Table.Row>
                    {dept.entries.map((entry, idx) => (
                      <Table.Row
                        key={`${dept.id}-${idx}-${entry.name}-${entry.rank}`}
                      >
                        <Table.Cell>
                          {!entry.mil_rank_job_prefix && (
                            <MilRankPrefix
                              milRank={entry.mil_rank}
                              milRankTitle={entry.mil_rank_title}
                            />
                          )}
                          {entry.name}
                        </Table.Cell>
                        <Table.Cell>
                          {Boolean(entry.mil_rank_job_prefix) && (
                            <MilRankPrefix
                              milRank={entry.mil_rank}
                              milRankTitle={entry.mil_rank_title}
                            />
                          )}
                          {entry.rank}
                        </Table.Cell>
                        <Table.Cell>
                          <Box color={getStatusColor(entry.status)}>
                            {entry.status || '—'}
                          </Box>
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table>
                </Section>
              </Stack.Item>
            ))
          )}
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
