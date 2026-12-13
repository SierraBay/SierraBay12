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

type ShuttleConsoleData = {
  connected: boolean;
  shuttle_tag?: string;
  is_multi?: boolean;
  is_explore?: boolean;
  shuttle_status?: string;
  shuttle_state?: 'idle' | 'warmup' | 'in_transit';
  has_docking?: boolean;
  docking_status?: string | null;
  docking_override?: boolean | null;
  can_launch?: boolean;
  can_cancel?: boolean;
  can_force?: boolean;
  timeleft?: number;
  docking_codes?: string | null;
  destination_name?: string | null;
  can_pick?: boolean;
  fuel_usage?: number;
  remaining_fuel?: number;
  fuel_span?: 'good' | 'bad';
  skilled_enough?: boolean;
};

export const ShuttleConsole = () => {
  const { act, data } = useBackend<ShuttleConsoleData>();
  const {
    connected,
    is_multi,
    is_explore,
    shuttle_status,
    shuttle_state = 'idle',
    has_docking,
    docking_status,
    docking_override,
    can_launch,
    can_cancel,
    can_force,
    timeleft = 0,
    docking_codes,
    destination_name,
    can_pick,
    fuel_usage,
    remaining_fuel,
    fuel_span = 'good',
    skilled_enough,
  } = data;

  const hasDestPicker = Boolean(is_multi || is_explore);
  const windowHeight = is_explore ? 335 : hasDestPicker ? 275 : 235;

  return (
    <Window width={470} height={windowHeight}>
      <Window.Content>
        {!connected ? (
          <NoticeBox danger>
            Unable to establish link with the shuttle.
          </NoticeBox>
        ) : (
          <Stack fill vertical>
            <Stack.Item>
              <Section title="Shuttle Status">
                <LabeledList>
                  <LabeledList.Item label="Status">
                    {shuttle_status || 'Unknown'}
                  </LabeledList.Item>
                  {shuttle_state !== 'idle' && (
                    <LabeledList.Item label="ETA">
                      <Box bold color="average">
                        {timeleft}s
                      </Box>
                    </LabeledList.Item>
                  )}
                  {Boolean(has_docking) && (
                    <LabeledList.Item
                      label="Docking"
                      buttons={
                        <Button
                          icon="key"
                          content={
                            docking_codes
                              ? `Codes: ${docking_codes}`
                              : 'Set Codes'
                          }
                          onClick={() => act('set_codes')}
                        />
                      }
                    >
                      <Box
                        bold
                        color={
                          docking_override
                            ? 'average'
                            : docking_status === 'docked'
                              ? 'good'
                              : undefined
                        }
                      >
                        {docking_status || 'Unknown'}
                        {docking_override ? ' (Override)' : ''}
                      </Box>
                    </LabeledList.Item>
                  )}
                </LabeledList>
              </Section>
            </Stack.Item>

            {hasDestPicker && (
              <Stack.Item>
                <Section title="Navigation">
                  <LabeledList>
                    <LabeledList.Item
                      label="Destination"
                      buttons={
                        <>
                          <Button
                            icon="map-marker-alt"
                            content="Select"
                            disabled={!can_pick}
                            onClick={() => act('pick')}
                          />
                          {Boolean(is_explore) && (
                            <Button
                              icon="crosshairs"
                              color="average"
                              content="Advanced Landing"
                              disabled={!can_pick || !skilled_enough}
                              tooltip={
                                skilled_enough
                                  ? 'Select manual landing coordinates'
                                  : 'Requires experienced pilot skill'
                              }
                              onClick={() => act('advancedpick')}
                            />
                          )}
                        </>
                      }
                    >
                      {destination_name || 'No destination set.'}
                    </LabeledList.Item>
                    {Boolean(is_explore) && (
                      <LabeledList.Item label="Fuel">
                        <Box inline bold color={fuel_span}>
                          {remaining_fuel ?? 0} units
                        </Box>
                        {typeof fuel_usage === 'number' && (
                          <Box inline color="label" ml={1}>
                            (Jump cost: {fuel_usage})
                          </Box>
                        )}
                      </LabeledList.Item>
                    )}
                  </LabeledList>
                </Section>
              </Stack.Item>
            )}

            <Stack.Item grow>
              <Section fill title="Flight Controls">
                <Stack>
                  <Stack.Item grow>
                    <Button
                      fluid
                      icon="rocket"
                      color="good"
                      textAlign="center"
                      disabled={!can_launch}
                      content="Launch"
                      onClick={() => act('move')}
                    />
                  </Stack.Item>
                  <Stack.Item grow>
                    <Button
                      fluid
                      icon="times"
                      color="bad"
                      textAlign="center"
                      disabled={!can_cancel}
                      content="Cancel"
                      onClick={() => act('cancel')}
                    />
                  </Stack.Item>
                  <Stack.Item grow>
                    <Button
                      fluid
                      icon="exclamation-triangle"
                      color="average"
                      textAlign="center"
                      disabled={!can_force}
                      content="Force Launch"
                      onClick={() => act('force')}
                    />
                  </Stack.Item>
                </Stack>
              </Section>
            </Stack.Item>
          </Stack>
        )}
      </Window.Content>
    </Window>
  );
};
