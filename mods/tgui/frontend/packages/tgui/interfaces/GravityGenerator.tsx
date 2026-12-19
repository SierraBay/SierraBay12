import {
  Box,
  Button,
  Icon,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type GravityGeneratorData = {
  breaker: boolean;
  breaker_locked: boolean;
  charge_count: number;
  charging_state: number;
  on: boolean;
  operational: boolean;
  power_usage: number;
  emergency_shutoff_button: boolean;
};

export const GravityGenerator = () => {
  const { data } = useBackend<GravityGeneratorData>();
  const { operational, emergency_shutoff_button } = data;

  return (
    <Window width={420} height={operational ? (emergency_shutoff_button ? 270 : 195) : 110}>
      <Window.Content>
        {!operational ? (
          <NoticeBox>No data available</NoticeBox>
        ) : (
          <GravityGeneratorContent />
        )}
      </Window.Content>
    </Window>
  );
};

const GravityGeneratorContent = () => {
  const { act, data } = useBackend<GravityGeneratorData>();
  const {
    breaker,
    breaker_locked,
    charge_count = 0,
    charging_state,
    on,
    power_usage = 0,
    emergency_shutoff_button,
  } = data;

  let statusColor = 'bad';
  let statusIcon = 'power-off';
  let statusText = 'Offline';
  if (charging_state === 1) {
    statusColor = 'average';
    statusIcon = 'bolt';
    statusText = 'Charging';
  } else if (charging_state === 2) {
    statusColor = 'average';
    statusIcon = 'exclamation-triangle';
    statusText = 'Discharging';
  } else if (on) {
    statusColor = 'good';
    statusIcon = 'check';
    statusText = 'Online';
  }

  return (
    <Stack vertical fill>
      <Stack.Item>
        <Section
          title="Generator Status"
          buttons={
            <Box color={statusColor} bold>
              <Icon name={statusIcon} mr={0.5} />
              {statusText}
            </Box>
          }
        >
          <LabeledList>
            <LabeledList.Item label="Gravity Field">
              <Box color={on ? 'good' : 'bad'} bold>
                {on ? 'Active' : 'Inactive'}
              </Box>
            </LabeledList.Item>
            <LabeledList.Item label="Breaker">
              {breaker_locked ? (
                <Box color="bad">
                  <Icon name="lock" mr={0.5} />
                  Locked ({breaker ? 'On' : 'Off'})
                </Box>
              ) : (
                <Stack g={0.5}>
                  <Stack.Item>
                    <Button
                      icon="power-off"
                      color={breaker ? 'good' : 'transparent'}
                      onClick={() => !breaker && act('gentoggle')}
                    >
                      On
                    </Button>
                  </Stack.Item>
                  <Stack.Item>
                    <Button
                      icon="times"
                      color={!breaker ? 'bad' : 'transparent'}
                      onClick={() => breaker && act('gentoggle')}
                    >
                      Off
                    </Button>
                  </Stack.Item>
                </Stack>
              )}
            </LabeledList.Item>
            <LabeledList.Item label="Gravity Charge">
              <ProgressBar
                value={charge_count / 100}
                ranges={{
                  good: [0.7, Infinity],
                  average: [0.3, 0.7],
                  bad: [-Infinity, 0.3],
                }}
              />
            </LabeledList.Item>
            <LabeledList.Item label="Power Draw">
              <Box color={power_usage > 0 ? 'average' : 'label'}>
                {power_usage > 0 ? `${Math.round(power_usage / 1000)} kW` : '0 W'}
              </Box>
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Stack.Item>
      {Boolean(emergency_shutoff_button) && (
        <Stack.Item>
          <NoticeBox danger>
            <Stack align="center" justify="space-between">
              <Stack.Item>
                <b>Emergency Shutdown:</b> EMP &amp; radiation hazard
              </Stack.Item>
              <Stack.Item>
                <Button.Confirm
                  icon="radiation"
                  color="bad"
                  confirmContent="Confirm?"
                  disabled={charge_count <= 0}
                  onClick={() => act('eshutoff')}
                >
                  ACTIVATE
                </Button.Confirm>
              </Stack.Item>
            </Stack>
          </NoticeBox>
        </Stack.Item>
      )}
    </Stack>
  );
};
