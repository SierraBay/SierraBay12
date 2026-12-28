import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Divider,
  Flex,
  Input,
  LabeledList,
  NumberInput,
  ProgressBar,
  RoundGauge,
  Section,
  Stack,
  Tabs,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { GoonPressureDial } from './common/AirlockInstruments';

type GasEntry = {
  symbol: string;
  percent: number;
};

type AirControlData = {
  sensor_present?: boolean;
  sensor_name?: string;
  sensor_tag?: string;
  sensor_pressure?: number | null;
  sensor_temperature?: number | null;
  refreshing_sensor?: boolean;
  gasses?: GasEntry[];
  has_control?: boolean;
  automation?: number;
  is_fuel_injection?: boolean;
  device_tag?: string;
  device_present?: boolean;
  device_power?: boolean;
  cutoff_temperature?: number;
  on_temperature?: number;
  input_tag?: string;
  input_present?: boolean;
  in_power?: boolean;
  atmos_volume?: number;
  input_flow_setting?: number;
  input_flow_rate?: number | null;
  refreshing_input?: boolean;
  output_tag?: string;
  output_present?: boolean;
  out_power?: boolean;
  out_pressure_mode?: boolean;
  max_pump_pressure?: number;
  out_pressure_setting?: number;
  default_pressure_setting?: number;
  external_pressure?: number | null;
  refreshing_output?: boolean;
  frequency?: number;
  frequency_display?: string;
};

const SensorGauge = (props: { pressure: number; maxPressure: number }) => {
  const { pressure, maxPressure } = props;
  if (pressure <= 200) {
    return (
      <GoonPressureDial label="Pressure" pressure={pressure} size={1.55} />
    );
  }
  const gaugeMax = Math.max(maxPressure, Math.ceil(pressure / 100) * 100, 500);
  const rounded = Math.round(pressure * 10) / 10;

  return (
    <Box textAlign="center">
      <Box fontSize={0.85} color="label" mb={0.25}>
        Pressure
      </Box>
      <RoundGauge
        value={Math.max(0, Math.min(gaugeMax, rounded))}
        minValue={0}
        maxValue={gaugeMax}
        size={1.55}
        format={() => ''}
        ranges={{
          good: [0, gaugeMax * 0.75],
          average: [gaugeMax * 0.75, gaugeMax * 0.9],
          bad: [gaugeMax * 0.9, gaugeMax],
        }}
      />
      <Box fontFamily="monospace" bold color="good">
        {rounded} kPa
      </Box>
    </Box>
  );
};

const TagSettingRow = (props: {
  label: string;
  value: string;
  action: string;
}) => {
  const { act } = useBackend<AirControlData>();
  const { label, value, action } = props;
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  return (
    <LabeledList.Item label={label}>
      <Stack g={0.5}>
        <Stack.Item grow minWidth={0}>
          <Input
            fluid
            value={draft}
            onInput={(_, next) => setDraft(next)}
            onEnter={(_, next) => act(action, { value: next })}
          />
        </Stack.Item>
        <Stack.Item>
          <Button
            disabled={!draft.trim()}
            onClick={() => act(action, { value: draft })}
          >
            Set
          </Button>
        </Stack.Item>
      </Stack>
    </LabeledList.Item>
  );
};

/**
 * Adapted from /tg/station AtmosControlConsole.tsx (two-column Input/Output
 * chamber controls) paired with Goonstation borderless RoundGauge telemetry.
 */
