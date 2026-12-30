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

export type ShieldGeneratorSummary = {
  shield_status: number;
  overloaded?: BooleanLike;
  shield_ref: string;
  area: string;
};

export type ShieldModeEntry = {
  name: string;
  status: BooleanLike;
};

export type NtosShieldsMonitorData = NTOSData & {
  active: BooleanLike;
  shields?: ShieldGeneratorSummary[];
  area_name?: string | null;
  running?: number;
  modes?: ShieldModeEntry[];
  overloaded?: BooleanLike;
  mitigation_max?: number;
  mitigation_physical?: number;
  mitigation_em?: number;
  mitigation_heat?: number;
  field_integrity?: number;
  max_energy?: number;
  current_energy?: number;
  percentage_energy?: number | string | null;
  total_segments?: number;
  functional_segments?: number;
  field_radius?: number;
  input_cap_kw?: number;
  upkeep_power_usage?: number;
  power_usage?: number;
  hacked?: BooleanLike;
  offline_for?: number;
  pos_x?: number;
  pos_y?: number;
  pos_z?: number;
};

const ENERGY_RANGES = {
  good: [75, Number.POSITIVE_INFINITY] as [number, number],
  average: [25, 75] as [number, number],
  bad: [Number.NEGATIVE_INFINITY, 25] as [number, number],
};

function getShieldStatusMeta(
  running: number,
  overloaded: BooleanLike,
): { label: string; color: string } {
  if (running === 2) {
    if (overloaded) {
      return { label: 'Recovering', color: 'average' };
    }
    return { label: 'Active', color: 'good' };
  }
  if (running === 1) {
    return { label: 'Shutting Down', color: 'average' };
  }
  if (running === 3) {
    return { label: 'Idle', color: 'label' };
  }
  if (running === 4) {
    return { label: 'Spinning Up', color: 'average' };
  }
  return { label: 'Offline', color: 'bad' };
}

