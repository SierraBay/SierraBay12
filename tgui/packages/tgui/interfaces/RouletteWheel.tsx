import type { CSSProperties } from 'react';
import {
  Box,
  Button,
  Icon,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';
import { type BooleanLike, classes } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import {
  getRouletteColorLabel,
  getRouletteNumberColor,
  ROULETTE_WHEEL_SEQUENCE,
} from './common/roulette';

export type RouletteWheelData = {
  spinning?: BooleanLike;
  last_result?: number;
  result_color?: string;
  result_history?: number[];
  spin_deg?: number;
  is_ghost?: BooleanLike;
  has_table?: BooleanLike;
  table_locked?: BooleanLike;
  total_bets?: number;
  table_total?: number;
};

const WHEEL_GRADIENT = (() => {
  const step = 360 / ROULETTE_WHEEL_SEQUENCE.length;
  const stops = ROULETTE_WHEEL_SEQUENCE.map((num, idx) => {
    const color = getRouletteNumberColor(num);
    const hex =
      color === 'green' ? '#0b6e2d' : color === 'red' ? '#9f1b1b' : '#161616';
    const start = (idx * step).toFixed(2);
    const end = ((idx + 1) * step).toFixed(2);
    return `${hex} ${start}deg ${end}deg`;
  });
  return `conic-gradient(${stops.join(', ')})`;
})();

export const RouletteWheel = () => {
  const { act, data } = useBackend<RouletteWheelData>();
  const spinning = Boolean(data.spinning);
  const isGhost = Boolean(data.is_ghost);
  const hasTable = Boolean(data.has_table);
  const tableLocked = Boolean(data.table_locked);
  const lastResult = data.last_result ?? -1;
  const resultColor =
    data.result_color ||
    (lastResult >= 0 ? getRouletteNumberColor(lastResult) : 'none');
  const resultHistory = data.result_history ?? [];
  const spinDeg = data.spin_deg ?? 1440;
  const totalBets = data.total_bets ?? 0;
  const tableTotal = data.table_total ?? 0;

  const canLock = !spinning && !isGhost && hasTable && !tableLocked;
  const canSpin = !spinning && !isGhost && hasTable && tableLocked;

  const spinLabel = spinning
    ? 'Spinning…'
    : isGhost
      ? 'Ghosts cannot spin'
      : !hasTable
        ? 'No Table Nearby'
        : !tableLocked
          ? 'Lock Bets First'
          : 'SPIN THE WHEEL';

  return (
    <Window width={480} height={680} title="Roulette — Wheel" theme="cardtable">
      <Window.Content>
        <Stack vertical fill g={1}>
          {isGhost && (
            <Stack.Item>
              <NoticeBox info mb={0}>
                <Icon name="ghost" mr={0.5} />
                Spectating only — ghosts cannot spin the wheel.
              </NoticeBox>
            </Stack.Item>
          )}

          <Stack.Item>
            <Section title="Wheel">
              <div
                className="Roulette__wheel-stage"
                style={
                  {
                    '--roulette-spin-deg': `${spinDeg}deg`,
                  } as CSSProperties
                }
              >
                <div className="Roulette__wheel-rim" />
                <div
                  className={classes([
                    'Roulette__wheel-segments',
                    spinning && 'Roulette__wheel-segments--spinning',
                  ])}
                  style={{ background: WHEEL_GRADIENT }}
                />
                <div className="Roulette__wheel-hub" />
                <div className="Roulette__wheel-ball" />
              </div>
            </Section>
          </Stack.Item>

          <Stack.Item>
            {hasTable ? (
              <NoticeBox success mb={0}>
                <Icon name="check-circle" mr={0.5} />
                Table linked — {totalBets} bet{totalBets === 1 ? '' : 's'} ·{' '}
                {tableTotal}T wagered ·{' '}
                {tableLocked ? 'Bets locked' : 'Bets open'}
              </NoticeBox>
            ) : (
              <NoticeBox danger mb={0}>
                <Icon name="exclamation-triangle" mr={0.5} />
                No roulette table within range.
              </NoticeBox>
            )}
          </Stack.Item>

          <Stack.Item>
            <Section title="Result">
              <Stack align="center" justify="center" g={1.5}>
                {spinning ? (
                  <>
                    <Stack.Item>
                      <span className="Roulette__badge Roulette__badge--large Roulette__badge--none">
                        <Icon name="spinner" spin />
                      </span>
                    </Stack.Item>
                    <Stack.Item bold fontSize="1.1em">
                      SPINNING
                    </Stack.Item>
                  </>
                ) : lastResult >= 0 ? (
                  <>
                    <Stack.Item>
                      <span
                        className={classes([
                          'Roulette__badge',
                          'Roulette__badge--large',
                          `Roulette__badge--${resultColor}`,
                        ])}
                      >
                        {lastResult}
                      </span>
                    </Stack.Item>
                    <Stack.Item bold fontSize="1.1em">
                      {getRouletteColorLabel(resultColor)}
                    </Stack.Item>
                  </>
                ) : (
                  <>
                    <Stack.Item>
                      <span className="Roulette__badge Roulette__badge--large Roulette__badge--none">
                        –
                      </span>
                    </Stack.Item>
                    <Stack.Item color="label" bold>
                      AWAITING FIRST SPIN
                    </Stack.Item>
                  </>
                )}
              </Stack>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title="Controls">
              <Stack vertical g={0.75}>
                <Stack.Item>
                  <Button
                    fluid
                    textAlign="center"
                    icon={tableLocked ? 'lock' : 'unlock'}
                    selected={tableLocked}
                    disabled={!canLock}
                    onClick={() => act('lock_bets')}
                  >
                    {tableLocked ? 'Bets Locked' : 'Lock Bets'}
                  </Button>
                </Stack.Item>
                <Stack.Item>
                  <Button
                    fluid
                    textAlign="center"
                    fontSize="1.05em"
                    color="good"
                    icon={spinning ? 'spinner' : 'sync'}
                    iconSpin={spinning}
                    disabled={!canSpin}
                    onClick={() => act('spin')}
                  >
                    {spinLabel}
                  </Button>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          <Stack.Item grow minHeight={0}>
            <Section title="Recent Results" fill scrollable>
              {resultHistory.length > 0 ? (
                <div className="Roulette__history">
                  {resultHistory.map((num, idx) => (
                    <span
                      key={`${num}-${idx}`}
                      className={classes([
                        'Roulette__badge',
                        `Roulette__badge--${getRouletteNumberColor(num)}`,
                      ])}
                      title={`${num}`}
                    >
                      {num}
                    </span>
                  ))}
                </div>
              ) : (
                <Box color="label">No spins recorded yet.</Box>
              )}
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
