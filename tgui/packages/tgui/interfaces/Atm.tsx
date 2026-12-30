import { useState } from 'react';
import {
  Box,
  Button,
  Divider,
  Input,
  LabeledList,
  NoticeBox,
  NumberInput,
  Section,
  Stack,
  Table,
  Tabs,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type TransactionEntry = {
  date: string;
  time: string;
  target: string;
  purpose: string;
  amount: number;
  source: string;
};

type AtmData = {
  machine_id: string;
  emagged: boolean;
  held_card: string | null;
  ticks_left_locked_down: number;
  account_security_level: number;
  currency: string;
  authenticated: boolean;
  owner_name?: string;
  account_number?: number;
  money?: number;
  suspended?: boolean;
  security_level?: number;
  transaction_log?: TransactionEntry[];
};

const QUICK_AMOUNTS = [10, 50, 100, 500, 1000];

const SECURITY_LEVELS = [
  {
    level: 0,
    name: 'Minimum Security',
    color: 'good',
    desc: 'Either the account number or card is required to access this account. EFTPOS transactions require a card and ask for a PIN, without verifying it.',
  },
  {
    level: 1,
    name: 'Moderate Security',
    color: 'average',
    desc: 'An account number and PIN must be manually entered to access this account and process transactions.',
  },
  {
    level: 2,
    name: 'Maximum Security',
    color: 'bad',
    desc: 'In addition to account number, a PIN and the bound ID card must be inserted into the reader to access this account.',
  },
];

export const Atm = () => {
  const { act, data } = useBackend<AtmData>();
  const {
    emagged,
    held_card,
    ticks_left_locked_down,
    account_security_level,
    currency = '$',
    authenticated,
    owner_name,
    account_number,
    money = 0,
    suspended,
    security_level = 0,
    transaction_log = [],
  } = data;

  const [tab, setTab] = useState<string>('withdraw');
  const [accountNum, setAccountNum] = useState<string>('');
  const [accountPin, setAccountPin] = useState<string>('');
  const [withdrawAmount, setWithdrawAmount] = useState<number>(100);
  const [targetAcc, setTargetAcc] = useState<string>('');
  const [transferAmount, setTransferAmount] = useState<number>(0);
  const [transferPurpose, setTransferPurpose] =
    useState<string>('Funds transfer');

  const isBlocked = Boolean(emagged) || ticks_left_locked_down > 0;
  const isSuspended = !isBlocked && Boolean(authenticated) && Boolean(suspended);
  const isReady = !isBlocked && Boolean(authenticated) && !suspended;
  const windowWidth = isReady ? 510 : 400;
  const windowHeight = isBlocked
    ? 170
    : isSuspended
      ? 250
      : !authenticated
        ? account_security_level > 0
          ? 275
          : 245
        : tab === 'logs'
          ? 490
          : 440;

  return (
    <Window width={windowWidth} height={windowHeight}>
      <Window.Content>
        <Stack fill vertical>
          <Stack.Item grow={!isReady ? true : undefined}>
            <Section
              fill={!isReady}
              title={authenticated ? 'Account' : 'Automatic Teller Machine'}
              buttons={
                !emagged && (
                  <Button
                    icon={held_card ? 'eject' : 'id-card'}
                    content={held_card ? `Eject: ${held_card}` : 'Insert Card'}
                    onClick={() => act('insert_card')}
                  />
                )
              }
            >
              {emagged ? (
                <NoticeBox danger mb={0}>
                  LOCKED — Unauthorized terminal access detected! This ATM has
                  been locked down.
                </NoticeBox>
              ) : ticks_left_locked_down > 0 ? (
                <NoticeBox danger mb={0}>
                  Maximum number of PIN attempts exceeded! Access to this ATM
                  has been temporarily disabled ({ticks_left_locked_down}s).
                </NoticeBox>
              ) : authenticated ? (
                <Stack align="center" justify="space-between" g={1}>
                  <Stack.Item minWidth={0}>
                    <Box style={{ overflowWrap: 'anywhere' }}>
                      Welcome, <strong>{owner_name}</strong>
                    </Box>
                    <Box fontSize={0.85} color="label">
                      Account #{account_number}
                    </Box>
                  </Stack.Item>
                  <Stack.Item textAlign="right">
                    <Box fontSize={0.8} color="label">
                      Balance
                    </Box>
                    <Box
                      bold
                      fontSize={1.25}
                      color="good"
                      style={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      {currency}
                      {money}
                    </Box>
                  </Stack.Item>
                </Stack>
              ) : (
                <Stack vertical g={0.75}>
                  <Stack.Item>
                    <NoticeBox info mb={0}>
                      {account_security_level === 0 &&
                        'Press Login with your ID clearly displayed, or enter an account number below.'}
                      {account_security_level === 1 &&
                        'This account requires a PIN to access.'}
                      {account_security_level === 2 &&
                        'Maximum security: enter account number, PIN, and insert the bound ID card.'}
                    </NoticeBox>
                  </Stack.Item>
                  <Stack.Item>
                    <Divider />
                  </Stack.Item>
                  <Stack.Item>
                    <LabeledList>
                      <LabeledList.Item label="Account #">
                        <Input
                          fluid
                          value={accountNum}
                          placeholder="Optional if ID visible"
                          onInput={(_, val) => setAccountNum(val)}
                        />
                      </LabeledList.Item>
                      {account_security_level > 0 && (
                        <LabeledList.Item label="PIN">
                          <Input
                            fluid
                            value={accountPin}
                            placeholder="Enter PIN"
                            onInput={(_, val) => setAccountPin(val)}
                          />
                        </LabeledList.Item>
                      )}
                      <LabeledList.Item label="">
                        <Button
                          fluid
                          textAlign="center"
                          icon="sign-in-alt"
                          color="good"
                          content="Login"
                          onClick={() =>
                            act('attempt_auth', {
                              account_num: accountNum,
                              account_pin: accountPin,
                            })
                          }
                        />
                      </LabeledList.Item>
                    </LabeledList>
                  </Stack.Item>
                </Stack>
              )}
            </Section>
          </Stack.Item>

          {isSuspended && (
            <Stack.Item>
              <Section>
                <NoticeBox danger>
                  Access to this account has been suspended, and the funds
                  within frozen.
                </NoticeBox>
                <Divider />
                <Button
                  icon="sign-out-alt"
                  content="Logout"
                  onClick={() => act('logout')}
                />
              </Section>
            </Stack.Item>
          )}

          {isReady && (
              <>
                <Stack.Item>
                  <Stack align="center" justify="space-between" g={0.5}>
                    <Stack.Item grow minWidth={0}>
                      <Tabs>
                        <Tabs.Tab
                          icon="money-bill-wave"
                          selected={tab === 'withdraw'}
                          onClick={() => setTab('withdraw')}
                        >
                          Withdraw
                        </Tabs.Tab>
                        <Tabs.Tab
                          icon="exchange-alt"
                          selected={tab === 'transfer'}
                          onClick={() => setTab('transfer')}
                        >
                          Transfer
                        </Tabs.Tab>
                        <Tabs.Tab
                          icon="list"
                          selected={tab === 'logs'}
                          onClick={() => setTab('logs')}
                        >
                          Logs
                        </Tabs.Tab>
                        <Tabs.Tab
                          icon="shield-alt"
                          selected={tab === 'security'}
                          onClick={() => setTab('security')}
                        >
                          Security
                        </Tabs.Tab>
                      </Tabs>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="print"
                        tooltip="Print balance statement"
                        onClick={() => act('balance_statement')}
                      />
                      <Button
                        icon="sign-out-alt"
                        color="bad"
                        content="Logout"
                        onClick={() => act('logout')}
                      />
                    </Stack.Item>
                  </Stack>
                </Stack.Item>

                {tab === 'withdraw' && (
                  <Stack.Item grow minHeight={0}>
                    <Section fill title="Withdraw Funds">
                      <LabeledList>
                        <LabeledList.Item label="Amount">
                          <NumberInput
                            value={withdrawAmount}
                            minValue={1}
                            maxValue={Math.max(1, money)}
                            step={10}
                            unit={currency}
                            width="110px"
                            onChange={(val) => setWithdrawAmount(val)}
                          />
                        </LabeledList.Item>
                        <LabeledList.Item label="Quick Select">
                          <Stack wrap g={0.5}>
                            {QUICK_AMOUNTS.map((amt) => (
                              <Stack.Item key={amt}>
                                <Button
                                  selected={withdrawAmount === amt}
                                  content={`${currency}${amt}`}
                                  disabled={amt > money}
                                  onClick={() => setWithdrawAmount(amt)}
                                />
                              </Stack.Item>
                            ))}
                          </Stack>
                        </LabeledList.Item>
                        <LabeledList.Item label="Action">
                          <Button
                            icon="money-bill-wave"
                            color="good"
                            content="Withdraw Cash"
                            disabled={
                              withdrawAmount <= 0 || withdrawAmount > money
                            }
                            onClick={() =>
                              act('withdrawal', { amount: withdrawAmount })
                            }
                          />
                          <Button
                            icon="credit-card"
                            content="Withdraw Chargecard"
                            disabled={
                              withdrawAmount <= 0 || withdrawAmount > money
                            }
                            onClick={() =>
                              act('e_withdrawal', { amount: withdrawAmount })
                            }
                          />
                        </LabeledList.Item>
                      </LabeledList>
                    </Section>
                  </Stack.Item>
                )}

                {tab === 'transfer' && (
                  <Stack.Item grow minHeight={0}>
                    <Section fill title="Transfer Funds">
                      <LabeledList>
                        <LabeledList.Item label="Target Account #">
                          <Input
                            fluid
                            value={targetAcc}
                            placeholder="Account number"
                            onInput={(_, val) => setTargetAcc(val)}
                          />
                        </LabeledList.Item>
                        <LabeledList.Item label="Amount">
                          <NumberInput
                            value={transferAmount}
                            minValue={0}
                            maxValue={Math.max(0, money)}
                            step={10}
                            unit={currency}
                            width="110px"
                            onChange={(val) => setTransferAmount(val)}
                          />
                        </LabeledList.Item>
                        <LabeledList.Item label="Purpose">
                          <Input
                            fluid
                            value={transferPurpose}
                            onInput={(_, val) => setTransferPurpose(val)}
                          />
                        </LabeledList.Item>
                        <LabeledList.Item label="">
                          <Button
                            icon="paper-plane"
                            color="good"
                            content="Transfer Funds"
                            disabled={
                              !targetAcc ||
                              transferAmount <= 0 ||
                              transferAmount > money
                            }
                            onClick={() =>
                              act('transfer', {
                                target_acc_number: targetAcc,
                                amount: transferAmount,
                                purpose: transferPurpose,
                              })
                            }
                          />
                        </LabeledList.Item>
                      </LabeledList>
                    </Section>
                  </Stack.Item>
                )}

                {tab === 'logs' && (
                  <Stack.Item grow minHeight={0}>
                    <Section
                      fill
                      scrollable
                      title={`Transaction Logs (${transaction_log.length})`}
                      buttons={
                        <Button
                          icon="print"
                          content="Print"
                          onClick={() => act('print_transaction')}
                        />
                      }
                    >
                      {transaction_log.length === 0 ? (
                        <NoticeBox info mb={0}>
                          No transactions recorded.
                        </NoticeBox>
                      ) : (
                        <Table>
                          <Table.Row header>
                            <Table.Cell>Date</Table.Cell>
                            <Table.Cell>Time</Table.Cell>
                            <Table.Cell>Target</Table.Cell>
                            <Table.Cell>Purpose</Table.Cell>
                            <Table.Cell textAlign="right">Amount</Table.Cell>
                            <Table.Cell>Terminal</Table.Cell>
                          </Table.Row>
                          {transaction_log.map((t, idx) => (
                            <Table.Row key={idx} className="candystripe">
                              <Table.Cell>{t.date}</Table.Cell>
                              <Table.Cell>{t.time}</Table.Cell>
                              <Table.Cell>{t.target}</Table.Cell>
                              <Table.Cell>{t.purpose}</Table.Cell>
                              <Table.Cell
                                textAlign="right"
                                style={{ fontVariantNumeric: 'tabular-nums' }}
                              >
                                {currency}
                                {t.amount}
                              </Table.Cell>
                              <Table.Cell>{t.source}</Table.Cell>
                            </Table.Row>
                          ))}
                        </Table>
                      )}
                    </Section>
                  </Stack.Item>
                )}

                {tab === 'security' && (
                  <Stack.Item grow minHeight={0}>
                    <Section fill title="Account Security Level">
                      <Stack vertical g={0.5}>
                        {SECURITY_LEVELS.map((sec) => (
                          <Stack.Item key={sec.level}>
                            <Button
                              fluid
                              selected={security_level === sec.level}
                              color={
                                security_level === sec.level
                                  ? sec.color
                                  : undefined
                              }
                              style={{
                                whiteSpace: 'normal',
                                textAlign: 'left',
                                lineHeight: '1.35',
                                padding: '6px 8px',
                              }}
                              onClick={() =>
                                act('change_security_level', {
                                  new_security_level: sec.level,
                                })
                              }
                            >
                              <Box bold mb={0.25}>
                                {sec.name}
                              </Box>
                              <Box fontSize="0.9em">{sec.desc}</Box>
                            </Button>
                          </Stack.Item>
                        ))}
                      </Stack>
                    </Section>
                  </Stack.Item>
                )}
              </>
            )}
        </Stack>
      </Window.Content>
    </Window>
  );
};
