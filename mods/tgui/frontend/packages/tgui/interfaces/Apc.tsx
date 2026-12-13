import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type PowerChannel = {
  id: 'eqp' | 'lgt' | 'env';
  title: string;
  powerLoad: number;
  status: number;
  active: boolean;
  auto: boolean;
};

type ApcData = {
  areaName: string;
  locked: boolean;
  isOperating: boolean;
  externalPower: number;
  powerCellStatus: number | null;
  chargeMode: boolean;
  chargingStatus: number;
  totalLoad: number;
  totalCharging: number;
  coverLocked: boolean;
  failTime: number;
  shorted: boolean;
  siliconUser: boolean;
  powerChannels: PowerChannel[];
};

export const Apc = () => {
  const { act, data } = useBackend<ApcData>();
  const {
    locked,
    isOperating,
    externalPower,
    powerCellStatus,
    chargeMode,
    chargingStatus,
    totalLoad,
    totalCharging,
    coverLocked,
    failTime,
    shorted,
    siliconUser,
    powerChannels = [],
  } = data;

  const canControl = !locked || Boolean(siliconUser);
  const extStatus =
    externalPower === 2
      ? { color: 'good', text: 'Good' }
      : externalPower === 1
        ? { color: 'average', text: 'Low' }
        : { color: 'bad', text: 'None' };

  return (
    <Window width={450} height={siliconUser ? 435 : 385}>
      <Window.Content>
        {failTime > 0 ? (
          <Section fill title="SYSTEM FAILURE">
            <NoticeBox danger>
              I/O regulators malfunction detected. Automatic reboot in{' '}
              {failTime} seconds.
            </NoticeBox>
            <Button
              icon="sync"
              color="good"
              content="Reboot Now"
              onClick={() => act('reboot')}
            />
          </Section>
        ) : (
          <Stack fill vertical>
            {Boolean(shorted) && (
              <Stack.Item>
                <NoticeBox danger mb={0}>
                  Area power network shorted. Main breaker locked off.
                </NoticeBox>
              </Stack.Item>
            )}
            <Stack.Item>
              <Section
                title="Power Status"
                buttons={
                  <Stack align="center" g={0.75}>
                    <Stack.Item>
                      <Box inline color={locked ? 'bad' : 'good'} bold>
                        {locked ? 'Locked' : 'Unlocked'}
                      </Box>
                    </Stack.Item>
                    {Boolean(siliconUser) && (
                      <Stack.Item>
                        <Button
                          icon={locked ? 'lock' : 'lock-open'}
                          selected={!locked}
                          content={locked ? 'Unlock' : 'Lock'}
                          onClick={() => act('toggleaccess')}
                        />
                      </Stack.Item>
                    )}
                  </Stack>
                }
              >
                <LabeledList>
                  <LabeledList.Item label="Main Breaker">
                    {canControl ? (
                      <Button
                        icon={isOperating ? 'power-off' : 'times'}
                        color={isOperating ? 'good' : 'bad'}
                        selected={Boolean(isOperating)}
                        content={isOperating ? 'On' : 'Off'}
                        onClick={() => act('breaker')}
                      />
                    ) : (
                      <Box bold color={isOperating ? 'good' : 'bad'}>
                        {isOperating ? 'On' : 'Off'}
                      </Box>
                    )}
                  </LabeledList.Item>
                  <LabeledList.Item label="External Power">
                    <Box bold color={extStatus.color}>
                      {extStatus.text}
                    </Box>
                  </LabeledList.Item>
                  <LabeledList.Item label="Power Cell">
                    {powerCellStatus === null ? (
                      <Box bold color="bad">
                        Removed
                      </Box>
                    ) : (
                      <ProgressBar
                        value={powerCellStatus / 100}
                        ranges={{
                          good: [0.5, Infinity],
                          average: [0.25, 0.5],
                          bad: [-Infinity, 0.25],
                        }}
                      >
                        {powerCellStatus}%
                      </ProgressBar>
                    )}
                  </LabeledList.Item>
                  <LabeledList.Item label="Charge Mode">
                    <Stack align="center" justify="space-between">
                      <Stack.Item>
                        {canControl ? (
                          <Button
                            icon={chargeMode ? 'sync' : 'times'}
                            selected={Boolean(chargeMode)}
                            color={chargeMode ? 'good' : 'bad'}
                            content={chargeMode ? 'Auto' : 'Off'}
                            onClick={() => act('cmode')}
                          />
                        ) : (
                          <Box bold color={chargeMode ? 'good' : 'bad'}>
                            {chargeMode ? 'Auto' : 'Off'}
                          </Box>
                        )}
                      </Stack.Item>
                      <Stack.Item>
                        <Box
                          bold
                          color={
                            chargingStatus > 1
                              ? 'good'
                              : chargingStatus === 1
                                ? 'average'
                                : 'bad'
                          }
                        >
                          {chargingStatus > 1
                            ? 'Full Charge'
                            : chargingStatus === 1
                              ? totalCharging > 0
                                ? `Charging (+${totalCharging} W)`
                                : 'Charging'
                              : 'Not Charging'}
                        </Box>
                      </Stack.Item>
                    </Stack>
                  </LabeledList.Item>
                  <LabeledList.Item label="Cover Lock">
                    {canControl ? (
                      <Button
                        icon={coverLocked ? 'lock' : 'lock-open'}
                        selected={Boolean(coverLocked)}
                        color={coverLocked ? undefined : 'average'}
                        content={coverLocked ? 'Engaged' : 'Disengaged'}
                        onClick={() => act('lock')}
                      />
                    ) : (
                      <Box bold color={coverLocked ? 'good' : 'average'}>
                        {coverLocked ? 'Engaged' : 'Disengaged'}
                      </Box>
                    )}
                  </LabeledList.Item>
                </LabeledList>
              </Section>
            </Stack.Item>

            <Stack.Item grow>
              <Section
                fill
                title="Power Channels"
                buttons={
                  <Box bold color="label">
                    Total Load: {totalLoad} W
                  </Box>
                }
              >
                <LabeledList>
                  {powerChannels.map((ch) => {
                    const isManualOn = ch.status === 1 || ch.status === 3;
                    const isManualOff = ch.status === 0;
                    const tempOff = !ch.active && ch.status === 1;

                    return (
                      <LabeledList.Item
                        key={ch.id}
                        label={ch.title}
                        buttons={
                          canControl && (
                            <>
                              <Button
                                icon="power-off"
                                selected={isManualOn}
                                color={
                                  isManualOn
                                    ? ch.active
                                      ? 'good'
                                      : 'average'
                                    : undefined
                                }
                                content="On"
                                onClick={() =>
                                  act('channel', { id: ch.id, val: 1 })
                                }
                              />
                              <Button
                                icon="sync"
                                selected={ch.auto}
                                color={
                                  ch.auto
                                    ? ch.active
                                      ? 'good'
                                      : 'average'
                                    : undefined
                                }
                                content="Auto"
                                onClick={() =>
                                  act('channel', { id: ch.id, val: 2 })
                                }
                              />
                              <Button
                                icon="times"
                                selected={isManualOff}
                                color={isManualOff ? 'bad' : undefined}
                                content="Off"
                                onClick={() =>
                                  act('channel', { id: ch.id, val: 0 })
                                }
                              />
                            </>
                          )
                        }
                      >
                        <Box
                          inline
                          bold
                          width="55px"
                          color={
                            ch.active ? 'good' : tempOff ? 'average' : 'bad'
                          }
                        >
                          {ch.active ? 'On' : 'Off'}
                        </Box>
                        <Box inline color="label">
                          {ch.powerLoad} W
                          {tempOff ? ' (No Power)' : ch.auto ? ' (Auto)' : ''}
                        </Box>
                      </LabeledList.Item>
                    );
                  })}
                </LabeledList>
              </Section>
            </Stack.Item>

            {Boolean(siliconUser) && (
              <Stack.Item>
                <Section>
                  <Button
                    fluid
                    icon="lightbulb"
                    color="bad"
                    textAlign="center"
                    content="Overload Lighting Circuit"
                    onClick={() => act('overload')}
                  />
                </Section>
              </Stack.Item>
            )}
          </Stack>
        )}
      </Window.Content>
    </Window>
  );
};