const MonitorView = () => {
  const { act, data } = useBackend<AirControlData>();
  const {
    sensor_present = false,
    sensor_name = '',
    sensor_pressure = null,
    sensor_temperature = null,
    refreshing_sensor = false,
    gasses = [],
    has_control = false,
    automation = -1,
    is_fuel_injection = false,
    device_tag = '',
    device_present = false,
    device_power = false,
    cutoff_temperature,
    on_temperature,
    input_tag = '',
    input_present = false,
    in_power = false,
    atmos_volume = 700,
    input_flow_setting = 0,
    input_flow_rate = null,
    refreshing_input = false,
    output_tag = '',
    output_present = false,
    out_power = false,
    out_pressure_mode = false,
    max_pump_pressure = 4500,
    out_pressure_setting = 0,
    default_pressure_setting = 0,
    external_pressure = null,
    refreshing_output = false,
  } = data;

  const maxFlow = Math.max(Math.round(atmos_volume), 1);
  const maxP = Math.max(Math.round(max_pump_pressure), 1);
  const tempC =
    typeof sensor_temperature === 'number'
      ? Math.round((sensor_temperature - 273.15) * 10) / 10
      : null;

  return (
    <>
      <Section title={sensor_name || 'Chamber Reading'}>
        {!sensor_present ? (
          <Box color="label">
            {refreshing_sensor
              ? 'Awaiting sensor telemetry...'
              : 'No connected gas sensors reporting.'}
          </Box>
        ) : (
          <>
            <Flex justify="space-between" align="center" g={1}>
              <Flex.Item grow>
                <LabeledList>
                  <LabeledList.Item label="Temperature">
                    <Box fontFamily="monospace">
                      {typeof sensor_temperature === 'number'
                        ? `${sensor_temperature} K${tempC !== null ? ` (${tempC} °C)` : ''}`
                        : '—'}
                    </Box>
                  </LabeledList.Item>
                  {Boolean(is_fuel_injection) && Boolean(device_tag) && (
                    <LabeledList.Item label="Injector">
                      {device_present
                        ? device_power
                          ? 'Active'
                          : 'Hold'
                        : 'No link'}
                      {typeof on_temperature === 'number' &&
                        typeof cutoff_temperature === 'number' && (
                          <Box inline color="label" ml={0.5} fontSize={0.9}>
                            ({on_temperature}–{cutoff_temperature} K)
                          </Box>
                        )}
                    </LabeledList.Item>
                  )}
                </LabeledList>
              </Flex.Item>
              {typeof sensor_pressure === 'number' && (
                <Flex.Item>
                  <SensorGauge pressure={sensor_pressure} maxPressure={maxP} />
                </Flex.Item>
              )}
            </Flex>
            <Divider />
            <Box fontSize={0.9} color="label" mb={0.5}>
              Gas Composition
            </Box>
            {gasses.length === 0 ? (
              <Box color="label">No gasses detected.</Box>
            ) : (
              <Stack vertical g={0.4}>
                {gasses.map((gas) => (
                  <Stack.Item key={gas.symbol}>
                    <ProgressBar
                      value={gas.percent}
                      minValue={0}
                      maxValue={100}
                      color="blue"
                    >
                      <Stack justify="space-between">
                        <Stack.Item>{gas.symbol}</Stack.Item>
                        <Stack.Item>
                          <Box inline fontFamily="monospace">
                            {gas.percent.toFixed(2)}%
                          </Box>
                        </Stack.Item>
                      </Stack>
                    </ProgressBar>
                  </Stack.Item>
                ))}
              </Stack>
            )}
          </>
        )}
      </Section>

      {Boolean(has_control) && (
        <Section
          title="Chamber Controls"
          buttons={
            automation >= 0 && (
              <Button
                icon="power-off"
                selected={automation === 1}
                onClick={() => act('toggle_automation')}
              >
                {automation === 1 ? 'Auto: Online' : 'Auto: Offline'}
              </Button>
            )
          }
        >
          <Stack g={1}>
            <Stack.Item grow basis={0} minWidth={0}>
              {Boolean(input_tag) || input_present ? (
                <LabeledList>
                  <LabeledList.Item label="Input">
                    <Stack g={0.4} align="center">
                      <Stack.Item>
                        <Button
                          width={5.4}
                          textAlign="center"
                          icon={in_power ? 'power-off' : 'times'}
                          color={
                            !input_present
                              ? undefined
                              : in_power
                                ? 'good'
                                : 'bad'
                          }
                          disabled={!input_present}
                          onClick={() => act('in_toggle_injector')}
                        >
                          {!input_present
                            ? refreshing_input
                              ? 'Poll'
                              : 'Lost'
                            : in_power
                              ? 'Injecting'
                              : 'Hold'}
                        </Button>
                      </Stack.Item>
                      <Stack.Item>
                        <Button
                          width="22px"
                          textAlign="center"
                          icon="sync"
                          tooltip="Refresh input status"
                          onClick={() => act('in_refresh_status')}
                        />
                      </Stack.Item>
                    </Stack>
                  </LabeledList.Item>
                  <LabeledList.Item label="Rate">
                    <Stack g={0.35} align="center">
                      <Stack.Item>
                        <NumberInput
                          animated
                          value={input_flow_setting}
                          unit="L/s"
                          width="68px"
                          minValue={0}
                          maxValue={maxFlow}
                          step={5}
                          disabled={!input_present}
                          onChange={(value) =>
                            act('in_set_flowrate', { value })
                          }
                        />
                      </Stack.Item>
                      <Stack.Item>
                        <Button
                          disabled={
                            !input_present || input_flow_setting >= maxFlow
                          }
                          onClick={() => act('in_set_max')}
                        >
                          Max
                        </Button>
                      </Stack.Item>
                    </Stack>
                    {typeof input_flow_rate === 'number' && (
                      <Box color="label" fontSize={0.85} mt={0.2}>
                        Actual: {input_flow_rate} L/s
                      </Box>
                    )}
                  </LabeledList.Item>
                </LabeledList>
              ) : (
                <Box italic color="label">
                  No input device.
                </Box>
              )}
            </Stack.Item>

            <Stack.Divider />

            <Stack.Item grow basis={0} minWidth={0}>
              {Boolean(output_tag) || output_present ? (
                <LabeledList>
                  <LabeledList.Item label="Output">
                    <Stack g={0.4} align="center">
                      <Stack.Item>
                        <Button
                          width={5.4}
                          textAlign="center"
                          icon={out_power ? 'power-off' : 'times'}
                          color={
                            !output_present
                              ? undefined
                              : out_power
                                ? 'good'
                                : 'bad'
                          }
                          disabled={!output_present}
                          onClick={() => act('out_toggle_power')}
                        >
                          {!output_present
                            ? refreshing_output
                              ? 'Poll'
                              : 'Lost'
                            : out_power
                              ? 'Open'
                              : 'Hold'}
                        </Button>
                      </Stack.Item>
                      <Stack.Item>
                        <Button
                          width="22px"
                          textAlign="center"
                          icon="sync"
                          tooltip="Refresh output status"
                          onClick={() => act('out_refresh_status')}
                        />
                      </Stack.Item>
                    </Stack>
                  </LabeledList.Item>
                  {out_pressure_mode ? (
                    <LabeledList.Item label="Min P">
                      <Stack g={0.35} align="center">
                        <Stack.Item>
                          <NumberInput
                            animated
                            value={
                              typeof external_pressure === 'number'
                                ? external_pressure
                                : out_pressure_setting
                            }
                            unit="kPa"
                            width="68px"
                            minValue={0}
                            maxValue={maxP}
                            step={50}
                            disabled={!output_present}
                            onChange={(value) =>
                              act('s_out_set_pressure', { value })
                            }
                          />
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            disabled={!output_present}
                            tooltip={`Reset to ${default_pressure_setting} kPa`}
                            onClick={() => act('s_set_default')}
                          >
                            Default
                          </Button>
                        </Stack.Item>
                      </Stack>
                    </LabeledList.Item>
                  ) : (
                    <LabeledList.Item label="Target">
                      <Stack g={0.35} align="center">
                        <Stack.Item>
                          <NumberInput
                            animated
                            value={out_pressure_setting}
                            unit="kPa"
                            width="68px"
                            minValue={0}
                            maxValue={maxP}
                            step={50}
                            disabled={!output_present}
                            onChange={(value) =>
                              act('out_set_pressure', { value })
                            }
                          />
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            disabled={
                              !output_present || out_pressure_setting >= maxP
                            }
                            onClick={() => act('out_set_max')}
                          >
                            Max
                          </Button>
                        </Stack.Item>
                      </Stack>
                    </LabeledList.Item>
                  )}
                </LabeledList>
              ) : (
                <Box italic color="label">
                  No output device.
                </Box>
              )}
            </Stack.Item>
          </Stack>
        </Section>
      )}
    </>
  );
};

