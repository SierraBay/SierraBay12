import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import {
  DoorStatusText,
  getDockingMeta,
  HazardBox,
} from './common/AirlockInstruments';

type EscapePodConsoleData = {
  offline?: boolean;
  docking_status?: string | null;
  override_enabled?: boolean;
  door_state?: string | null;
  door_lock?: string | null;
  can_force?: boolean;
  is_armed?: boolean;
  pod_linked?: boolean;
};

export const EscapePodConsole = () => {
  const { act, data } = useBackend<EscapePodConsoleData>();
  const {
    offline = false,
    docking_status,
    override_enabled = false,
    door_state,
    door_lock,
    can_force = false,
    is_armed = false,
    pod_linked = true,
  } = data;
  const dockMeta = getDockingMeta(docking_status);

  return (
    <Window width={330} height={310}>
      <Window.Content>
        {offline ? (
          <NoticeBox danger>Escape pod controller offline.</NoticeBox>
        ) : (
          <>
            <Section title="Pod Status">
              <LabeledList>
                <LabeledList.Item label="Docking" color={dockMeta.color}>
                  {dockMeta.label}
                </LabeledList.Item>
                <LabeledList.Item
                  label="Arming"
                  color={is_armed ? 'average' : 'label'}
                >
                  {is_armed ? 'Armed' : 'Standby'}
                </LabeledList.Item>
                <LabeledList.Item
                  label="Launch"
                  color={can_force ? 'good' : 'bad'}
                >
                  {can_force ? 'Ready' : 'Inhibited'}
                </LabeledList.Item>
                <LabeledList.Item label="Hatch">
                  <DoorStatusText
                    state={door_state ?? undefined}
                    lock={door_lock ?? undefined}
                  />
                </LabeledList.Item>
              </LabeledList>
            </Section>

            <HazardBox>
              {!pod_linked && (
                <Box color="average" mb={0.5}>
                  [No escape pod shuttle linked!]
                </Box>
              )}
              <LabeledList>
                <LabeledList.Item
                  labelColor="white"
                  color={override_enabled ? 'average' : 'good'}
                  label="Override"
                >
                  {override_enabled ? 'Enabled [Manual]' : 'Safe [Auto]'}
                </LabeledList.Item>
              </LabeledList>
              <Stack pt={1} g={0.5}>
                <Stack.Item grow>
                  <Button.Confirm
                    fluid
                    p={0.5}
                    textAlign="center"
                    icon="bolt"
                    color="average"
                    disabled={!pod_linked || is_armed}
                    confirmContent="Are you sure?"
                    onClick={() => act('manual_arm')}
                  >
                    {is_armed ? 'Pod Armed' : 'Manual Arm'}
                  </Button.Confirm>
                </Stack.Item>
                <Stack.Item grow>
                  <Button.Confirm
                    fluid
                    p={0.5}
                    textAlign="center"
                    icon="rocket"
                    color="bad"
                    disabled={!pod_linked || !can_force}
                    confirmContent="Are you sure?"
                    onClick={() => act('force_launch')}
                  >
                    Force Launch
                  </Button.Confirm>
                </Stack.Item>
              </Stack>
              <Stack pt={0.5} g={0.5}>
                <Stack.Item grow>
                  {override_enabled ? (
                    <Button
                      fluid
                      p={0.5}
                      textAlign="center"
                      icon="shield-alt"
                      color="good"
                      onClick={() => act('toggle_override')}
                    >
                      Disable Override
                    </Button>
                  ) : (
                    <Button.Confirm
                      fluid
                      p={0.5}
                      textAlign="center"
                      icon="exclamation-triangle"
                      color="bad"
                      confirmContent="Are you sure?"
                      onClick={() => act('toggle_override')}
                    >
                      Manual Override
                    </Button.Confirm>
                  )}
                </Stack.Item>
                <Stack.Item grow>
                  <Button.Confirm
                    fluid
                    p={0.5}
                    textAlign="center"
                    icon={door_state === 'open' ? 'door-closed' : 'door-open'}
                    color="bad"
                    disabled={!override_enabled}
                    confirmContent="Are you sure?"
                    onClick={() => act('force_door')}
                  >
                    {door_state === 'open' ? 'Force Close' : 'Force Open'}
                  </Button.Confirm>
                </Stack.Item>
              </Stack>
            </HazardBox>
          </>
        )}
      </Window.Content>
    </Window>
  );
};
