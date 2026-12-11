import { useState } from 'react';
import {
  Button,
  Input,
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

export type RconSmesEntry = {
  RCON_tag: string;
  charge: number;
  input_set: BooleanLike;
  input_val: number;
  input_max?: number;
  input_load: number;
  output_set: BooleanLike;
  output_val: number;
  output_max?: number;
  output_load: number;
};

export type RconBreakerEntry = {
  RCON_tag: string;
  enabled: BooleanLike;
  update_locked?: BooleanLike;
};

export type NtosRconConsoleData = NTOSData & {
  smes_info: RconSmesEntry[];
  breaker_info: RconBreakerEntry[];
  hide_smes: BooleanLike;
  hide_smes_details: BooleanLike;
  hide_breakers: BooleanLike;
};

const CHARGE_RANGES = {
  good: [50, Number.POSITIVE_INFINITY] as [number, number],
  average: [25, 50] as [number, number],
  bad: [Number.NEGATIVE_INFINITY, 25] as [number, number],
};

function matchesTag(tag: string, normalizedQuery: string): boolean {
  if (!normalizedQuery) {
    return true;
  }
  return tag.toLowerCase().includes(normalizedQuery);
}

export const NtosRconConsole = () => {
  const { act, data } = useBackend<NtosRconConsoleData>();
  const {
    smes_info = [],
    breaker_info = [],
    hide_smes,
    hide_smes_details,
    hide_breakers,
  } = data;

  const [query, setQuery] = useState('');
  const normalizedQuery = query.trim().toLowerCase();
  const powerIcon = mapNtosProgramIcon('power');

  const smesHidden = Boolean(hide_smes);
  const detailsHidden = Boolean(hide_smes_details);
  const breakersHidden = Boolean(hide_breakers);

  const filteredSmes = smes_info.filter((s) =>
    matchesTag(s.RCON_tag, normalizedQuery),
  );
  const filteredBreakers = breaker_info.filter((b) =>
    matchesTag(b.RCON_tag, normalizedQuery),
  );

  return (
    <NtosWindow width={620} height={620}>
      <NtosWindow.Content scrollable>
        <Stack vertical fill>
          <Stack.Item>
            <Section title="RCON Controls">
              <Stack vertical g={0.75}>
                <Stack.Item>
                  <Stack wrap g={0.5}>
                    <Stack.Item>
                      <Button
                        icon={smesHidden ? 'eye-slash' : 'eye'}
                        selected={!smesHidden}
                        onClick={() => act('hide_smes')}
                      >
                        SMES Readings
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon={detailsHidden ? 'eye-slash' : 'sliders-h'}
                        selected={!detailsHidden}
                        onClick={() => act('hide_smes_details')}
                      >
                        SMES Controls
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon={breakersHidden ? 'eye-slash' : 'bolt'}
                        selected={!breakersHidden}
                        onClick={() => act('hide_breakers')}
                      >
                        Breakers
                      </Button>
                    </Stack.Item>
                  </Stack>
                </Stack.Item>
                <Stack.Item>
                  <Stack align="center" g={0.5}>
                    <Stack.Item grow>
                      <Input
                        fluid
                        placeholder="Filter devices by RCON tag..."
                        value={query}
                        onChange={(_e, value) => setQuery(value)}
                      />
                    </Stack.Item>
                    {query.length > 0 && (
                      <Stack.Item>
                        <Button
                          icon="times"
                          tooltip="Clear filter"
                          onClick={() => setQuery('')}
                        />
                      </Stack.Item>
                    )}
                  </Stack>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section
              title={
                smesHidden
                  ? 'SMES Units (Hidden)'
                  : `SMES Units (${filteredSmes.length})`
              }
            >
              {smesHidden ? (
                <NoticeBox info>SMES readings hidden.</NoticeBox>
              ) : filteredSmes.length === 0 ? (
                <NoticeBox info>
                  {smes_info.length === 0
                    ? 'No connected SMES units detected!'
                    : 'No SMES units match your filter.'}
                </NoticeBox>
              ) : (
                <Stack vertical g={0.75}>
                  {filteredSmes.map((smes) => {
                    const safeTag = sanitizeText(smes.RCON_tag);
                    const inputOn = Boolean(smes.input_set);
                    const outputOn = Boolean(smes.output_set);

                    return (
                      <Stack.Item key={smes.RCON_tag}>
                        <Section title={safeTag}>
                          <LabeledList>
                            <LabeledList.Item label="Charge">
                              <ProgressBar
                                value={smes.charge}
                                minValue={0}
                                maxValue={100}
                                ranges={CHARGE_RANGES}
                              >
                                {smes.charge}%
                              </ProgressBar>
                            </LabeledList.Item>
                            {!detailsHidden && (
                              <>
                                <LabeledList.Item label="Input">
                                  <Stack align="center" g={0.5}>
                                    <Stack.Item>
                                      <Button
                                        icon={powerIcon}
                                        color={inputOn ? 'good' : undefined}
                                        selected={inputOn}
                                        onClick={() =>
                                          act('smes_in_toggle', {
                                            tag: smes.RCON_tag,
                                          })
                                        }
                                      >
                                        {inputOn ? 'AUTO' : 'OFF'}
                                      </Button>
                                    </Stack.Item>
                                    <Stack.Item>
                                      <Button
                                        icon="pen"
                                        tooltip="Set input level (kW)"
                                        onClick={() =>
                                          act('smes_in_set', {
                                            tag: smes.RCON_tag,
                                          })
                                        }
                                      >
                                        {smes.input_val} kW
                                      </Button>
                                    </Stack.Item>
                                    <Stack.Item color="label">
                                      Load: {smes.input_load} kW
                                    </Stack.Item>
                                  </Stack>
                                </LabeledList.Item>
                                <LabeledList.Item label="Output">
                                  <Stack align="center" g={0.5}>
                                    <Stack.Item>
                                      <Button
                                        icon={powerIcon}
                                        color={outputOn ? 'good' : undefined}
                                        selected={outputOn}
                                        onClick={() =>
                                          act('smes_out_toggle', {
                                            tag: smes.RCON_tag,
                                          })
                                        }
                                      >
                                        {outputOn ? 'ONLINE' : 'OFFLINE'}
                                      </Button>
                                    </Stack.Item>
                                    <Stack.Item>
                                      <Button
                                        icon="pen"
                                        tooltip="Set output level (kW)"
                                        onClick={() =>
                                          act('smes_out_set', {
                                            tag: smes.RCON_tag,
                                          })
                                        }
                                      >
                                        {smes.output_val} kW
                                      </Button>
                                    </Stack.Item>
                                    <Stack.Item color="label">
                                      Load: {smes.output_load} kW
                                    </Stack.Item>
                                  </Stack>
                                </LabeledList.Item>
                              </>
                            )}
                          </LabeledList>
                        </Section>
                      </Stack.Item>
                    );
                  })}
                </Stack>
              )}
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section
              title={
                breakersHidden
                  ? 'Breaker Boxes (Hidden)'
                  : `Breaker Boxes (${filteredBreakers.length})`
              }
            >
              {breakersHidden ? (
                <NoticeBox info>Breaker readings hidden.</NoticeBox>
              ) : filteredBreakers.length === 0 ? (
                <NoticeBox info>
                  {breaker_info.length === 0
                    ? 'No connected Breaker Boxes detected!'
                    : 'No breaker boxes match your filter.'}
                </NoticeBox>
              ) : (
                <Table>
                  <Table.Row header>
                    <Table.Cell>RCON Tag</Table.Cell>
                    <Table.Cell textAlign="center" width="120px">
                      Status
                    </Table.Cell>
                    <Table.Cell textAlign="right" width="120px">
                      Control
                    </Table.Cell>
                  </Table.Row>
                  {filteredBreakers.map((breaker) => {
                    const enabled = Boolean(breaker.enabled);
                    const locked = Boolean(breaker.update_locked);
                    return (
                      <Table.Row key={breaker.RCON_tag}>
                        <Table.Cell bold>
                          {sanitizeText(breaker.RCON_tag)}
                        </Table.Cell>
                        <Table.Cell
                          textAlign="center"
                          bold
                          color={enabled ? 'good' : 'bad'}
                        >
                          {enabled ? 'ENABLED' : 'DISABLED'}
                        </Table.Cell>
                        <Table.Cell textAlign="right">
                          <Button
                            icon={powerIcon}
                            color={enabled ? 'good' : undefined}
                            disabled={locked}
                            tooltip={
                              locked
                                ? 'Recently toggled — please wait'
                                : undefined
                            }
                            onClick={() =>
                              act('toggle_breaker', {
                                tag: breaker.RCON_tag,
                              })
                            }
                          >
                            {locked ? 'Locked' : 'Toggle'}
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
};