const SettingsView = () => {
  const { act, data } = useBackend<AirControlData>();
  const {
    frequency = 1441,
    frequency_display = '144.1',
    input_tag = '',
    output_tag = '',
    sensor_tag = '',
    sensor_name = '',
    out_pressure_mode = false,
    is_fuel_injection = false,
    device_tag = '',
  } = data;

  const [freqDraft, setFreqDraft] = useState(String(frequency));

  useEffect(() => {
    setFreqDraft(String(frequency));
  }, [frequency]);

  return (
    <Section title="Console Settings">
      <LabeledList>
        <LabeledList.Item label="Frequency">
          <Stack g={0.5} align="center">
            <Stack.Item>
              <Input
                width="70px"
                value={freqDraft}
                onInput={(_, value) => setFreqDraft(value)}
                onEnter={(_, value) =>
                  act('set_frequency', { value: Number(value) })
                }
              />
            </Stack.Item>
            <Stack.Item>
              <Button
                onClick={() =>
                  act('set_frequency', { value: Number(freqDraft) })
                }
              >
                Set
              </Button>
            </Stack.Item>
            <Stack.Item>
              <Box color="label" fontFamily="monospace">
                {frequency_display} MHz
              </Box>
            </Stack.Item>
          </Stack>
        </LabeledList.Item>
        <TagSettingRow
          label="Input Tag"
          value={input_tag}
          action="set_input_tag"
        />
        <TagSettingRow
          label="Output Tag"
          value={output_tag}
          action="set_output_tag"
        />
        <TagSettingRow
          label="Sensor Tag"
          value={sensor_tag}
          action="set_sensor_tag"
        />
        <TagSettingRow
          label="Sensor Name"
          value={sensor_name}
          action="set_sensor_name"
        />
        {Boolean(is_fuel_injection) && (
          <TagSettingRow
            label="Device Tag"
            value={device_tag}
            action="set_device_tag"
          />
        )}
        <LabeledList.Item
          label="Press. Mode"
          buttons={
            <Button onClick={() => act('toggle_pressure_mode')}>Toggle</Button>
          }
        >
          {out_pressure_mode ? 'External' : 'Internal'}
        </LabeledList.Item>
      </LabeledList>
    </Section>
  );
};

export const AirControlConsole = () => {
  const [tab, setTab] = useState<'monitor' | 'settings'>('monitor');
  const { data } = useBackend<AirControlData>();
  const { has_control = false, gasses = [], is_fuel_injection = false } = data;

  const monitorHeight = has_control
    ? Math.min(480, 325 + gasses.length * 22)
    : Math.min(400, 230 + gasses.length * 22);
  const settingsHeight = is_fuel_injection ? 328 : 300;

  return (
    <Window
      width={445}
      height={tab === 'monitor' ? monitorHeight : settingsHeight}
    >
      <Window.Content scrollable>
        <Tabs fluid>
          <Tabs.Tab
            selected={tab === 'monitor'}
            icon="tachometer-alt"
            onClick={() => setTab('monitor')}
          >
            Data
          </Tabs.Tab>
          <Tabs.Tab
            selected={tab === 'settings'}
            icon="cog"
            onClick={() => setTab('settings')}
          >
            Settings
          </Tabs.Tab>
        </Tabs>
        {tab === 'monitor' ? <MonitorView /> : <SettingsView />}
      </Window.Content>
    </Window>
  );
};
