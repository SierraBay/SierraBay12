import type { CSSProperties } from 'react';
import {
  Box,
  Button,
  Icon,
  LabeledList,
  Section,
  Stack,
} from 'tgui-core/components';
import { type BooleanLike, classes } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

export type SlotPayoutEntry = {
  symbol: string;
  payout: number;
};

export type SlotTheme = 'pharaoh' | 'jade' | 'casino';

export type SlotMachineData = {
  theme?: SlotTheme | string;
  title?: string;
  reels?: string[];
  spinning?: BooleanLike;
  coins?: number;
  cost?: number;
  multiplier?: number;
  payouts?: SlotPayoutEntry[];
};

const MULTIPLIERS = [1, 3, 10] as const;
const STRIP_DURATIONS = ['0.38s', '0.46s', '0.54s'] as const;

const THEME_LABELS: Record<SlotTheme, string> = {
  pharaoh: 'Pharaoh Series',
  jade: 'Jade Series',
  casino: 'Classic Series',
};

const DEFAULT_TITLES: Record<SlotTheme, string> = {
  pharaoh: "Pharaoh's Treasure",
  jade: 'Jade Dragon',
  casino: 'Lady Luck',
};

function normalizeTheme(theme?: string): SlotTheme {
  if (theme === 'jade' || theme === 'casino') {
    return theme;
  }
  return 'pharaoh';
}

export const SlotMachine = () => {
  const { act, data } = useBackend<SlotMachineData>();
  const theme = normalizeTheme(data.theme);
  const title = data.title || DEFAULT_TITLES[theme];
  const reels = data.reels ?? [];
  const payouts = data.payouts ?? [];
  const spinning = Boolean(data.spinning);
  const coins = data.coins ?? 0;
  const multiplier = data.multiplier ?? 1;
  const cost = data.cost ?? 10 * multiplier;
  const canAfford = coins >= cost;
  const shortfall = Math.max(0, cost - coins);

  const stripSymbols = payouts.map((entry) => entry.symbol);
  const reelCount = Math.max(3, reels.length);

  return (
    <Window width={500} height={560} title="One Armed Bandit">
      <Window.Content>
        <Box className={classes(['SlotMachine', `SlotMachine--${theme}`])}>
          <Stack vertical fill g={1}>
            <Stack.Item>
              <div className="SlotMachine__header">
                <span className="SlotMachine__title">{title}</span>
                <span className="SlotMachine__tag">{THEME_LABELS[theme]}</span>
              </div>
            </Stack.Item>

            <Stack.Item>
              <div className="SlotMachine__reels">
                {Array.from({ length: reelCount }, (_, idx) => {
                  const symbol = reels[idx] ?? '?';
                  const hasStrip = spinning && stripSymbols.length > 0;
                  const rotated = hasStrip
                    ? [
                        ...stripSymbols.slice(idx % stripSymbols.length),
                        ...stripSymbols.slice(0, idx % stripSymbols.length),
                      ]
                    : [];
                  const doubled = [...rotated, ...rotated];

                  return (
                    <div
                      key={idx}
                      className={classes([
                        'SlotMachine__reel',
                        spinning && 'SlotMachine__reel--spinning',
                      ])}
                    >
                      {hasStrip ? (
                        <div
                          className="SlotMachine__strip"
                          style={
                            {
                              '--slot-duration':
                                STRIP_DURATIONS[idx % STRIP_DURATIONS.length],
                            } as CSSProperties
                          }
                        >
                          {doubled.map((sym, stripIdx) => (
                            <div
                              key={stripIdx}
                              className="SlotMachine__strip-item"
                            >
                              {sym}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="SlotMachine__reel-static">
                          {symbol}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </Stack.Item>

            <Stack.Item>
              <Section
                title="Payouts (3 of a kind)"
                buttons={
                  <Box color="label" fontSize="0.9em">
                    Bet: X{multiplier}
                  </Box>
                }
              >
                {payouts.length > 0 ? (
                  <div className="SlotMachine__payouts">
                    {payouts.map((entry) => (
                      <div
                        key={entry.symbol}
                        className="SlotMachine__payout-row"
                      >
                        <span className="SlotMachine__payout-symbols">
                          {entry.symbol}
                          {entry.symbol}
                          {entry.symbol}
                        </span>
                        <span className="SlotMachine__payout-value">
                          {entry.payout * multiplier}T
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <Box color="label">No payout table available.</Box>
                )}
              </Section>
            </Stack.Item>

            <Stack.Item grow minHeight={0}>
              <Section title="Controls" fill>
                <Stack vertical fill justify="space-between" g={1}>
                  <Stack.Item>
                    <LabeledList>
                      <LabeledList.Item label="Loaded Credits">
                        <Box bold color={canAfford ? 'good' : 'bad'}>
                          {coins} thalers
                        </Box>
                      </LabeledList.Item>
                      <LabeledList.Item label="Spin Price">
                        <Box bold>{cost} thalers</Box>
                      </LabeledList.Item>
                      <LabeledList.Item label="Multiplier">
                        <Stack g={0.5} wrap>
                          {MULTIPLIERS.map((m) => (
                            <Stack.Item key={m}>
                              <Button
                                selected={multiplier === m}
                                disabled={spinning}
                                onClick={() =>
                                  act('multiplier', { multiplier: m })
                                }
                              >
                                X{m}
                              </Button>
                            </Stack.Item>
                          ))}
                        </Stack>
                      </LabeledList.Item>
                    </LabeledList>
                  </Stack.Item>

                  <Stack.Item>
                    <Stack vertical g={0.5}>
                      <Stack.Item>
                        <Button
                          fluid
                          textAlign="center"
                          fontSize="1.1em"
                          color="good"
                          icon={spinning ? 'spinner' : 'play'}
                          iconSpin={spinning}
                          disabled={spinning || !canAfford}
                          onClick={() => act('spin')}
                        >
                          {spinning ? 'Spinning...' : 'Pull the arm'}
                        </Button>
                      </Stack.Item>
                      {!spinning && !canAfford && (
                        <Stack.Item color="bad" textAlign="center">
                          <Icon name="exclamation-circle" mr={0.5} />
                          Insufficient credits — insert {shortfall} more thaler
                          {shortfall === 1 ? '' : 's'}.
                        </Stack.Item>
                      )}
                      {spinning && (
                        <Stack.Item color="label" textAlign="center">
                          Reels locked until the spin completes.
                        </Stack.Item>
                      )}
                    </Stack>
                  </Stack.Item>
                </Stack>
              </Section>
            </Stack.Item>
          </Stack>
        </Box>
      </Window.Content>
    </Window>
  );
};
