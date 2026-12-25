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
import { HazardBox } from './common/AirlockInstruments';

type TurretSetting = {
  category: string;
  setting: string;
  value: boolean;
};

type TurretControlData = {
  mode?: 'turret' | 'panel';
  name?: string;
  area_name?: string | null;
  access?: boolean;
  locked?: boolean;
  emagged?: boolean;
  enabled?: boolean;
  is_lethal?: boolean;
  lethal?: boolean;
  disabled?: boolean;
  raised?: boolean;
  settings?: TurretSetting[];
};

/**
 * Adapted from Goonstation TurretControl.tsx (two-button segmented Enable/Disable
 * and Stun/Lethal rows) + /tg/station PortableTurret.jsx (Button.Checkbox targeting rules).
 */
export const TurretControl = () => {
  const { act, data } = useBackend<TurretControlData>();
  const {
    mode = 'panel',
    area_name,
    access = false,
    locked = true,
    emagged = false,
    enabled = false,
    is_lethal = true,
    lethal = false,
    disabled = false,
    settings = [],
  } = data;

  const emagBannerHeight = emagged ? 38 : 0;
  const height = access
    ? 248 + settings.length * 22 + emagBannerHeight
    : 200 + emagBannerHeight;

  return (
    <Window width={340} height={Math.min(height, 490)}>
      <Window.Content>
        {emagged && (
          <NoticeBox danger>
            ERROR: Threat assessment analysis compromised.
          </NoticeBox>
        )}

        <Section title="Status">
          <LabeledList>
            {mode === 'panel' && Boolean(area_name) && (
              <LabeledList.Item label="Area">{area_name}</LabeledList.Item>
            )}
            <LabeledList.Item label="Controls" color={locked ? 'bad' : 'good'}>
              {locked ? 'Locked' : 'Unlocked'}
            </LabeledList.Item>
            <LabeledList.Item
              label="Turrets"
              color={disabled ? 'average' : enabled ? 'bad' : 'good'}
            >
              {disabled
                ? 'EMP Disabled'
                : enabled
                  ? lethal
                    ? 'Active (Lethal)'
                    : 'Active (Stun)'
                  : 'Standby'}
            </LabeledList.Item>
          </LabeledList>
        </Section>

        {!access ? (
          <NoticeBox danger>
            Behavior controls are locked. Swipe an authorized ID card to unlock.
          </NoticeBox>
        ) : (
          <>
            <HazardBox>
              <Stack vertical g={0.5}>
                <Stack.Item>
                  <Stack g={0.5}>
                    <Stack.Item grow basis={0}>
                      {enabled ? (
                        <Button
                          fluid
                          textAlign="center"
                          icon="exclamation-triangle"
                          color="bad"
                          onClick={() =>
                            act('command', { command: 'enable', value: 1 })
                          }
                        >
                          Enabled
                        </Button>
                      ) : (
                        <Button.Confirm
                          fluid
                          textAlign="center"
                          icon="exclamation-triangle"
                          confirmContent="Arm Turrets?"
                          onClick={() =>
                            act('command', { command: 'enable', value: 1 })
                          }
                        >
                          Enable
                        </Button.Confirm>
                      )}
                    </Stack.Item>
                    <Stack.Item grow basis={0}>
                      <Button
                        fluid
                        textAlign="center"
                        icon="power-off"
                        selected={!enabled}
                        onClick={() =>
                          act('command', { command: 'enable', value: 0 })
                        }
                      >
                        Disabled
                      </Button>
                    </Stack.Item>
                  </Stack>
                </Stack.Item>

                {is_lethal && (
                  <Stack.Item>
                    <Stack g={0.5}>
                      <Stack.Item grow basis={0}>
                        <Button
                          fluid
                          textAlign="center"
                          icon="bolt"
                          selected={!lethal}
                          onClick={() =>
                            act('command', { command: 'lethal', value: 0 })
                          }
                        >
                          Stun
                        </Button>
                      </Stack.Item>
                      <Stack.Item grow basis={0}>
                        {lethal ? (
                          <Button
                            fluid
                            textAlign="center"
                            icon="skull-crossbones"
                            color="bad"
                            onClick={() =>
                              act('command', { command: 'lethal', value: 1 })
                            }
                          >
                            Lethal
                          </Button>
                        ) : (
                          <Button.Confirm
                            fluid
                            textAlign="center"
                            icon="skull-crossbones"
                            confirmContent="Arm Lethal?"
                            onClick={() =>
                              act('command', { command: 'lethal', value: 1 })
                            }
                          >
                            Lethal
                          </Button.Confirm>
                        )}
                      </Stack.Item>
                    </Stack>
                  </Stack.Item>
                )}
              </Stack>
            </HazardBox>

            <Section title="Target Settings" mt={1}>
              {settings.length === 0 ? (
                <Box color="label">No targeting rules available.</Box>
              ) : (
                <Stack vertical g={0.25}>
                  {settings.map((entry) => (
                    <Stack.Item key={entry.setting}>
                      <Button.Checkbox
                        fluid
                        checked={entry.value}
                        onClick={() =>
                          act('command', {
                            command: entry.setting,
                            value: entry.value ? 0 : 1,
                          })
                        }
                      >
                        {entry.category}
                      </Button.Checkbox>
                    </Stack.Item>
                  ))}
                </Stack>
              )}
            </Section>
          </>
        )}
      </Window.Content>
    </Window>
  );
};