export const NtosShieldsMonitor = () => {
  const { act, data } = useBackend<NtosShieldsMonitorData>();
  const {
    active,
    shields = [],
    area_name,
    running = 0,
    modes = [],
    overloaded,
    mitigation_max = 0,
    mitigation_physical = 0,
    mitigation_em = 0,
    mitigation_heat = 0,
    max_energy = 0,
    current_energy = 0,
    percentage_energy = null,
    total_segments = 0,
    functional_segments = 0,
    field_radius = 0,
    input_cap_kw = 0,
    upkeep_power_usage = 0,
    power_usage = 0,
    offline_for = 0,
    pos_x = 0,
    pos_y = 0,
    pos_z = 0,
  } = data;

  const shieldIcon = mapNtosProgramIcon('radio-on');

  if (!active) {
    return (
      <NtosWindow width={520} height={520}>
        <NtosWindow.Content scrollable>
          <Section
            title="Shield Generators"
            buttons={
              <Button icon="sync" onClick={() => act('refresh')}>
                Refresh
              </Button>
            }
          >
            {shields.length === 0 ? (
              <NoticeBox info>
                No shield generators detected within connected Z-levels.
              </NoticeBox>
            ) : (
              <Table>
                <Table.Row header>
                  <Table.Cell>Location</Table.Cell>
                  <Table.Cell width="120px">Status</Table.Cell>
                  <Table.Cell textAlign="right" width="120px">
                    Options
                  </Table.Cell>
                </Table.Row>
                {shields.map((shield) => {
                  const status = getShieldStatusMeta(
                    shield.shield_status,
                    shield.overloaded,
                  );
                  return (
                    <Table.Row key={shield.shield_ref}>
                      <Table.Cell bold>{sanitizeText(shield.area)}</Table.Cell>
                      <Table.Cell color={status.color} bold>
                        {status.label.toUpperCase()}
                      </Table.Cell>
                      <Table.Cell textAlign="right">
                        <Button
                          icon={shieldIcon}
                          onClick={() => act('ref', { ref: shield.shield_ref })}
                        >
                          Details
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

  const status = getShieldStatusMeta(running, overloaded);
  const safeAreaName = area_name ? sanitizeText(area_name) : null;
  const numericPercentage =
    typeof percentage_energy === 'number' && Number.isFinite(percentage_energy)
      ? percentage_energy
      : null;

  return (
    <NtosWindow width={520} height={560}>
      <NtosWindow.Content scrollable>
        <Stack vertical fill>
          <Stack.Item>
            <Section
              title="System Status"
              buttons={
                <Button icon="arrow-left" onClick={() => act('return')}>
                  Back to Menu
                </Button>
              }
            >
              <LabeledList>
                {safeAreaName && (
                  <LabeledList.Item label="Area">
                    <Box bold>{safeAreaName}</Box>
                  </LabeledList.Item>
                )}
                <LabeledList.Item label="Coordinates">
                  {pos_x} - {pos_y} - {pos_z}
                </LabeledList.Item>
                {offline_for <= 0 && (
                  <>
                    <LabeledList.Item label="Generator Status">
                      <Box bold color={status.color}>
                        {status.label}
                      </Box>
                    </LabeledList.Item>
                    <LabeledList.Item label="Shield Capacity">
                      {numericPercentage !== null ? (
                        <ProgressBar
                          value={numericPercentage}
                          minValue={0}
                          maxValue={100}
                          ranges={ENERGY_RANGES}
                        >
                          {current_energy} / {max_energy} MJ ({numericPercentage}
                          %)
                        </ProgressBar>
                      ) : (
                        <Box color="bad" bold>
                          {current_energy} / {max_energy} MJ (ERR)
                        </Box>
                      )}
                    </LabeledList.Item>
                    <LabeledList.Item label="Mitigation">
                      {mitigation_em}% EM / {mitigation_physical}% PH /{' '}
                      {mitigation_heat}% HE / {mitigation_max}% MAX
                    </LabeledList.Item>
                    <LabeledList.Item label="Upkeep Energy Use">
                      {upkeep_power_usage} kW
                    </LabeledList.Item>
                    <LabeledList.Item label="Total Energy Use">
                      {input_cap_kw > 0
                        ? `${power_usage} / ${input_cap_kw} kW`
                        : `${power_usage} kW (No Limit)`}
                    </LabeledList.Item>
                    <LabeledList.Item label="Field Size">
                      {functional_segments} / {total_segments} m2 (Radius{' '}
                      {field_radius})
                    </LabeledList.Item>
                  </>
                )}
              </LabeledList>
            </Section>
          </Stack.Item>

          {offline_for > 0 ? (
            <Stack.Item>
              <Section title="Emergency Shutdown">
                <NoticeBox danger>
                  <Box bold>
                    An emergency shutdown has been initiated — generator cooling
                    down.
                  </Box>
                  <Box italic>
                    Please wait until the generator cools down before resuming
                    operation. Estimated time left: {offline_for} seconds.
                  </Box>
                </NoticeBox>
              </Section>
            </Stack.Item>
          ) : (
            <Stack.Item grow>
              <Section title="Field Settings">
                {modes.length === 0 ? (
                  <NoticeBox info>No field modes available.</NoticeBox>
                ) : (
                  <Table>
                    <Table.Row header>
                      <Table.Cell>Mode</Table.Cell>
                      <Table.Cell textAlign="right" width="120px">
                        Status
                      </Table.Cell>
                    </Table.Row>
                    {modes.map((mode, index) => (
                      <Table.Row key={`${mode.name}-${index}`}>
                        <Table.Cell>{sanitizeText(mode.name)}</Table.Cell>
                        <Table.Cell
                          textAlign="right"
                          bold={Boolean(mode.status)}
                          color={mode.status ? 'bad' : 'label'}
                        >
                          {mode.status ? 'Enabled' : 'Disabled'}
                        </Table.Cell>
                      </Table.Row>
                    ))}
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
