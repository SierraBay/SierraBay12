import {
  Box,
  Button,
  Icon,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { type NTOSData, NtosWindow } from '../layouts/NtosWindow';

type CarpRacer = {
  num: number;
  color_name: string;
  html_color: string;
  bet_total: number;
  pct: number;
  done?: BooleanLike;
  is_my_bet?: BooleanLike;
};

type FinishEntry = {
  place: string;
  num: number;
  color_name: string;
  html_color: string;
};

type BetFeedback = {
  text: string;
  tone: 'good' | 'bad';
};

export type NtosCarpRacingData = NTOSData & {
  race_available?: BooleanLike;
  race_state?: number;
  status_text?: string;
  status_class?: 'good' | 'average' | 'bad' | string;
  seconds_left?: number;
  winner_num?: number | null;
  winner_name?: string | null;
  winner_color?: string | null;
  betting_open?: BooleanLike;
  bets_closed?: BooleanLike;
  bet_amounts?: number[];
  total_pool?: number;
  racers?: CarpRacer[];
  finish_order?: FinishEntry[];
  has_account?: BooleanLike;
  auth_message?: string;
  account_name?: string;
  account_balance?: number;
  my_carp?: number;
  my_carp_name?: string;
  my_carp_color?: string;
  my_amount?: number;
  min_bet?: number;
  max_bet?: number;
  last_bet_result?: BetFeedback | null;
};

const STATE_IDLE = 0;
const STATE_BETTING = 1;
const STATE_COUNTDOWN = 2;
const STATE_RACING = 3;
const STATE_FINISHED = 4;

function getStatusIcon(raceState?: number): string {
  switch (raceState) {
    case STATE_IDLE:
      return 'hourglass-half';
    case STATE_BETTING:
      return 'coins';
    case STATE_COUNTDOWN:
      return 'flag-checkered';
    case STATE_RACING:
      return 'rocket';
    case STATE_FINISHED:
      return 'trophy';
    default:
      return 'info-circle';
  }
}

export const NtosCarpRacing = () => {
  const { act, data } = useBackend<NtosCarpRacingData>();
  const {
    race_available,
    race_state,
    status_text = 'Preparing next race...',
    status_class = 'average',
    betting_open,
    bets_closed,
    bet_amounts = [50, 100, 250, 500, 1000],
    total_pool = 0,
    racers = [],
    finish_order = [],
    has_account,
    auth_message = 'No ID card detected.',
    account_name = '',
    account_balance = 0,
    my_carp = 0,
    my_carp_name = '',
    my_carp_color = '',
    my_amount = 0,
    last_bet_result,
  } = data;

  const canPlaceBet = Boolean(betting_open && has_account && !my_carp);

  return (
    <NtosWindow width={560} height={600} title="Carp Racing">
      <NtosWindow.Content scrollable>
        {!race_available ? (
          <NoticeBox danger>
            <Icon name="exclamation-triangle" mr={0.5} />
            Races are currently unavailable. Please try again later.
          </NoticeBox>
        ) : (
          <Stack vertical g={1}>
            <Stack.Item>
              {status_class === 'good' ? (
                <NoticeBox mb={0} success textAlign="center">
                  <Icon name={getStatusIcon(race_state)} mr={0.75} />
                  <b>{status_text}</b>
                </NoticeBox>
              ) : status_class === 'bad' ? (
                <NoticeBox mb={0} danger textAlign="center">
                  <Icon name={getStatusIcon(race_state)} mr={0.75} />
                  <b>{status_text}</b>
                </NoticeBox>
              ) : (
                <NoticeBox mb={0} warning textAlign="center">
                  <Icon name={getStatusIcon(race_state)} mr={0.75} />
                  <b>{status_text}</b>
                </NoticeBox>
              )}
            </Stack.Item>

            <Stack.Item>
              {has_account ? (
                <Section>
                  <Stack align="center" justify="space-between" wrap g={1}>
                    <Stack.Item minWidth={0}>
                      <Icon name="id-card" mr={0.5} color="good" />
                      <Box as="span" style={{ overflowWrap: 'anywhere' }}>
                        {account_name}
                      </Box>
                    </Stack.Item>
                    <Stack.Item>
                      <Box as="span" color="label">
                        Balance:{' '}
                      </Box>
                      <Box as="span" bold color="good">
                        {account_balance}T
                      </Box>
                    </Stack.Item>
                  </Stack>
                </Section>
              ) : (
                <NoticeBox warning mb={0}>
                  <Icon name="id-card" mr={0.5} />
                  {auth_message}
                </NoticeBox>
              )}
            </Stack.Item>

            {last_bet_result?.text && (
              <Stack.Item>
                <NoticeBox
                  mb={0}
                  color={last_bet_result.tone === 'good' ? 'good' : 'bad'}
                >
                  <Stack align="center" justify="space-between" g={1}>
                    <Stack.Item
                      minWidth={0}
                      grow
                      style={{ overflowWrap: 'anywhere' }}
                    >
                      <Icon
                        name={
                          last_bet_result.tone === 'good'
                            ? 'check-circle'
                            : 'times-circle'
                        }
                        mr={0.5}
                      />
                      {last_bet_result.text}
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="times"
                        color="transparent"
                        tooltip="Dismiss"
                        onClick={() => act('dismiss_result')}
                      />
                    </Stack.Item>
                  </Stack>
                </NoticeBox>
              </Stack.Item>
            )}

            {Boolean(has_account && my_carp > 0) && (
              <Stack.Item>
                <NoticeBox success mb={0}>
                  <Icon name="star" mr={0.5} />
                  Your bet: <b>{my_amount}T</b> on{' '}
                  <Box as="span" bold color={my_carp_color || undefined}>
                    Carp #{my_carp} ({my_carp_name})
                  </Box>
                </NoticeBox>
              </Stack.Item>
            )}

            <Stack.Item>
              <Section
                title="Carps & Bets"
                buttons={
                  <Box color="label" fontSize="0.9em">
                    Pool: {total_pool}T
                  </Box>
                }
              >
                {racers.length === 0 ? (
                  <Box color="label">No racers registered yet.</Box>
                ) : (
                  <Stack vertical g={0.75}>
                    {racers.map((racer) => {
                      const isMine = Boolean(racer.is_my_bet);
                      return (
                        <Stack.Item key={racer.num}>
                          <Box
                            p={0.75}
                            backgroundColor={
                              isMine
                                ? 'rgba(46, 204, 113, 0.12)'
                                : 'rgba(0, 0, 0, 0.2)'
                            }
                            style={{
                              borderRadius: '2px',
                              border: isMine
                                ? '1px solid rgba(46, 204, 113, 0.65)'
                                : '1px solid rgba(255, 255, 255, 0.08)',
                            }}
                          >
                            <Stack vertical g={0.5}>
                              <Stack.Item>
                                <Stack align="center" g={0.75}>
                                  <Stack.Item>
                                    <Box
                                      style={{
                                        width: '10px',
                                        height: '10px',
                                        borderRadius: '50%',
                                        backgroundColor: racer.html_color,
                                      }}
                                    />
                                  </Stack.Item>
                                  <Stack.Item
                                    width="128px"
                                    minWidth={0}
                                    style={{ overflowWrap: 'anywhere' }}
                                  >
                                    <Box
                                      as="span"
                                      bold
                                      color={racer.html_color}
                                    >
                                      #{racer.num} {racer.color_name}
                                    </Box>
                                    {Boolean(racer.done) && (
                                      <span title="Finished">
                                        <Icon
                                          name="check"
                                          color="label"
                                          ml={0.5}
                                        />
                                      </span>
                                    )}
                                    {isMine && (
                                      <span title="Your bet">
                                        <Icon
                                          name="star"
                                          color="good"
                                          ml={0.5}
                                        />
                                      </span>
                                    )}
                                  </Stack.Item>
                                  <Stack.Item
                                    width="56px"
                                    textAlign="right"
                                    color="label"
                                  >
                                    {racer.bet_total}T
                                  </Stack.Item>
                                  <Stack.Item grow basis={0} minWidth={0}>
                                    <ProgressBar
                                      value={racer.pct}
                                      minValue={0}
                                      maxValue={100}
                                      color={racer.html_color}
                                    >
                                      {racer.pct}%
                                    </ProgressBar>
                                  </Stack.Item>
                                </Stack>
                              </Stack.Item>
                              {canPlaceBet && (
                                <Stack.Item>
                                  <Stack wrap g={0.5} justify="flex-end">
                                    {bet_amounts.map((amount) => (
                                      <Stack.Item key={amount}>
                                        <Button
                                          disabled={account_balance < amount}
                                          tooltip={
                                            account_balance < amount
                                              ? `Need ${amount}T in account`
                                              : `Bet ${amount}T on Carp #${racer.num}`
                                          }
                                          onClick={() =>
                                            act('place_bet', {
                                              carp_num: racer.num,
                                              bet_amount: amount,
                                            })
                                          }
                                        >
                                          {amount}T
                                        </Button>
                                      </Stack.Item>
                                    ))}
                                  </Stack>
                                </Stack.Item>
                              )}
                            </Stack>
                          </Box>
                        </Stack.Item>
                      );
                    })}
                  </Stack>
                )}
              </Section>
            </Stack.Item>

            {finish_order.length > 0 && (
              <Stack.Item>
                <Section title="Race Results">
                  <Stack vertical g={0.5}>
                    {finish_order.map((entry, idx) => (
                      <Stack.Item key={`${entry.place}-${entry.num}-${idx}`}>
                        <Stack align="center" g={0.75}>
                          <Stack.Item width="34px" bold color="average">
                            {entry.place}
                          </Stack.Item>
                          <Stack.Item>
                            <Box
                              style={{
                                width: '10px',
                                height: '10px',
                                borderRadius: '50%',
                                backgroundColor: entry.html_color,
                              }}
                            />
                          </Stack.Item>
                          <Stack.Item
                            minWidth={0}
                            color={entry.html_color}
                            style={{ overflowWrap: 'anywhere' }}
                          >
                            Carp #{entry.num} ({entry.color_name})
                          </Stack.Item>
                        </Stack>
                      </Stack.Item>
                    ))}
                  </Stack>
                </Section>
              </Stack.Item>
            )}

            {Boolean(betting_open && !has_account) && (
              <Stack.Item>
                <NoticeBox info mb={0}>
                  To place bets, insert an ID card linked to a bank account.
                </NoticeBox>
              </Stack.Item>
            )}
            {Boolean(betting_open && has_account && my_carp > 0) && (
              <Stack.Item>
                <NoticeBox info mb={0}>
                  Bet accepted. Good luck! Watch the race via cameras (network:
                  Thunderdome).
                </NoticeBox>
              </Stack.Item>
            )}
            {Boolean(bets_closed) && (
              <Stack.Item>
                <NoticeBox info mb={0}>
                  Bets are closed. Watch the race via cameras (network:
                  Thunderdome).
                </NoticeBox>
              </Stack.Item>
            )}
          </Stack>
        )}
      </NtosWindow.Content>
    </NtosWindow>
  );
};
