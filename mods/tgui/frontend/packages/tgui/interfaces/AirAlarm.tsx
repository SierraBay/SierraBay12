import { useState } from 'react';
import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  NumberInput,
  Section,
  Stack,
  Table,
  Tabs,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type EnvEntry = {
  name: string;
  value: number;
  unit: string;
  danger_level: number;
};

type VentEntry = {
  id_tag: string;
  long_name: string;
  power: boolean;
  checks: number;
  direction: string;
  external: number;
};

type ScrubberFilter = {
  name: string;
  id: string;
  val: boolean;
};

type ScrubberEntry = {
  id_tag: string;
  long_name: string;
  power: boolean;
  scrubbing: string;
  panic: boolean;
  filters: ScrubberFilter[];
};

type ModeEntry = {
  name: string;
  desc: string;
  mode: number;
  danger: boolean;
};

type ThresholdEntry = {
  env: string;
  name: string;
  settings: number[];
};

type AirAlarmData = {
  locked: boolean;
  rcon: number;
  mode: number;
  has_environment: boolean;
  environment: EnvEntry[];
  total_danger: number;
  atmos_alarm: boolean;
  fire_alarm: boolean;
  target_temperature: number;
  min_temperature: number;
  max_temperature: number;
  vents?: VentEntry[];
  scrubbers?: ScrubberEntry[];
  modes?: ModeEntry[];
  breach_pressure?: number;
  thresholds?: ThresholdEntry[];
};

const dangerColor = (level: number): string => {
  if (level >= 2) {
    return 'bad';
  }
  if (level === 1) {
    return 'average';
  }
  return 'good';
};

const dangerLabel = (level: number): string => {
  if (level >= 2) {
    return 'DANGER: Internals Required';
  }
  if (level === 1) {
    return 'Caution';
  }
  return 'Optimal';
};

const THRESHOLD_LABELS = ['min2', 'min1', 'max1', 'max2'];
const THRESHOLD_COLORS = ['bad', 'average', 'average', 'bad'];

