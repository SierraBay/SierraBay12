import {
  Box,
  Button,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type ServerHdd = {
  ref: string;
  name: string;
  category: string;
  desc: string;
  used: number;
  max: number;
  pct: number;
};

type RdServerPanelData = {
  server_id?: number | string | null;
  health: number;
  operable: BooleanLike;
  panel_open: BooleanLike;
  hdds?: ServerHdd[];
};

export const RdServerPanel = () => {
  const { act, data } = useBackend<RdServerPanelData>();
  const { server_id, health = 100, operable, panel_open, hdds = [] } = data;

  return (
    <Window width={630} height={420}>
      <Window.Content>
        <Stack vertical fill g={1}>
          <Stack.Item>
            <Section
              title={`Server ID: ${server_id || 'Unassigned'}`}
              buttons={
                <Stack align="center" g={1.5}>
                  {Boolean(panel_open) && (
                    <Stack.Item>
                      <Box color="average" bold>
                        [Panel Open]
                      </Box>
                    </Stack.Item>
                  )}
                  <Stack.Item>
                    <Box
                      color={
                        health <= 30 ? 'bad' : health <= 60 ? 'average' : 'label'
                      }
                    >
                      Health: {health}%
                    </Box>
                  </Stack.Item>
                  <Stack.Item>
                    <Box color={operable ? 'good' : 'bad'} bold>
                      {operable ? '● Online' : '● Offline'}
                    </Box>
                  </Stack.Item>
                </Stack>
              }
            >
              {Boolean(panel_open) && (
                <Box color="label" fontSize="11px">
                  Insert an HDD from your hand to install a new drive.
                </Box>
              )}
            </Section>
          </Stack.Item>

          <Stack.Item grow basis={0} minHeight={0}>
            <Section title="Installed Drives" fill scrollable>
              {hdds.length === 0 ? (
                <NoticeBox info>No drives installed.</NoticeBox>
              ) : (
                <Table>
                  <Table.Row header>
                    <Table.Cell>Drive</Table.Cell>
                    <Table.Cell width="85px">Category</Table.Cell>
                    <Table.Cell width="160px">Usage</Table.Cell>
                    <Table.Cell width="175px" textAlign="right">
                      Actions
                    </Table.Cell>
                  </Table.Row>
                  {hdds.map((hdd) => (
                    <Table.Row key={hdd.ref} className="candystripe">
                      <Table.Cell>
                        <Box bold>{hdd.name}</Box>
                        {Boolean(hdd.desc) && (
                          <Box color="label" fontSize="10px">
                            {hdd.desc}
                          </Box>
                        )}
                      </Table.Cell>
                      <Table.Cell>
                        <Box color={hdd.category === '—' ? 'label' : 'white'}>
                          {hdd.category}
                        </Box>
                      </Table.Cell>
                      <Table.Cell>
                        <ProgressBar
                          value={hdd.used}
                          minValue={0}
                          maxValue={Math.max(1, hdd.max)}
                          color={
                            hdd.pct >= 100
                              ? 'bad'
                              : hdd.pct >= 75
                                ? 'average'
                                : 'good'
                          }
                        >
                          {hdd.used} / {hdd.max} GQ
                        </ProgressBar>
                      </Table.Cell>
                      <Table.Cell textAlign="right">
                        <Stack justify="flex-end" g={0.4}>
                          {Boolean(panel_open) && (
                            <>
                              <Stack.Item>
                                <Button
                                  icon="eject"
                                  onClick={() => act('eject', { ref: hdd.ref })}
                                >
                                  Eject
                                </Button>
                              </Stack.Item>
                              <Stack.Item>
                                <Button
                                  icon="tag"
                                  onClick={() =>
                                    act('assign_cat', { ref: hdd.ref })
                                  }
                                >
                                  {hdd.category === '—' ? 'Assign' : 'Set'}
                                </Button>
                              </Stack.Item>
                            </>
                          )}
                          {hdd.category === 'System' && (
                            <Stack.Item>
                              <Button
                                icon="upload"
                                onClick={() => act('load_rnd')}
                              >
                                Load
                              </Button>
                            </Stack.Item>
                          )}
                        </Stack>
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table>
              )}
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
