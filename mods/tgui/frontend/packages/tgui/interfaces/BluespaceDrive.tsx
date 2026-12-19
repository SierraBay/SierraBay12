import {
  Box,
  Button,
  Icon,
  LabeledList,
  NoticeBox,
  NumberInput,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type BluespaceDriveData = {
  no_drive?: boolean;
  energized: boolean;
  jumping: boolean;
  rotation: number;
  angle: number;
  jump_power: number;
  min_fuel: number;
  emergency_min_fuel: number;
  emergency_jump: boolean;
  rift_open: boolean;
  has_destination: boolean;
  linked: boolean;
  jump_locked: boolean;
  on_cooldown: boolean;
  cooldown_remaining: number;
  overcharged: boolean;
  near_overcharge: boolean;
  overcharge_threshold: number;
  intake_rate: number;
  fuel_contents_str: string;
  fuel_total_moles: number;
  fuel_temp_k: number;
  fuel_pres: number;
  ship_name?: string;
  ship_x?: number;
  ship_y?: number;
  dest_x?: number;
  dest_y?: number;
};

const INTAKE_RATES = [
  { rate: 1, label: 'Low', desc: '~5 mol/tick' },
  { rate: 2, label: 'Medium', desc: '~20 mol/tick' },
  { rate: 3, label: 'High', desc: '~60 mol/tick' },
];

export const BluespaceDrive = () => {
  const { act, data } = useBackend<BluespaceDriveData>();
  const {
    no_drive,
    energized,
    jumping,
    rotation = 0,
    angle = 60,
    jump_power = 0,
    min_fuel = 500,
    emergency_min_fuel = 50,
    emergency_jump,
    rift_open,
    has_destination,
    linked,
    jump_locked,
    on_cooldown,
    cooldown_remaining = 0,
    overcharged,
    near_overcharge,
    overcharge_threshold = 150,
    intake_rate = 2,
    fuel_contents_str,
    fuel_total_moles = 0,
    fuel_temp_k = 0,
    fuel_pres = 0,
    ship_name,
    ship_x,
    ship_y,
    dest_x,
    dest_y,
  } = data;

  if (no_drive) {
    return (
      <Window width={460} height={110}>
        <Window.Content>
          <NoticeBox danger>No bluespace drive detected in this area.</NoticeBox>
        </Window.Content>
      </Window>
    );
  }

  const isLowFuel =
    fuel_total_moles < min_fuel && fuel_total_moles >= emergency_min_fuel;
  const canJump =
    Boolean(has_destination) && fuel_total_moles >= emergency_min_fuel;
  const controlsLocked = Boolean(jumping) || Boolean(jump_locked);

  const statusBanner = jumping ? (
    <NoticeBox color="average" textAlign="center" bold>
      <Icon name="bolt" mr={0.75} />
      {emergency_jump
        ? 'JUMP SEQUENCE IN PROGRESS — EMERGENCY'
        : 'JUMP SEQUENCE IN PROGRESS'}
    </NoticeBox>
  ) : on_cooldown ? (
    <NoticeBox info textAlign="center" bold>
      <Icon name="clock-o" mr={0.75} />
      DRIVE COOLING DOWN — {cooldown_remaining}s remaining
    </NoticeBox>
  ) : energized ? (
    <NoticeBox color="good" textAlign="center" bold>
      <Icon name="play" mr={0.75} />
      DRIVE ENERGIZED — READY
    </NoticeBox>
  ) : (
    <NoticeBox color="grey" textAlign="center" bold>
      <Icon name="circle-o" mr={0.75} />
      STANDBY
    </NoticeBox>
  );

  return (
    <Window width={520} height={620}>
      <Window.Content scrollable>
        <Stack vertical g={1}>
          <Stack.Item>
            {statusBanner}
            {Boolean(overcharged) && (
              <NoticeBox danger>
                <Icon name="exclamation-triangle" mr={0.75} />
                OVERCHARGE DETECTED — Power cascade failure risk on jump!
              </NoticeBox>
            )}
            {!overcharged && Boolean(near_overcharge) && (
              <NoticeBox>
                <Icon name="exclamation-triangle" mr={0.75} />
                High power accumulation — approaching overcharge threshold
              </NoticeBox>
            )}
            {isLowFuel && (
              <NoticeBox danger>
                <Icon name="exclamation-triangle" mr={0.75} />
                LOW FUEL — Emergency jump only! Destination unreliable. Cooldown
                doubled.
              </NoticeBox>
            )}
          </Stack.Item>

          <Stack.Item>
            <Section title="System Status">
              <LabeledList>
                <LabeledList.Item label="Ship Link">
                  {linked ? (
                    <Box>
                      <Box as="span" color="good" bold>
                        {ship_name}
                      </Box>{' '}
                      <Box as="span" color="label">
                        ({ship_x}, {ship_y})
                      </Box>
                    </Box>
                  ) : (
                    <Box color="bad" bold>
                      NOT LINKED
                    </Box>
                  )}
                </LabeledList.Item>
                <LabeledList.Item label="Abort Lock">
                  {jump_locked ? (
                    <Box color="bad" bold>
                      LOCKED — Final approach, abort disabled
                    </Box>
                  ) : (
                    <Box color="good">Armed</Box>
                  )}
                </LabeledList.Item>
                <LabeledList.Item label="Rift Status">
                  {rift_open ? (
                    <Box color="bad" bold>
                      <Icon name="exclamation-triangle" mr={0.5} />
                      RIFT OPEN — Bluespace hazard active
                    </Box>
                  ) : (
                    <Box color="label">Sealed</Box>
                  )}
                </LabeledList.Item>
                <LabeledList.Item label="Destination">
                  {has_destination ? (
                    <Box>
                      <Box as="span" color="good">
                        Valid jump path
                      </Box>{' '}
                      <Box as="span" color="label">
                        ({dest_x}, {dest_y})
                      </Box>
                    </Box>
                  ) : (
                    <Box color="bad">No valid path</Box>
                  )}
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title="Gas Intake & Fuel">
              <LabeledList>
                <LabeledList.Item label="Intake Rate">
                  <Stack align="center" g={0.5}>
                    {INTAKE_RATES.map((item) => (
                      <Stack.Item key={item.rate}>
                        <Button
                          selected={intake_rate === item.rate}
                          disabled={controlsLocked}
                          onClick={() =>
                            act('set_intake', { rate: item.rate })
                          }
                        >
                          {item.label}
                        </Button>
                      </Stack.Item>
                    ))}
                    <Stack.Item>
                      <Box color="label" ml={0.5}>
                        {INTAKE_RATES.find((i) => i.rate === intake_rate)
                          ?.desc || '~20 mol/tick'}
                      </Box>
                    </Stack.Item>
                  </Stack>
                </LabeledList.Item>
                <LabeledList.Item label="Fuel Tank">
                  <Stack vertical g={0.5}>
                    <Stack.Item>
                      <ProgressBar
                        value={Math.min(
                          1,
                          Math.max(0, fuel_total_moles / Math.max(1, min_fuel)),
                        )}
                        color={fuel_total_moles >= min_fuel ? 'good' : 'bad'}
                      >
                        {fuel_total_moles} / {min_fuel} mol
                        {fuel_total_moles > 0
                          ? ` (${fuel_temp_k} K / ${fuel_pres} kPa)`
                          : ''}
                      </ProgressBar>
                    </Stack.Item>
                    {fuel_total_moles > 0 && Boolean(fuel_contents_str) && (
                      <Stack.Item>
                        <Box color="label" fontSize="11px">
                          {fuel_contents_str}
                        </Box>
                      </Stack.Item>
                    )}
                  </Stack>
                </LabeledList.Item>
                <LabeledList.Item label="Jump Power">
                  <ProgressBar
                    value={Math.min(
                      1,
                      Math.max(
                        0,
                        jump_power / Math.max(0.1, overcharge_threshold),
                      ),
                    )}
                    color={
                      overcharged
                        ? 'bad'
                        : near_overcharge
                          ? 'average'
                          : 'good'
                    }
                  >
                    {jump_power} / {overcharge_threshold} BSU
                    {overcharged
                      ? ' — OVERCHARGE'
                      : near_overcharge
                        ? ' — HIGH'
                        : ''}
                  </ProgressBar>
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title="Jump Parameters & Controls">
              <LabeledList>
                <LabeledList.Item label="Rotation">
                  <NumberInput
                    value={rotation}
                    minValue={0}
                    maxValue={359}
                    step={1}
                    unit="°"
                    width="80px"
                    disabled={controlsLocked}
                    onChange={(value) => act('set_rotation', { value })}
                  />
                </LabeledList.Item>
                <LabeledList.Item label="Angle">
                  <NumberInput
                    value={angle}
                    minValue={1}
                    maxValue={89}
                    step={1}
                    unit="°"
                    width="80px"
                    disabled={controlsLocked}
                    onChange={(value) => act('set_angle', { value })}
                  />
                </LabeledList.Item>
                <LabeledList.Item label="Controls">
                  {jumping ? (
                    <Stack align="center" g={1}>
                      <Stack.Item>
                        <Button
                          icon="exclamation-triangle"
                          color="bad"
                          disabled={Boolean(jump_locked)}
                          onClick={() => act('abort')}
                        >
                          ABORT JUMP
                        </Button>
                      </Stack.Item>
                      {Boolean(jump_locked) && (
                        <Stack.Item>
                          <Box color="bad">(abort sequence locked)</Box>
                        </Stack.Item>
                      )}
                    </Stack>
                  ) : (
                    <Stack wrap g={0.75} align="center">
                      <Stack.Item>
                        <Button
                          icon="power-off"
                          color={energized ? 'good' : undefined}
                          disabled={Boolean(jump_locked)}
                          onClick={() => act('toggle_energized')}
                        >
                          {energized ? 'De-energize' : 'Energize'}
                        </Button>
                      </Stack.Item>
                      <Stack.Item>
                        <Button.Confirm
                          icon="trash"
                          confirmContent="Confirm Purge?"
                          disabled={!(fuel_total_moles > 0 || jump_power > 0)}
                          onClick={() => act('purge')}
                        >
                          Purge Charge
                        </Button.Confirm>
                      </Stack.Item>
                      {Boolean(energized) && !on_cooldown && (
                        <Stack.Item>
                          <Button
                            icon="rocket"
                            color={
                              isLowFuel || overcharged ? 'bad' : 'good'
                            }
                            disabled={!canJump}
                            onClick={() => act('jump')}
                          >
                            {isLowFuel ? 'EMERGENCY JUMP' : 'INITIATE JUMP'}
                          </Button>
                        </Stack.Item>
                      )}
                    </Stack>
                  )}
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
