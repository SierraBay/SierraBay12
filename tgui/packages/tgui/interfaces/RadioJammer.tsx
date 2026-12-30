import {
  Box,
  Button,
  LabeledList,
  NumberInput,
  ProgressBar,
  Section,
  Slider,
  Stack,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type Data = {
  active: BooleanLike;
  has_cell: BooleanLike;
  current_charge: number;
  max_charge: number;
  range: number;
  max_range: number;
  frequency: string;
  raw_frequency: number;
  min_freq: number;
  max_freq: number;
  code: number;
  total_cost: number;
};

export const RadioJammer = () => {
  const { act, data } = useBackend<Data>();
  const {
    active,
    has_cell,
    current_charge = 0,
    max_charge = 0,
    range = 0,
    max_range = 10,
    frequency,
    raw_frequency = 1413,
    min_freq = 1201,
    max_freq = 1599,
    code = 1,
    total_cost = 0,
  } = data;

  const isActive = Boolean(active);
  const safeMaxRange = Math.max(1, max_range);
  const chargePercent = max_charge > 0 ? current_charge / max_charge : 0;
  const chargeColor =
    chargePercent <= 0.25 ? 'bad' : chargePercent <= 0.5 ? 'average' : 'good';

  return (
    <Window width={340} height={360}>
      <Window.Content>
        <Stack vertical fill>
          <Stack.Item>
            <Section
              title="Status"
              buttons={
                <Box color={isActive ? 'good' : 'label'} bold>
                  {isActive ? 'Active' : 'Inactive'}
                </Box>
              }
            >
              <Stack>
                <Stack.Item grow>
                  <Button
                    fluid
                    icon="power-off"
                    textAlign="center"
                    selected={isActive}
                    disabled={!has_cell || current_charge <= 0}
                    onClick={() => act('enable_jammer')}
                  >
                    Enable
                  </Button>
                </Stack.Item>
                <Stack.Item grow>
                  <Button
                    fluid
                    icon="ban"
                    textAlign="center"
                    selected={!isActive}
                    onClick={() => act('disable_jammer')}
                  >
                    Disable
                  </Button>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section
              title="Range"
              buttons={<Box color="average">{range} m</Box>}
            >
              <Stack align="center">
                <Stack.Item>
                  <Button
                    icon="minus"
                    disabled={range <= 0}
                    onClick={() => act('decrease_range')}
                  />
                </Stack.Item>
                <Stack.Item grow>
                  <Slider
                    minValue={0}
                    maxValue={safeMaxRange}
                    step={1}
                    value={Math.min(Math.max(range, 0), safeMaxRange)}
                    format={(value) => `${value} m`}
                    onChange={(_, value) => act('set_range', { range: value })}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="plus"
                    disabled={range >= safeMaxRange}
                    onClick={() => act('increase_range')}
                  />
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title="Remote Activation">
              <LabeledList>
                <LabeledList.Item label="Frequency">
                  <Stack align="center">
                    <Stack.Item>
                      <Button
                        icon="broadcast-tower"
                        onClick={() => act('set_frequency')}
                      >
                        {frequency}
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <NumberInput
                        width="72px"
                        value={raw_frequency}
                        minValue={min_freq}
                        maxValue={max_freq}
                        step={2}
                        format={(val) => (val / 10).toFixed(1)}
                        onChange={(value) =>
                          act('set_frequency', { frequency: value })
                        }
                      />
                    </Stack.Item>
                  </Stack>
                </LabeledList.Item>
                <LabeledList.Item label="Code">
                  <Stack align="center">
                    <Stack.Item>
                      <Button icon="key" onClick={() => act('set_code')}>
                        {code}
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <NumberInput
                        width="64px"
                        value={code}
                        minValue={1}
                        maxValue={100}
                        step={1}
                        onChange={(value) => act('set_code', { code: value })}
                      />
                    </Stack.Item>
                  </Stack>
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item grow>
            <Section title="Power">
              <LabeledList>
                <LabeledList.Item label="Charge">
                  {has_cell ? (
                    <ProgressBar
                      value={current_charge}
                      minValue={0}
                      maxValue={Math.max(1, max_charge)}
                      color={chargeColor}
                    >
                      {current_charge}/{max_charge} W
                    </ProgressBar>
                  ) : (
                    <Box color="bad">No power cell installed</Box>
                  )}
                </LabeledList.Item>
                <LabeledList.Item label="Consumption">
                  <Box color="average">~{total_cost} W</Box>
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
