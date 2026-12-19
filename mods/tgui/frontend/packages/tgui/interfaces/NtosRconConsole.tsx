import { useState } from 'react';
import {
  Button,
  Input,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { type NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { sanitizeText } from '../sanitize';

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

function matchesTag(tag: string, normalizedQuery: string): boolean {
  if (!normalizedQuery) {
    return true;
  }
  return tag.toLowerCase().includes(normalizedQuery);
}

function formatKw(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(1);
}

function getChargeColor(charge: number): string {
  if (charge >= 50) {
    return 'good';
  }
  if (charge >= 25) {
    return 'average';
  }
  return 'bad';
}

const flatCellButtonStyle = {
  padding: '0 3px',
  margin: 0,
  minHeight: 'auto',
  lineHeight: '1.35',
  fontVariantNumeric: 'tabular-nums' as const,
};

const RconControlsBar = ({
  search,
  onSearchChange,
  smesHidden,
  detailsHidden,
  breakersHidden,
  onToggle,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  smesHidden: boolean;
  detailsHidden: boolean;
  breakersHidden: boolean;
  onToggle: (action: string) => void;
}) => (
  <Section>
    <Stack align="center" justify="space-between" g={1}>
      <Stack.Item grow minWidth={0}>
        <LabeledList>
          <LabeledList.Item label="Search">
            <Stack align="center" g={0.5}>
              <Stack.Item grow minWidth={0}>
                <Input
                  fluid
                  value={search}
                  placeholder="Filter RCON tag..."
                  onInput={(_e, value) => onSearchChange(value)}
                />
              </Stack.Item>
              {search.length > 0 && (
                <Stack.Item>
                  <Button
                    color="transparent"
                    icon="times"
                    tooltip="Clear search"
                    onClick={() => onSearchChange('')}
                  />
                </Stack.Item>
              )}
            </Stack>
          </LabeledList.Item>
        </LabeledList>
      </Stack.Item>
      <Stack.Item>
        <Stack g={0.25} align="center">
          <Stack.Item>
            <Button
              color="transparent"
              selected={!smesHidden}
              onClick={() => onToggle('hide_smes')}
            >
              SMES Readings
            </Button>
          </Stack.Item>
          <Stack.Item>
            <Button
              color="transparent"
              selected={!detailsHidden}
              onClick={() => onToggle('hide_smes_details')}
            >
              SMES Controls
            </Button>
          </Stack.Item>
          <Stack.Item>
            <Button
              color="transparent"
              selected={!breakersHidden}
              onClick={() => onToggle('hide_breakers')}
            >
              Breakers
            </Button>
          </Stack.Item>
        </Stack>
      </Stack.Item>
    </Stack>
  </Section>
);

export const NtosRconConsole = () => {
  const { act, data } = useBackend<NtosRconConsoleData>();
  const {
    smes_info = [],
    breaker_info = [],
    hide_smes,
    hide_smes_details,
    hide_breakers,
  } = data;

  const [search, setSearch] = useState('');
  const [sortByCharge, setSortByCharge] = useState(false);
  const normalizedQuery = search.trim().toLowerCase();

  const smesHidden = Boolean(hide_smes);
  const detailsHidden = Boolean(hide_smes_details);
  const breakersHidden = Boolean(hide_breakers);

  const filteredSmes = smes_info.filter((s) =>
    matchesTag(s.RCON_tag, normalizedQuery),
  );
  const displayedSmes = sortByCharge
    ? [...filteredSmes].sort((a, b) => a.charge - b.charge)
    : filteredSmes;
  const filteredBreakers = breaker_info.filter((b) =>
    matchesTag(b.RCON_tag, normalizedQuery),
  );

  const totalInput = smes_info.reduce((sum, s) => sum + (s.input_load || 0), 0);
  const totalOutput = smes_info.reduce(
    (sum, s) => sum + (s.output_load || 0),
    0,
  );
  const avgCharge =
    smes_info.length > 0
      ? Math.round(
          smes_info.reduce((sum, s) => sum + (s.charge || 0), 0) /
            smes_info.length,
        )
      : 0;
  const enabledBreakers = breaker_info.filter((b) => Boolean(b.enabled)).length;

  return (
    <NtosWindow width={810} height={680}>
      <NtosWindow.Content>
        <Stack vertical fill>
          {/* Goonstation PowerMonitor top summary */}
          <Stack.Item>
            <Section>
              <Stack align="center" justify="space-between" g={2}>
                <Stack.Item width="50%">
                  <LabeledList>
                    <LabeledList.Item label="Total Input">
                      <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {formatKw(totalInput)} kW
                      </span>
                    </LabeledList.Item>
                    <LabeledList.Item label="Avg Charge">
                      <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {smes_info.length > 0 ? `${avgCharge}%` : 'N/A'}
                      </span>
                    </LabeledList.Item>
                  </LabeledList>
                </Stack.Item>
                <Stack.Item width="50%">
                  <LabeledList>
                    <LabeledList.Item label="Total Output">
                      <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {formatKw(totalOutput)} kW
                      </span>
                    </LabeledList.Item>
                    <LabeledList.Item label="Breakers On">
                      <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {breaker_info.length > 0
                          ? `${enabledBreakers}/${breaker_info.length}`
                          : 'N/A'}
                      </span>
                    </LabeledList.Item>
                  </LabeledList>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          {/* Goonstation PowerMonitor search & toggles */}
          <Stack.Item>
            <RconControlsBar
              search={search}
              onSearchChange={setSearch}
              smesHidden={smesHidden}
              detailsHidden={detailsHidden}
              breakersHidden={breakersHidden}
              onToggle={(action) => act(action)}
            />
          </Stack.Item>

          {/* Goonstation PowerMonitor flat dense table */}
          <Stack.Item grow minHeight={0}>
            <Section fill scrollable>
              <Stack vertical g={1}>
                <Stack.Item>
                  <Table>
                    <Table.Row header>
                      <Table.Cell header>
                        Area ({filteredSmes.length})
                      </Table.Cell>
                      <Table.Cell header textAlign="right" width="76px">
                        <Button
                          color="transparent"
                          style={flatCellButtonStyle}
                          tooltip="Sort by charge"
                          onClick={() => setSortByCharge(!sortByCharge)}
                        >
                          {sortByCharge ? 'Stored ↑' : 'Stored'}
                        </Button>
                      </Table.Cell>
                      {!detailsHidden && (
                        <>
                          <Table.Cell header textAlign="center" width="52px">
                            In
                          </Table.Cell>
                          <Table.Cell header textAlign="right" width="74px">
                            Set In
                          </Table.Cell>
                          <Table.Cell header textAlign="right" width="108px">
                            In Load
                          </Table.Cell>
                          <Table.Cell header textAlign="center" width="60px">
                            Out
                          </Table.Cell>
                          <Table.Cell header textAlign="right" width="76px">
                            Set Out
                          </Table.Cell>
                          <Table.Cell header textAlign="right" width="108px">
                            Out Load
                          </Table.Cell>
                        </>
                      )}
                    </Table.Row>
                    {!smesHidden &&
                      displayedSmes.map((smes, index) => {
                        const inputOn = Boolean(smes.input_set);
                        const outputOn = Boolean(smes.output_set);
                        const chargeColor = getChargeColor(smes.charge);
                        const inputTip = smes.input_max
                          ? `Set input (max ${smes.input_max} kW)`
                          : 'Set input (kW)';
                        const outputTip = smes.output_max
                          ? `Set output (max ${smes.output_max} kW)`
                          : 'Set output (kW)';

                        return (
                          <Table.Row
                            key={`${smes.RCON_tag}-${index}`}
                            className="candystripe"
                          >
                            <Table.Cell py={0.2}>
                              {sanitizeText(smes.RCON_tag)}
                            </Table.Cell>
                            <Table.Cell
                              py={0.2}
                              textAlign="right"
                              color={chargeColor}
                              style={{ fontVariantNumeric: 'tabular-nums' }}
                            >
                              {smes.charge}%
                            </Table.Cell>
                            {!detailsHidden && (
                              <>
                                <Table.Cell py={0.2} textAlign="center">
                                  <Button
                                    color="transparent"
                                    style={{
                                      ...flatCellButtonStyle,
                                      color: inputOn ? '#21ba45' : '#db2828',
                                      fontWeight: 'bold',
                                    }}
                                    tooltip="Toggle input"
                                    onClick={() =>
                                      act('smes_in_toggle', {
                                        tag: smes.RCON_tag,
                                      })
                                    }
                                  >
                                    {inputOn ? 'AUTO' : 'OFF'}
                                  </Button>
                                </Table.Cell>
                                <Table.Cell py={0.2} textAlign="right">
                                  <Button
                                    color="transparent"
                                    style={flatCellButtonStyle}
                                    tooltip={inputTip}
                                    onClick={() =>
                                      act('smes_in_set', {
                                        tag: smes.RCON_tag,
                                      })
                                    }
                                  >
                                    {smes.input_val} kW
                                  </Button>
                                </Table.Cell>
                                <Table.Cell
                                  py={0.2}
                                  textAlign="right"
                                  color="label"
                                  style={{
                                    fontVariantNumeric: 'tabular-nums',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  Load: {smes.input_load} kW
                                </Table.Cell>
                                <Table.Cell py={0.2} textAlign="center">
                                  <Button
                                    color="transparent"
                                    style={{
                                      ...flatCellButtonStyle,
                                      color: outputOn ? '#21ba45' : '#db2828',
                                      fontWeight: 'bold',
                                    }}
                                    tooltip="Toggle output"
                                    onClick={() =>
                                      act('smes_out_toggle', {
                                        tag: smes.RCON_tag,
                                      })
                                    }
                                  >
                                    {outputOn ? 'ONLINE' : 'OFFLINE'}
                                  </Button>
                                </Table.Cell>
                                <Table.Cell py={0.2} textAlign="right">
                                  <Button
                                    color="transparent"
                                    style={flatCellButtonStyle}
                                    tooltip={outputTip}
                                    onClick={() =>
                                      act('smes_out_set', {
                                        tag: smes.RCON_tag,
                                      })
                                    }
                                  >
                                    {smes.output_val} kW
                                  </Button>
                                </Table.Cell>
                                <Table.Cell
                                  py={0.2}
                                  textAlign="right"
                                  color="label"
                                  style={{
                                    fontVariantNumeric: 'tabular-nums',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  Load: {smes.output_load} kW
                                </Table.Cell>
                              </>
                            )}
                          </Table.Row>
                        );
                      })}
                  </Table>
                  {smesHidden ? (
                    <NoticeBox info mt={0.5} mb={0}>
                      SMES readings hidden.
                    </NoticeBox>
                  ) : (
                    displayedSmes.length === 0 && (
                      <NoticeBox info mt={0.5} mb={0}>
                        {smes_info.length === 0
                          ? 'No connected SMES units detected!'
                          : 'No SMES units match your filter.'}
                      </NoticeBox>
                    )
                  )}
                </Stack.Item>

                <Stack.Item>
                  <Table>
                    <Table.Row header>
                      <Table.Cell header>
                        Breaker Boxes ({filteredBreakers.length})
                      </Table.Cell>
                      <Table.Cell header textAlign="center" width="100px">
                        Active
                      </Table.Cell>
                      <Table.Cell header textAlign="right" width="90px">
                        Action
                      </Table.Cell>
                    </Table.Row>
                    {!breakersHidden &&
                      filteredBreakers.map((breaker, index) => {
                        const enabled = Boolean(breaker.enabled);
                        const locked = Boolean(breaker.update_locked);
                        return (
                          <Table.Row
                            key={`${breaker.RCON_tag}-${index}`}
                            className="candystripe"
                          >
                            <Table.Cell py={0.2}>
                              {sanitizeText(breaker.RCON_tag)}
                            </Table.Cell>
                            <Table.Cell
                              py={0.2}
                              textAlign="center"
                              color={enabled ? 'good' : 'bad'}
                              bold
                            >
                              {enabled ? 'ENABLED' : 'DISABLED'}
                            </Table.Cell>
                            <Table.Cell py={0.2} textAlign="right">
                              <Button
                                color="transparent"
                                style={flatCellButtonStyle}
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
                  {breakersHidden ? (
                    <NoticeBox info mt={0.5} mb={0}>
                      Breaker readings hidden.
                    </NoticeBox>
                  ) : (
                    filteredBreakers.length === 0 && (
                      <NoticeBox info mt={0.5} mb={0}>
                        {breaker_info.length === 0
                          ? 'No connected Breaker Boxes detected!'
                          : 'No breaker boxes match your filter.'}
                      </NoticeBox>
                    )
                  )}
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
