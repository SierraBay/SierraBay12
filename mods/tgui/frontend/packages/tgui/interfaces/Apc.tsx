import { useBackend } from '../backend';
import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
} from '../components';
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

const ScadaBusMimic = (props: { data: ApcData }) => {
  const {
    isOperating,
    externalPower,
    powerCellStatus,
    chargingStatus,
    totalLoad,
    totalCharging,
    shorted,
    powerChannels = [],
  } = props.data;

  const hasCellPower = powerCellStatus !== null && powerCellStatus > 0;
  const gridColor =
    externalPower === 2
      ? '#4cd964'
      : externalPower === 1
        ? '#f2a93b'
        : '#ff3b30';
  const gridLabel =
    externalPower === 2 ? 'GOOD' : externalPower === 1 ? 'LOW' : 'NONE';
  const breakerColor = isOperating && !shorted ? '#4cd964' : '#ff3b30';
  const busEnergized =
    isOperating && !shorted && (externalPower > 0 || hasCellPower);
  const busColor = shorted
    ? '#ff3b30'
    : busEnergized
      ? '#4dc3ff'
      : '#4a5568';
  const cellColor =
    powerCellStatus === null
      ? '#ff3b30'
      : chargingStatus === 1
        ? '#f2a93b'
        : chargingStatus > 1 || powerCellStatus >= 50
          ? '#4cd964'
          : powerCellStatus >= 25
            ? '#f2a93b'
            : '#ff3b30';
  const cellLinkColor = chargingStatus === 1 ? '#f2a93b' : busColor;

  const channelX = [86, 250, 414];

  return (
    <Box
      style={{
        'background-color': '#05080b',
        border: '1px solid #2b3a4a',
      }}
    >
      <svg
        viewBox="0 0 500 118"
        width="100%"
        height="118"
        style={{ display: 'block' }}
      >
        <defs>
          <pattern
            id="apc-scada-grid"
            width="16"
            height="16"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 16 0 L 0 0 0 16"
              fill="none"
              stroke="#12202d"
              stroke-width="0.75"
            />
          </pattern>
        </defs>
        <rect x="0" y="0" width="500" height="118" fill="url(#apc-scada-grid)" />

        {/* Horizontal & vertical bus interconnections */}
        <line
          x1="134"
          y1="22"
          x2="192"
          y2="22"
          stroke={externalPower > 0 ? gridColor : '#4a5568'}
          stroke-width="2"
        />
        <line
          x1="308"
          y1="22"
          x2="366"
          y2="22"
          stroke={cellLinkColor}
          stroke-width="2"
        />
        <line
          x1="250"
          y1="36"
          x2="250"
          y2="44"
          stroke={busColor}
          stroke-width="2"
        />

        {/* Main distribution busbar */}
        <line
          x1="66"
          y1="52"
          x2="208"
          y2="52"
          stroke={busColor}
          stroke-width="2.5"
        />
        <line
          x1="292"
          y1="52"
          x2="434"
          y2="52"
          stroke={busColor}
          stroke-width="2.5"
        />
        <line
          x1="66"
          y1="48"
          x2="66"
          y2="56"
          stroke={busColor}
          stroke-width="2"
        />
        <line
          x1="434"
          y1="48"
          x2="434"
          y2="56"
          stroke={busColor}
          stroke-width="2"
        />

        {/* Grid Feed */}
        <rect
          x="18"
          y="8"
          width="116"
          height="28"
          fill="#0b1117"
          stroke={gridColor}
          stroke-width="1.5"
        />
        <text
          x="76"
          y="20"
          fill="#9ab0c4"
          font-size="8.5"
          font-family="monospace"
          text-anchor="middle"
        >
          EXTERNAL GRID
        </text>
        <text
          x="76"
          y="31"
          fill={gridColor}
          font-size="9.5"
          font-weight="bold"
          font-family="monospace"
          text-anchor="middle"
        >
          {gridLabel}
        </text>
        <circle
          cx="134"
          cy="22"
          r="2"
          fill={externalPower > 0 ? gridColor : '#4a5568'}
        />

        {/* Main Breaker */}
        <rect
          x="192"
          y="8"
          width="116"
          height="28"
          fill="#0b1117"
          stroke={breakerColor}
          stroke-width="1.5"
        />
        <text
          x="250"
          y="20"
          fill="#9ab0c4"
          font-size="8.5"
          font-family="monospace"
          text-anchor="middle"
        >
          MAIN BREAKER
        </text>
        <text
          x="250"
          y="31"
          fill={breakerColor}
          font-size="9.5"
          font-weight="bold"
          font-family="monospace"
          text-anchor="middle"
        >
          {shorted ? 'SHORTED' : isOperating ? 'ON' : 'OFF'}
        </text>
        <circle cx="192" cy="22" r="2" fill={breakerColor} />
        <circle cx="308" cy="22" r="2" fill={cellLinkColor} />
        <circle cx="250" cy="36" r="2" fill={busColor} />

        {/* Power Cell */}
        <rect
          x="366"
          y="8"
          width="116"
          height="28"
          fill="#0b1117"
          stroke={cellColor}
          stroke-width="1.5"
        />
        <text
          x="424"
          y="20"
          fill="#9ab0c4"
          font-size="8.5"
          font-family="monospace"
          text-anchor="middle"
        >
          CELL {powerCellStatus === null ? 'NONE' : `${powerCellStatus}%`}
        </text>
        <text
          x="424"
          y="31"
          fill={cellColor}
          font-size="9"
          font-weight="bold"
          font-family="monospace"
          text-anchor="middle"
        >
          {powerCellStatus === null
            ? 'REMOVED'
            : chargingStatus > 1
              ? 'FULL'
              : chargingStatus === 1
                ? totalCharging > 0
                  ? `CHARGING +${totalCharging}W`
                  : 'CHARGING'
                : externalPower === 0 && isOperating && !shorted && hasCellPower
                  ? 'DISCHARGING'
                  : 'STANDBY'}
        </text>
        <circle cx="366" cy="22" r="2" fill={cellColor} />

        {/* 3 Channel Feeders */}
        {powerChannels.map((ch, idx) => {
          const cx = channelX[idx] ?? 250;
          const active = busEnergized && Boolean(ch.active);
          const tempOff = !ch.active && ch.status === 1;
          const chColor = active
            ? '#4cd964'
            : tempOff
              ? '#f2a93b'
              : '#ff3b30';
          const lineColor = busEnergized
            ? active
              ? '#4cd964'
              : '#4a5568'
            : '#2c3e50';
          const startY = idx === 1 ? 60 : 52;

          return (
            <g key={ch.id}>
              {idx !== 1 && <circle cx={cx} cy="52" r="2" fill={busColor} />}
              <line
                x1={cx}
                y1={startY}
                x2={cx}
                y2="77"
                stroke={lineColor}
                stroke-width="2"
              />
              <circle
                cx={cx}
                cy="74"
                r="2.5"
                fill={active ? '#4cd964' : '#05080b'}
                stroke={chColor}
                stroke-width="1.5"
              />
              <rect
                x={cx - 68}
                y="78"
                width="136"
                height="32"
                fill="#0b1117"
                stroke={active ? '#3a6b4c' : tempOff ? '#6b5328' : '#4a2626'}
                stroke-width="1.5"
              />
              <text
                x={cx}
                y="91"
                fill="#c8d6e5"
                font-size="9"
                font-weight="bold"
                font-family="monospace"
                text-anchor="middle"
              >
                {ch.title.toUpperCase()} · {ch.powerLoad}W
              </text>
              <text
                x={cx}
                y="104"
                fill={chColor}
                font-size="9"
                font-weight="bold"
                font-family="monospace"
                text-anchor="middle"
              >
                {active
                  ? `ON (${ch.auto ? 'AUTO' : 'MAN'})`
                  : tempOff
                    ? 'OFF (NO PWR)'
                    : `OFF (${ch.auto ? 'AUTO' : 'MAN'})`}
              </text>
            </g>
          );
        })}

        {/* Central Bus Load Badge (drawn last so no lines cross text) */}
        <rect
          x="208"
          y="44"
          width="84"
          height="16"
          rx="2"
          fill="#080e14"
          stroke={busColor}
          stroke-width="1"
        />
        <text
          x="250"
          y="55"
          fill={busEnergized ? '#4dc3ff' : '#7f8c8d'}
          font-size="9.5"
          font-weight="bold"
          font-family="monospace"
          text-anchor="middle"
        >
          {totalLoad} W
        </text>
      </svg>
    </Box>
  );
};

