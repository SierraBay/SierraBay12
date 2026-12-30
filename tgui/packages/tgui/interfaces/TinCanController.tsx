import {
  Button,
  Divider,
  Flex,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import {
  type DoorStatus,
  DoorStatusText,
  GoonPressureDial,
  HazardBox,
} from './common/AirlockInstruments';

const STATE_FILL = 1;
const STATE_EVACUATE = 2;
const STATE_SEALED = 3;

type TinCanControllerData = {
  offline?: boolean;
  chamber_pressure?: number;
  external_pressure?: number;
  exterior_status?: DoorStatus;
  door_safety?: boolean;
  state?: number;
};

export const TinCanController = () => {
  const { act, data } = useBackend<TinCanControllerData>();
  const {
    offline = false,
    chamber_pressure = 0,
    external_pressure = 0,
    exterior_status,
    door_safety = true,
    state = STATE_FILL,
  } = data;

  const stateLabel =
    state === STATE_FILL
      ? 'Equalizing'
      : state === STATE_EVACUATE
        ? 'Evacuating'
        : 'Sealed';
  const stateTone =
    state === STATE_FILL
      ? 'good'
      : state === STATE_EVACUATE
        ? 'bad'
        : 'average';

  return (
    <Window width={340} height={350}>
      <Window.Content>
        {offline ? (
          <NoticeBox danger>Atmosphere controller offline.</NoticeBox>
        ) : (
          <>
            <Section title="Atmosphere Status">
              <Flex justify="space-around" align="center">
                <Flex.Item>
                  <GoonPressureDial
                    label="Interior"
                    pressure={chamber_pressure}
                    size={1.5}
                  />
                </Flex.Item>
                <Flex.Item>
                  <GoonPressureDial
                    label="Exterior"
                    pressure={external_pressure}
                    size={1.5}
                  />
                </Flex.Item>
              </Flex>
              <Divider />
              <LabeledList>
                <LabeledList.Item label="State" color={stateTone}>
                  {stateLabel}
                </LabeledList.Item>
                <LabeledList.Item label="Hatch">
                  <DoorStatusText
                    state={exterior_status?.state}
                    lock={exterior_status?.lock}
                  />
                </LabeledList.Item>
              </LabeledList>
            </Section>

            <Section title="Pressure Mode" pt={1}>
              <Stack g={0.5}>
                <Stack.Item grow>
                  <Button
                    fluid
                    icon="wind"
                    textAlign="center"
                    color={state === STATE_FILL ? 'good' : undefined}
                    onClick={() => act('fill_atmos')}
                  >
                    Fill
                  </Button>
                </Stack.Item>
                <Stack.Item grow>
                  <Button
                    fluid
                    icon="fan"
                    textAlign="center"
                    color={state === STATE_EVACUATE ? 'bad' : undefined}
                    onClick={() => act('evacuate_atmos')}
                  >
                    Evacuate
                  </Button>
                </Stack.Item>
                <Stack.Item grow>
                  <Button
                    fluid
                    icon="lock"
                    textAlign="center"
                    color={state === STATE_SEALED ? 'average' : undefined}
                    onClick={() => act('seal')}
                  >
                    Seal
                  </Button>
                </Stack.Item>
              </Stack>
            </Section>

            <HazardBox>
              <LabeledList>
                <LabeledList.Item
                  labelColor="white"
                  color={door_safety ? 'good' : 'bad'}
                  label="Door Safety"
                  buttons={
                    door_safety ? (
                      <Button.Confirm
                        width={7.5}
                        textAlign="center"
                        icon="shield-alt"
                        color="bad"
                        confirmContent="Sure?"
                        onClick={() => act('toggle_door_safety')}
                      >
                        Disable
                      </Button.Confirm>
                    ) : (
                      <Button
                        width={7.5}
                        textAlign="center"
                        icon="shield-alt"
                        color="good"
                        onClick={() => act('toggle_door_safety')}
                      >
                        Enable
                      </Button>
                    )
                  }
                >
                  {door_safety ? 'ON [Safe]' : 'OFF [Overridden!]'}
                </LabeledList.Item>
              </LabeledList>
            </HazardBox>
          </>
        )}
      </Window.Content>
    </Window>
  );
};
