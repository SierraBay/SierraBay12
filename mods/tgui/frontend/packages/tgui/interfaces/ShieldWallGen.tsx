import {
  Box,
  Button,
  LabeledList,
  ProgressBar,
  RoundGauge,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { HazardBox } from './common/AirlockInstruments';

type ShieldWallGenData = {
  active?: number;
  online?: boolean;
  initializing?: boolean;
  powered?: boolean;
  anchored?: boolean;
  locked?: boolean;
  draw?: number;
  current_draw?: number;
  active_power_usage?: number;
  power?: number;
  maxpower?: number;
};

/**
 * Adapted from /tg/station ModularShieldGen.tsx (horizontal two-column
 * Energy vs Telemetry layout) paired with Goonstation RoundGauge and HazardBox.
 */
export const ShieldWallGen = () => {
  const { act, data } = useBackend<ShieldWallGenData>();
  const {
    active = 0,
    online = false,
    initializing = false,
    powered = false,
    anchored = false,
    locked = false,
    draw = 0,
    current_draw = 0,
    power = 0,
    maxpower = 0,
  } = data;

  const isRunning = active >= 1 || online || initializing;
  const maxSafe = Math.max(maxpower, 1);
  const statusLabel = online
    ? 'Online'
    : initializing
      ? 'Initializing'
      : 'Offline';
  const statusColor = online ? 'good' : initializing ? 'average' : 'bad';
  const blockedReason = !anchored
    ? 'Unanchored'
    : !powered
      ? 'No cable power'
      : locked
        ? 'Locked'
        : null;

  return (
    <Window width={420} height={240}>
      <Window.Content>
        <Stack g={0.75}>
          <Stack.Item grow basis={0} minWidth={0}>
            <Section fill title="Field Energy">
              <Box textAlign="center" mb={0.5}>
                <RoundGauge
                  value={Math.max(0, Math.min(maxSafe, power))}
                  minValue={0}
                  maxValue={maxSafe}
                  size={1.6}
                  format={() => ''}
                  ranges={{
                    bad: [0, maxSafe * 0.2],
                    average: [maxSafe * 0.2, maxSafe * 0.5],
                    good: [maxSafe * 0.5, maxSafe],
                  }}
                />
              </Box>
              <ProgressBar
                value={power}
                minValue={0}
                maxValue={maxSafe}
                ranges={{
                  bad: [0, maxSafe * 0.2],
                  average: [maxSafe * 0.2, maxSafe * 0.5],
                  good: [maxSafe * 0.5, maxSafe],
                }}
              >
                <Box fontFamily="monospace">
                  {(power / 1000).toFixed(1)} / {(maxpower / 1000).toFixed(1)}{' '}
                  kW
                </Box>
              </ProgressBar>
            </Section>
          </Stack.Item>

          <Stack.Item grow basis={0} minWidth={0}>
            <Section fill title="Telemetry">
              <LabeledList>
                <LabeledList.Item label="Status" color={statusColor}>
                  {statusLabel}
                </LabeledList.Item>
                <LabeledList.Item
                  label="Input"
                  color={powered ? 'good' : 'bad'}
                >
                  {powered ? 'Connected' : 'Unpowered'}
                </LabeledList.Item>
                <LabeledList.Item label="Max Draw">
                  <Box fontFamily="monospace">
                    {(draw / 1000).toFixed(1)} kW
                  </Box>
                </LabeledList.Item>
                <LabeledList.Item label="Current">
                  <Box fontFamily="monospace">
                    {(current_draw / 1000).toFixed(1)} kW
                  </Box>
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>
        </Stack>

        <HazardBox>
          <LabeledList>
            <LabeledList.Item
              label="Field Emitter"
              labelColor="white"
              buttons={
                isRunning ? (
                  <Button.Confirm
                    width={9}
                    textAlign="center"
                    color="bad"
                    icon="power-off"
                    confirmContent="Shut Down?"
                    onClick={() => act('toggle')}
                  >
                    Shut Down
                  </Button.Confirm>
                ) : (
                  <Button
                    width={9}
                    textAlign="center"
                    color="good"
                    icon="power-off"
                    disabled={!anchored || !powered}
                    tooltip={blockedReason || undefined}
                    onClick={() => act('toggle')}
                  >
                    Activate
                  </Button>
                )
              }
            >
              <Box inline color={isRunning ? 'good' : 'average'} bold>
                {isRunning ? 'Engaged' : blockedReason || 'Standby'}
              </Box>
            </LabeledList.Item>
          </LabeledList>
        </HazardBox>
      </Window.Content>
    </Window>
  );
};
