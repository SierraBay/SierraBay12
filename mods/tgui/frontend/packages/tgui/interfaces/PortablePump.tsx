import { useBackend } from '../backend';
import {
  AnimatedNumber,
  Box,
  Button,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
  Slider,
  Stack,
} from '../components';
import { Window } from '../layouts';

type HoldingTank = {
  name: string;
  pressure: number;
};

type PortablePumpData = {
  on: boolean;
  powered: boolean;
  direction: boolean;
  connected: boolean;
  pressure: number;
  target_pressure: number;
  min_pressure: number;
  max_pressure: number;
  power_draw: number;
  flow_rate: number;
  has_cell: boolean;
  cell_percent: number;
  holding: HoldingTank | null;
};

export const PortablePump = (props, context) => {
  const { act, data } = useBackend<PortablePumpData>(context);
  const {
    on,
    powered,
    direction,
    connected,
    pressure,
    target_pressure,
    min_pressure,
    max_pressure,
    power_draw,
    flow_rate,
    has_cell,
    cell_percent,
    holding,
  } = data;

  return (
    <Window width={430} height={400}>
      <Window.Content>
        <Stack fill vertical>
          <Stack.Item>
            <Section
              title="Status"
              buttons={
                <Button
                  icon="power-off"
                  content={on ? 'On' : 'Off'}
                  selected={Boolean(on)}
                  color={on ? (powered ? 'good' : 'average') : undefined}
                  onClick={() => act('power')}
                />
              }
            >
              <LabeledList>
                <LabeledList.Item label="Tank Pressure">
                  <AnimatedNumber
                    value={pressure}
                    format={(val) => `${Math.round(val)} kPa`}
                  />
                </LabeledList.Item>
                <LabeledList.Item label="Port Status">
                  <Box bold color={connected ? 'good' : 'average'}>
                    {connected ? 'Connected' : 'Disconnected'}
                  </Box>
                </LabeledList.Item>
                <LabeledList.Item label="Load">
                  {power_draw} W
                  {flow_rate > 0 ? (
                    <Box inline color="label" ml={1}>
                      ({flow_rate} L/s)
                    </Box>
                  ) : null}
                </LabeledList.Item>
                <LabeledList.Item label="Cell Charge">
                  {has_cell ? (
                    <ProgressBar
                      value={cell_percent / 100}
                      ranges={{
                        good: [0.5, Infinity],
                        average: [0.25, 0.5],
                        bad: [-Infinity, 0.25],
                      }}
                    >
                      {cell_percent}%
                    </ProgressBar>
                  ) : (
                    <Box bold color="bad">
                      Removed
                    </Box>
                  )}
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title="Pressure Regulator">
              <LabeledList>
                <LabeledList.Item label="Pump Direction">
                  <Stack align="center">
                    <Stack.Item>
                      <Button
                        icon="arrow-down"
                        content="In"
                        tooltip="Siphon gas into internal tank"
                        selected={!direction}
                        onClick={() => Boolean(direction) && act('direction')}
                      />
                      <Button
                        icon="arrow-up"
                        content="Out"
                        tooltip="Release gas from internal tank"
                        selected={Boolean(direction)}
                        onClick={() => !direction && act('direction')}
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <Box inline color="label" ml={1}>
                        {direction ? 'Releasing' : 'Siphoning'}
                      </Box>
                    </Stack.Item>
                  </Stack>
                </LabeledList.Item>
                <LabeledList.Item label="Target Pressure">
                  <Stack align="center">
                    <Stack.Item>
                      <Button
                        icon="fast-backward"
                        tooltip="Minimum (0 kPa)"
                        disabled={target_pressure <= min_pressure}
                        onClick={() => act('pressure', { pressure: 'min' })}
                      />
                      <Button
                        icon="undo"
                        tooltip="Standard (101 kPa)"
                        onClick={() => act('pressure', { pressure: 'reset' })}
                      />
                    </Stack.Item>
                    <Stack.Item grow mx={0.5}>
                      <Slider
                        animated
                        value={target_pressure}
                        minValue={min_pressure}
                        maxValue={max_pressure}
                        unit="kPa"
                        step={1}
                        suppressFlicker={250}
                        onChange={(e, value) =>
                          act('pressure', { pressure: value })
                        }
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="fast-forward"
                        tooltip="Maximum"
                        disabled={target_pressure >= max_pressure}
                        onClick={() => act('pressure', { pressure: 'max' })}
                      />
                    </Stack.Item>
                  </Stack>
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item grow>
            <Section
              fill
              title="Holding Tank"
              buttons={
                <Button
                  icon="eject"
                  content="Eject"
                  disabled={!holding}
                  onClick={() => act('eject')}
                />
              }
            >
              {holding ? (
                <LabeledList>
                  <LabeledList.Item label="Tank Label">
                    {holding.name}
                  </LabeledList.Item>
                  <LabeledList.Item label="Tank Pressure">
                    <AnimatedNumber
                      value={holding.pressure}
                      format={(val) => `${Math.round(val)} kPa`}
                    />
                  </LabeledList.Item>
                </LabeledList>
              ) : (
                <NoticeBox>No holding tank inserted.</NoticeBox>
              )}
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
