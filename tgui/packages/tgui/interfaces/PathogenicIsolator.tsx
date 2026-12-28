import { useState } from 'react';
import {
  Box,
  Button,
  Icon,
  Input,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
  Table,
  Tabs,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { MedicalReadout } from './common/MedicalReadout';

type PathogenPoolEntry = {
  name: string;
  dna?: string | null;
  unique_id: number;
  reference: string;
  is_in_database?: BooleanLike;
  record?: string | null;
};

type DatabaseEntry = {
  id: string;
  name: string;
  record: string;
};

type EntryDetails = {
  name: string;
  description: string;
};

export type PathogenicIsolatorData = {
  syringe_inserted?: BooleanLike;
  syringe_empty?: BooleanLike;
  has_blood?: BooleanLike;
  isolating?: number;
  isolating_total?: number;
  state?: 'home' | 'list' | 'entry';
  can_print?: BooleanLike;
  pathogen_pool?: PathogenPoolEntry[];
  database?: DatabaseEntry[];
  entry?: EntryDetails | null;
};

export const PathogenicIsolator = () => {
  const { act, data } = useBackend<PathogenicIsolatorData>();
  const {
    syringe_inserted,
    syringe_empty,
    has_blood,
    isolating = 0,
    isolating_total = 0,
    state = 'home',
    can_print,
    entry,
  } = data;
  const pathogenPool = data.pathogen_pool ?? [];
  const database = data.database ?? [];

  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const filteredDatabase = query
    ? database.filter((row) => row.name.toLowerCase().includes(query))
    : database;

  const elapsed =
    isolating_total > 0 ? Math.max(0, isolating_total - isolating) : 0;

  return (
    <Window width={440} height={540} title="Pathogenic Isolator">
      <Window.Content>
        <Stack vertical fill g={1}>
          {isolating > 0 ? (
            <Stack.Item grow minHeight={0}>
              <Section title="Processing" fill>
                <Stack vertical g={1}>
                  <Stack.Item>
                    <NoticeBox warning>
                      <Icon name="spinner" spin mr={0.75} />
                      Isolating pathogens...
                    </NoticeBox>
                  </Stack.Item>
                  {isolating_total > 0 && (
                    <Stack.Item>
                      <ProgressBar
                        value={elapsed}
                        minValue={0}
                        maxValue={Math.max(1, isolating_total)}
                        color="average"
                      >
                        {isolating} ticks remaining
                      </ProgressBar>
                    </Stack.Item>
                  )}
                  <Stack.Item color="label">
                    Thank you for your patience.
                  </Stack.Item>
                </Stack>
              </Section>
            </Stack.Item>
          ) : (
            <>
              <Stack.Item>
                <Stack align="center" justify="space-between" g={0.75}>
                  <Stack.Item grow minWidth={0}>
                    <Tabs>
                      <Tabs.Tab
                        icon="home"
                        selected={state === 'home'}
                        onClick={() => act('home')}
                      >
                        Home
                      </Tabs.Tab>
                      <Tabs.Tab
                        icon="database"
                        selected={state === 'list'}
                        onClick={() => act('list')}
                      >
                        Database
                      </Tabs.Tab>
                      <Tabs.Tab
                        icon="file-medical"
                        selected={state === 'entry'}
                        onClick={() => act('entry')}
                      >
                        Pathogen
                      </Tabs.Tab>
                    </Tabs>
                  </Stack.Item>
                  <Stack.Item>
                    <Button
                      icon="print"
                      disabled={!can_print}
                      tooltip={
                        can_print
                          ? 'Print current view.'
                          : state === 'home'
                            ? 'Insert a syringe first.'
                            : 'Select a pathogen profile first.'
                      }
                      onClick={() => act('print')}
                    >
                      Print
                    </Button>
                  </Stack.Item>
                </Stack>
              </Stack.Item>

              {state === 'home' && (
                <Stack.Item grow minHeight={0}>
                  <Section
                    title="Blood Sample"
                    fill
                    scrollable
                    buttons={
                      <Button
                        icon="eject"
                        disabled={!syringe_inserted}
                        onClick={() => act('eject')}
                      >
                        Eject Syringe
                      </Button>
                    }
                  >
                    {!syringe_inserted ? (
                      <Box color="average">No syringe loaded.</Box>
                    ) : syringe_empty ? (
                      <Box color="average">Loaded syringe is empty.</Box>
                    ) : !has_blood ? (
                      <Box color="average">
                        No blood sample detected in syringe.
                      </Box>
                    ) : pathogenPool.length === 0 ? (
                      <NoticeBox success>No pathogens detected.</NoticeBox>
                    ) : (
                      <Table>
                        {pathogenPool.map((item) => (
                          <Table.Row
                            key={item.reference}
                            className="candystripe"
                          >
                            <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                              <Box>
                                <b>#{item.unique_id}</b>{' '}
                                {Boolean(item.is_in_database) && (
                                  <Box inline color="good" bold>
                                    (Analysed)
                                  </Box>
                                )}
                              </Box>
                              <Box color="average" fontSize="0.9em">
                                {item.name}
                              </Box>
                              <Box color="label" fontSize="0.9em">
                                DNA: {item.dna || 'Unknown'}
                              </Box>
                            </Table.Cell>
                            <Table.Cell collapsing textAlign="right">
                              <Stack g={0.4} justify="flex-end">
                                <Stack.Item>
                                  <Button
                                    icon="vial"
                                    onClick={() =>
                                      act('isolate', { ref: item.reference })
                                    }
                                  >
                                    Isolate
                                  </Button>
                                </Stack.Item>
                                <Stack.Item>
                                  <Button
                                    icon="info-circle"
                                    disabled={
                                      !item.is_in_database || !item.record
                                    }
                                    tooltip={
                                      item.is_in_database && item.record
                                        ? 'View viral database profile.'
                                        : 'Strain not analysed in database.'
                                    }
                                    onClick={() =>
                                      act('entry', { view: item.record })
                                    }
                                  >
                                    Details
                                  </Button>
                                </Stack.Item>
                              </Stack>
                            </Table.Cell>
                          </Table.Row>
                        ))}
                      </Table>
                    )}
                  </Section>
                </Stack.Item>
              )}

              {state === 'list' && (
                <>
                  <Stack.Item>
                    <Section>
                      <Stack align="center" g={0.5}>
                        <Stack.Item grow minWidth={0}>
                          <Input
                            fluid
                            placeholder="Search database by strain name..."
                            value={search}
                            onInput={(_, value) => setSearch(value)}
                            onChange={(_, value) => setSearch(value)}
                          />
                        </Stack.Item>
                        {query && (
                          <Stack.Item>
                            <Button icon="times" onClick={() => setSearch('')}>
                              Reset
                            </Button>
                          </Stack.Item>
                        )}
                      </Stack>
                    </Section>
                  </Stack.Item>
                  <Stack.Item grow minHeight={0}>
                    <Section title="Viral Database" fill scrollable>
                      {database.length === 0 ? (
                        <Box color="average">The viral database is empty.</Box>
                      ) : filteredDatabase.length === 0 ? (
                        <Stack vertical g={0.75}>
                          <Stack.Item color="label">
                            No entries match &ldquo;{search.trim()}&rdquo;.
                          </Stack.Item>
                          <Stack.Item>
                            <Button icon="times" onClick={() => setSearch('')}>
                              Reset Filter
                            </Button>
                          </Stack.Item>
                        </Stack>
                      ) : (
                        <Table>
                          {filteredDatabase.map((row) => (
                            <Table.Row
                              key={row.record}
                              className="candystripe"
                            >
                              <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                                {row.name}
                              </Table.Cell>
                              <Table.Cell collapsing textAlign="right">
                                <Button
                                  icon="arrow-circle-right"
                                  onClick={() =>
                                    act('entry', { view: row.record })
                                  }
                                >
                                  Details
                                </Button>
                              </Table.Cell>
                            </Table.Row>
                          ))}
                        </Table>
                      )}
                    </Section>
                  </Stack.Item>
                </>
              )}

              {state === 'entry' && (
                <Stack.Item grow minHeight={0}>
                  <Section title="Pathogen Profile" fill scrollable>
                    {!entry ? (
                      <Box color="average">
                        No virus selected. Choose a strain from Home or
                        Database.
                      </Box>
                    ) : (
                      <Stack vertical g={0.75}>
                        <Stack.Item>
                          <Box
                            bold
                            fontSize="1.15em"
                            style={{ overflowWrap: 'anywhere' }}
                          >
                            {entry.name}
                          </Box>
                        </Stack.Item>
                        <Stack.Item>
                          <MedicalReadout html={entry.description} />
                        </Stack.Item>
                      </Stack>
                    )}
                  </Section>
                </Stack.Item>
              )}
            </>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};
