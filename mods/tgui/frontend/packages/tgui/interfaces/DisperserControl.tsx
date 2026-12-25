import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  NumberInput,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { HazardBox } from './common/AirlockInstruments';

type DisperserControlData = {
  unlinked?: BooleanLike;
  faillink?: BooleanLike;
  calibration?: number[];
  cal_count?: number;
  overmapdir?: number;
  t_x?: number;
  t_y?: number;
  t_z?: number;
  max_x?: number;
  max_y?: number;
  max_z?: number;
  coordinates?: BooleanLike;
  cal_accuracy?: number;
  strength?: number;
  range?: number;
  next_shot?: number;
  cooldown_fail_chance?: number;
  nopower?: BooleanLike;
  skill?: BooleanLike;
  charge_loaded?: BooleanLike;
  chargeload?: string;
};

const COMPASS_GRID: { dir: number; icon: string; label: string }[][] = [
  [
    { dir: 9, icon: 'arrow-up', label: 'NW' },
    { dir: 1, icon: 'arrow-up', label: 'N' },
    { dir: 5, icon: 'arrow-up', label: 'NE' },
  ],
  [
    { dir: 8, icon: 'arrow-left', label: 'W' },
    { dir: 0, icon: 'crosshairs', label: 'C' },
    { dir: 4, icon: 'arrow-right', label: 'E' },
  ],
  [
    { dir: 10, icon: 'arrow-down', label: 'SW' },
    { dir: 2, icon: 'arrow-down', label: 'S' },
    { dir: 6, icon: 'arrow-down', label: 'SE' },
  ],
];

const ACCURACY_RANGES: Record<string, [number, number]> = {
  bad: [0, 40],
  average: [40, 80],
  good: [80, 100],
};

