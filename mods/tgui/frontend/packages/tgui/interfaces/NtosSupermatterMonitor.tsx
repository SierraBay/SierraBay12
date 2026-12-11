import {
  Box,
  Button,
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

export type SupermatterSummary = {
  area_name: string;
  integrity: number;
  ref: string;
};

export type SupermatterThreshold = {
  name: string;
  min_h: number;
  min_l: number;
  max_l: number;
  max_h: number;
};

type ThresholdCategory = 'min_h' | 'min_l' | 'max_l' | 'max_h';

export type NtosSupermatterMonitorData = NTOSData & {
  active: BooleanLike;
  screen?: 'main' | 'threshholds' | string;
  supermatters?: SupermatterSummary[];
  SM_area_name?: string | null;
  threshholds?: SupermatterThreshold[];
  SM_integrity?: number;
  SM_power?: number;
  SM_power_label?: string;
  SM_ambienttemp?: number;
  SM_ambienttemp_label?: string;
  SM_ambientpressure?: number;
  SM_ambientpressure_label?: string;
  SM_EPR?: number;
  SM_EPR_label?: string;
  SM_shutdown_phase?: string;
  SM_shutdown_phase_color?: string;
  SM_gas_O2?: number;
  SM_gas_CO2?: number;
  SM_gas_N2?: number;
  SM_gas_PH?: number;
  SM_gas_N2O?: number;
  SM_gas_H2?: number;
};

const THRESHOLD_COLUMNS: {
  key: ThresholdCategory;
  label: string;
  color: string;
}[] = [
  { key: 'min_h', label: 'min2', color: 'bad' },
  { key: 'min_l', label: 'min1', color: 'average' },
  { key: 'max_l', label: 'max1', color: 'average' },
  { key: 'max_h', label: 'max2', color: 'bad' },
];

const INTEGRITY_RANGES = {
  good: [99.9, Number.POSITIVE_INFINITY] as [number, number],
  average: [50, 99.9] as [number, number],
  bad: [Number.NEGATIVE_INFINITY, 50] as [number, number],
};

function normalizeStatusColor(color?: string): string | undefined {
  if (color === 'good' || color === 'average' || color === 'bad') {
    return color;
  }
  return undefined;
}

function formatNumber(value: number | undefined, decimals = 2): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '0';
  }
  return Number.isInteger(value) ? String(value) : value.toFixed(decimals);
}

