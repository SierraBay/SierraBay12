import { useBackend, useLocalState } from '../backend';
import {
  Box,
  Button,
  Input,
  LabeledList,
  NoticeBox,
  NumberInput,
  Section,
  Stack,
  Table,
  Tabs,
} from '../components';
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

export const Atm = (props, context) => {
  const { act, data } = useBackend<AtmData>(context);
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

  const [tab, setTab] = useLocalState<string>(context, 'tab', 'withdraw');
  const [accountNum, setAccountNum] = useLocalState<string>(
    context,
    'accountNum',
    ''
  );
  const [accountPin, setAccountPin] = useLocalState<string>(
    context,
    'accountPin',
    ''
  );
  const [withdrawAmount, setWithdrawAmount] = useLocalState<number>(
    context,
    'withdrawAmount',
    100
  );
  const [targetAcc, setTargetAcc] = useLocalState<string>(
    context,
    'targetAcc',
    ''
  );
  const [transferAmount, setTransferAmount] = useLocalState<number>(
    context,
    'transferAmount',
    0
  );
  const [transferPurpose, setTransferPurpose] = useLocalState<string>(
    context,
    'transferPurpose',
    'Funds transfer'
  );

  return (
    <Window width={500} height={540}>
      <Window.Content scrollable>
        <Stack fill vertical>
          <Stack.Item>
            <Section
              title="Card Reader"
              buttons={
                !emagged && (
                  <Button
                    icon={held_card ? 'eject' : 'credit-card'}
                    content={held_card ? `Eject: ${held_card}` : 'Insert Card'}
                    onClick={() => act('insert_card')}
                  />
                )
              }
            >
              {emagged ? (
                <NoticeBox danger>
                  LOCKED — Unauthorized terminal access detected! This ATM has
                  been locked down.
                </NoticeBox>
              ) : ticks_left_locked_down > 0 ? (
                <NoticeBox danger>
                  Maximum number of PIN attempts exceeded! Access to this ATM
                  has been temporarily disabled ({ticks_left_locked_down}s).
                </NoticeBox>
              ) : authenticated ? (
                <LabeledList>
                  <LabeledList.Item label="Account Holder">
                    <Box bold>{owner_name}</Box>
                  </LabeledList.Item>
                  <LabeledList.Item label="Account Number">
                    #{account_number}
                  </LabeledList.Item>
                  <LabeledList.Item label="Balance">
                    <Box bold color="good">
                      {currency}
                      {money}
                    </Box>
                  </LabeledList.Item>
                </LabeledList>
              ) : (
                <Box color="label">
                  {account_security_level === 0 &&
                    'Press Login with your ID clearly displayed, or enter an account number below.'}
                  {account_security_level === 1 &&
                    'This account requires a PIN to access.'}
                  {account_security_level === 2 &&
                    'Maximum security: enter account number, PIN, and insert the bound ID card.'}
                </Box>
              )}
            </Section>
          </Stack.Item>

          {!emagged && ticks_left_locked_down <= 0 && !authenticated && (
            <Stack.Item>
              <Section title="Login">
                <LabeledList>
                  <LabeledList.Item label="Account #">
                    <Input
                      fluid
                      value={accountNum}
                      placeholder="Optional if ID visible"
                      onChange={(_, val) => setAccountNum(val)}
                    />
                  </LabeledList.Item>
                  {account_security_level > 0 && (
                    <LabeledList.Item label="PIN">
                      <Input
                        fluid
                        value={accountPin}
                        placeholder="Enter PIN"
                        onChange={(_, val) => setAccountPin(val)}
                      />
                    </LabeledList.Item>
                  )}
                  <LabeledList.Item label="">
                    <Button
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
              </Section>
            </Stack.Item>
          )}

          {!emagged &&
            ticks_left_locked_down <= 0 &&
            Boolean(authenticated) &&
            Boolean(suspended) && (
              <Stack.Item>
                <NoticeBox danger>
                  Access to this account has been suspended, and the funds
                  within frozen.
                </NoticeBox>
                <Button
                  icon="sign-out-alt"
                  content="Logout"
                  onClick={() => act('logout')}
                />
              </Stack.Item>
            )}

          {!emagged &&
            ticks_left_locked_down <= 0 &&
            Boolean(authenticated) &&
            !suspended && (
              <>
                <Stack.Item>
                  <Stack align="center" justify="space-between">
                    <Stack.Item grow>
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
                  <Stack.Item>
                    <Section title="Withdraw Funds">
                      <LabeledList>
                        <LabeledList.Item label="Amount">
                          <NumberInput
                            value={withdrawAmount}
                            minValue={1}
                            maxValue={Math.max(1, money)}
                            step={10}
                            unit={currency}
                            width="100px"
                            onChange={(_, val) => setWithdrawAmount(val)}
                          />
                        </LabeledList.Item>
                        <LabeledList.Item label="Quick Select">
                          {QUICK_AMOUNTS.map((amt) => (
                            <Button
                              key={amt}
                              content={`${currency}${amt}`}
                              disabled={amt > money}
                              onClick={() => setWithdrawAmount(amt)}
                            />
                          ))}
                        </LabeledList.Item>
                        <LabeledList.Item label="Action">
                          <Button
                            icon="money-bill-wave"
                            color="good"
                            content="Withdraw Cash"
                            disabled={withdrawAmount <= 0 || withdrawAmount > money}
                            onClick={() =>
                              act('withdrawal', { amount: withdrawAmount })
                            }
                          />
                          <Button
                            icon="credit-card"
                            content="Withdraw Chargecard"
                            disabled={withdrawAmount <= 0 || withdrawAmount > money}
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
                  <Stack.Item>
                    <Section title="Transfer Funds">
                      <LabeledList>
                        <LabeledList.Item label="Target Account #">
                          <Input
                            fluid
                            value={targetAcc}
                            placeholder="Account number"
                            onChange={(_, val) => setTargetAcc(val)}
                          />
                        </LabeledList.Item>
                        <LabeledList.Item label="Amount">
                          <NumberInput
                            value={transferAmount}
                            minValue={0}
                            maxValue={Math.max(0, money)}
                            step={10}
                            unit={currency}
                            width="100px"
                            onChange={(_, val) => setTransferAmount(val)}
                          />
                        </LabeledList.Item>
                        <LabeledList.Item label="Purpose">
                          <Input
                            fluid
                            value={transferPurpose}
                            onChange={(_, val) => setTransferPurpose(val)}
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
                  <Stack.Item>
                    <Section
                      title="Transaction Logs"
                      buttons={
                        <Button
                          icon="print"
                          content="Print"
                          onClick={() => act('print_transaction')}
                        />
                      }
                    >
                      {transaction_log.length === 0 ? (
                        <NoticeBox>No transactions recorded.</NoticeBox>
                      ) : (
                        <Table>
                          <Table.Row header>
                            <Table.Cell>Date</Table.Cell>
                            <Table.Cell>Time</Table.Cell>
                            <Table.Cell>Target</Table.Cell>
                            <Table.Cell>Purpose</Table.Cell>
                            <Table.Cell>Amount</Table.Cell>
                            <Table.Cell>Terminal</Table.Cell>
                          </Table.Row>
                          {transaction_log.map((t, idx) => (
                            <Table.Row key={idx}>
                              <Table.Cell>{t.date}</Table.Cell>
                              <Table.Cell>{t.time}</Table.Cell>
                              <Table.Cell>{t.target}</Table.Cell>
                              <Table.Cell>{t.purpose}</Table.Cell>
                              <Table.Cell>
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
                  <Stack.Item>
                    <Section title="Account Security Level">
                      <Stack vertical>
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
                              onClick={() =>
                                act('change_security_level', {
                                  new_security_level: sec.level,
                                })
                              }
                            >
                              <Box bold>{sec.name}</Box>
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
