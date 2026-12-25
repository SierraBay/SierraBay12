import { useState } from 'react';
import {
  Box,
  Button,
  Icon,
  Input,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';
import { createSearch } from 'tgui-core/string';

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

const STATUS_BADGE: Record<string, { bg: string; fg: string }> = {
  good: { bg: '#207a3c', fg: '#ffffff' },
  average: { bg: '#b86800', fg: '#ffffff' },
  bad: { bg: '#b32424', fg: '#ffffff' },
};

function StatusBadge({
  color,
  text,
  title,
}: {
  color?: string;
  text: string;
  title?: string;
}) {
  const palette = color ? STATUS_BADGE[color] : undefined;
  if (!palette) {
    return <span title={title}>{text}</span>;
  }
  return (
    <span
      title={title}
      style={{
        display: 'inline-block',
        padding: '0 5px',
        fontSize: '0.82em',
        fontWeight: 'bold',
        lineHeight: '1.45',
        borderRadius: '2px',
        backgroundColor: palette.bg,
        color: palette.fg,
        whiteSpace: 'nowrap',
      }}
    >
      {text}
    </span>
  );
}

function getChannelTooltip(status: string): string | undefined {
  switch (status) {
    case 'M-ON':
      return 'Manual: On';
    case 'A-ON':
      return 'Auto: On';
    case 'A-OFF':
      return 'Auto: Off';
    case 'M-OFF':
      return 'Manual: Off';
    case 'DC-OFF':
      return 'Disconnected: Off';
    default:
      return undefined;
  }
}

export const NtosPowerMonitor = () => {
  const { act, data } = useBackend<NtosPowerMonitorData>();
  const { all_sensors = [], focus } = data;
  const [sensorQuery, setSensorQuery] = useState('');
  const [apcQuery, setApcQuery] = useState('');
  const batteryIcon = mapNtosProgramIcon('battery-3');

  if (!focus) {
    const alarmCount = all_sensors.filter((s) => Boolean(s.alarm)).length;
    const searcher = createSearch(
      sensorQuery,
      (s: PowerSensorSummary) => s.name,
    );
    const filteredSensors = all_sensors.filter(searcher);

    return (
      <NtosWindow width={760} height={540}>
        <NtosWindow.Content>
          <Stack vertical fill>
            <Stack.Item grow minHeight={0}>
              <Section
                fill
                scrollable
                title={
                  <span>
                    Power Sensors ({all_sensors.length})
                    {alarmCount > 0 && (
                      <span style={{ marginLeft: '8px' }}>
                        <StatusBadge
                          color="bad"
                          text={`${alarmCount} alarm${alarmCount === 1 ? '' : 's'}`}
                        />
                      </span>
                    )}
                  </span>
                }
                buttons={
                  <Stack align="center" g={0.5}>
                    <Stack.Item>
                      <Input
                        width="160px"
                        placeholder="Filter sensors..."
                        value={sensorQuery}
                        onInput={(_, val) => setSensorQuery(val)}
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <Button icon="sync" onClick={() => act('refresh')}>
                        Scan For Sensors
                      </Button>
                    </Stack.Item>
                  </Stack>
                }
              >
                {all_sensors.length === 0 ? (
                  <NoticeBox danger>WARN: No Sensors Detected!</NoticeBox>
                ) : filteredSensors.length === 0 ? (
                  <Stack vertical align="center" g={1} py={2}>
                    <Stack.Item color="label">
                      No sensors match &ldquo;{sensorQuery}&rdquo;.
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="times"
                        onClick={() => setSensorQuery('')}
                      >
                        Clear filter
                      </Button>
                    </Stack.Item>
                  </Stack>
                ) : (
                  <Table>
                    <Table.Row header>
                      <Table.Cell>Sensor</Table.Cell>
                      <Table.Cell width="100px" textAlign="center">
                        Status
                      </Table.Cell>
                      <Table.Cell textAlign="right" width="120px">
                        Action
                      </Table.Cell>
                    </Table.Row>
                    {filteredSensors.map((sensor, index) => {
                      const hasAlarm = Boolean(sensor.alarm);
                      return (
                        <Table.Row key={`${sensor.name}-${index}`}>
                          <Table.Cell bold>
                            {sanitizeText(sensor.name)}
                          </Table.Cell>
                          <Table.Cell textAlign="center">
                            <StatusBadge
                              color={hasAlarm ? 'bad' : 'good'}
                              text={hasAlarm ? 'Alarm' : 'Normal'}
                            />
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
            </Stack.Item>
          </Stack>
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
  const apcSearcher = createSearch(apcQuery, (apc: ApcReading) => apc.name);
  const filteredApcs = apcData.filter(apcSearcher);

  return (
    <NtosWindow width={760} height={560}>
      <NtosWindow.Content>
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
                <Table>
                  <Table.Row>
                    <Table.Cell collapsing color="label">
                      Sensor
                    </Table.Cell>
                    <Table.Cell colSpan={3}>
                      <b>{safeSensorName}</b>
                    </Table.Cell>
                  </Table.Row>
                  <Table.Row>
                    <Table.Cell width="50%" colSpan={2} py={0.25}>
                      <span style={{ opacity: 0.75, fontSize: '0.85em' }}>
                        Load Status:{' '}
                      </span>
                      <StatusBadge
                        color={loadStatus.color}
                        text={loadStatus.label}
                      />
                    </Table.Cell>
                    <Table.Cell width="50%" colSpan={2} py={0.25}>
                      <span style={{ opacity: 0.75, fontSize: '0.85em' }}>
                        Security:{' '}
                      </span>
                      <StatusBadge
                        color={focus.alarm ? 'bad' : 'good'}
                        text={
                          focus.alarm
                            ? 'WARNING: Abnormal activity detected!'
                            : 'Secure'
                        }
                      />
                    </Table.Cell>
                  </Table.Row>
                  <Table.Row>
                    <Table.Cell collapsing color="label" py={0.25}>
                      Load
                    </Table.Cell>
                    <Table.Cell colSpan={3} py={0.25}>
                      <ProgressBar
                        value={loadPercentage}
                        minValue={0}
                        maxValue={100}
                        ranges={LOAD_BAR_RANGES}
                      >
                        {loadPercentage}%
                      </ProgressBar>
                    </Table.Cell>
                  </Table.Row>
                  <Table.Row>
                    <Table.Cell width="25%" py={0.25}>
                      <span style={{ opacity: 0.75, fontSize: '0.82em' }}>
                        Available
                      </span>
                      <div>
                        <b style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {sanitizeText(focus.total_avail || '0 W')}
                        </b>
                      </div>
                    </Table.Cell>
                    <Table.Cell width="25%" py={0.25}>
                      <span style={{ opacity: 0.75, fontSize: '0.82em' }}>
                        APC Usage
                      </span>
                      <div>
                        <b style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {sanitizeText(focus.total_used_apc || '0 W')}
                        </b>
                      </div>
                    </Table.Cell>
                    <Table.Cell width="25%" py={0.25}>
                      <span style={{ opacity: 0.75, fontSize: '0.82em' }}>
                        Other Usage
                      </span>
                      <div>
                        <b style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {sanitizeText(focus.total_used_other || '0 W')}
                        </b>
                      </div>
                    </Table.Cell>
                    <Table.Cell width="25%" py={0.25}>
                      <span style={{ opacity: 0.75, fontSize: '0.82em' }}>
                        Total Usage
                      </span>
                      <div>
                        <b style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {sanitizeText(focus.total_used_all || '0 W')}
                        </b>
                      </div>
                    </Table.Cell>
                  </Table.Row>
                </Table>
              )}
            </Section>
          </Stack.Item>

          {!focus.error && (
            <Stack.Item grow minHeight={0}>
              <Section
                fill
                scrollable
                title={`Sensor Readings (${apcData.length})`}
                buttons={
                  apcData.length > 0 && (
                    <Input
                      width="170px"
                      placeholder="Filter APCs..."
                      value={apcQuery}
                      onInput={(_, val) => setApcQuery(val)}
                    />
                  )
                }
              >
                {apcData.length === 0 ? (
                  <NoticeBox info>
                    No APCs detected in connected powernet.
                  </NoticeBox>
                ) : filteredApcs.length === 0 ? (
                  <Stack vertical align="center" g={1} py={2}>
                    <Stack.Item color="label">
                      No APCs match &ldquo;{apcQuery}&rdquo;.
                    </Stack.Item>
                    <Stack.Item>
                      <Button icon="times" onClick={() => setApcQuery('')}>
                        Clear filter
                      </Button>
                    </Stack.Item>
                  </Stack>
                ) : (
                  <Table>
                    <Table.Row header>
                      <Table.Cell>APC Name</Table.Cell>
                      <Table.Cell textAlign="center" width="76px">
                        Equip
                      </Table.Cell>
                      <Table.Cell textAlign="center" width="76px">
                        Light
                      </Table.Cell>
                      <Table.Cell textAlign="center" width="76px">
                        Env
                      </Table.Cell>
                      <Table.Cell textAlign="center" width="96px">
                        Cell
                      </Table.Cell>
                      <Table.Cell textAlign="right" width="90px">
                        Load
                      </Table.Cell>
                    </Table.Row>
                    {filteredApcs.map((apc, index) => {
                      const cell = getCellMeta(
                        apc.cell_charge,
                        apc.cell_status,
                      );
                      return (
                        <Table.Row key={`${apc.name}-${index}`}>
                          <Table.Cell bold>{sanitizeText(apc.name)}</Table.Cell>
                          <Table.Cell textAlign="center">
                            <StatusBadge
                              color={getChannelColor(apc.s_equipment)}
                              text={sanitizeText(apc.s_equipment)}
                              title={getChannelTooltip(apc.s_equipment)}
                            />
                          </Table.Cell>
                          <Table.Cell textAlign="center">
                            <StatusBadge
                              color={getChannelColor(apc.s_lighting)}
                              text={sanitizeText(apc.s_lighting)}
                              title={getChannelTooltip(apc.s_lighting)}
                            />
                          </Table.Cell>
                          <Table.Cell textAlign="center">
                            <StatusBadge
                              color={getChannelColor(apc.s_environment)}
                              text={sanitizeText(apc.s_environment)}
                              title={getChannelTooltip(apc.s_environment)}
                            />
                          </Table.Cell>
                          <Table.Cell textAlign="center">
                            <Icon name={cell.icon} mr={0.4} />
                            <StatusBadge color={cell.color} text={cell.label} />
                          </Table.Cell>
                          <Table.Cell
                            textAlign="right"
                            style={{ fontVariantNumeric: 'tabular-nums' }}
                          >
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
