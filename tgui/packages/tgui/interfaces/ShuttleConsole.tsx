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

const STATE_LABEL: Record<string, { text: string; color: string }> = {
  idle: { text: 'Idle', color: 'average' },
  warmup: { text: 'Igniting', color: 'average' },
  in_transit: { text: 'In Transit', color: 'good' },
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
  const stateInfo = STATE_LABEL[shuttle_state] || {
    text: 'Idle',
    color: 'bad',
  };
  const mins = String(Math.floor(timeleft / 60)).padStart(2, '0');
  const secs = String(timeleft % 60).padStart(2, '0');
  const timerStr = `${mins}:${secs}`;

  const windowHeight = is_explore ? 305 : hasDestPicker ? 260 : 225;

  return (
    <Window width={440} height={windowHeight}>
      <Window.Content>
        {!connected ? (
          <NoticeBox danger>
            Unable to establish link with the shuttle.
          </NoticeBox>
        ) : (
          <Section>
            <Box bold fontSize="26px" textAlign="center" fontFamily="monospace">
              {timerStr}
            </Box>
            <Box textAlign="center" fontSize="14px" mb={1}>
              <Box inline bold>
                STATUS:
              </Box>
              <Box inline color={stateInfo.color} ml={1}>
                {stateInfo.text}
              </Box>
            </Box>
            <Section title="Shuttle Controls">
              <LabeledList>
                <LabeledList.Item label="Location">
                  {shuttle_status || 'Not Available'}
                </LabeledList.Item>
                {hasDestPicker && (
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
                            tooltip={
                              skilled_enough
                                ? undefined
                                : 'Requires experienced pilot skill'
                            }
                            disabled={!can_pick || !skilled_enough}
                            onClick={() => act('advancedpick')}
                          />
                        )}
                      </>
                    }
                  >
                    {destination_name || 'No destination set.'}
                  </LabeledList.Item>
                )}
                {Boolean(is_explore) && (
                  <LabeledList.Item label="Fuel">
                    <Box inline bold color={fuel_span}>
                      {remaining_fuel ?? 0}
                    </Box>
                    {typeof fuel_usage === 'number' && (
                      <Box inline color="label" ml={0.5}>
                        ({fuel_usage}/jump)
                      </Box>
                    )}
                  </LabeledList.Item>
                )}
                {Boolean(has_docking) && (
                  <LabeledList.Item
                    label="Docking"
                    buttons={
                      <Button
                        icon="key"
                        content={docking_codes || 'Codes'}
                        onClick={() => act('set_codes')}
                      />
                    }
                  >
                    {docking_status || 'Unknown'}
                    {docking_override ? ' (Override)' : ''}
                  </LabeledList.Item>
                )}
              </LabeledList>
              <Stack mt={1}>
                <Stack.Item grow>
                  <Button
                    fluid
                    textAlign="center"
                    icon="rocket"
                    color="good"
                    disabled={!can_launch}
                    content="Launch"
                    onClick={() => act('move')}
                  />
                </Stack.Item>
                <Stack.Item grow>
                  <Button
                    fluid
                    textAlign="center"
                    icon="times"
                    color="bad"
                    disabled={!can_cancel}
                    content="Cancel"
                    onClick={() => act('cancel')}
                  />
                </Stack.Item>
                <Stack.Item grow>
                  <Button
                    fluid
                    textAlign="center"
                    icon="exclamation-triangle"
                    color="average"
                    disabled={!can_force}
                    content="Force Launch"
                    onClick={() => act('force')}
                  />
                </Stack.Item>
              </Stack>
            </Section>
          </Section>
        )}
      </Window.Content>
    </Window>
  );
};
