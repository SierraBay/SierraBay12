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

type TurretEntry = {
  id: string;
  ref: string;
  active: BooleanLike;
  effective_range: number;
  reaction_wheel_delay: number;
  recharge_time: number;
};

type PointDefenseControlData = {
  id?: string;
  name?: string;
  turrets?: TurretEntry[];
};

export const PointDefenseControl = () => {
  const { act, data } = useBackend<PointDefenseControlData>();
  const { id = 'unset', name = 'Fire Assist Mainframe', turrets = [] } = data;

  return (
    <Window width={420} height={420} title={name}>
      <Window.Content>
        <Stack vertical fill g={1}>
          <Stack.Item>
            <Section title="Defense Network">
              <LabeledList>
                <LabeledList.Item label="Network ID">
                  <Box color={id === 'unset' ? 'bad' : 'good'} bold>
                    {id}
                  </Box>
                </LabeledList.Item>
                <LabeledList.Item label="Batteries">
                  {turrets.length} connected
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item grow minHeight={0}>
            <Section fill scrollable title="Point Defense Batteries">
              {turrets.length === 0 ? (
                <NoticeBox danger>
                  No weapon systems detected. Please check network connection.
                </NoticeBox>
              ) : (
                <Stack vertical g={0.75}>
                  {turrets.map((turret) => {
                    const isOnline = Boolean(turret.active);
                    return (
                      <Stack.Item key={turret.ref}>
                        <Section
                          title={`Battery ${turret.id}`}
                          buttons={
                            <Button
                              width={7.5}
                              textAlign="center"
                              icon="power-off"
                              color={isOnline ? 'good' : 'bad'}
                              onClick={() =>
                                act('toggle_active', { ref: turret.ref })
                              }
                            >
                              {isOnline ? 'Online' : 'Offline'}
                            </Button>
                          }
                        >
                          <LabeledList>
                            <LabeledList.Item label="Effective Range">
                              {isOnline ? (
                                `${turret.effective_range} m`
                              ) : (
                                <Box color="label">OFFLINE</Box>
                              )}
                            </LabeledList.Item>
                            <LabeledList.Item label="Reaction Delay">
                              {isOnline ? (
                                `${turret.reaction_wheel_delay} s`
                              ) : (
                                <Box color="label">OFFLINE</Box>
                              )}
                            </LabeledList.Item>
                            <LabeledList.Item label="Recharge Time">
                              {isOnline ? (
                                `${turret.recharge_time} s`
                              ) : (
                                <Box color="label">OFFLINE</Box>
                              )}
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
