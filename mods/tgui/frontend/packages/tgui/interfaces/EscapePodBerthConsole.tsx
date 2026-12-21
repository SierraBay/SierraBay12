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

type EscapePodBerthConsoleData = {
  offline?: boolean;
  docking_status?: string | null;
  override_enabled?: boolean;
  armed?: boolean;
  door_state?: string | null;
  door_lock?: string | null;
};

export const EscapePodBerthConsole = () => {
  const { act, data } = useBackend<EscapePodBerthConsoleData>();
  const {
    offline = false,
    docking_status,
    override_enabled = false,
    armed = false,
    door_state,
    door_lock,
  } = data;
  const dockMeta = getDockingMeta(docking_status);

  return (
    <Window width={320} height={255}>
      <Window.Content>
        {offline ? (
          <NoticeBox danger>Berth controller offline.</NoticeBox>
        ) : (
          <>
            <Section title="Berth Status">
              <LabeledList>
                <LabeledList.Item label="Docking" color={dockMeta.color}>
                  {dockMeta.label}
                </LabeledList.Item>
                <LabeledList.Item
                  label="Arming"
                  color={armed ? 'average' : 'label'}
                >
                  {armed ? 'Armed' : 'Safe'}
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
              {!armed && (
                <Box color="average" mb={0.5}>
                  [Locked until evacuation is armed!]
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
                  {override_enabled ? (
                    <Button
                      fluid
                      p={0.5}
                      textAlign="center"
                      icon="shield-alt"
                      color="good"
                      disabled={!armed}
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
                      disabled={!armed}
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
                    disabled={!armed || !override_enabled}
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
