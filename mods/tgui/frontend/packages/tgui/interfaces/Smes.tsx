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
    nameTag,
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

  const netPower = Math.round((inputAvailable - outputUsed) * 10) / 10;

  return (
    <Window width={580} height={295}>
      <Window.Content>
        {failTime > 0 ? (
          <Section fill title="SYSTEM FAILURE">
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
          <Stack fill vertical>
            <Stack.Item>
              <Section
                title={nameTag ? `Stored Energy (${nameTag})` : 'Stored Energy'}
                buttons={
                  <Box
                    bold
                    color={
                      netPower > 0 ? 'good' : netPower < 0 ? 'average' : 'label'
                    }
                  >
                    Net: {netPower > 0 ? `+${netPower}` : netPower} kW
                  </Box>
                }
              >
                <ProgressBar
                  value={capacityPercent / 100}
                  ranges={{
                    good: [0.5, Infinity],
                    average: [0.2, 0.5],
                    bad: [-Infinity, 0.2],
                  }}
                >
                  {capacityPercent}% ({charge} / {capacity} kWh)
                </ProgressBar>
              </Section>
            </Stack.Item>

            <Stack.Item grow>
              <Stack fill>
                <Stack.Item grow basis={0}>
                  <Section
                    fill
                    title="Input"
                    buttons={
                      <Box
                        bold
                        color={
                          inputCut
                            ? 'bad'
                            : inputting === 2
                              ? 'good'
                              : inputting === 1
                                ? 'average'
                                : 'bad'
                        }
                      >
                        {inputCut
                          ? 'Wire Fault'
                          : inputting === 2
                            ? 'Charging'
                            : inputting === 1
                              ? 'Partial'
                              : 'Offline'}
                      </Box>
                    }
                  >
                    <LabeledList>
                      <LabeledList.Item label="Mode">
                        <Button
                          icon={inputAttempt ? 'sync' : 'times'}
                          content={inputAttempt ? 'Auto' : 'Off'}
                          selected={Boolean(inputAttempt)}
                          color={inputAttempt ? 'good' : 'bad'}
                          onClick={() => act('tryinput')}
                        />
                      </LabeledList.Item>
                      <LabeledList.Item label="Target">
                        <Stack align="center">
                          <Stack.Item>
                            <Button
                              icon="fast-backward"
                              tooltip="Minimum (0 kW)"
                              disabled={inputLevel <= 0}
                              onClick={() => act('input', { target: 'min' })}
                            />
                          </Stack.Item>
                          <Stack.Item grow mx={0.5}>
                            <Slider
                              animated
                              disabled={inputLevelMax <= 0}
                              value={inputLevel}
                              minValue={0}
                              maxValue={Math.max(inputLevelMax, 1)}
                              unit="kW"
                              step={1}
                              onChange={(e, value) =>
                                act('input', { target: value })
                              }
                            />
                          </Stack.Item>
                          <Stack.Item>
                            <Button
                              icon="fast-forward"
                              tooltip={`Maximum (${inputLevelMax} kW)`}
                              disabled={inputLevel >= inputLevelMax}
                              onClick={() => act('input', { target: 'max' })}
                            />
                          </Stack.Item>
                        </Stack>
                      </LabeledList.Item>
                      <LabeledList.Item label="Draw">
                        <ProgressBar
                          value={
                            inputLevelMax > 0
                              ? inputAvailable / inputLevelMax
                              : 0
                          }
                          color={
                            inputting === 2
                              ? 'good'
                              : inputting === 1
                                ? 'average'
                                : undefined
                          }
                        >
                          {inputAvailable} kW
                        </ProgressBar>
                      </LabeledList.Item>
                    </LabeledList>
                  </Section>
                </Stack.Item>

                <Stack.Item grow basis={0}>
                  <Section
                    fill
                    title="Output"
                    buttons={
                      <Box
                        bold
                        color={
                          outputCut
                            ? 'bad'
                            : outputting === 2
                              ? 'good'
                              : outputting === 1
                                ? 'average'
                                : 'bad'
                        }
                      >
                        {outputCut
                          ? 'Wire Fault'
                          : outputting === 2
                            ? 'Online'
                            : outputting === 1
                              ? 'No Load'
                              : 'Offline'}
                      </Box>
                    }
                  >
                    <LabeledList>
                      <LabeledList.Item label="Status">
                        <Button
                          icon={outputAttempt ? 'power-off' : 'times'}
                          content={outputAttempt ? 'Online' : 'Offline'}
                          selected={Boolean(outputAttempt)}
                          color={outputAttempt ? 'good' : 'bad'}
                          onClick={() => act('tryoutput')}
                        />
                      </LabeledList.Item>
                      <LabeledList.Item label="Target">
                        <Stack align="center">
                          <Stack.Item>
                            <Button
                              icon="fast-backward"
                              tooltip="Minimum (0 kW)"
                              disabled={outputLevel <= 0}
                              onClick={() => act('output', { target: 'min' })}
                            />
                          </Stack.Item>
                          <Stack.Item grow mx={0.5}>
                            <Slider
                              animated
                              disabled={outputLevelMax <= 0}
                              value={outputLevel}
                              minValue={0}
                              maxValue={Math.max(outputLevelMax, 1)}
                              unit="kW"
                              step={1}
                              onChange={(e, value) =>
                                act('output', { target: value })
                              }
                            />
                          </Stack.Item>
                          <Stack.Item>
                            <Button
                              icon="fast-forward"
                              tooltip={`Maximum (${outputLevelMax} kW)`}
                              disabled={outputLevel >= outputLevelMax}
                              onClick={() => act('output', { target: 'max' })}
                            />
                          </Stack.Item>
                        </Stack>
                      </LabeledList.Item>
                      <LabeledList.Item label="Load">
                        <ProgressBar
                          value={
                            outputLevelMax > 0 ? outputUsed / outputLevelMax : 0
                          }
                          color={
                            outputting === 2
                              ? 'good'
                              : outputting === 1
                                ? 'average'
                                : undefined
                          }
                        >
                          {outputUsed} kW
                        </ProgressBar>
                      </LabeledList.Item>
                    </LabeledList>
                  </Section>
                </Stack.Item>
              </Stack>
            </Stack.Item>
          </Stack>
        )}
      </Window.Content>
    </Window>
  );
};
