import {
  Box,
  Button,
  NoticeBox,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NTOSData, NtosWindow } from '../layouts/NtosWindow';

export type MunitionsArmer = {
  ref: string;
  display_name: string;
  has_payload: BooleanLike;
  payload_data: string | null;
  loading: BooleanLike;
  arming: BooleanLike;
  firing: BooleanLike;
};

export type MunitionsLoader = {
  ref: string;
  display_name: string;
  has_payload: BooleanLike;
  payload_data: string | null;
  loading: BooleanLike;
};

export type NtosMunitionsData = NTOSData & {
  authenticated?: BooleanLike;
  armers?: MunitionsArmer[];
  loaders?: MunitionsLoader[];
};

export const NtosMunitions = () => {
  const { act, data } = useBackend<NtosMunitionsData>();
  const { authenticated } = data;
  const armers = data.armers ?? [];
  const loaders = data.loaders ?? [];

  return (
    <NtosWindow title="Munitions Control Program" width={560} height={400}>
      <NtosWindow.Content scrollable>
        {!authenticated ? (
          <NoticeBox danger>ACCESS DENIED</NoticeBox>
        ) : armers.length === 0 && loaders.length === 0 ? (
          <NoticeBox info>No bays detected.</NoticeBox>
        ) : (
          <Stack vertical g={1}>
            {armers.length > 0 && (
              <Stack.Item>
                <Section title="Firing Bays">
                  <Table>
                    {armers.map((bay) => (
                      <Table.Row key={bay.ref} className="candystripe">
                        <Table.Cell bold>{bay.display_name}</Table.Cell>
                        <Table.Cell>
                          <Button
                            fluid
                            icon="wrench"
                            disabled={
                              !bay.has_payload ||
                              Boolean(bay.arming) ||
                              Boolean(bay.firing)
                            }
                            tooltip={
                              bay.arming
                                ? 'Disarm before configuring'
                                : bay.has_payload
                                  ? 'Configure payload'
                                  : 'Bay is empty'
                            }
                            onClick={() =>
                              act('configure', { target: bay.ref })
                            }
                          >
                            {bay.has_payload && bay.payload_data
                              ? bay.payload_data
                              : 'Empty'}
                          </Button>
                        </Table.Cell>
                        <Table.Cell collapsing>
                          <Button
                            icon="truck-loading"
                            color={bay.loading ? 'average' : undefined}
                            onClick={() => act('load', { target: bay.ref })}
                          >
                            {bay.loading ? 'Loading' : 'Load'}
                          </Button>
                        </Table.Cell>
                        <Table.Cell collapsing>
                          <Button
                            icon={bay.arming ? 'crosshairs' : 'radiation'}
                            color={
                              bay.arming && !bay.firing ? 'bad' : undefined
                            }
                            disabled={Boolean(bay.firing) || !bay.has_payload}
                            onClick={() =>
                              act(bay.arming ? 'fire' : 'arm', {
                                target: bay.ref,
                              })
                            }
                          >
                            {bay.firing
                              ? 'FIRING'
                              : bay.arming
                                ? 'FIRE'
                                : 'ARM'}
                          </Button>
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table>
                </Section>
              </Stack.Item>
            )}

            {loaders.length > 0 && (
              <Stack.Item>
                <Section title="Loading Bays">
                  <Table>
                    {loaders.map((bay) => (
                      <Table.Row key={bay.ref} className="candystripe">
                        <Table.Cell bold>{bay.display_name}</Table.Cell>
                        <Table.Cell>
                          <Button
                            fluid
                            icon="wrench"
                            disabled={!bay.has_payload}
                            onClick={() =>
                              act('configure', { target: bay.ref })
                            }
                          >
                            {bay.has_payload && bay.payload_data
                              ? bay.payload_data
                              : 'Empty'}
                          </Button>
                        </Table.Cell>
                        <Table.Cell collapsing>
                          <Button
                            icon="truck-loading"
                            color={bay.loading ? 'average' : undefined}
                            onClick={() => act('load', { target: bay.ref })}
                          >
                            {bay.loading ? 'Loading' : 'Load'}
                          </Button>
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table>
                  <Box mt={0.5} color="label" fontSize={0.9}>
                    Loading bays prepare munitions without arming capability.
                  </Box>
                </Section>
              </Stack.Item>
            )}
          </Stack>
        )}
      </NtosWindow.Content>
    </NtosWindow>
  );
};
