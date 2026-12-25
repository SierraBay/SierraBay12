import {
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

type SmesData = {
  nameTag: string | null;
  capacity: number;
  capacityPercent: number;
  charge: number;
  inputAttempt: boolean;
  inputting: number;
  inputLevel: number;
  inputLevelMax: number;
  inputAvailable: number;
  outputAttempt: boolean;
  outputting: number;
  outputLevel: number;
  outputLevelMax: number;
  outputUsed: number;
  failTime: number;
  inputCut: boolean;
  outputCut: boolean;
};

export const Smes = () => {
  const { act, data } = useBackend<SmesData>();
  const {
    capacity,
    capacityPercent,
    charge,
    inputAttempt,
    inputting,
    inputLevel,
    inputLevelMax,
    inputAvailable,
    outputAttempt,
    outputting,
    outputLevel,
    outputLevelMax,
    outputUsed,
    failTime,
    inputCut,
    outputCut,
  } = data;

  const inputState = inputCut
    ? 'bad'
    : capacityPercent >= 100
      ? 'good'
      : inputting
        ? 'average'
        : 'bad';
  const outputState = outputCut
    ? 'bad'
    : outputting === 2
      ? 'good'
      : charge > 0
        ? 'average'
        : 'bad';

  return (
    <Window width={385} height={355}>
      <Window.Content>
        {failTime > 0 ? (
          <Section title="SYSTEM FAILURE">
            <NoticeBox danger>
              I/O regulators malfunction detected. Automatic reboot in{' '}
              {failTime} seconds.
            </NoticeBox>
            <Button
              icon="sync"
              color="good"
              content="Reboot Now"
              onClick={() => act('reboot')}
            />
          </Section>
        ) : (
          <>
            <Section title="Stored Energy">
              <ProgressBar
                value={capacityPercent * 0.01}
                ranges={{
                  good: [0.5, Infinity],
                  average: [0.15, 0.5],
                  bad: [-Infinity, 0.15],
                }}
              >
                {capacityPercent}% ({charge} / {capacity} kWh)
              </ProgressBar>
            </Section>

            <Section
              title="Input"
              buttons={
                <Button
                  icon={inputAttempt ? 'sync-alt' : 'times'}
                  selected={Boolean(inputAttempt)}
                  onClick={() => act('tryinput')}
                >
                  {inputAttempt ? 'Auto' : 'Off'}
                </Button>
              }
            >
              <LabeledList>
                <LabeledList.Item label="Charge Mode">
                  <Box color={inputState}>
                    {inputCut
                      ? 'Wire Fault'
                      : capacityPercent >= 100
                        ? 'Fully Charged'
                        : inputting
                          ? 'Charging'
                          : 'Not Charging'}
                  </Box>
                </LabeledList.Item>
                <LabeledList.Item label="Target Input">
                  <Stack fill align="center">
                    <Stack.Item>
                      <Button
                        icon="fast-backward"
                        tooltip="Set to 0 kW"
                        disabled={inputLevel <= 0}
                        onClick={() => act('input', { target: 'min' })}
                      />
                      <Button
                        icon="backward"
                        tooltip="-10 kW"
                        disabled={inputLevel <= 0}
                        onClick={() =>
                          act('input', { target: Math.max(0, inputLevel - 10) })
                        }
                      />
                    </Stack.Item>
                    <Stack.Item grow mx={0.75}>
                      <Slider
                        disabled={inputLevelMax <= 0}
                        value={inputLevel}
                        fillValue={inputAvailable}
                        minValue={0}
                        maxValue={Math.max(inputLevelMax, 1)}
                        step={5}
                        unit="kW"
                        onChange={(e, value) => act('input', { target: value })}
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="forward"
                        tooltip="+10 kW"
                        disabled={inputLevel >= inputLevelMax}
                        onClick={() =>
                          act('input', {
                            target: Math.min(inputLevelMax, inputLevel + 10),
                          })
                        }
                      />
                      <Button
                        icon="fast-forward"
                        tooltip={`Set to max (${inputLevelMax} kW)`}
                        disabled={inputLevel >= inputLevelMax}
                        onClick={() => act('input', { target: 'max' })}
                      />
                    </Stack.Item>
                  </Stack>
                </LabeledList.Item>
                <LabeledList.Item label="Available">
                  <Box inline style={{ fontVariantNumeric: 'tabular-nums' }}>
                    {inputAvailable} kW
                  </Box>
                  <Box inline color="label" ml={1} fontSize={0.85}>
                    (max {inputLevelMax} kW)
                  </Box>
                </LabeledList.Item>
              </LabeledList>
            </Section>

            <Section
              title="Output"
              buttons={
                <Button
                  icon={outputAttempt ? 'power-off' : 'times'}
                  selected={Boolean(outputAttempt)}
                  onClick={() => act('tryoutput')}
                >
                  {outputAttempt ? 'On' : 'Off'}
                </Button>
              }
            >
              <LabeledList>
                <LabeledList.Item label="Output Mode">
                  <Box color={outputState}>
                    {outputCut
                      ? 'Wire Fault'
                      : outputting === 2
                        ? 'Sending'
                        : charge > 0
                          ? 'Standby'
                          : 'No Charge'}
                  </Box>
                </LabeledList.Item>
                <LabeledList.Item label="Target Output">
                  <Stack fill align="center">
                    <Stack.Item>
                      <Button
                        icon="fast-backward"
                        tooltip="Set to 0 kW"
                        disabled={outputLevel <= 0}
                        onClick={() => act('output', { target: 'min' })}
                      />
                      <Button
                        icon="backward"
                        tooltip="-10 kW"
                        disabled={outputLevel <= 0}
                        onClick={() =>
                          act('output', {
                            target: Math.max(0, outputLevel - 10),
                          })
                        }
                      />
                    </Stack.Item>
                    <Stack.Item grow mx={0.75}>
                      <Slider
                        disabled={outputLevelMax <= 0}
                        value={outputLevel}
                        fillValue={outputUsed}
                        minValue={0}
                        maxValue={Math.max(outputLevelMax, 1)}
                        step={5}
                        unit="kW"
                        onChange={(e, value) =>
                          act('output', { target: value })
                        }
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="forward"
                        tooltip="+10 kW"
                        disabled={outputLevel >= outputLevelMax}
                        onClick={() =>
                          act('output', {
                            target: Math.min(outputLevelMax, outputLevel + 10),
                          })
                        }
                      />
                      <Button
                        icon="fast-forward"
                        tooltip={`Set to max (${outputLevelMax} kW)`}
                        disabled={outputLevel >= outputLevelMax}
                        onClick={() => act('output', { target: 'max' })}
                      />
                    </Stack.Item>
                  </Stack>
                </LabeledList.Item>
                <LabeledList.Item label="Outputting">
                  <Box inline style={{ fontVariantNumeric: 'tabular-nums' }}>
                    {outputUsed} kW
                  </Box>
                  <Box inline color="label" ml={1} fontSize={0.85}>
                    (max {outputLevelMax} kW)
                  </Box>
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </>
        )}
      </Window.Content>
    </Window>
  );
};
