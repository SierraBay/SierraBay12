import {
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

type SimpleDockingConsoleData = {
  offline?: boolean;
  docking_status?: string | null;
  override_enabled?: boolean;
  door_state?: string | null;
  door_lock?: string | null;
};

export const SimpleDockingConsole = () => {
  const { act, data } = useBackend<SimpleDockingConsoleData>();
  const {
    offline = false,
    docking_status,
    override_enabled = false,
    door_state,
    door_lock,
  } = data;
  const dockMeta = getDockingMeta(docking_status);

  return (
    <Window width={320} height={220}>
      <Window.Content>
        {offline ? (
          <NoticeBox danger>Docking hatch controller offline.</NoticeBox>
        ) : (
          <>
            <Section title="Docking Status">
              <LabeledList>
                <LabeledList.Item label="Link" color={dockMeta.color}>
                  {dockMeta.label}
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
              <LabeledList>
                <LabeledList.Item
                  labelColor="white"
                  color={override_enabled ? 'average' : 'good'}
                  label="Override"
                >
                  {override_enabled ? 'Enabled [Manual]' : 'Safe [Auto]'}
                </LabeledList.Item>
              </LabeledList>
              <Stack pt={1} justify="flex-end" g={0.5}>
                <Stack.Item>
                  {override_enabled ? (
                    <Button
                      width={9.5}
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
                      width={9.5}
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
                <Stack.Item>
                  <Button.Confirm
                    width={9.5}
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
