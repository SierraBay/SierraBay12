import {
  Box,
  Button,
  Divider,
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
  getDockingMeta,
  HazardBox,
  InlinePressureReadout,
} from './common/AirlockInstruments';

type DockingAirlockControllerData = {
  offline?: boolean;
  name?: string;
  chamber_pressure?: number;
  exterior_status?: DoorStatus;
  interior_status?: DoorStatus;
  processing?: boolean;
  docking_status?: string | null;
  airlock_disabled?: boolean;
  override_enabled?: boolean;
  docking_codes?: string | null;
  can_dock?: boolean;
};

const BUTTON_WIDTH = 7.5;

export const DockingAirlockController = () => {
  const { act, data } = useBackend<DockingAirlockControllerData>();
  const {
    offline = false,
    name,
    chamber_pressure = 0,
    exterior_status,
    interior_status,
    processing = false,
    docking_status,
    airlock_disabled = false,
    override_enabled = false,
    docking_codes,
    can_dock = false,
  } = data;

  const isDocked = docking_status === 'docked';
  const isTransitioning =
    docking_status === 'docking' || docking_status === 'undocking';
  const dockMeta = getDockingMeta(docking_status);

  return (
    <Window width={340} height={485}>
      <Window.Content>
        {offline ? (
          <NoticeBox danger>Docking controller firmware offline.</NoticeBox>
        ) : (
          <>
            <Section title="Docking Status">
              {name && (
                <>
                  <Box>
                    {'Port: '}
                    <code>{name}</code>
                  </Box>
                  <Divider />
                </>
              )}
              <LabeledList>
                <LabeledList.Item
                  label="Link"
                  color={dockMeta.color}
                  buttons={
                    Boolean(can_dock) && (
                      <Button
                        width={BUTTON_WIDTH}
                        textAlign="center"
                        icon={isDocked ? 'unlink' : 'link'}
                        color={isDocked ? 'average' : 'good'}
                        disabled={isTransitioning}
                        onClick={() => act(isDocked ? 'undock' : 'dock')}
                      >
                        {isDocked ? 'Undock' : 'Dock'}
                      </Button>
                    )
                  }
                >
                  {dockMeta.label}
                  {airlock_disabled && ' [Interlocked!]'}
                </LabeledList.Item>
                {docking_codes !== undefined && (
                  <LabeledList.Item label="Code">
                    <code>{docking_codes || 'OPEN'}</code>
                  </LabeledList.Item>
                )}
                <LabeledList.Item label="Pressure">
                  <InlinePressureReadout pressure={chamber_pressure} />
                </LabeledList.Item>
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
              </LabeledList>
            </Section>

            <Section title="Airlock Controls" pt={1}>
              {airlock_disabled && (
                <Box color="average" mb={0.5}>
                  [Interlocked while docked — enable override!]
                </Box>
              )}
              <LabeledList>
                <LabeledList.Item
                  label="Exterior"
                  buttons={
                    <Button
                      width={BUTTON_WIDTH}
                      textAlign="center"
                      icon="arrow-circle-left"
                      disabled={airlock_disabled}
                      onClick={() => act('cycle_ext')}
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
                      disabled={airlock_disabled}
                      onClick={() => act('cycle_int')}
                    >
                      Cycle
                    </Button>
                  }
                >
                  {interior_status?.state === 'open' ? 'Open' : 'Closed'}
                </LabeledList.Item>
                <LabeledList.Item
                  label="Cycle"
                  color={processing ? 'average' : 'good'}
                  buttons={
                    <Button
                      width={BUTTON_WIDTH}
                      mt={0.5}
                      textAlign="center"
                      icon="stop-circle"
                      color="average"
                      disabled={airlock_disabled || !processing}
                      onClick={() => act('abort')}
                    >
                      Abort Cycle
                    </Button>
                  }
                >
                  {processing ? 'Cycling' : 'Idle'}
                </LabeledList.Item>
              </LabeledList>
            </Section>

            <HazardBox>
              <LabeledList>
                <LabeledList.Item
                  labelColor="white"
                  color={override_enabled ? 'average' : 'good'}
                  label="Override"
                  buttons={
                    override_enabled ? (
                      <Button
                        width={BUTTON_WIDTH}
                        textAlign="center"
                        color="good"
                        icon="shield-alt"
                        onClick={() => act('toggle_override')}
                      >
                        Disable
                      </Button>
                    ) : (
                      <Button.Confirm
                        width={BUTTON_WIDTH}
                        textAlign="center"
                        color="bad"
                        icon="exclamation-triangle"
                        confirmContent="Sure?"
                        onClick={() => act('toggle_override')}
                      >
                        Enable
                      </Button.Confirm>
                    )
                  }
                >
                  {override_enabled ? 'Enabled [Manual]' : 'Safe [Auto]'}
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
                    disabled={airlock_disabled}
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
                    disabled={airlock_disabled}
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