export const AirAlarm = () => {
  const { act, data } = useBackend<AirAlarmData>();
  const {
    locked,
    rcon,
    mode,
    has_environment,
    environment = [],
    total_danger,
    atmos_alarm,
    fire_alarm,
    target_temperature,
    min_temperature,
    max_temperature,
    vents = [],
    scrubbers = [],
    modes = [],
    breach_pressure = -1,
    thresholds = [],
  } = data;

  const [tab, setTab] = useState<string>('modes');

  return (
    <Window width={480} height={locked ? 405 : 540}>
      <Window.Content scrollable>
        <Stack fill vertical>
          <Stack.Item>
            <Section
              title="Air Status"
              buttons={
                !locked && (
                  <>
                    <Button
                      icon={atmos_alarm ? 'bell-slash' : 'bell'}
                      color={atmos_alarm ? 'good' : 'bad'}
                      content={atmos_alarm ? 'Reset Alarm' : 'Trigger Alarm'}
                      onClick={() =>
                        act(atmos_alarm ? 'atmos_reset' : 'atmos_alarm')
                      }
                    />
                    <Button
                      icon="wind"
                      color={mode === 3 ? 'good' : 'average'}
                      content={mode === 3 ? 'Stop Panic' : 'Panic Siphon'}
                      onClick={() => act('mode', { mode: mode === 3 ? 1 : 3 })}
                    />
                  </>
                )
              }
            >
              {!has_environment ? (
                <NoticeBox danger>
                  Warning: Cannot obtain air sample for analysis.
                </NoticeBox>
              ) : (
                <LabeledList>
                  {environment.map((entry) => (
                    <LabeledList.Item key={entry.name} label={entry.name}>
                      <Box inline bold color={dangerColor(entry.danger_level)}>
                        {entry.value.toFixed(1)}
                      </Box>{' '}
                      <Box inline color="label">
                        {entry.unit}
                      </Box>
                    </LabeledList.Item>
                  ))}
                  <LabeledList.Item label="Local Status">
                    <Box bold color={dangerColor(total_danger)}>
                      {dangerLabel(total_danger)}
                    </Box>
                  </LabeledList.Item>
                  <LabeledList.Item label="Area Status">
                    {atmos_alarm ? (
                      <Box bold color="bad">
                        Atmosphere alert in area
                      </Box>
                    ) : fire_alarm ? (
                      <Box bold color="bad">
                        Fire alarm in area
                      </Box>
                    ) : (
                      <Box color="good">No alerts</Box>
                    )}
                  </LabeledList.Item>
                </LabeledList>
              )}
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title="Controls">
              <LabeledList>
                <LabeledList.Item label="Remote Control">
                  <Button
                    content="Off"
                    selected={rcon === 1}
                    onClick={() => act('rcon', { rcon: 1 })}
                  />
                  <Button
                    content="Auto"
                    selected={rcon === 2}
                    onClick={() => act('rcon', { rcon: 2 })}
                  />
                  <Button
                    content="On"
                    selected={rcon === 3}
                    onClick={() => act('rcon', { rcon: 3 })}
                  />
                </LabeledList.Item>
                <LabeledList.Item label="Thermostat">
                  <NumberInput
                    value={target_temperature}
                    minValue={min_temperature}
                    maxValue={max_temperature}
                    step={1}
                    unit="°C"
                    width="84px"
                    onChange={(value) =>
                      act('temperature', { temperature: value, value })
                    }
                  />{' '}
                  <Box inline color="label" fontSize="11px">
                    ({min_temperature}–{max_temperature} °C)
                  </Box>
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          {locked ? (
            <Stack.Item>
              <NoticeBox info>Swipe ID card to unlock interface.</NoticeBox>
            </Stack.Item>
          ) : (
            <>
              <Stack.Item>
                <Tabs>
                  <Tabs.Tab
                    icon="cog"
                    selected={tab === 'modes'}
                    onClick={() => setTab('modes')}
                  >
                    Modes
                  </Tabs.Tab>
                  <Tabs.Tab
                    icon="fan"
                    selected={tab === 'vents'}
                    onClick={() => setTab('vents')}
                  >
                    Vents ({vents.length})
                  </Tabs.Tab>
                  <Tabs.Tab
                    icon="filter"
                    selected={tab === 'scrubbers'}
                    onClick={() => setTab('scrubbers')}
                  >
                    Scrubbers ({scrubbers.length})
                  </Tabs.Tab>
                  <Tabs.Tab
                    icon="sliders-h"
                    selected={tab === 'thresholds'}
                    onClick={() => setTab('thresholds')}
                  >
                    Thresholds
                  </Tabs.Tab>
                </Tabs>
              </Stack.Item>

              {tab === 'modes' && (
                <Stack.Item>
                  <Section title="Environmental Modes">
                    <Stack vertical>
                      {modes.map((m) => (
                        <Stack.Item key={m.mode}>
                          <Button
                            fluid
                            selected={mode === m.mode}
                            color={
                              mode === m.mode && m.danger ? 'bad' : undefined
                            }
                            onClick={() => act('mode', { mode: m.mode })}
                          >
                            <Box bold inline>
                              {m.name}
                            </Box>
                            {' — '}
                            {m.desc}
                          </Button>
                        </Stack.Item>
                      ))}
                    </Stack>
                  </Section>
                </Stack.Item>
              )}

              {tab === 'vents' && (
                <Stack.Item>
                  {vents.length === 0 ? (
                    <Section>
                      <NoticeBox>No vents connected.</NoticeBox>
                    </Section>
                  ) : (
                    <Stack vertical>
                      {vents.map((vent) => (
                        <Stack.Item key={vent.id_tag}>
                          <Section
                            title={vent.long_name}
                            buttons={
                              <Button
                                icon="power-off"
                                content={vent.power ? 'On' : 'Off'}
                                color={vent.power ? 'good' : 'bad'}
                                onClick={() =>
                                  act('set_power', {
                                    id_tag: vent.id_tag,
                                    val: vent.power ? 0 : 1,
                                  })
                                }
                              />
                            }
                          >
                            <LabeledList>
                              <LabeledList.Item label="Operation Mode">
                                {vent.direction === 'siphon'
                                  ? 'Siphoning'
                                  : 'Pressurizing'}
                              </LabeledList.Item>
                              <LabeledList.Item label="Pressure Checks">
                                <Button
                                  content="External"
                                  selected={!!(vent.checks & 1)}
                                  onClick={() =>
                                    act('set_checks', {
                                      id_tag: vent.id_tag,
                                      val: vent.checks ^ 1,
                                    })
                                  }
                                />
                                <Button
                                  content="Internal"
                                  selected={!!(vent.checks & 2)}
                                  onClick={() =>
                                    act('set_checks', {
                                      id_tag: vent.id_tag,
                                      val: vent.checks ^ 2,
                                    })
                                  }
                                />
                              </LabeledList.Item>
                              <LabeledList.Item label="External Bound">
                                <NumberInput
                                  value={vent.external}
                                  minValue={0}
                                  maxValue={5000}
                                  step={1}
                                  unit="kPa"
                                  width="85px"
                                  onChange={(value) =>
                                    act('set_external_pressure', {
                                      id_tag: vent.id_tag,
                                      value,
                                    })
                                  }
                                />{' '}
                                <Button
                                  icon="undo"
                                  content="Reset"
                                  onClick={() =>
                                    act('reset_external_pressure', {
                                      id_tag: vent.id_tag,
                                    })
                                  }
                                />
                              </LabeledList.Item>
                            </LabeledList>
                          </Section>
                        </Stack.Item>
                      ))}
                    </Stack>
                  )}
                </Stack.Item>
              )}

              {tab === 'scrubbers' && (
                <Stack.Item>
                  {scrubbers.length === 0 ? (
                    <Section>
                      <NoticeBox>No scrubbers connected.</NoticeBox>
                    </Section>
                  ) : (
                    <Stack vertical>
                      {scrubbers.map((scrubber) => (
                        <Stack.Item key={scrubber.id_tag}>
                          <Section
                            title={scrubber.long_name}
                            buttons={
                              <Button
                                icon="power-off"
                                content={scrubber.power ? 'On' : 'Off'}
                                color={scrubber.power ? 'good' : 'bad'}
                                onClick={() =>
                                  act('set_power', {
                                    id_tag: scrubber.id_tag,
                                    val: scrubber.power ? 0 : 1,
                                  })
                                }
                              />
                            }
                          >
                            <LabeledList>
                              <LabeledList.Item label="Operation Mode">
                                <Button
                                  content="Scrub"
                                  selected={scrubber.scrubbing === 'scrub'}
                                  onClick={() =>
                                    act('set_scrubbing', {
                                      id_tag: scrubber.id_tag,
                                      scrub_mode: 'scrub',
                                    })
                                  }
                                />
                                <Button
                                  content="Exchange"
                                  selected={scrubber.scrubbing === 'exchange'}
                                  onClick={() =>
                                    act('set_scrubbing', {
                                      id_tag: scrubber.id_tag,
                                      scrub_mode: 'exchange',
                                    })
                                  }
                                />
                                <Button
                                  content="Siphon"
                                  selected={scrubber.scrubbing === 'siphon'}
                                  color={
                                    scrubber.scrubbing === 'siphon'
                                      ? 'bad'
                                      : undefined
                                  }
                                  onClick={() =>
                                    act('set_scrubbing', {
                                      id_tag: scrubber.id_tag,
                                      scrub_mode: 'siphon',
                                    })
                                  }
                                />
                              </LabeledList.Item>
                              <LabeledList.Item label="Filters">
                                {scrubber.filters.map((f) => (
                                  <Button
                                    key={f.id}
                                    content={f.name}
                                    selected={f.val}
                                    onClick={() =>
                                      act('set_scrub_gas', {
                                        id_tag: scrubber.id_tag,
                                        gas_id: f.id,
                                        val: f.val ? 0 : 1,
                                      })
                                    }
                                  />
                                ))}
                              </LabeledList.Item>
                            </LabeledList>
                          </Section>
                        </Stack.Item>
                      ))}
                    </Stack>
                  )}
                </Stack.Item>
              )}

              {tab === 'thresholds' && (
                <Stack.Item>
                  <Section title="Breach Threshold">
                    <LabeledList>
                      <LabeledList.Item label="Min Pressure">
                        <NumberInput
                          value={breach_pressure >= 0 ? breach_pressure : 0}
                          minValue={-1}
                          maxValue={5000}
                          step={1}
                          unit="kPa"
                          width="80px"
                          onChange={(value) => act('set_breach', { value })}
                        />{' '}
                        <Button
                          content={breach_pressure < 0 ? 'Disabled' : 'Disable'}
                          selected={breach_pressure < 0}
                          onClick={() => act('set_breach', { value: -1 })}
                        />
                      </LabeledList.Item>
                    </LabeledList>
                  </Section>
                  <Section title="Alarm Thresholds">
                    <Table>
                      <Table.Row header>
                        <Table.Cell>Sensor</Table.Cell>
                        {THRESHOLD_LABELS.map((lbl, idx) => (
                          <Table.Cell key={lbl} color={THRESHOLD_COLORS[idx]}>
                            {lbl}
                          </Table.Cell>
                        ))}
                      </Table.Row>
                      {thresholds.map((t) => (
                        <Table.Row key={t.env}>
                          <Table.Cell>{t.name}</Table.Cell>
                          {t.settings.map((val, idx) => (
                            <Table.Cell key={idx}>
                              <NumberInput
                                value={val}
                                minValue={-1}
                                maxValue={5000}
                                step={1}
                                width="58px"
                                format={(v) => (v < 0 ? 'Off' : v.toFixed(1))}
                                onChange={(value) =>
                                  act('set_threshold', {
                                    env: t.env,
                                    var: idx + 1,
                                    value,
                                  })
                                }
                              />
                            </Table.Cell>
                          ))}
                        </Table.Row>
                      ))}
                    </Table>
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
