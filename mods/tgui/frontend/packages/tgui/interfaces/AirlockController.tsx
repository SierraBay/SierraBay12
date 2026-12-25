import {
  Box,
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
  InlinePressureReadout,
} from './common/AirlockInstruments';

type AirlockControllerData = {
  offline?: boolean;
  mode?: 'simple' | 'advanced' | 'access';
  chamber_pressure?: number;
  external_pressure?: number;
  internal_pressure?: number;
  exterior_status?: DoorStatus;
  interior_status?: DoorStatus;
  processing?: boolean;
  purge?: boolean;
  secure?: boolean;
};

const BUTTON_WIDTH = 7.5;

export const AirlockController = () => {
  const { act, data } = useBackend<AirlockControllerData>();
  const {
    offline = false,
    mode = 'simple',
    chamber_pressure = 0,
    external_pressure = 0,
    internal_pressure = 0,
    exterior_status,
    interior_status,
    processing = false,
    purge = false,
    secure = false,
  } = data;

  const isAdvanced = mode === 'advanced';
  const isAccess = mode === 'access';
  const windowHeight = isAdvanced ? 475 : isAccess ? 295 : 385;

  return (
    <Window width={340} height={windowHeight}>
      <Window.Content>
        {offline ? (
          <NoticeBox danger>Controller firmware offline.</NoticeBox>
        ) : (
          <>
            <Section title="Status">
              {isAdvanced && (
                <>
                  <Flex justify="space-around" align="center">
                    <Flex.Item>
                      <GoonPressureDial
                        label="Exterior"
                        pressure={external_pressure}
                        size={1.4}
                      />
                    </Flex.Item>
                    <Flex.Item>
                      <GoonPressureDial
                        label="Chamber"
                        pressure={chamber_pressure}
                        size={1.4}
                      />
                    </Flex.Item>
                    <Flex.Item>
                      <GoonPressureDial
                        label="Interior"
                        pressure={internal_pressure}
                        size={1.4}
                      />
                    </Flex.Item>
                  </Flex>
                  <Divider />
                </>
              )}
              <LabeledList>
                {!isAccess && !isAdvanced && (
                  <LabeledList.Item label="Pressure">
                    <InlinePressureReadout pressure={chamber_pressure} />
                  </LabeledList.Item>
                )}
                <LabeledList.Item label="Exterior">
                  <DoorStatusText
                    state={exterior_status?.state}
                    lock={exterior_status?.lock}
                  />
                </LabeledList.Item>
                <LabeledList.Item label="Interior">
                  <DoorStatusText
                    state={interior_status?.state}
                    lock={interior_status?.lock}
                  />
                </LabeledList.Item>
                {!isAccess && (
                  <LabeledList.Item
                    label="Cycle"
                    color={processing ? 'average' : 'good'}
                  >
                    {processing ? 'Cycling' : 'Idle'}
                  </LabeledList.Item>
                )}
              </LabeledList>
            </Section>

            <Section title="Airlock Controls" pt={1}>
              <LabeledList>
                <LabeledList.Item
                  label="Exterior"
                  buttons={
                    <Button
                      width={BUTTON_WIDTH}
                      textAlign="center"
                      icon="arrow-circle-left"
                      onClick={() =>
                        act(isAccess ? 'cycle_ext_door' : 'cycle_ext')
                      }
                    >
                      Cycle
                    </Button>
                  }
                >
                  {exterior_status?.state === 'open' ? 'Open' : 'Closed'}
                </LabeledList.Item>
                <LabeledList.Item
                  label="Interior"
                  buttons={
                    <Button
                      width={BUTTON_WIDTH}
                      mt={0.5}
                      textAlign="center"
                      icon="arrow-circle-right"
                      onClick={() =>
                        act(isAccess ? 'cycle_int_door' : 'cycle_int')
                      }
                    >
                      Cycle
                    </Button>
                  }
                >
                  {interior_status?.state === 'open' ? 'Open' : 'Closed'}
                </LabeledList.Item>
                {isAdvanced && (
                  <>
                    <LabeledList.Item
                      label="Purge"
                      color={purge ? 'average' : 'label'}
                      buttons={
                        <Button
                          width={BUTTON_WIDTH}
                          mt={0.5}
                          textAlign="center"
                          icon="wind"
                          color={purge ? 'average' : undefined}
                          onClick={() => act('purge')}
                        >
                          {purge ? 'Active' : 'Off'}
                        </Button>
                      }
                    >
                      {purge ? 'Active' : 'Off'}
                    </LabeledList.Item>
                    <LabeledList.Item
                      label="Door Bolts"
                      color={secure ? 'good' : 'bad'}
                      buttons={
                        <Button
                          width={BUTTON_WIDTH}
                          mt={0.5}
                          textAlign="center"
                          icon={secure ? 'lock' : 'lock-open'}
                          color={secure ? 'good' : 'bad'}
                          onClick={() => act('secure')}
                        >
                          {secure ? 'Locked' : 'Unlocked'}
                        </Button>
                      }
                    >
                      {secure ? 'Engaged' : 'Disengaged'}
                    </LabeledList.Item>
                  </>
                )}
                {!isAccess && (
                  <LabeledList.Item
                    label="Abort"
                    buttons={
                      <Button
                        width={BUTTON_WIDTH}
                        mt={0.5}
                        textAlign="center"
                        icon="stop-circle"
                        color="average"
                        disabled={!processing}
                        onClick={() => act('abort')}
                      >
                        Abort Cycle
                      </Button>
                    }
                  >
                    <Box inline color={processing ? 'average' : 'label'}>
                      {processing ? 'Active' : 'Standby'}
                    </Box>
                  </LabeledList.Item>
                )}
              </LabeledList>
            </Section>

            <HazardBox>
              <LabeledList>
                <LabeledList.Item
                  labelColor="white"
                  color="average"
                  label="Manual Override"
                >
                  Force Doors
                </LabeledList.Item>
              </LabeledList>
              <Stack pt={1} justify="flex-end" g={0.5}>
                <Stack.Item>
                  <Button.Confirm
                    width={9.5}
                    p={0.5}
                    textAlign="center"
                    color="bad"
                    icon="exclamation-triangle"
                    confirmContent="Are you sure?"
                    onClick={() => act('force_ext')}
                  >
                    Force Exterior
                  </Button.Confirm>
                </Stack.Item>
                <Stack.Item>
                  <Button.Confirm
                    width={9.5}
                    p={0.5}
                    textAlign="center"
                    color="bad"
                    icon="exclamation-triangle"
                    confirmContent="Are you sure?"
                    onClick={() => act('force_int')}
                  >
                    Force Interior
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