export const NtosSupermatterMonitor = () => {
  const { act, data } = useBackend<NtosSupermatterMonitorData>();
  const {
    active,
    screen = 'main',
    supermatters = [],
    SM_area_name,
    threshholds = [],
    SM_integrity = 0,
    SM_power = 0,
    SM_power_label,
    SM_ambienttemp = 0,
    SM_ambienttemp_label,
    SM_ambientpressure = 0,
    SM_ambientpressure_label,
    SM_EPR = 0,
    SM_EPR_label,
    SM_shutdown_phase,
    SM_shutdown_phase_color,
    SM_gas_O2 = 0,
    SM_gas_CO2 = 0,
    SM_gas_N2 = 0,
    SM_gas_PH = 0,
    SM_gas_N2O = 0,
    SM_gas_H2 = 0,
  } = data;

  const isActive = Boolean(active);
  const isThresholdScreen = screen === 'threshholds';
  const safeAreaName = SM_area_name ? sanitizeText(SM_area_name) : null;
  const monitorIcon = mapNtosProgramIcon('notice');

  const gases = [
    { label: 'O2', value: SM_gas_O2 },
    { label: 'CO2', value: SM_gas_CO2 },
    { label: 'N2', value: SM_gas_N2 },
    { label: 'PH', value: SM_gas_PH },
    { label: 'H2', value: SM_gas_H2 },
    { label: 'N2O', value: SM_gas_N2O },
  ];

  return (
    <NtosWindow width={600} height={560}>
      <NtosWindow.Content scrollable>
        {!isActive ? (
          <Section
            title="Supermatter Crystals"
            buttons={
              <Button icon="sync" onClick={() => act('refresh')}>
                Refresh
              </Button>
            }
          >
            {supermatters.length === 0 ? (
              <NoticeBox info>
                No supermatter crystals detected within sensor range.
              </NoticeBox>
            ) : (
              <Table>
                <Table.Row header>
                  <Table.Cell>Area</Table.Cell>
                  <Table.Cell width="160px">Integrity</Table.Cell>
                  <Table.Cell textAlign="right">Options</Table.Cell>
                </Table.Row>
                {supermatters.map((sm) => (
                  <Table.Row key={sm.ref}>
                    <Table.Cell bold>{sanitizeText(sm.area_name)}</Table.Cell>
                    <Table.Cell>
                      <ProgressBar
                        value={sm.integrity}
                        minValue={0}
                        maxValue={100}
                        ranges={INTEGRITY_RANGES}
                      >
                        {formatNumber(sm.integrity, 1)}%
                      </ProgressBar>
                    </Table.Cell>
                    <Table.Cell textAlign="right">
                      <Button
                        icon={monitorIcon}
                        onClick={() => act('set', { ref: sm.ref })}
                      >
                        View Details
                      </Button>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table>
            )}
          </Section>
        ) : isThresholdScreen ? (
          <Section
            title="Alert Thresholds"
            buttons={
              <>
                <Button icon="arrow-left" onClick={() => act('clear')}>
                  Back to List
                </Button>
                <Button
                  icon={monitorIcon}
                  onClick={() => act('screen_main')}
                >
                  Monitor
                </Button>
              </>
            }
          >
            <Stack vertical>
              {safeAreaName && (
                <Stack.Item>
                  <Box bold color="label">
                    {safeAreaName}
                  </Box>
                </Stack.Item>
              )}
              <Stack.Item>
                <NoticeBox info>
                  Select a threshold value to edit, or set it to -1 to disable.
                </NoticeBox>
              </Stack.Item>
              <Stack.Item>
                {threshholds.length === 0 ? (
                  <NoticeBox>No configurable thresholds available.</NoticeBox>
                ) : (
                  <Table>
                    <Table.Row header>
                      <Table.Cell>Thresholds</Table.Cell>
                      {THRESHOLD_COLUMNS.map((col) => (
                        <Table.Cell
                          key={col.key}
                          textAlign="center"
                          color={col.color}
                        >
                          {col.label}
                        </Table.Cell>
                      ))}
                    </Table.Row>
                    {threshholds.map((entry) => (
                      <Table.Row key={entry.name}>
                        <Table.Cell bold>
                          {sanitizeText(entry.name)}
                        </Table.Cell>
                        {THRESHOLD_COLUMNS.map((col) => {
                          const rawValue = entry[col.key];
                          const enabled =
                            typeof rawValue === 'number' && rawValue >= 0;
                          return (
                            <Table.Cell key={col.key} textAlign="center">
                              <Button
                                fluid
                                textAlign="center"
                                color={enabled ? undefined : 'transparent'}
                                onClick={() =>
                                  act('set_threshhold', {
                                    threshhold: entry.name,
                                    category: col.key,
                                  })
                                }
                              >
                                {enabled ? String(rawValue) : 'Off'}
                              </Button>
                            </Table.Cell>
                          );
                        })}
                      </Table.Row>
                    ))}
                  </Table>
                )}
              </Stack.Item>
            </Stack>
          </Section>
        ) : (
          <Stack vertical fill>
            <Stack.Item>
              <Section
                title="Core Telemetry"
                buttons={
                  <>
                    <Button icon="arrow-left" onClick={() => act('clear')}>
                      Back to List
                    </Button>
                    <Button
                      icon="sliders-h"
                      onClick={() => act('screen_threshholds')}
                    >
                      Configure
                    </Button>
                  </>
                }
              >
                <LabeledList>
                  {safeAreaName && (
                    <LabeledList.Item label="Area">
                      <Box bold>{safeAreaName}</Box>
                    </LabeledList.Item>
                  )}
                  <LabeledList.Item label="Core Integrity">
                    <ProgressBar
                      value={SM_integrity}
                      minValue={0}
                      maxValue={100}
                      ranges={INTEGRITY_RANGES}
                    >
                      {formatNumber(SM_integrity, 1)}%
                    </ProgressBar>
                  </LabeledList.Item>
                  <LabeledList.Item label="Relative EER">
                    <Box bold color={normalizeStatusColor(SM_power_label)}>
                      {formatNumber(SM_power, 2)} MeV/cm3
                    </Box>
                  </LabeledList.Item>
                  <LabeledList.Item label="Temperature">
                    <Box
                      bold
                      color={normalizeStatusColor(SM_ambienttemp_label)}
                    >
                      {formatNumber(SM_ambienttemp, 2)} K
                    </Box>
                  </LabeledList.Item>
                  <LabeledList.Item label="Pressure">
                    <Box
                      bold
                      color={normalizeStatusColor(SM_ambientpressure_label)}
                    >
                      {formatNumber(SM_ambientpressure, 2)} kPa
                    </Box>
                  </LabeledList.Item>
                  <LabeledList.Item label="Chamber EPR">
                    <Box bold color={normalizeStatusColor(SM_EPR_label)}>
                      {formatNumber(SM_EPR, 2)}
                    </Box>
                  </LabeledList.Item>
                  <LabeledList.Item label="Shutdown Phase">
                    <Box
                      bold
                      color={normalizeStatusColor(SM_shutdown_phase_color)}
                    >
                      {sanitizeText(SM_shutdown_phase || 'UNKNOWN')}
                    </Box>
                  </LabeledList.Item>
                </LabeledList>
              </Section>
            </Stack.Item>

            <Stack.Item>
              <Section title="Gas Composition">
                <LabeledList>
                  {gases.map((gas) => (
                    <LabeledList.Item key={gas.label} label={gas.label}>
                      <ProgressBar
                        value={gas.value}
                        minValue={0}
                        maxValue={100}
                      >
                        {formatNumber(gas.value, 2)}%
                      </ProgressBar>
                    </LabeledList.Item>
                  ))}
                </LabeledList>
              </Section>
            </Stack.Item>
          </Stack>
        )}
      </NtosWindow.Content>
    </NtosWindow>
  );
};
