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
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type HoldingTank = {
  name: string;
  pressure: number;
};

type PortableScrubberData = {
  on: boolean;
  powered: boolean;
  connected: boolean;
  pressure: number;
  rate: number;
  min_rate: number;
  max_rate: number;
  power_draw: number;
  has_cell: boolean;
  cell_percent: number;
  holding: HoldingTank | null;
};

export const PortableScrubber = () => {
  const { act, data } = useBackend<PortableScrubberData>();
  const {
    on,
    powered,
    connected,
    pressure,
    rate,
    min_rate,
    max_rate,
    power_draw,
    has_cell,
    cell_percent,
    holding,
  } = data;

  return (
    <Window width={430} height={370}>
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
                <LabeledList.Item label="Power Draw">
                  {power_draw} W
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
            <Section title="Scrubbing Rate">
              <LabeledList>
                <LabeledList.Item label="Target Flow">
                  <Stack align="center">
                    <Stack.Item>
                      <Button
                        icon="fast-backward"
                        tooltip={`Minimum (${min_rate} L/s)`}
                        disabled={rate <= min_rate}
                        onClick={() => act('rate', { rate: 'min' })}
                      />
                      <Button
                        icon="undo"
                        tooltip="Reset to default"
                        onClick={() => act('rate', { rate: 'reset' })}
                      />
                    </Stack.Item>
                    <Stack.Item grow mx={0.5}>
                      <Slider
                        animated
                        value={rate}
                        minValue={min_rate}
                        maxValue={Math.max(max_rate, min_rate + 1)}
                        unit="L/s"
                        step={5}
                        onChange={(e, value) => act('rate', { rate: value })}
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="fast-forward"
                        tooltip={`Maximum (${max_rate} L/s)`}
                        disabled={rate >= max_rate}
                        onClick={() => act('rate', { rate: 'max' })}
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