export const DisperserControl = () => {
  const { act, data } = useBackend<DisperserControlData>();
  const {
    unlinked,
    faillink,
    calibration = [],
    overmapdir = 0,
    t_x = 0,
    t_y = 0,
    t_z = 0,
    max_x = 250,
    max_y = 250,
    max_z = 10,
    cal_accuracy = 0,
    strength = 1,
    range = 1,
    next_shot = 0,
    cooldown_fail_chance = 0,
    nopower,
    skill,
    charge_loaded,
    chargeload = 'No valid charge detected.',
  } = data;

  const isCooling = next_shot > 0;
  const canFire = !nopower && Boolean(charge_loaded);

  return (
    <Window
      width={460}
      height={faillink ? 120 : nopower ? 450 : 405}
      title="Obstruction Field Disperser"
    >
      <Window.Content>
        {unlinked || faillink ? (
          <NoticeBox danger>
            {unlinked
              ? 'Console is not synchronized with a vessel.'
              : 'ERROR: Machine is incomplete, out of range, or misaligned!'}
          </NoticeBox>
        ) : (
          <Stack vertical g={1}>
            <Stack.Item>
              <Stack g={1}>
                <Stack.Item width="190px">
                  <Section title="Overmap Vector" fill>
                    <Stack vertical g={0.4} align="center">
                      {COMPASS_GRID.map((row, rowIdx) => (
                        <Stack.Item key={rowIdx}>
                          <Stack g={0.4}>
                            {row.map((cell) => (
                              <Stack.Item key={cell.dir}>
                                <Button
                                  width={3.6}
                                  textAlign="center"
                                  selected={overmapdir === cell.dir}
                                  onClick={() =>
                                    act('choose', { dir: cell.dir })
                                  }
                                >
                                  {cell.label}
                                </Button>
                              </Stack.Item>
                            ))}
                          </Stack>
                        </Stack.Item>
                      ))}
                    </Stack>
                  </Section>
                </Stack.Item>

                <Stack.Item grow minWidth={0}>
                  <Section
                    title="Charge Status"
                    fill
                    buttons={
                      <Box bold color={isCooling ? 'average' : 'good'}>
                        {isCooling ? `${next_shot}s` : 'Ready'}
                      </Box>
                    }
                  >
                    {Boolean(nopower) && (
                      <NoticeBox danger mb={0.75}>
                        One or more disperser sections are unpowered.
                      </NoticeBox>
                    )}
                    <LabeledList>
                      <LabeledList.Item
                        label="Charge"
                        color={charge_loaded ? 'good' : 'bad'}
                      >
                        {chargeload}
                      </LabeledList.Item>
                      <LabeledList.Item
                        label="Cooldown"
                        color={isCooling ? 'average' : 'good'}
                      >
                        {isCooling
                          ? `${next_shot}s remaining (${cooldown_fail_chance}% fail risk)`
                          : 'Ready to fire'}
                      </LabeledList.Item>
                    </LabeledList>
                  </Section>
                </Stack.Item>
              </Stack>
            </Stack.Item>

            <Stack.Item>
              <Section
                title="Target Coordinates"
                buttons={
                  <Button icon="undo" onClick={() => act('reset')}>
                    Reset
                  </Button>
                }
              >
                <Stack g={1} align="center">
                  <Stack.Item grow>
                    <LabeledList>
                      <LabeledList.Item label="X">
                        <NumberInput
                          value={t_x}
                          minValue={0}
                          maxValue={max_x}
                          step={1}
                          width="70px"
                          onChange={(val) => act('set_coords', { x: val })}
                        />
                      </LabeledList.Item>
                    </LabeledList>
                  </Stack.Item>
                  <Stack.Item grow>
                    <LabeledList>
                      <LabeledList.Item label="Y">
                        <NumberInput
                          value={t_y}
                          minValue={0}
                          maxValue={max_y}
                          step={1}
                          width="70px"
                          onChange={(val) => act('set_coords', { y: val })}
                        />
                      </LabeledList.Item>
                    </LabeledList>
                  </Stack.Item>
                  <Stack.Item grow>
                    <LabeledList>
                      <LabeledList.Item label="Z">
                        <NumberInput
                          value={t_z}
                          minValue={0}
                          maxValue={max_z}
                          step={1}
                          width="60px"
                          onChange={(val) => act('set_coords', { z: val })}
                        />
                      </LabeledList.Item>
                    </LabeledList>
                  </Stack.Item>
                </Stack>
              </Section>
            </Stack.Item>

            <Stack.Item>
              <Stack g={1}>
                <Stack.Item grow basis={0}>
                  <Section
                    title="Calibration"
                    fill
                    buttons={
                      <Button
                        icon="magic"
                        disabled={!skill}
                        onClick={() => act('skill_calibration')}
                      >
                        Pre-Cal
                      </Button>
                    }
                  >
                    <ProgressBar
                      value={cal_accuracy}
                      minValue={0}
                      maxValue={100}
                      ranges={ACCURACY_RANGES}
                      mb={0.75}
                    >
                      Accuracy: {cal_accuracy}%
                    </ProgressBar>
                    <Stack g={0.5} justify="space-between">
                      {calibration.map((digit, idx) => (
                        <Stack.Item key={idx} grow>
                          <Box fontSize="10px" color="label" textAlign="center">
                            #{idx + 1}
                          </Box>
                          <NumberInput
                            fluid
                            value={digit}
                            minValue={0}
                            maxValue={9}
                            step={1}
                            onChange={(val) =>
                              act('calibration', { index: idx + 1, value: val })
                            }
                          />
                        </Stack.Item>
                      ))}
                    </Stack>
                  </Section>
                </Stack.Item>

                <Stack.Item width="165px">
                  <Section title="Output Setup" fill>
                    <LabeledList>
                      <LabeledList.Item label="Strength">
                        <NumberInput
                          value={strength}
                          minValue={1}
                          maxValue={5}
                          step={1}
                          width="60px"
                          onChange={(val) => act('strength', { value: val })}
                        />
                      </LabeledList.Item>
                      <LabeledList.Item label="Radius">
                        <NumberInput
                          value={range}
                          minValue={1}
                          maxValue={5}
                          step={1}
                          width="60px"
                          onChange={(val) => act('range', { value: val })}
                        />
                      </LabeledList.Item>
                    </LabeledList>
                  </Section>
                </Stack.Item>
              </Stack>
            </Stack.Item>

            <Stack.Item>
              <HazardBox>
                <Stack align="center" justify="space-between">
                  <Stack.Item>
                    <Box color="white" bold>
                      Launch Disperser Beam
                    </Box>
                    <Box
                      color={isCooling ? 'average' : 'white'}
                      fontSize="11px"
                    >
                      {isCooling
                        ? `Cooldown active — ${cooldown_fail_chance}% breach risk!`
                        : canFire
                          ? 'Verify target vector before firing.'
                          : 'Requires power and loaded charge.'}
                    </Box>
                  </Stack.Item>
                  <Stack.Item>
                    <Button.Confirm
                      icon="radiation"
                      color="bad"
                      confirmContent={isCooling ? 'Risk breach?' : 'Fire beam?'}
                      disabled={!canFire}
                      onClick={() => act('fire')}
                    >
                      Fire
                    </Button.Confirm>
                  </Stack.Item>
                </Stack>
              </HazardBox>
            </Stack.Item>
          </Stack>
        )}
      </Window.Content>
    </Window>
  );
};
