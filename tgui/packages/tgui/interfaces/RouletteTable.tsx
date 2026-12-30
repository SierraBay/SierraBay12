import {
  Box,
  Button,
  Icon,
  NoticeBox,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import { type BooleanLike, classes } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import {
  formatRouletteBet,
  getRouletteColorLabel,
  getRouletteNumberColor,
  ROULETTE_CHIP_DENOMINATIONS,
} from './common/roulette';

export type RouletteBetEntry = {
  type: string;
  amount: number;
  is_mine?: BooleanLike;
  bettor_name: string;
};

export type RouletteTableData = {
  locked?: BooleanLike;
  last_result?: number;
  result_history?: number[];
  selected_amount?: number;
  bets?: RouletteBetEntry[];
  total_bet?: number;
  is_ghost?: BooleanLike;
  hand_money?: number;
  bank_balance?: number;
};

const ROW_TOP = [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36] as const;
const ROW_MID = [2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35] as const;
const ROW_BOT = [1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34] as const;

const DOZEN_BETS = [
  { type: 'dozen1', label: '1st 12' },
  { type: 'dozen2', label: '2nd 12' },
  { type: 'dozen3', label: '3rd 12' },
] as const;

const OUTSIDE_BETS = [
  { type: 'low', label: '1–18', className: 'Roulette__cell-btn--outside' },
  { type: 'even', label: 'EVEN', className: 'Roulette__cell-btn--outside' },
  { type: 'red', label: 'RED', className: 'Roulette__cell-btn--red' },
  { type: 'black', label: 'BLACK', className: 'Roulette__cell-btn--black' },
  { type: 'odd', label: 'ODD', className: 'Roulette__cell-btn--outside' },
  { type: 'high', label: '19–36', className: 'Roulette__cell-btn--outside' },
] as const;

const PAYOUT_ROWS = [
  ['Straight', '35:1'],
  ['Dozen / Column', '2:1'],
  ['Red / Black', '1:1'],
  ['Even / Odd', '1:1'],
  ['1–18 / 19–36', '1:1'],
] as const;

type BoardProps = {
  boardDisabled: boolean;
  isGhost: boolean;
  handMoney: number;
  selectedAmount: number;
  lastResult: number;
};

const ChipSelectorSection = ({
  boardDisabled,
  isGhost,
  handMoney,
  selectedAmount,
}: Omit<BoardProps, 'lastResult'>) => {
  const { act } = useBackend<RouletteTableData>();
  return (
    <Section
      title="Chip Selection"
      buttons={
        !isGhost && (
          <Box bold color={handMoney < selectedAmount ? 'bad' : 'good'}>
            In hand: {handMoney}T
          </Box>
        )
      }
    >
      <Stack align="center" justify="space-between" wrap g={1}>
        <Stack.Item>
          <div className="Roulette__chips">
            {ROULETTE_CHIP_DENOMINATIONS.map((denom) => {
              const isSelected = selectedAmount === denom;
              const unaffordable = !isGhost && handMoney < denom;
              return (
                <Button
                  key={denom}
                  disabled={boardDisabled}
                  selected={isSelected}
                  className={classes([
                    'Roulette__chip',
                    `Roulette__chip--${denom}`,
                    isSelected && 'Roulette__chip--selected',
                    unaffordable &&
                      !isSelected &&
                      'Roulette__chip--unaffordable',
                  ])}
                  onClick={() => act('set_amount', { amount: denom })}
                >
                  {denom}
                </Button>
              );
            })}
          </div>
        </Stack.Item>
        {!isGhost && handMoney < selectedAmount && (
          <Stack.Item color="bad" fontSize="0.9em">
            Need {selectedAmount}T in hand to bet this chip.
          </Stack.Item>
        )}
      </Stack>
    </Section>
  );
};

const RouletteBoardSection = ({
  boardDisabled,
  selectedAmount,
  lastResult,
}: Pick<BoardProps, 'boardDisabled' | 'selectedAmount' | 'lastResult'>) => {
  const { act } = useBackend<RouletteTableData>();

  const renderNumberCell = (num: number) => {
    const color = getRouletteNumberColor(num);
    const isLast = lastResult === num;
    return (
      <td key={num}>
        <Button
          disabled={boardDisabled}
          className={classes([
            'Roulette__cell-btn',
            `Roulette__cell-btn--${color}`,
            isLast && 'Roulette__cell-btn--last',
          ])}
          onClick={() => act('place_bet', { type: `straight_${num}` })}
        >
          {num}
        </Button>
      </td>
    );
  };

  return (
    <Section title="Betting Board" fill>
      <div
        className={classes([
          'Roulette__board-wrap',
          boardDisabled && 'Roulette__board-wrap--dim',
        ])}
      >
        <table className="Roulette__board">
          <tbody>
            <tr>
              <td rowSpan={3} style={{ width: '36px' }}>
                <Button
                  disabled={boardDisabled}
                  className={classes([
                    'Roulette__cell-btn',
                    'Roulette__cell-btn--zero',
                    lastResult === 0 && 'Roulette__cell-btn--last',
                  ])}
                  onClick={() => act('place_bet', { type: 'straight_0' })}
                >
                  0
                </Button>
              </td>
              {ROW_TOP.map(renderNumberCell)}
              <td style={{ width: '38px' }}>
                <Button
                  disabled={boardDisabled}
                  className="Roulette__cell-btn Roulette__cell-btn--outside"
                  onClick={() => act('place_bet', { type: 'col3' })}
                >
                  2:1
                </Button>
              </td>
            </tr>
            <tr>
              {ROW_MID.map(renderNumberCell)}
              <td>
                <Button
                  disabled={boardDisabled}
                  className="Roulette__cell-btn Roulette__cell-btn--outside"
                  onClick={() => act('place_bet', { type: 'col2' })}
                >
                  2:1
                </Button>
              </td>
            </tr>
            <tr>
              {ROW_BOT.map(renderNumberCell)}
              <td>
                <Button
                  disabled={boardDisabled}
                  className="Roulette__cell-btn Roulette__cell-btn--outside"
                  onClick={() => act('place_bet', { type: 'col1' })}
                >
                  2:1
                </Button>
              </td>
            </tr>
            <tr>
              <td />
              {DOZEN_BETS.map((bet) => (
                <td key={bet.type} colSpan={4}>
                  <Button
                    disabled={boardDisabled}
                    className="Roulette__cell-btn Roulette__cell-btn--outside"
                    onClick={() => act('place_bet', { type: bet.type })}
                  >
                    {bet.label}
                  </Button>
                </td>
              ))}
              <td />
            </tr>
            <tr>
              <td />
              {OUTSIDE_BETS.map((bet) => (
                <td key={bet.type} colSpan={2}>
                  <Button
                    disabled={boardDisabled}
                    className={classes(['Roulette__cell-btn', bet.className])}
                    onClick={() => act('place_bet', { type: bet.type })}
                  >
                    {bet.label}
                  </Button>
                </td>
              ))}
              <td />
            </tr>
          </tbody>
        </table>
      </div>
      <Box mt={1} color="label" fontSize="0.88em">
        Martian Single-Zero · Click a square to wager <b>{selectedAmount}T</b>.
      </Box>
    </Section>
  );
};

const RouletteSidebar = ({
  bankBalance,
  lastResult,
  resultHistory,
  bets,
  totalBet,
  boardDisabled,
}: {
  bankBalance: number;
  lastResult: number;
  resultHistory: number[];
  bets: RouletteBetEntry[];
  totalBet: number;
  boardDisabled: boolean;
}) => {
  const { act } = useBackend<RouletteTableData>();
  const hasMyBets = bets.some((b) => Boolean(b.is_mine));
  const lastColor =
    lastResult >= 0 ? getRouletteNumberColor(lastResult) : 'none';

  return (
    <Stack vertical fill g={1}>
      <Stack.Item>
        <Section title="Casino Bank">
          <Box
            textAlign="center"
            fontSize="1.3em"
            bold
            color={bankBalance < 5000 ? 'bad' : 'good'}
          >
            {bankBalance}T
          </Box>
          {bankBalance === 0 && (
            <Box textAlign="center" color="bad" fontSize="0.85em">
              <Icon name="exclamation-triangle" mr={0.5} />
              BANK EMPTY — NO PAYOUTS
            </Box>
          )}
          {bankBalance > 0 && bankBalance < 5000 && (
            <Box textAlign="center" color="average" fontSize="0.85em">
              <Icon name="exclamation-triangle" mr={0.5} />
              Low funds
            </Box>
          )}
        </Section>
      </Stack.Item>

      <Stack.Item>
        <Section title="Last Number">
          {lastResult >= 0 ? (
            <Stack align="center" g={1}>
              <Stack.Item>
                <span
                  className={classes([
                    'Roulette__badge',
                    'Roulette__badge--large',
                    `Roulette__badge--${lastColor}`,
                  ])}
                >
                  {lastResult}
                </span>
              </Stack.Item>
              <Stack.Item bold>{getRouletteColorLabel(lastColor)}</Stack.Item>
            </Stack>
          ) : (
            <Box color="label">Not spun yet.</Box>
          )}
        </Section>
      </Stack.Item>

      <Stack.Item>
        <Section title="History">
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
            <Box color="label">No history yet.</Box>
          )}
        </Section>
      </Stack.Item>

      <Stack.Item grow minHeight={0}>
        <Section title={`Current Bets (${bets.length})`} fill scrollable>
          {bets.length > 0 ? (
            <>
              {bets.map((bet, idx) => (
                <div
                  key={`${bet.bettor_name}-${bet.type}-${idx}`}
                  className={classes([
                    'Roulette__bet-row',
                    Boolean(bet.is_mine) && 'Roulette__bet-row--mine',
                  ])}
                >
                  <span className="Roulette__bet-name">
                    {bet.bettor_name} — {formatRouletteBet(bet.type)}
                  </span>
                  <span className="Roulette__bet-amount">{bet.amount}T</span>
                </div>
              ))}
              <Box bold mt={0.75}>
                Total: {totalBet}T
              </Box>
            </>
          ) : (
            <Box color="label">No bets placed.</Box>
          )}
        </Section>
      </Stack.Item>

      <Stack.Item>
        <Button.Confirm
          fluid
          icon="undo"
          color="bad"
          textAlign="center"
          disabled={boardDisabled || !hasMyBets}
          confirmContent="Confirm Refund?"
          onClick={() => act('clear_bets')}
        >
          Clear my bets
        </Button.Confirm>
      </Stack.Item>

      <Stack.Item>
        <Section title="Payouts">
          <Table fontSize="0.88em">
            {PAYOUT_ROWS.map(([label, ratio]) => (
              <Table.Row key={label}>
                <Table.Cell>{label}</Table.Cell>
                <Table.Cell textAlign="right">{ratio}</Table.Cell>
              </Table.Row>
            ))}
          </Table>
        </Section>
      </Stack.Item>
    </Stack>
  );
};

