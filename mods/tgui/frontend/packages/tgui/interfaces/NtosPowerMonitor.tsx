import {
  Box,
  Button,
  Icon,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { type NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { sanitizeText } from '../sanitize';
import { mapNtosProgramIcon } from './common/ntos';

export type PowerSensorSummary = {
  name: string;
  alarm: BooleanLike;
};

export type ApcReading = {
  name: string;
  s_equipment: string;
  s_lighting: string;
  s_environment: string;
  cell_charge: number | string;
  cell_status: 'N' | 'C' | 'F' | string;
  total_load: string;
};

export type PowerSensorFocus = {
  name: string;
  error?: string;
  alarm?: BooleanLike;
  apc_data?: ApcReading[];
  total_avail?: string;
  total_used_apc?: string;
  total_used_other?: string;
  total_used_all?: string;
  load_percentage?: number;
};

export type NtosPowerMonitorData = NTOSData & {
  all_sensors: PowerSensorSummary[];
  focus?: PowerSensorFocus | null;
};

const LOAD_BAR_RANGES = {
  good: [Number.NEGATIVE_INFINITY, 75] as [number, number],
  average: [75, 90] as [number, number],
  bad: [90, Number.POSITIVE_INFINITY] as [number, number],
};

function getLoadStatusMeta(loadPercentage: number): {
  label: string;
  color: string;
} {
  if (loadPercentage >= 95) {
    return { label: 'DANGER: Overload', color: 'bad' };
  }
  if (loadPercentage >= 85) {
    return { label: 'WARNING: High Load', color: 'average' };
  }
  return { label: 'Optimal', color: 'good' };
}

function getChannelColor(status: string): string | undefined {
  if (status === 'M-ON' || status === 'A-ON') {
    return 'good';
  }
  if (status === 'A-OFF') {
    return 'average';
  }
  if (status === 'M-OFF' || status === 'DC-OFF') {
    return 'bad';
  }
  return undefined;
}

function getCellMeta(
  charge: number | string,
  status: string,
): {
  label: string;
  icon: string;
  color: string;
} {
  if (typeof charge !== 'number' || !Number.isFinite(charge)) {
    return {
      label: sanitizeText(String(charge || 'NO CELL')),
      icon: 'battery-empty',
      color: 'bad',
    };
  }
  if (status === 'C') {
    return {
      label: `${charge}%`,
      icon: 'charging-station',
      color: 'average',
    };
  }
  if (status === 'F') {
    return {
      label: `${charge}%`,
      icon: 'battery-full',
      color: 'good',
    };
  }
  return {
    label: `${charge}%`,
    icon: 'battery-quarter',
    color: charge <= 25 ? 'bad' : 'average',
  };
}

export const NtosPowerMonitor = () => {
  const { act, data } = useBackend<NtosPowerMonitorData>();
  const { all_sensors = [], focus } = data;
  const batteryIcon = mapNtosProgramIcon('battery-3');

  if (!focus) {
    return (
      <NtosWindow width={760} height={560}>
        <NtosWindow.Content scrollable>
          <Section
            title="Power Sensors"
            buttons={
              <Button icon="sync" onClick={() => act('refresh')}>
                Scan For Sensors
              </Button>
            }
          >
            {all_sensors.length === 0 ? (
              <NoticeBox danger>WARN: No Sensors Detected!</NoticeBox>
            ) : (
              <Table>
                <Table.Row header>
                  <Table.Cell>Sensor</Table.Cell>
                  <Table.Cell width="120px">Status</Table.Cell>
                  <Table.Cell textAlign="right" width="120px">
                    Action
                  </Table.Cell>
                </Table.Row>
                {all_sensors.map((sensor) => {
                  const hasAlarm = Boolean(sensor.alarm);
                  return (
                    <Table.Row key={sensor.name}>
                      <Table.Cell bold>{sanitizeText(sensor.name)}</Table.Cell>
                      <Table.Cell color={hasAlarm ? 'bad' : 'good'} bold>
                        {hasAlarm ? 'Alarm' : 'Normal'}
                      </Table.Cell>
                      <Table.Cell textAlign="right">
                        <Button
                          icon={
                            hasAlarm ? 'exclamation-triangle' : batteryIcon
                          }
                          color={hasAlarm ? 'bad' : undefined}
                          onClick={() =>
                            act('setsensor', { setsensor: sensor.name })
                          }
                        >
                          Monitor
                        </Button>
                      </Table.Cell>
                    </Table.Row>
                  );
                })}
              </Table>
            )}
          </Section>
        </NtosWindow.Content>
      </NtosWindow>
    );
  }

  const safeSensorName = sanitizeText(focus.name || 'Unknown');
  const loadPercentage =
    typeof focus.load_percentage === 'number' &&
    Number.isFinite(focus.load_percentage)
      ? focus.load_percentage
      : 0;
  const loadStatus = getLoadStatusMeta(loadPercentage);
  const apcData = focus.apc_data || [];

  return (
    <NtosWindow width={760} height={560}>
      <NtosWindow.Content scrollable>
        <Stack vertical fill>
          <Stack.Item>
            <Section
              title="Network Information"
              buttons={
                <Button icon="arrow-left" onClick={() => act('clear')}>
                  Show List
                </Button>
              }
            >
              {focus.error ? (
                <Stack vertical>
                  <Stack.Item>
                    <LabeledList>
                      <LabeledList.Item label="Sensor">
                        <Box bold>{safeSensorName}</Box>
                      </LabeledList.Item>
                    </LabeledList>
                  </Stack.Item>
                  <Stack.Item>
                    <NoticeBox danger>{sanitizeText(focus.error)}</NoticeBox>
                  </Stack.Item>
                </Stack>
              ) : (
                <LabeledList>
                  <LabeledList.Item label="Sensor">
                    <Box bold>{safeSensorName}</Box>
                  </LabeledList.Item>
                  <LabeledList.Item label="Network Load Status">
                    <Box bold color={loadStatus.color}>
                      {loadStatus.label}
                    </Box>
                  </LabeledList.Item>
                  <LabeledList.Item label="Network Security Status">
                    <Box bold color={focus.alarm ? 'bad' : 'good'}>
                      {focus.alarm
                        ? 'WARNING: Abnormal activity detected!'
                        : 'Secure'}
                    </Box>
                  </LabeledList.Item>
                  <LabeledList.Item label="Load Percentage">
                    <ProgressBar
                      value={loadPercentage}
                      minValue={0}
                      maxValue={100}
                      ranges={LOAD_BAR_RANGES}
                    >
                      {loadPercentage}%
                    </ProgressBar>
                  </LabeledList.Item>
                  <LabeledList.Item label="Available Power">
                    {sanitizeText(focus.total_avail || '0 W')}
                  </LabeledList.Item>
                  <LabeledList.Item label="APC Power Usage">
                    {sanitizeText(focus.total_used_apc || '0 W')}
                  </LabeledList.Item>
                  <LabeledList.Item label="Other Power Usage">
                    {sanitizeText(focus.total_used_other || '0 W')}
                  </LabeledList.Item>
                  <LabeledList.Item label="Total Usage">
                    {sanitizeText(focus.total_used_all || '0 W')}
                  </LabeledList.Item>
                </LabeledList>
              )}
            </Section>
          </Stack.Item>

          {!focus.error && (
            <Stack.Item grow>
              <Section title="Sensor Readings">
                {apcData.length === 0 ? (
                  <NoticeBox info>
                    No APCs detected in connected powernet.
                  </NoticeBox>
                ) : (
                  <Table>
                    <Table.Row header>
                      <Table.Cell>APC Name</Table.Cell>
                      <Table.Cell textAlign="center">Equipment</Table.Cell>
                      <Table.Cell textAlign="center">Lighting</Table.Cell>
                      <Table.Cell textAlign="center">Environment</Table.Cell>
                      <Table.Cell textAlign="center">Cell Status</Table.Cell>
                      <Table.Cell textAlign="right">APC Load</Table.Cell>
                    </Table.Row>
                    {apcData.map((apc, index) => {
                      const cell = getCellMeta(
                        apc.cell_charge,
                        apc.cell_status,
                      );
                      return (
                        <Table.Row key={`${apc.name}-${index}`}>
                          <Table.Cell bold>{sanitizeText(apc.name)}</Table.Cell>
                          <Table.Cell
                            textAlign="center"
                            color={getChannelColor(apc.s_equipment)}
                          >
                            {sanitizeText(apc.s_equipment)}
                          </Table.Cell>
                          <Table.Cell
                            textAlign="center"
                            color={getChannelColor(apc.s_lighting)}
                          >
                            {sanitizeText(apc.s_lighting)}
                          </Table.Cell>
                          <Table.Cell
                            textAlign="center"
                            color={getChannelColor(apc.s_environment)}
                          >
                            {sanitizeText(apc.s_environment)}
                          </Table.Cell>
                          <Table.Cell textAlign="center" color={cell.color}>
                            <Icon name={cell.icon} mr={0.5} />
                            {cell.label}
                          </Table.Cell>
                          <Table.Cell textAlign="right">
                            {sanitizeText(apc.total_load)}
                          </Table.Cell>
                        </Table.Row>
                      );
                    })}
                  </Table>
                )}
              </Section>
            </Stack.Item>
          )}
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
