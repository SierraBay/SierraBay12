import {
  Box,
  Button,
  Knob,
  LabeledControls,
  LabeledList,
  NumberInput,
  ProgressBar,
  RoundGauge,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type ThermalRegulatorData = {
  active: boolean;
  operable: boolean;
  heating: boolean;
  current_temp: number;
  target_temp: number;
  min_temp: number;
  max_temp: number;
  step: number;
  has_container: boolean;
  container_name: string | null;
  container_temp: number | null;
  container_volume: number | null;
  container_capacity: number | null;
};

export function ThermalRegulator() {
  const { act, data } = useBackend<ThermalRegulatorData>();
  const {
    active,
    operable,
    heating,
    current_temp,
    target_temp,
    min_temp,
    max_temp,
    step = 10,
    has_container,
    container_name,
    container_temp,
    container_volume,
    container_capacity,
  } = data;

  const isHeatingTarget = active && heating && current_temp < target_temp;
  const isCoolingTarget = active && !heating && current_temp > target_temp;
  const statusText = !operable
    ? 'Offline'
    : !active
      ? 'Standby'
      : isHeatingTarget
        ? 'Heating'
        : isCoolingTarget
          ? 'Cooling'
          : 'Holding';
  const statusColor = !operable
    ? 'bad'
    : !active
      ? 'label'
      : isHeatingTarget
        ? 'orange'
        : isCoolingTarget
          ? 'blue'
          : 'good';

  return (
    <Window theme="medical" width={420} height={310}>
      <Window.Content>
        <Stack fill vertical>
          <Stack.Item>
            <Section
              title="Thermal Regulator"
              buttons={
                <Button
                  icon="power-off"
                  selected={active}
                  color={active ? undefined : 'bad'}
                  disabled={!operable}
                  tooltip={!operable ? 'Unit is inoperable' : undefined}
                  onClick={() => act('toggle_power')}
                >
                  {active ? 'On' : 'Off'}
                </Button>
              }
            >
              <LabeledControls>
                <LabeledControls.Item minWidth="94px" label="Plate Temp">
                  <RoundGauge
                    size={1.75}
                    value={current_temp}
                    minValue={min_temp}
                    maxValue={max_temp}
                    alertAfter={100}
                    ranges={{
                      good: [min_temp, 40],
                      average: [40, 100],
                      bad: [100, max_temp],
                    }}
                    format={(value) => `${Math.round(value)} °C`}
                  />
                  <Box mt={0.25} fontSize={0.85} bold color={statusColor}>
                    {statusText}
                  </Box>
                </LabeledControls.Item>

                <LabeledControls.Item minWidth="104px" label="Target Temp">
                  <Knob
                    size={1.3}
                    value={target_temp}
                    unit="°C"
                    minValue={min_temp}
                    maxValue={max_temp}
                    step={step || 1}
                    stepPixelSize={2}
                    color={heating ? 'orange' : 'blue'}
                    onChange={(_, value) =>
                      act('set_temperature', { temperature: value })
                    }
                  />
                  <Box mt={0.25}>
                    <NumberInput
                      width="72px"
                      value={target_temp}
                      minValue={min_temp}
                      maxValue={max_temp}
                      step={step || 1}
                      unit="°C"
                      onChange={(value) =>
                        act('set_temperature', { temperature: value })
                      }
                    />
                  </Box>
                </LabeledControls.Item>

                <LabeledControls.Item minWidth="86px" label="Mode">
                  <Button
                    width="74px"
                    textAlign="center"
                    icon={heating ? 'fire' : 'snowflake'}
                    color={heating ? 'orange' : 'blue'}
                    onClick={() => act('switch_mode')}
                  >
                    {heating ? 'Heat' : 'Chill'}
                  </Button>
                  <Box mt={0.5} fontSize={0.8} color="label">
                    {min_temp}–{max_temp} °C
                  </Box>
                  <Box fontSize={0.8} color="label">
                    Step: {step} °C
                  </Box>
                </LabeledControls.Item>
              </LabeledControls>
            </Section>
          </Stack.Item>

          <Stack.Item grow minHeight={0}>
            <Section
              fill
              title="Container"
              buttons={
                <Button
                  icon="eject"
                  disabled={!has_container}
                  onClick={() => act('remove_container')}
                >
                  Eject
                </Button>
              }
            >
              {has_container ? (
                <LabeledList>
                  <LabeledList.Item label="Loaded">
                    <Box inline style={{ overflowWrap: 'anywhere' }}>
                      {container_name}
                    </Box>
                  </LabeledList.Item>
                  <LabeledList.Item label="Temp">
                    <Box bold style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {container_temp} °C
                    </Box>
                  </LabeledList.Item>
                  {typeof container_capacity === 'number' &&
                    container_capacity > 0 && (
                      <LabeledList.Item label="Volume">
                        <ProgressBar
                          value={container_volume ?? 0}
                          maxValue={container_capacity}
                          color="blue"
                        >
                          {+(container_volume ?? 0).toFixed(2)} /{' '}
                          {container_capacity} u
                        </ProgressBar>
                      </LabeledList.Item>
                    )}
                </LabeledList>
              ) : (
                <Box color="label">
                  No container loaded. Place a beaker or glass on the plate.
                </Box>
              )}
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
}
