import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { InterfaceLockNoticeBox } from './common/InterfaceLockNoticeBox';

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

const powerStatusMap: Record<
  number,
  { color: string; externalPowerText: string; chargingText: string }
> = {
  2: {
    color: 'good',
    externalPowerText: 'External Power',
    chargingText: 'Fully Charged',
  },
  1: {
    color: 'average',
    externalPowerText: 'Low External Power',
    chargingText: 'Charging',
  },
  0: {
    color: 'bad',
    externalPowerText: 'No External Power',
    chargingText: 'Not Charging',
  },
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
  const externalPowerStatus =
    powerStatusMap[externalPower] || powerStatusMap[0];
  const chargeInfo = powerStatusMap[chargingStatus] || powerStatusMap[0];

  if (failTime > 0) {
    return (
      <Window width={450} height={240}>
        <Window.Content>
          <NoticeBox info textAlign="center" mb={0}>
            <b>
              <h3>SYSTEM FAILURE</h3>
            </b>
            I/O regulators have malfunctioned!
            <br />
            Executing software reboot in {failTime} seconds...
            <br />
            <br />
            <Button
              icon="sync"
              content="Reboot Now"
              onClick={() => act('reboot')}
            />
          </NoticeBox>
        </Window.Content>
      </Window>
    );
  }

  return (
    <Window width={450} height={435}>
      <Window.Content scrollable>
        <InterfaceLockNoticeBox
          siliconUser={siliconUser}
          locked={locked}
          normallyLocked={locked}
          onLockStatusChange={() => act('toggleaccess')}
        />
        {Boolean(shorted) && (
          <NoticeBox danger>
            Area power network shorted. Main breaker locked off.
          </NoticeBox>
        )}
        <Section title="Power Status">
          <LabeledList>
            <LabeledList.Item
              label="Main Breaker"
              color={externalPowerStatus.color}
              buttons={
                <Button
                  icon={isOperating ? 'power-off' : 'times'}
                  content={isOperating ? 'On' : 'Off'}
                  selected={isOperating}
                  disabled={!canControl}
                  onClick={() => act('breaker')}
                />
              }
            >
              [ {externalPowerStatus.externalPowerText} ]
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
            <LabeledList.Item
              label="Charge Mode"
              color={chargeInfo.color}
              buttons={
                <Button
                  icon={chargeMode ? 'sync' : 'times'}
                  content={chargeMode ? 'Auto' : 'Off'}
                  selected={chargeMode}
                  disabled={!canControl}
                  onClick={() => act('cmode')}
                />
              }
            >
              [{' '}
              {chargeInfo.chargingText +
                (chargingStatus === 1 && totalCharging > 0
                  ? `: +${totalCharging} W`
                  : '')}{' '}
              ]
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section title="Power Channels">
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
                    <>
                      <Box
                        inline
                        mx={2}
                        color={ch.active ? 'good' : tempOff ? 'average' : 'bad'}
                      >
                        {ch.active ? 'On' : tempOff ? 'No Power' : 'Off'}
                      </Box>
                      <Button
                        icon="sync"
                        content="Auto"
                        selected={ch.auto}
                        disabled={!canControl}
                        onClick={() => act('channel', { id: ch.id, val: 2 })}
                      />
                      <Button
                        icon="power-off"
                        content="On"
                        selected={isManualOn}
                        disabled={!canControl}
                        onClick={() => act('channel', { id: ch.id, val: 1 })}
                      />
                      <Button
                        icon="times"
                        content="Off"
                        selected={isManualOff}
                        disabled={!canControl}
                        onClick={() => act('channel', { id: ch.id, val: 0 })}
                      />
                    </>
                  }
                >
                  {ch.powerLoad} W
                </LabeledList.Item>
              );
            })}
            <LabeledList.Item label="Total Load">
              <b>{totalLoad} W</b>
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section
          title="Misc"
          buttons={
            Boolean(siliconUser) && (
              <Button
                icon="lightbulb-o"
                content="Overload"
                onClick={() => act('overload')}
              />
            )
          }
        >
          <LabeledList>
            <LabeledList.Item
              label="Cover Lock"
              buttons={
                <Button
                  tooltip="APC cover can be pried open with a crowbar."
                  icon={coverLocked ? 'lock' : 'unlock'}
                  content={coverLocked ? 'Engaged' : 'Disengaged'}
                  disabled={!canControl}
                  onClick={() => act('lock')}
                />
              }
            />
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
