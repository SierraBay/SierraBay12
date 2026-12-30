import { useState } from 'react';
import {
  Box,
  Button,
  Icon,
  Input,
  NoticeBox,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type SnareHub = {
  myId: string;
  sId: string;
  found: BooleanLike;
  powered: BooleanLike;
};

type BsSnareControlData = {
  hubs?: SnareHub[];
};

export const BsSnareControl = () => {
  const { act, data } = useBackend<BsSnareControlData>();
  const { hubs = [] } = data;
  const [newHubId, setNewHubId] = useState('');

  const handleAddHub = () => {
    const trimmed = newHubId.trim();
    act('add_id', trimmed ? { hub_id: trimmed } : undefined);
    setNewHubId('');
  };

  return (
    <Window width={520} height={440}>
      <Window.Content>
        <Stack vertical fill g={1}>
          <Stack.Item>
            <Section title="Add Hub">
              <Stack g={0.75}>
                <Stack.Item grow>
                  <Input
                    fluid
                    placeholder="Enter Hub ID..."
                    value={newHubId}
                    onInput={(_, val) => setNewHubId(val)}
                    onChange={(_, val) => setNewHubId(val)}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Button icon="plus" color="good" onClick={handleAddHub}>
                    Add Hub ID
                  </Button>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          <Stack.Item grow basis={0} minHeight={0}>
            <Section title={`Linked Hubs (${hubs.length})`} fill scrollable>
              {hubs.length === 0 ? (
                <NoticeBox info>
                  No bluespace snare hubs linked. Add a Hub ID above.
                </NoticeBox>
              ) : (
                <Table>
                  <Table.Row header>
                    <Table.Cell>Hub ID</Table.Cell>
                    <Table.Cell>Snare ID</Table.Cell>
                    <Table.Cell width="220px" textAlign="right">
                      Controls
                    </Table.Cell>
                  </Table.Row>
                  {hubs.map((hub) => (
                    <Table.Row key={hub.myId} className="candystripe">
                      <Table.Cell>
                        <Stack align="center" g={0.5}>
                          <Stack.Item>
                            <Icon
                              name={
                                !hub.found
                                  ? 'exclamation-circle'
                                  : hub.powered
                                    ? 'check-circle'
                                    : 'power-off'
                              }
                              color={
                                !hub.found
                                  ? 'bad'
                                  : hub.powered
                                    ? 'good'
                                    : 'average'
                              }
                            />
                          </Stack.Item>
                          <Stack.Item>{hub.myId}</Stack.Item>
                        </Stack>
                      </Table.Cell>
                      <Table.Cell>
                        {!hub.found ? (
                          <Box color="bad" bold>
                            NOT FOUND
                          </Box>
                        ) : hub.sId ? (
                          hub.sId
                        ) : (
                          <Box color="label" italic>
                            Not set
                          </Box>
                        )}
                      </Table.Cell>
                      <Table.Cell textAlign="right">
                        <Stack justify="flex-end" g={0.5}>
                          <Stack.Item>
                            <Button
                              icon="crosshairs"
                              color="average"
                              disabled={!hub.found}
                              onClick={() =>
                                act('catch_snaring', { hub_id: hub.myId })
                              }
                            >
                              Catch
                            </Button>
                          </Stack.Item>
                          <Stack.Item>
                            <Button
                              icon="edit"
                              disabled={!hub.found}
                              onClick={() =>
                                act('set_id', { hub_id: hub.myId })
                              }
                            >
                              Set Snare
                            </Button>
                          </Stack.Item>
                          <Stack.Item>
                            <Button.Confirm
                              icon="trash"
                              color="bad"
                              confirmContent="?"
                              onClick={() =>
                                act('remove_id', { hub_id: hub.myId })
                              }
                            />
                          </Stack.Item>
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
