import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  NumberInput,
  ProgressBar,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { type NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { sanitizeText } from '../sanitize';

export type EngineStatusLine = {
  text: string;
  warning?: BooleanLike;
};

export type ShipEngineInfo = {
  eng_type: string;
  eng_on: number;
  eng_thrust: number;
  eng_thrust_limiter: number;
  eng_status: EngineStatusLine[] | string;
  eng_reference: string;
  can_burn?: BooleanLike;
};

export type NtosEnginesControlData = NTOSData & {
  synced: BooleanLike;
  ship_name?: string | null;
  state: 'status' | 'engines' | string;
  global_state: BooleanLike;
  global_limit: number;
  total_thrust: number;
  engines_info: ShipEngineInfo[];
};

function getEngineStateMeta(engOn: number): {
  label: string;
  color: string;
  buttonColor: string | undefined;
} {
  if (engOn === 1) {
    return { label: 'Online', color: 'good', buttonColor: 'good' };
  }
  if (engOn) {
    return { label: 'Booting', color: 'average', buttonColor: 'average' };
  }
  return { label: 'Offline', color: 'bad', buttonColor: undefined };
}

function formatThrust(value: number): string {
  if (!Number.isFinite(value)) {
    return '0';
  }
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

function normalizeStatusLines(
  raw: EngineStatusLine[] | string | undefined,
): EngineStatusLine[] {
  if (Array.isArray(raw)) {
    return raw.filter((line) => line && typeof line.text === 'string');
  }
  if (typeof raw === 'string' && raw.length > 0) {
    return raw
      .split(/<br\s*\/?>|\n/gi)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((text) => ({ text, warning: false }));
  }
  return [];
}

export const NtosEnginesControl = () => {
  const { act, data } = useBackend<NtosEnginesControlData>();
  const {
    synced,
    ship_name,
    state = 'status',
    global_state,
    global_limit = 0,
    total_thrust = 0,
    engines_info = [],
  } = data;

  const isDetailsView = state === 'engines';
  const onlineCount = engines_info.filter((eng) => eng.eng_on === 1).length;
  const safeShipName = ship_name ? sanitizeText(ship_name) : null;

  return (
    <NtosWindow width={580} height={640}>
      <NtosWindow.Content scrollable>
        {!synced ? (
          <Section title="Engines Control">
            <NoticeBox danger>
              <Stack align="center" justify="space-between">
                <Stack.Item grow>
                  Unable to connect to engine control systems.
                </Stack.Item>
                <Stack.Item>
                  <Button icon="sync" onClick={() => act('sync')}>
                    Reconnect
                  </Button>
                </Stack.Item>
              </Stack>
            </NoticeBox>
          </Section>
        ) : (
          <Stack vertical fill>
            <Stack.Item>
              <Section
                title={
                  safeShipName
                    ? `${safeShipName} — Global Controls`
                    : 'Global Controls'
                }
                buttons={
                  <>
                    <Button
                      icon="list"
                      selected={!isDetailsView}
                      onClick={() => act('state', { state: 'status' })}
                    >
                      Overall info
                    </Button>
                    <Button
                      icon="cogs"
                      selected={isDetailsView}
                      onClick={() => act('state', { state: 'engines' })}
                    >
                      Details
                    </Button>
                  </>
                }
              >
                <LabeledList>
                  <LabeledList.Item label="Global controls">
                    <Button
                      icon="power-off"
                      color={global_state ? 'good' : undefined}
                      selected={Boolean(global_state)}
                      onClick={() => act('global_toggle')}
                    >
                      {global_state ? 'Shut all down' : 'Power all up'}
                    </Button>
                  </LabeledList.Item>
                  <LabeledList.Item label="Thrust limit">
                    <Stack align="center" g={0.5}>
                      <Stack.Item>
                        <Button
                          icon="minus"
                          tooltip="Decrease global thrust limit by 10%"
                          disabled={global_limit <= 0}
                          onClick={() => act('global_limit', { delta: -0.1 })}
                        />
                      </Stack.Item>
                      <Stack.Item>
                        <NumberInput
                          value={global_limit}
                          minValue={0}
                          maxValue={100}
                          step={5}
                          unit="%"
                          width="64px"
                          onChange={(value) =>
                            act('set_global_limit', { limit: value })
                          }
                        />
                      </Stack.Item>
                      <Stack.Item>
                        <Button
                          icon="plus"
                          tooltip="Increase global thrust limit by 10%"
                          disabled={global_limit >= 100}
                          onClick={() => act('global_limit', { delta: 0.1 })}
                        />
                      </Stack.Item>
                    </Stack>
                  </LabeledList.Item>
                  <LabeledList.Item label="Total thrust">
                    <Stack align="center" g={1.5}>
                      <Stack.Item bold>{formatThrust(total_thrust)}</Stack.Item>
                      <Stack.Item color="label">
                        ({onlineCount} / {engines_info.length} online)
                      </Stack.Item>
                    </Stack>
                  </LabeledList.Item>
                </LabeledList>
              </Section>
            </Stack.Item>

            <Stack.Item grow>
              {engines_info.length === 0 ? (
                <Section title="Engines">
                  <NoticeBox info>No engines detected on this vessel.</NoticeBox>
                </Section>
              ) : isDetailsView ? (
                <Stack vertical>
                  {engines_info.map((eng, index) => {
                    const meta = getEngineStateMeta(eng.eng_on);
                    const safeType = sanitizeText(eng.eng_type || 'Engine');
                    const statusLines = normalizeStatusLines(eng.eng_status);

                    return (
                      <Stack.Item key={eng.eng_reference || index}>
                        <Section
                          title={`Engine #${index + 1}`}
                          buttons={
                            <Button
                              icon="power-off"
                              color={meta.buttonColor}
                              selected={Boolean(eng.eng_on)}
                              onClick={() =>
                                act('toggle', { engine: eng.eng_reference })
                              }
                            >
                              {eng.eng_on ? 'Shutdown' : 'Power up'}
                            </Button>
                          }
                        >
                          <LabeledList>
                            <LabeledList.Item label="Type">
                              {safeType}
                            </LabeledList.Item>
                            <LabeledList.Item label="Status">
                              <Box bold color={meta.color}>
                                {meta.label}
                              </Box>
                              {statusLines.map((line, lineIdx) => (
                                <Box
                                  key={lineIdx}
                                  color={line.warning ? 'average' : undefined}
                                >
                                  {sanitizeText(line.text)}
                                </Box>
                              ))}
                            </LabeledList.Item>
                            <LabeledList.Item label="Current thrust">
                              {formatThrust(eng.eng_thrust)}
                            </LabeledList.Item>
                            <LabeledList.Item label="Thrust limit">
                              <Stack align="center" g={0.5}>
                                <Stack.Item>
                                  <Button
                                    icon="minus"
                                    tooltip="Decrease thrust limit by 10%"
                                    disabled={eng.eng_thrust_limiter <= 0}
                                    onClick={() =>
                                      act('limit', {
                                        delta: -0.1,
                                        engine: eng.eng_reference,
                                      })
                                    }
                                  />
                                </Stack.Item>
                                <Stack.Item>
                                  <NumberInput
                                    value={eng.eng_thrust_limiter}
                                    minValue={0}
                                    maxValue={100}
                                    step={5}
                                    unit="%"
                                    width="64px"
                                    onChange={(value) =>
                                      act('set_limit', {
                                        limit: value,
                                        engine: eng.eng_reference,
                                      })
                                    }
                                  />
                                </Stack.Item>
                                <Stack.Item>
                                  <Button
                                    icon="plus"
                                    tooltip="Increase thrust limit by 10%"
                                    disabled={eng.eng_thrust_limiter >= 100}
                                    onClick={() =>
                                      act('limit', {
                                        delta: 0.1,
                                        engine: eng.eng_reference,
                                      })
                                    }
                                  />
                                </Stack.Item>
                              </Stack>
                            </LabeledList.Item>
                          </LabeledList>
                        </Section>
                      </Stack.Item>
                    );
                  })}
                </Stack>
              ) : (
                <Section title="Engines Overview">
                  <Table>
                    <Table.Row header>
                      <Table.Cell>Engine</Table.Cell>
                      <Table.Cell>Status</Table.Cell>
                      <Table.Cell>Thrust</Table.Cell>
                      <Table.Cell>Thrust Limit</Table.Cell>
                      <Table.Cell textAlign="right">Control</Table.Cell>
                    </Table.Row>
                    {engines_info.map((eng, index) => {
                      const meta = getEngineStateMeta(eng.eng_on);
                      return (
                        <Table.Row key={eng.eng_reference || index}>
                          <Table.Cell bold>Engine #{index + 1}</Table.Cell>
                          <Table.Cell color={meta.color} bold>
                            {meta.label}
                          </Table.Cell>
                          <Table.Cell>
                            {formatThrust(eng.eng_thrust)}
                          </Table.Cell>
                          <Table.Cell width="120px">
                            <ProgressBar
                              value={eng.eng_thrust_limiter}
                              minValue={0}
                              maxValue={100}
                              color={eng.eng_on === 1 ? 'good' : 'default'}
                            >
                              {eng.eng_thrust_limiter}%
                            </ProgressBar>
                          </Table.Cell>
                          <Table.Cell textAlign="right">
                            <Button
                              icon="power-off"
                              color={meta.buttonColor}
                              selected={Boolean(eng.eng_on)}
                              onClick={() =>
                                act('toggle', { engine: eng.eng_reference })
                              }
                            >
                              {eng.eng_on ? 'Shutdown' : 'Power up'}
                            </Button>
                          </Table.Cell>
                        </Table.Row>
                      );
                    })}
                  </Table>
                </Section>
              )}
            </Stack.Item>
          </Stack>
        )}
      </NtosWindow.Content>
    </NtosWindow>
  );
};
