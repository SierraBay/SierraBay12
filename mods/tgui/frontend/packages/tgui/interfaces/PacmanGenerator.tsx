import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';
import { formatPower } from 'tgui-core/format';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type PacmanGeneratorData = {
  active: BooleanLike;
  is_ai: BooleanLike;
  has_fuel: BooleanLike;
  broken: BooleanLike;
  output_set: number;
  output_max: number;
  output_safe: number;
  output_watts: number;
  temperature_current: number;
  temperature_max: number;
  temperature_overheat: number;
  fuel_stored: number;
  fuel_capacity: number;
  fuel_usage: number;
  fuel_type: string;
  uses_coolant: BooleanLike;
  coolant_stored: number;
  coolant_capacity: number;
};

export const PacmanGenerator = () => {
  const { act, data } = useBackend<PacmanGeneratorData>();
  const {
    active,
    is_ai,
    has_fuel,
    broken,
    output_set = 1,
    output_max = 1,
    output_safe = 1,
    output_watts = 0,
    temperature_current = 0,
    temperature_max = 100,
    temperature_overheat = 0,
    fuel_stored = 0,
    fuel_capacity = 1,
    fuel_usage = 0,
    fuel_type = 'Fuel',
    uses_coolant,
    coolant_stored = 0,
    coolant_capacity = 1,
  } = data;

  const tempMaxBar = Math.max(1, temperature_max * 1.5);
  const fuelColor =
    fuel_stored >= 5000 ? 'good' : fuel_stored >= 1000 ? 'average' : 'bad';

  return (
    <Window width={460} height={uses_coolant ? 480 : 410}>
      <Window.Content>
        <Stack vertical fill g={1}>
          <Stack.Item>
            <Section
              title="Status"
              buttons={
                <Button
                  icon={active ? 'power-off' : 'play'}
                  color={active ? 'bad' : 'good'}
                  disabled={!active && (!has_fuel || Boolean(broken))}
                  onClick={() => act(active ? 'disable' : 'enable')}
                >
                  {active ? 'Stop' : 'Start'}
                </Button>
              }
            >
              <LabeledList>
                <LabeledList.Item label="Generator">
                  <Box color={active ? 'good' : 'average'} bold>
                    {active ? 'Online' : 'Offline'}
                  </Box>
                </LabeledList.Item>
                <LabeledList.Item label="Power Setting">
                  <Stack align="center" g={0.5}>
                    <Stack.Item>
                      <Button
                        icon="minus"
                        disabled={output_set <= 1}
                        onClick={() => act('lower_power')}
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <Box
                        bold
                        color={output_set > output_safe ? 'bad' : 'good'}
                        minWidth="140px"
                        textAlign="center"
                      >
                        {output_set} / {output_max} ({formatPower(output_watts)})
                      </Box>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="plus"
                        disabled={output_set >= output_max}
                        onClick={() => act('higher_power')}
                      />
                    </Stack.Item>
                  </Stack>
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section
              title="Fuel"
              buttons={
                !is_ai && (
                  <Button
                    icon="eject"
                    disabled={Boolean(active) || fuel_stored <= 0}
                    onClick={() => act('eject')}
                  >
                    Eject Fuel
                  </Button>
                )
              }
            >
              <LabeledList>
                <LabeledList.Item label="Fuel Type">{fuel_type}</LabeledList.Item>
                <LabeledList.Item label="Level">
                  <ProgressBar
                    value={Math.max(0, fuel_stored)}
                    minValue={0}
                    maxValue={Math.max(1, fuel_capacity)}
                    color={fuelColor}
                  >
                    {fuel_stored} / {fuel_capacity} cm³
                  </ProgressBar>
                </LabeledList.Item>
                <LabeledList.Item label="Burn Rate">
                  {fuel_usage} cm³/s
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          {Boolean(uses_coolant) && (
            <Stack.Item>
              <Section title="Coolant">
                <LabeledList>
                  <LabeledList.Item label="Coolant Level">
                    <ProgressBar
                      value={Math.max(0, coolant_stored)}
                      minValue={0}
                      maxValue={Math.max(1, coolant_capacity)}
                      ranges={{
                        good: [coolant_capacity * 0.4, Infinity],
                        average: [
                          coolant_capacity * 0.1,
                          coolant_capacity * 0.4,
                        ],
                        bad: [-Infinity, coolant_capacity * 0.1],
                      }}
                    >
                      {coolant_stored} / {coolant_capacity} u
                    </ProgressBar>
                  </LabeledList.Item>
                </LabeledList>
              </Section>
            </Stack.Item>
          )}

          <Stack.Item grow basis={0} minHeight={0}>
            <Section fill title="Thermal Status">
              <LabeledList>
                <LabeledList.Item label="Temperature">
                  <ProgressBar
                    value={Math.max(0, temperature_current)}
                    minValue={0}
                    maxValue={tempMaxBar}
                    ranges={{
                      good: [-Infinity, temperature_max * 0.8],
                      average: [temperature_max * 0.8, temperature_max],
                      bad: [temperature_max, Infinity],
                    }}
                  >
                    {temperature_current} °C
                  </ProgressBar>
                </LabeledList.Item>
                <LabeledList.Item label="Condition">
                  {temperature_overheat > 90 ? (
                    <NoticeBox danger mb={0}>
                      CRITICAL OVERHEAT — Deactivate generator immediately!
                    </NoticeBox>
                  ) : temperature_overheat > 50 ? (
                    <Box color="average" bold>
                      WARNING: Overheating!
                    </Box>
                  ) : temperature_overheat > 10 ? (
                    <Box color="average">Temperature High</Box>
                  ) : (
                    <Box color="good" bold>
                      Optimal
                    </Box>
                  )}
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
