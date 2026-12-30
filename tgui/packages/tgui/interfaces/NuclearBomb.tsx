import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type Data = {
  evacuate: BooleanLike;
  auth: BooleanLike;
  has_disk: BooleanLike;
  is_regular_nuke: BooleanLike;
  authstatus: string;
  safe: string;
  time: number;
  min_time: number;
  max_time: number;
  timer: number;
  safety: BooleanLike;
  anchored: BooleanLike;
  yescode: BooleanLike;
  message: string;
};

const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['R', '0', 'E'],
] as const;

export const NuclearBomb = () => {
  const { act, data } = useBackend<Data>();
  const {
    evacuate,
    auth,
    has_disk,
    is_regular_nuke,
    authstatus,
    safe,
    time = 0,
    min_time = 120,
    max_time = 600,
    timer,
    safety,
    anchored,
    yescode,
    message,
  } = data;

  const isAuth = Boolean(auth);
  const hasCode = Boolean(yescode);
  const canControl = isAuth && hasCode;
  const isTiming = timer > 0;
  const isSafetyOn = Boolean(safety);
  const isAnchored = Boolean(anchored);
  const isEvac = Boolean(evacuate);
  const isRegular = Boolean(is_regular_nuke);

  return (
    <Window width={330} height={510}>
      <Window.Content>
        <Stack vertical fill>
          <Stack.Item>
            <Section title="Authorization">
              <Button
                fluid
                textAlign="center"
                icon={has_disk ? 'eject' : 'save'}
                color={has_disk ? 'good' : undefined}
                onClick={() => act('auth')}
              >
                {has_disk ? 'Eject Auth Disk' : 'Insert Auth Disk'}
              </Button>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title="Status">
              <LabeledList>
                <LabeledList.Item label="Auth Status">
                  <Box color={canControl ? 'good' : 'average'} bold>
                    {authstatus} - {safe}
                  </Box>
                </LabeledList.Item>
                <LabeledList.Item label="Countdown">
                  <Box
                    bold
                    fontSize={1.2}
                    color={isTiming ? 'bad' : 'default'}
                    style={{ fontFamily: 'monospace' }}
                  >
                    {time} s
                  </Box>
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title="Controls">
              <LabeledList>
                <LabeledList.Item label="Timer">
                  <Stack>
                    <Stack.Item grow>
                      <Button
                        fluid
                        icon="play"
                        textAlign="center"
                        color={isTiming ? 'danger' : undefined}
                        disabled={!canControl}
                        onClick={() => act('timer', { timer: 1 })}
                      >
                        On
                      </Button>
                    </Stack.Item>
                    <Stack.Item grow>
                      <Button
                        fluid
                        icon="stop"
                        textAlign="center"
                        selected={canControl && !isTiming}
                        disabled={!canControl}
                        onClick={() => act('timer', { timer: 0 })}
                      >
                        Off
                      </Button>
                    </Stack.Item>
                  </Stack>
                </LabeledList.Item>

                <LabeledList.Item label="Time">
                  <Stack align="center">
                    <Stack.Item>
                      <Button
                        disabled={!canControl || isTiming || time <= min_time}
                        onClick={() => act('time', { time: -10 })}
                      >
                        --
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        disabled={!canControl || isTiming || time <= min_time}
                        onClick={() => act('time', { time: -1 })}
                      >
                        -
                      </Button>
                    </Stack.Item>
                    <Stack.Item grow textAlign="center">
                      <Box bold style={{ fontFamily: 'monospace' }}>
                        {time}
                      </Box>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        disabled={!canControl || isTiming || time >= max_time}
                        onClick={() => act('time', { time: 1 })}
                      >
                        +
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        disabled={!canControl || isTiming || time >= max_time}
                        onClick={() => act('time', { time: 10 })}
                      >
                        ++
                      </Button>
                    </Stack.Item>
                  </Stack>
                </LabeledList.Item>

                {isRegular ? (
                  <LabeledList.Item label="Anchor">
                    <Stack>
                      <Stack.Item grow>
                        <Button
                          fluid
                          icon="lock"
                          textAlign="center"
                          selected={canControl && isAnchored}
                          disabled={!canControl}
                          onClick={() => act('anchor')}
                        >
                          Engaged
                        </Button>
                      </Stack.Item>
                      <Stack.Item grow>
                        <Button
                          fluid
                          icon="lock-open"
                          textAlign="center"
                          selected={canControl && !isAnchored}
                          disabled={!canControl}
                          onClick={() => act('anchor')}
                        >
                          Disengaged
                        </Button>
                      </Stack.Item>
                    </Stack>
                  </LabeledList.Item>
                ) : (
                  <LabeledList.Item label="Evacuate">
                    <Stack>
                      <Stack.Item grow>
                        <Button
                          fluid
                          textAlign="center"
                          selected={canControl && isEvac}
                          disabled={!canControl || isTiming}
                          onClick={() => act('evacuate')}
                        >
                          Yes
                        </Button>
                      </Stack.Item>
                      <Stack.Item grow>
                        <Button
                          fluid
                          icon="exclamation-triangle"
                          textAlign="center"
                          color={canControl && !isEvac ? 'danger' : undefined}
                          disabled={!canControl || isTiming}
                          onClick={() => act('evacuate')}
                        >
                          No
                        </Button>
                      </Stack.Item>
                    </Stack>
                  </LabeledList.Item>
                )}

                <LabeledList.Item label="Safety">
                  <Stack>
                    <Stack.Item grow>
                      <Button
                        fluid
                        icon="shield-alt"
                        textAlign="center"
                        selected={canControl && isSafetyOn}
                        disabled={!canControl}
                        onClick={() => act('safety')}
                      >
                        Engaged
                      </Button>
                    </Stack.Item>
                    <Stack.Item grow>
                      <Button
                        fluid
                        icon="exclamation-triangle"
                        textAlign="center"
                        color={canControl && !isSafetyOn ? 'danger' : undefined}
                        disabled={!canControl}
                        onClick={() => act('safety')}
                      >
                        Disengaged
                      </Button>
                    </Stack.Item>
                  </Stack>
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item grow>
            <Section title="Access Code" fill>
              <Stack vertical g={0.5}>
                <Stack.Item>
                  <NoticeBox
                    textAlign="center"
                    color={
                      message === 'ERROR'
                        ? 'red'
                        : canControl
                          ? 'green'
                          : undefined
                    }
                    mb={0.5}
                    style={{
                      fontFamily: 'monospace',
                      fontSize: '1.15rem',
                      letterSpacing: '0.2em',
                    }}
                  >
                    {message || '-----'}
                  </NoticeBox>
                </Stack.Item>
                {KEYPAD_ROWS.map((row) => (
                  <Stack.Item key={row.join('-')}>
                    <Stack g={0.5}>
                      {row.map((key) => (
                        <Stack.Item grow key={key}>
                          <Button
                            fluid
                            textAlign="center"
                            bold
                            color={
                              key === 'E'
                                ? 'good'
                                : key === 'R'
                                  ? 'bad'
                                  : undefined
                            }
                            disabled={!isAuth}
                            onClick={() => act('type', { key })}
                          >
                            {key}
                          </Button>
                        </Stack.Item>
                      ))}
                    </Stack>
                  </Stack.Item>
                ))}
              </Stack>
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