export const RouletteTable = () => {
  const { data } = useBackend<RouletteTableData>();
  const locked = Boolean(data.locked);
  const isGhost = Boolean(data.is_ghost);
  const lastResult = data.last_result ?? -1;
  const resultHistory = data.result_history ?? [];
  const selectedAmount = data.selected_amount ?? 10;
  const bets = data.bets ?? [];
  const totalBet = data.total_bet ?? 0;
  const handMoney = data.hand_money ?? 0;
  const bankBalance = data.bank_balance ?? 0;
  const boardDisabled = locked || isGhost;

  return (
    <Window
      width={760}
      height={580}
      title="Roulette — Betting Table"
      theme="cardtable"
    >
      <Window.Content>
        <Stack vertical fill g={1}>
          {locked && (
            <Stack.Item>
              <NoticeBox danger mb={0}>
                <Icon name="lock" mr={0.5} />
                NO MORE BETS — wheel is spinning.
              </NoticeBox>
            </Stack.Item>
          )}
          {isGhost && (
            <Stack.Item>
              <NoticeBox info mb={0}>
                <Icon name="ghost" mr={0.5} />
                Spectating only — ghosts cannot place bets.
              </NoticeBox>
            </Stack.Item>
          )}

          <Stack.Item grow minHeight={0}>
            <Stack fill g={1}>
              <Stack.Item grow basis={0} minWidth={0}>
                <Stack vertical fill g={1}>
                  <Stack.Item>
                    <ChipSelectorSection
                      boardDisabled={boardDisabled}
                      isGhost={isGhost}
                      handMoney={handMoney}
                      selectedAmount={selectedAmount}
                    />
                  </Stack.Item>
                  <Stack.Item grow minHeight={0}>
                    <RouletteBoardSection
                      boardDisabled={boardDisabled}
                      selectedAmount={selectedAmount}
                      lastResult={lastResult}
                    />
                  </Stack.Item>
                </Stack>
              </Stack.Item>

              <Stack.Item width="225px" minHeight={0}>
                <RouletteSidebar
                  bankBalance={bankBalance}
                  lastResult={lastResult}
                  resultHistory={resultHistory}
                  bets={bets}
                  totalBet={totalBet}
                  boardDisabled={boardDisabled}
                />
              </Stack.Item>
            </Stack>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
