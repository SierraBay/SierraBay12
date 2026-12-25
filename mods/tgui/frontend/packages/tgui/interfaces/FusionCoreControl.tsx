import {
  Box,
  Button,
  Divider,
  LabeledList,
  NoticeBox,
  ProgressBar,
  RoundGauge,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { HazardBox } from './common/AirlockInstruments';

type ReactantEntry = {
  name: string;
  amount: number;
};

type FusionCoreEntry = {
  id: string;
  ref: string;
  field: BooleanLike;
  core_ready: BooleanLike;
  field_strength: number;
  field_strength_tesla: number;
  min_field_str: number;
  max_field_str: number;
  size: number;
  instability: number;
  temperature: number;
  shutdown_safe: BooleanLike;
  power_avail: number;
  power_usage: number;
  reactants: ReactantEntry[];
};

type FusionCoreControlData = {
  id?: string;
  name?: string;
  cores?: FusionCoreEntry[];
};

const INSTABILITY_RANGES: Record<string, [number, number]> = {
  good: [0, 25],
  average: [25, 65],
  bad: [65, 100],
};

const STRENGTH_DELTAS = [
  { label: '-10', delta: -100 },
  { label: '-1', delta: -10 },
  { label: '-0.1', delta: -1 },
  { label: '+0.1', delta: 1 },
  { label: '+1', delta: 10 },
  { label: '+10', delta: 100 },
];

export const FusionCoreControl = () => {
  const { act, data } = useBackend<FusionCoreControlData>();
  const { id = 'unset', name = 'R-UST Mk. 8 Core Control', cores = [] } = data;

  return (
    <Window width={460} height={520} title={name}>
      <Window.Content>
        <Stack vertical fill g={1}>
          <Stack.Item>
            <Section title="Fusion Plant">
              <LabeledList>
                <LabeledList.Item label="Network ID">
                  <Box color={id === 'unset' ? 'bad' : 'good'} bold>
                    {id}
                  </Box>
                </LabeledList.Item>
                <LabeledList.Item label="Cores">
                  {cores.length} connected
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item grow minHeight={0}>
            <Section fill scrollable title="Electromagnetic Field Generators">
              {cores.length === 0 ? (
                <NoticeBox danger>
                  No electromagnetic field generators connected.
                </NoticeBox>
              ) : (
                <Stack vertical g={1}>
                  {cores.map((core) => {
                    const isOnline = Boolean(core.field);
                    const safeShutdown = Boolean(core.shutdown_safe);
                    const powerPct =
                      core.power_usage > 0
                        ? Math.min(
                            100,
                            (core.power_avail / core.power_usage) * 100,
                          )
                        : 0;
                    return (
                      <Stack.Item key={core.ref}>
                        <Section
                          title={`Core ${core.id}`}
                          buttons={
                            <Box bold color={isOnline ? 'good' : 'label'}>
                              {isOnline ? 'Online' : 'Offline'}
                            </Box>
                          }
                        >
                          {!isOnline ? (
                            <Stack align="center" justify="space-between">
                              <Stack.Item>
                                <Box color="label">
                                  Field offline. Ready:{' '}
                                  <Box
                                    as="span"
                                    color={core.core_ready ? 'good' : 'bad'}
                                    bold
                                  >
                                    {core.core_ready ? 'Yes' : 'No'}
                                  </Box>
                                </Box>
                              </Stack.Item>
                              <Stack.Item>
                                <Button
                                  icon="power-off"
                                  color="good"
                                  disabled={!core.core_ready}
                                  onClick={() =>
                                    act('toggle_active', { machine: core.ref })
                                  }
                                >
                                  Start Up
                                </Button>
                              </Stack.Item>
                            </Stack>
                          ) : (
                            <>
                              <Stack align="center" g={1}>
                                <Stack.Item>
                                  <Box textAlign="center">
                                    <Box fontSize="10px" color="label">
                                      Instability
                                    </Box>
                                    <RoundGauge
                                      value={core.instability}
                                      minValue={0}
                                      maxValue={100}
                                      size={1.4}
                                      format={() => ''}
                                      ranges={INSTABILITY_RANGES}
                                    />
                                    <Box
                                      fontFamily="monospace"
                                      bold
                                      color={
                                        core.instability >= 65
                                          ? 'bad'
                                          : core.instability >= 25
                                            ? 'average'
                                            : 'good'
                                      }
                                    >
                                      {core.instability}%
                                    </Box>
                                  </Box>
                                </Stack.Item>
                                <Stack.Item grow minWidth={0}>
                                  <LabeledList>
                                    <LabeledList.Item label="Power">
                                      <ProgressBar
                                        value={powerPct}
                                        minValue={0}
                                        maxValue={100}
                                        color={
                                          powerPct >= 100 ? 'good' : 'average'
                                        }
                                      >
                                        {core.power_avail} / {core.power_usage}{' '}
                                        W
                                      </ProgressBar>
                                    </LabeledList.Item>
                                    <LabeledList.Item label="Field Size">
                                      {core.size} m
                                    </LabeledList.Item>
                                    <LabeledList.Item label="Plasma Temp">
                                      {core.temperature} K
                                    </LabeledList.Item>
                                    <LabeledList.Item label="Strength">
                                      {core.field_strength_tesla} tesla
                                    </LabeledList.Item>
                                  </LabeledList>
                                </Stack.Item>
                              </Stack>

                              <Divider />

                              <Box color="label" fontSize="11px" mb={0.4}>
                                Adjust Field Strength (tesla)
                              </Box>
                              <Stack g={0.35}>
                                {STRENGTH_DELTAS.map((btn) => (
                                  <Stack.Item key={btn.label} grow>
                                    <Button
                                      fluid
                                      textAlign="center"
                                      disabled={!core.core_ready}
                                      onClick={() =>
                                        act('str', {
                                          machine: core.ref,
                                          delta: btn.delta,
                                        })
                                      }
                                    >
                                      {btn.label}
                                    </Button>
                                  </Stack.Item>
                                ))}
                              </Stack>

                              <Divider />

                              <Box color="label" fontSize="11px" mb={0.25}>
                                Reactants
                              </Box>
                              {core.reactants.length === 0 ? (
                                <Box color="label" italic>
                                  Nothing.
                                </Box>
                              ) : (
                                <Table>
                                  {core.reactants.map((r) => (
                                    <Table.Row
                                      key={r.name}
                                      className="candystripe"
                                    >
                                      <Table.Cell>{r.name}</Table.Cell>
                                      <Table.Cell textAlign="right" bold>
                                        {r.amount}
                                      </Table.Cell>
                                    </Table.Row>
                                  ))}
                                </Table>
                              )}

                              {safeShutdown ? (
                                <Stack justify="flex-end" mt={0.75}>
                                  <Stack.Item>
                                    <Button
                                      icon="power-off"
                                      color="average"
                                      disabled={!core.core_ready}
                                      onClick={() =>
                                        act('toggle_active', {
                                          machine: core.ref,
                                        })
                                      }
                                    >
                                      Shut Down
                                    </Button>
                                  </Stack.Item>
                                </Stack>
                              ) : (
                                <HazardBox>
                                  <Stack align="center" justify="space-between">
                                    <Stack.Item>
                                      <Box color="white" bold>
                                        Unsafe Shutdown Warning
                                      </Box>
                                      <Box color="average" fontSize="11px">
                                        Plasma temp above safe limit — rupture
                                        risk!
                                      </Box>
                                    </Stack.Item>
                                    <Stack.Item>
                                      <Button.Confirm
                                        icon="exclamation-triangle"
                                        color="bad"
                                        confirmContent="Force shutdown?"
                                        disabled={!core.core_ready}
                                        onClick={() =>
                                          act('toggle_active', {
                                            machine: core.ref,
                                            force: 1,
                                          })
                                        }
                                      >
                                        Shut Down
                                      </Button.Confirm>
                                    </Stack.Item>
                                  </Stack>
                                </HazardBox>
                              )}
                            </>
                          )}
                        </Section>
                      </Stack.Item>
                    );
                  })}
                </Stack>
              )}
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