export const Apc = (props, context) => {
  const { act, data } = useBackend<ApcData>(context);
  const {
    locked,
    isOperating,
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

  return (
    <Window width={520} height={siliconUser ? 532 : 478}>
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
            <Stack.Item>
              <Section
                title="Power Distribution"
                buttons={
                  <Stack align="center">
                    {Boolean(shorted) && (
                      <Stack.Item>
                        <Box inline bold color="bad" mr={1}>
                          SHORTED
                        </Box>
                      </Stack.Item>
                    )}
                    {Boolean(locked) && !siliconUser && (
                      <Stack.Item>
                        <Box inline color="label" fontSize="11px" mr={1}>
                          Swipe ID card to unlock ·
                        </Box>
                      </Stack.Item>
                    )}
                    <Stack.Item>
                      <Box inline bold color={locked ? 'bad' : 'good'}>
                        {locked ? 'LOCKED' : 'UNLOCKED'}
                      </Box>
                    </Stack.Item>
                    {Boolean(siliconUser) && (
                      <Stack.Item>
                        <Button
                          ml={1}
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
                <ScadaBusMimic data={data} />
              </Section>
            </Stack.Item>

            <Stack.Item>
              <Section title="Power Status">
                <LabeledList>
                  <LabeledList.Item label="Main Breaker">
                    {canControl ? (
                      <>
                        <Button
                          icon="power-off"
                          selected={Boolean(isOperating)}
                          color={isOperating ? 'good' : undefined}
                          content="On"
                          onClick={() => !isOperating && act('breaker')}
                        />
                        <Button
                          icon="times"
                          selected={!isOperating}
                          color={!isOperating ? 'bad' : undefined}
                          content="Off"
                          onClick={() => Boolean(isOperating) && act('breaker')}
                        />
                      </>
                    ) : (
                      <Box bold color={isOperating ? 'good' : 'bad'}>
                        {isOperating ? 'On' : 'Off'}
                      </Box>
                    )}
                  </LabeledList.Item>
                  <LabeledList.Item label="Power Cell">
                    {powerCellStatus === null ? (
                      <Box bold color="bad">
                        Removed
                      </Box>
                    ) : (
                      <Stack align="center">
                        <Stack.Item grow>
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
                        </Stack.Item>
                        <Stack.Item>
                          <Box
                            bold
                            mx={1}
                            color={
                              chargingStatus > 1
                                ? 'good'
                                : chargingStatus === 1
                                  ? 'average'
                                  : 'bad'
                            }
                          >
                            {chargingStatus > 1
                              ? 'Full'
                              : chargingStatus === 1
                                ? 'Charging'
                                : 'Not Charging'}
                          </Box>
                        </Stack.Item>
                        {canControl && (
                          <Stack.Item>
                            <Button
                              icon="sync"
                              selected={Boolean(chargeMode)}
                              color={chargeMode ? 'good' : undefined}
                              content="Auto"
                              onClick={() => !chargeMode && act('cmode')}
                            />
                            <Button
                              icon="times"
                              selected={!chargeMode}
                              color={!chargeMode ? 'bad' : undefined}
                              content="Off"
                              onClick={() =>
                                Boolean(chargeMode) && act('cmode')
                              }
                            />
                          </Stack.Item>
                        )}
                      </Stack>
                    )}
                  </LabeledList.Item>
                  <LabeledList.Item label="Cover Lock">
                    {canControl ? (
                      <>
                        <Button
                          icon="lock"
                          selected={Boolean(coverLocked)}
                          color={coverLocked ? 'good' : undefined}
                          content="Engaged"
                          onClick={() => !coverLocked && act('lock')}
                        />
                        <Button
                          icon="lock-open"
                          selected={!coverLocked}
                          color={!coverLocked ? 'average' : undefined}
                          content="Disengaged"
                          onClick={() => Boolean(coverLocked) && act('lock')}
                        />
                      </>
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
                  <Stack align="center">
                    <Stack.Item>
                      <Box bold color="label">
                        Total: {totalLoad} W
                      </Box>
                    </Stack.Item>
                    {totalCharging > 0 && (
                      <Stack.Item>
                        <Box bold color="average" ml={1}>
                          (Chg: {totalCharging} W)
                        </Box>
                      </Stack.Item>
                    )}
                  </Stack>
                }
              >
                <LabeledList>
                  {powerChannels.map((ch) => {
                    const isManualOn = ch.status === 1 || ch.status === 3;
                    const isManualOff = ch.status === 0;
                    const tempOff = !ch.active && ch.status === 1;

                    return (
                      <LabeledList.Item key={ch.id} label={ch.title}>
                        <Stack align="center">
                          <Stack.Item width="64px" textAlign="right" mr={2}>
                            <Box bold>{ch.powerLoad} W</Box>
                          </Stack.Item>
                          <Stack.Item grow>
                            <Box
                              inline
                              bold
                              color={
                                ch.active
                                  ? 'good'
                                  : tempOff
                                    ? 'average'
                                    : 'bad'
                              }
                            >
                              {ch.active ? 'On' : 'Off'}
                            </Box>{' '}
                            <Box inline color="label">
                              (
                              {tempOff
                                ? 'No Power'
                                : ch.auto
                                  ? 'Auto'
                                  : 'Manual'}
                              )
                            </Box>
                          </Stack.Item>
                          {canControl && (
                            <Stack.Item>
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
                                icon="times"
                                selected={isManualOff}
                                color={isManualOff ? 'bad' : undefined}
                                content="Off"
                                onClick={() =>
                                  act('channel', { id: ch.id, val: 0 })
                                }
                              />
                            </Stack.Item>
                          )}
                        </Stack>
                      </LabeledList.Item>
                    );
                  })}
                </LabeledList>
              </Section>
            </Stack.Item>

            {Boolean(siliconUser) && (
              <Stack.Item>
                <Section title="System Overrides">
                  <Button
                    icon="lightbulb"
                    color="bad"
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
