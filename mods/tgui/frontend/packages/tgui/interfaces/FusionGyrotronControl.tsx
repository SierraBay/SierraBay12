import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  NumberInput,
  Section,
  Stack,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type GyrotronEntry = {
  id: string;
  ref: string;
  active: BooleanLike;
  firedelay: number;
  energy: number;
};

type FusionGyrotronControlData = {
  id?: string;
  name?: string;
  gyrotrons?: GyrotronEntry[];
};

export const FusionGyrotronControl = () => {
  const { act, data } = useBackend<FusionGyrotronControlData>();
  const {
    id = 'unset',
    name = 'Gyrotron Control Console',
    gyrotrons = [],
  } = data;

  return (
    <Window width={420} height={380} title={name}>
      <Window.Content>
        <Stack vertical fill g={1}>
          <Stack.Item>
            <Section title="Fusion Plant">
              <LabeledList>
                <LabeledList.Item label="Network ID">
                  <Box color={id === 'unset' ? 'bad' : 'good'} bold>
                    {id}
                  </Box>
                </LabeledList.Item>
                <LabeledList.Item label="Gyrotrons">
                  {gyrotrons.length} connected
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item grow minHeight={0}>
            <Section fill scrollable title="Gyrotrons">
              {gyrotrons.length === 0 ? (
                <NoticeBox danger>No gyrotrons connected.</NoticeBox>
              ) : (
                <Stack vertical g={0.75}>
                  {gyrotrons.map((gyro) => {
                    const isOnline = Boolean(gyro.active);
                    return (
                      <Stack.Item key={gyro.ref}>
                        <Section
                          title={`Gyrotron ${gyro.id}`}
                          buttons={
                            <Button
                              width={7.5}
                              textAlign="center"
                              icon="power-off"
                              color={isOnline ? 'good' : 'bad'}
                              onClick={() =>
                                act('toggle', { machine: gyro.ref })
                              }
                            >
                              {isOnline ? 'Online' : 'Offline'}
                            </Button>
                          }
                        >
                          <LabeledList>
                            <LabeledList.Item label="Fire Delay">
                              <NumberInput
                                value={gyro.firedelay}
                                minValue={2}
                                maxValue={10}
                                step={1}
                                unit="s"
                                width="75px"
                                onChange={(val) =>
                                  act('set_rate', {
                                    machine: gyro.ref,
                                    value: val,
                                  })
                                }
                              />
                            </LabeledList.Item>
                            <LabeledList.Item label="Power Output">
                              <NumberInput
                                value={gyro.energy}
                                minValue={1}
                                maxValue={50}
                                step={1}
                                width="75px"
                                onChange={(val) =>
                                  act('set_power', {
                                    machine: gyro.ref,
                                    value: val,
                                  })
                                }
                              />
                            </LabeledList.Item>
                          </LabeledList>
                        </Section>
                      </Stack.Item>
                    );
                  })}
                </Stack>
              )}
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
