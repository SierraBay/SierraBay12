import {
  Box,
  Button,
  Icon,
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

const STATUS_BADGE: Record<string, { bg: string; fg: string; label: string }> =
  {
    good: { bg: '#207a3c', fg: '#ffffff', label: 'OK' },
    average: { bg: '#b86800', fg: '#ffffff', label: 'WARN' },
    bad: { bg: '#b32424', fg: '#ffffff', label: 'CRIT' },
  };

function StatusBadge({
  color,
  text,
  compactMargin = true,
}: {
  color?: string;
  text?: string;
  compactMargin?: boolean;
}) {
  const normalized = normalizeStatusColor(color);
  if (!normalized) {
    return text ? <b>{text}</b> : null;
  }
  const badge = STATUS_BADGE[normalized];
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '0 5px',
        marginLeft: compactMargin ? '6px' : undefined,
        fontSize: '0.8em',
        fontWeight: 'bold',
        lineHeight: '1.45',
        borderRadius: '2px',
        backgroundColor: badge.bg,
        color: badge.fg,
        verticalAlign: 'middle',
      }}
    >
      {text || badge.label}
    </span>
  );
}

const GAS_COLORS: Record<string, string> = {
  O2: '#2185d0',
  CO2: '#6e7b85',
  N2: '#3f51b5',
  PH: '#a333c8',
  H2: '#e66a17',
  N2O: '#009688',
};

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

  const totalGas = gases.reduce((sum, gas) => sum + Math.max(0, gas.value), 0);

  return (
    <NtosWindow width={600} height={460}>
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
                <Table>
                  {safeAreaName && (
                    <Table.Row>
                      <Table.Cell collapsing color="label">
                        Area
                      </Table.Cell>
                      <Table.Cell colSpan={3}>
                        <b>{safeAreaName}</b>
                      </Table.Cell>
                    </Table.Row>
                  )}
                  <Table.Row>
                    <Table.Cell collapsing color="label">
                      Core Integrity
                    </Table.Cell>
                    <Table.Cell colSpan={3}>
                      <ProgressBar
                        value={SM_integrity}
                        minValue={0}
                        maxValue={100}
                        ranges={INTEGRITY_RANGES}
                      >
                        {formatNumber(SM_integrity, 1)}%
                      </ProgressBar>
                    </Table.Cell>
                  </Table.Row>
                  <Table.Row>
                    <Table.Cell width="50%" colSpan={2} py={0.5}>
                      <span style={{ opacity: 0.75, fontSize: '0.85em' }}>
                        Relative EER
                      </span>
                      <div>
                        <b style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {formatNumber(SM_power, 2)} MeV/cm3
                        </b>
                        <StatusBadge color={SM_power_label} />
                      </div>
                    </Table.Cell>
                    <Table.Cell width="50%" colSpan={2} py={0.5}>
                      <span style={{ opacity: 0.75, fontSize: '0.85em' }}>
                        Temperature
                      </span>
                      <div>
                        <b style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {formatNumber(SM_ambienttemp, 2)} K
                        </b>
                        <StatusBadge color={SM_ambienttemp_label} />
                      </div>
                    </Table.Cell>
                  </Table.Row>
                  <Table.Row>
                    <Table.Cell width="50%" colSpan={2} py={0.5}>
                      <span style={{ opacity: 0.75, fontSize: '0.85em' }}>
                        Pressure
                      </span>
                      <div>
                        <b style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {formatNumber(SM_ambientpressure, 2)} kPa
                        </b>
                        <StatusBadge color={SM_ambientpressure_label} />
                      </div>
                    </Table.Cell>
                    <Table.Cell width="50%" colSpan={2} py={0.5}>
                      <span style={{ opacity: 0.75, fontSize: '0.85em' }}>
                        Chamber EPR
                      </span>
                      <div>
                        <b style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {formatNumber(SM_EPR, 2)}
                        </b>
                        <StatusBadge color={SM_EPR_label} />
                      </div>
                    </Table.Cell>
                  </Table.Row>
                  <Table.Row>
                    <Table.Cell collapsing color="label" pt={0.5}>
                      Shutdown Phase
                    </Table.Cell>
                    <Table.Cell colSpan={3} pt={0.5}>
                      <StatusBadge
                        color={SM_shutdown_phase_color}
                        text={sanitizeText(SM_shutdown_phase || 'UNKNOWN')}
                        compactMargin={false}
                      />
                    </Table.Cell>
                  </Table.Row>
                </Table>
              </Section>
            </Stack.Item>

            <Stack.Item>
              <Section
                title={
                  <span>
                    Gas Composition
                    {totalGas <= 0 && (
                      <span
                        style={{
                          marginLeft: '8px',
                          fontSize: '0.78em',
                          fontWeight: 'normal',
                          opacity: 0.75,
                        }}
                      >
                        <Icon name="wind" mr={0.4} />
                        Vacuum / No gas
                      </span>
                    )}
                  </span>
                }
              >
                <div
                  style={{
                    display: 'flex',
                    height: '12px',
                    marginBottom: '8px',
                    backgroundColor: 'rgba(0, 0, 0, 0.4)',
                    border: '1px solid rgba(128, 128, 128, 0.45)',
                    overflow: 'hidden',
                  }}
                >
                  {gases.map((gas) =>
                    gas.value > 0 ? (
                      <div
                        key={gas.label}
                        title={`${gas.label}: ${formatNumber(gas.value, 2)}%`}
                        style={{
                          width: `${Math.min(100, gas.value)}%`,
                          backgroundColor: GAS_COLORS[gas.label] || '#6e7b85',
                        }}
                      />
                    ) : null,
                  )}
                </div>
                <Table>
                  {[0, 1, 2].map((rowIdx) => {
                    const left = gases[rowIdx];
                    const right = gases[rowIdx + 3];
                    return (
                      <Table.Row key={rowIdx}>
                        {[left, right].map((gas) => (
                          <Table.Cell key={gas.label} width="50%" py={0.25}>
                            <Stack align="center" g={0.5}>
                              <Stack.Item width="44px">
                                <span
                                  style={{
                                    display: 'inline-block',
                                    width: '8px',
                                    height: '8px',
                                    marginRight: '4px',
                                    backgroundColor:
                                      GAS_COLORS[gas.label] || '#6e7b85',
                                    verticalAlign: 'middle',
                                  }}
                                />
                                <b>{gas.label}</b>
                              </Stack.Item>
                              <Stack.Item grow minWidth={0}>
                                <ProgressBar
                                  value={gas.value}
                                  minValue={0}
                                  maxValue={100}
                                  color={
                                    gas.value > 0
                                      ? GAS_COLORS[gas.label]
                                      : undefined
                                  }
                                >
                                  {formatNumber(gas.value, 2)}%
                                </ProgressBar>
                              </Stack.Item>
                            </Stack>
                          </Table.Cell>
                        ))}
                      </Table.Row>
                    );
                  })}
                </Table>
              </Section>
            </Stack.Item>
          </Stack>
        )}
      </NtosWindow.Content>
    </NtosWindow>
  );
};
