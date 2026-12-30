import { useState } from 'react';
import {
  Box,
  Button,
  Dropdown,
  LabeledList,
  NoticeBox,
  NumberInput,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import { toFixed } from 'tgui-core/math';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type GasCatalogEntry = {
  id: string;
  name: string;
  symbol: string;
};

type GasEntry = {
  id: string;
  name: string;
  symbol: string;
  moles: number;
};

type Data = {
  title: string;
  mode: 'AREA' | 'SINGLE';
  simulated: BooleanLike;
  is_container: BooleanLike;
  total_moles: number;
  temperature: number;
  pressure: number;
  volume_total: number;
  gases: GasEntry[];
  valid_gases: GasCatalogEntry[];
  is_exoplanet: BooleanLike;
};

export const AtmosphereEditor = () => {
  const { act, data } = useBackend<Data>();
  const {
    title = 'No target',
    mode = 'AREA',
    simulated,
    is_container,
    total_moles = 0,
    temperature = 0,
    pressure = 0,
    volume_total = 0,
    is_exoplanet,
  } = data;

  const gases = Array.isArray(data.gases) ? data.gases : [];
  const validGases = Array.isArray(data.valid_gases) ? data.valid_gases : [];

  const [selectedGas, setSelectedGas] = useState<string>('');
  const [addMoles, setAddMoles] = useState<number>(10);
  const [deltaMoles, setDeltaMoles] = useState<number>(10);

  const activeGasId =
    validGases.find((g) => g.id === selectedGas)?.id ||
    validGases[0]?.id ||
    '';

  const isSimmed = Boolean(simulated);

  return (
    <Window width={460} height={600}>
      <Window.Content>
        <Stack vertical fill>
          <Stack.Item>
            <Section
              title="Target"
              buttons={
                <Stack g={0.5}>
                  <Stack.Item>
                    <Button
                      selected={mode === 'AREA'}
                      onClick={() => act('change_mode', { mode: 'AREA' })}
                    >
                      Area
                    </Button>
                  </Stack.Item>
                  <Stack.Item>
                    <Button
                      selected={mode === 'SINGLE'}
                      onClick={() => act('change_mode', { mode: 'SINGLE' })}
                    >
                      Single
                    </Button>
                  </Stack.Item>
                </Stack>
              }
            >
              <Stack vertical g={0.5}>
                <Stack.Item style={{ overflowWrap: 'anywhere' }} bold>
                  {title}
                </Stack.Item>
                <Stack.Item>
                  <Stack g={1} align="center">
                    <Stack.Item>
                      <Box color={isSimmed ? 'good' : 'average'} bold>
                        {isSimmed ? 'Simulated' : 'Unsimulated'}
                      </Box>
                    </Stack.Item>
                    {Boolean(is_container) && (
                      <Stack.Item>
                        <Box color="label">Container</Box>
                      </Stack.Item>
                    )}
                    {Boolean(is_exoplanet) && (
                      <Stack.Item>
                        <Box color="teal">Exoplanet Sync</Box>
                      </Stack.Item>
                    )}
                  </Stack>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          {!isSimmed && (
            <Stack.Item>
              <NoticeBox>
                Unsimulated tile(s): changes update initial gas values and zone
                connections.
              </NoticeBox>
            </Stack.Item>
          )}

          <Stack.Item>
            <Section title="Parameters">
              <LabeledList>
                <LabeledList.Item label="Pressure">
                  <Stack align="center" g={0.5}>
                    <Stack.Item>
                      <NumberInput
                        value={Number(toFixed(pressure, 2))}
                        minValue={0}
                        maxValue={1000000}
                        step={1}
                        stepPixelSize={2}
                        unit="kPa"
                        width="110px"
                        onChange={(value) =>
                          act('set_pressure', { pressure: value })
                        }
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        disabled={total_moles <= 0 || temperature <= 0}
                        onClick={() => act('set_pressure', { pressure: 0 })}
                      >
                        Vacuum
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        disabled={total_moles <= 0 || temperature <= 0}
                        onClick={() =>
                          act('set_pressure', { pressure: 101.325 })
                        }
                      >
                        101.3 kPa
                      </Button>
                    </Stack.Item>
                  </Stack>
                </LabeledList.Item>

                <LabeledList.Item label="Temperature">
                  <Stack align="center" g={0.5}>
                    <Stack.Item>
                      <NumberInput
                        value={Number(toFixed(temperature, 2))}
                        minValue={0}
                        maxValue={1000000}
                        step={1}
                        stepPixelSize={2}
                        unit="K"
                        width="110px"
                        onChange={(value) =>
                          act('temperature', { temperature: value })
                        }
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        onClick={() => act('temperature', { temperature: 293.15 })}
                      >
                        293 K
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        onClick={() => act('temperature', { temperature: 73.15 })}
                      >
                        73 K
                      </Button>
                    </Stack.Item>
                  </Stack>
                </LabeledList.Item>

                <LabeledList.Item label="Total Moles">
                  <Stack align="center" g={0.5}>
                    <Stack.Item minWidth="75px">
                      <Box bold>{toFixed(total_moles, 2)} mol</Box>
                    </Stack.Item>
                    <Stack.Item>
                      <NumberInput
                        value={deltaMoles}
                        minValue={0.01}
                        maxValue={1000000}
                        step={1}
                        width="80px"
                        onChange={(value) => setDeltaMoles(value)}
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="plus"
                        disabled={gases.length === 0 || deltaMoles <= 0}
                        onClick={() =>
                          act('moles_total', { moles: deltaMoles })
                        }
                      >
                        Add
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="minus"
                        disabled={gases.length === 0 || deltaMoles <= 0}
                        onClick={() =>
                          act('moles_total', { moles: -deltaMoles })
                        }
                      >
                        Sub
                      </Button>
                    </Stack.Item>
                  </Stack>
                </LabeledList.Item>

                <LabeledList.Item label="Volume">
                  {toFixed(volume_total, 2)} L
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item grow minHeight={0}>
            <Section fill scrollable title="Gases">
              {gases.length === 0 ? (
                <Box color="label">No gases present (vacuum).</Box>
              ) : (
                <Table>
                  {gases.map((gas) => (
                    <Table.Row key={gas.id} className="candystripe">
                      <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                        {gas.name}{' '}
                        <Box as="span" color="label">
                          ({gas.id})
                        </Box>
                      </Table.Cell>
                      <Table.Cell collapsing textAlign="right">
                        <NumberInput
                          value={Number(toFixed(gas.moles, 3))}
                          minValue={0}
                          maxValue={1000000}
                          step={1}
                          stepPixelSize={2}
                          unit="mol"
                          width="105px"
                          onChange={(value) =>
                            act('modify_gas', { gas: gas.id, moles: value })
                          }
                        />
                      </Table.Cell>
                      <Table.Cell collapsing>
                        <Button
                          icon="trash"
                          color="bad"
                          tooltip={`Remove ${gas.name}`}
                          onClick={() => act('remove_gas', { gas: gas.id })}
                        />
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table>
              )}
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title="Add Gas">
              <Stack align="center" g={0.5}>
                <Stack.Item grow minWidth={0}>
                  <Dropdown
                    width="100%"
                    selected={activeGasId}
                    options={validGases.map((g) => ({
                      value: g.id,
                      displayText: `${g.name} (${g.id})`,
                    }))}
                    onSelected={(val) => setSelectedGas(val)}
                  />
                </Stack.Item>
                <Stack.Item>
                  <NumberInput
                    value={addMoles}
                    minValue={0.01}
                    maxValue={1000000}
                    step={1}
                    unit="mol"
                    width="90px"
                    onChange={(value) => setAddMoles(value)}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="plus"
                    color="good"
                    disabled={!activeGasId || addMoles <= 0}
                    onClick={() =>
                      act('add_gas', { gas: activeGasId, moles: addMoles })
                    }
                  >
                    Add
                  </Button>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title="Predefined Atmospheres">
              <Stack wrap g={0.5}>
                <Stack.Item>
                  <Button
                    icon="wind"
                    onClick={() =>
                      act('set_predefined_atmos', {
                        preset: 'o2n2_standard',
                      })
                    }
                  >
                    O2/N2 STANDARD
                  </Button>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
