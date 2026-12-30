import { useState } from 'react';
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
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { HazardBox } from './common/AirlockInstruments';

type AccountSummary = {
  account_number: number;
  owner_name: string;
  money: number;
  suspended: BooleanLike;
  account_index: number;
};

type TransactionEntry = {
  date: string;
  time: string;
  target_name: string;
  purpose: string;
  amount: number | string;
  source_terminal: string;
};

type AccountsDatabaseData = {
  id_inserted?: BooleanLike;
  id_card?: string;
  access_level?: BooleanLike;
  machine_id?: string;
  creating_new_account?: BooleanLike;
  detailed_account_view?: BooleanLike;
  station_account_number?: number;
  station_account_money?: number;
  fund_cap?: number;
  currency?: string;
  accounts?: AccountSummary[];
  transactions?: TransactionEntry[];
  account_number?: number;
  owner_name?: string;
  money?: number;
  suspended?: BooleanLike;
};

function formatMoney(value: number, currency: string): string {
  return `${currency}${Math.round(value).toLocaleString()}`;
}

export const AccountsDatabase = () => {
  const { act, data } = useBackend<AccountsDatabaseData>();
  const {
    id_inserted,
    id_card = 'Insert ID Card',
    access_level,
    machine_id = '',
    creating_new_account,
    detailed_account_view,
    station_account_number = 0,
    station_account_money = 0,
    fund_cap = 1000000,
    currency = '$',
    accounts = [],
    transactions = [],
    account_number = 0,
    owner_name = '',
    money = 0,
    suspended,
  } = data;

  const [search, setSearch] = useState('');
  const [holderName, setHolderName] = useState('');
  const [startingFunds, setStartingFunds] = useState(0);

  const maxDeposit = Math.max(0, Math.min(station_account_money, fund_cap));
  const query = search.trim().toLowerCase();
  const filteredAccounts = query
    ? accounts.filter(
        (acc) =>
          acc.owner_name.toLowerCase().includes(query) ||
          String(acc.account_number).includes(query),
      )
    : accounts;

  return (
    <Window width={580} height={580} title="Accounts Uplink Terminal">
      <Window.Content>
        <Stack vertical fill g={1}>
          <Stack.Item>
            <Section
              title="Terminal"
              buttons={
                Boolean(access_level) && (
                  <Stack g={0.4}>
                    <Stack.Item>
                      <Button
                        icon="home"
                        selected={
                          !creating_new_account && !detailed_account_view
                        }
                        onClick={() => act('view_accounts_list')}
                      >
                        Home
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="plus-circle"
                        selected={Boolean(creating_new_account)}
                        onClick={() => act('create_account')}
                      >
                        New Account
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="print"
                        disabled={Boolean(creating_new_account)}
                        onClick={() => act('print')}
                      >
                        Print
                      </Button>
                    </Stack.Item>
                  </Stack>
                )
              }
            >
              <LabeledList>
                <LabeledList.Item label="Machine ID">
                  <Box color="average">{machine_id || 'Unknown'}</Box>
                </LabeledList.Item>
                <LabeledList.Item
                  label="ID Card"
                  buttons={
                    <Button
                      icon={id_inserted ? 'eject' : 'id-card'}
                      onClick={() => act('insert_card')}
                    >
                      {id_inserted ? 'Eject' : 'Insert'}
                    </Button>
                  }
                >
                  {id_card}
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          {!access_level ? (
            <Stack.Item>
              <NoticeBox danger>
                Insert an authorized Command ID card (HoP or Captain) to access
                banking records.
              </NoticeBox>
            </Stack.Item>
          ) : creating_new_account ? (
            <Stack.Item>
              <Section title="Create Account">
                <LabeledList>
                  <LabeledList.Item label="Account Holder">
                    <Input
                      fluid
                      placeholder="Full name..."
                      value={holderName}
                      onInput={(_, val) => setHolderName(val)}
                      onChange={(_, val) => setHolderName(val)}
                    />
                  </LabeledList.Item>
                  <LabeledList.Item label="Initial Deposit">
                    <Stack align="center" g={0.5}>
                      <Stack.Item>
                        <NumberInput
                          value={Math.min(startingFunds, maxDeposit)}
                          minValue={0}
                          maxValue={maxDeposit}
                          step={50}
                          unit={currency}
                          width="120px"
                          onChange={(val) => setStartingFunds(val)}
                        />
                      </Stack.Item>
                      <Stack.Item>
                        <Box color="label" fontSize="11px">
                          Max: {formatMoney(maxDeposit, currency)}
                        </Box>
                      </Stack.Item>
                    </Stack>
                  </LabeledList.Item>
                </LabeledList>
                <Stack justify="flex-end" g={0.5} mt={1}>
                  <Stack.Item>
                    <Button onClick={() => act('view_accounts_list')}>
                      Cancel
                    </Button>
                  </Stack.Item>
                  <Stack.Item>
                    <Button
                      icon="check"
                      color="good"
                      disabled={!holderName.trim()}
                      onClick={() => {
                        act('finalise_create_account', {
                          holder_name: holderName.trim(),
                          starting_funds: Math.min(startingFunds, maxDeposit),
                        });
                        setHolderName('');
                        setStartingFunds(0);
                      }}
                    >
                      Create Account
                    </Button>
                  </Stack.Item>
                </Stack>
              </Section>
            </Stack.Item>
          ) : detailed_account_view ? (
            <>
              <Stack.Item>
                <Section
                  title={`Account #${account_number}`}
                  buttons={
                    <Button
                      icon={suspended ? 'check-circle' : 'ban'}
                      color={suspended ? 'good' : 'average'}
                      onClick={() => act('toggle_suspension')}
                    >
                      {suspended ? 'Unsuspend' : 'Suspend'}
                    </Button>
                  }
                >
                  <LabeledList>
                    <LabeledList.Item label="Holder">
                      {owner_name}
                    </LabeledList.Item>
                    <LabeledList.Item label="Balance">
                      <Box bold>{formatMoney(money, currency)}</Box>
                    </LabeledList.Item>
                    <LabeledList.Item
                      label="Status"
                      color={suspended ? 'bad' : 'good'}
                    >
                      {suspended ? 'Suspended' : 'Active'}
                    </LabeledList.Item>
                  </LabeledList>
                </Section>
              </Stack.Item>

              <Stack.Item grow minHeight={0}>
                <Section
                  title={`Transactions (${transactions.length})`}
                  fill
                  scrollable
                >
                  {transactions.length === 0 ? (
                    <Box color="label" italic>
                      No financial transactions on record for today.
                    </Box>
                  ) : (
                    <Table>
                      <Table.Row header>
                        <Table.Cell collapsing>Timestamp</Table.Cell>
                        <Table.Cell>Target</Table.Cell>
                        <Table.Cell>Reason</Table.Cell>
                        <Table.Cell collapsing textAlign="right">
                          Value
                        </Table.Cell>
                        <Table.Cell>Terminal</Table.Cell>
                      </Table.Row>
                      {transactions.map((trx, idx) => (
                        <Table.Row
                          key={`${trx.date}-${trx.time}-${idx}`}
                          className="candystripe"
                        >
                          <Table.Cell collapsing color="label" pr={1}>
                            {trx.date} {trx.time}
                          </Table.Cell>
                          <Table.Cell>{trx.target_name}</Table.Cell>
                          <Table.Cell>{trx.purpose}</Table.Cell>
                          <Table.Cell collapsing textAlign="right" bold>
                            {trx.amount}
                          </Table.Cell>
                          <Table.Cell color="label">
                            {trx.source_terminal}
                          </Table.Cell>
                        </Table.Row>
                      ))}
                    </Table>
                  )}
                </Section>
              </Stack.Item>

              <Stack.Item>
                <HazardBox>
                  <Stack align="center" justify="space-between">
                    <Stack.Item>
                      <Box color="white" bold>
                        Payroll Revocation
                      </Box>
                      <Box color="average" fontSize="11px">
                        {account_number === station_account_number
                          ? 'Cannot revoke the station master account.'
                          : 'Transfers full balance back to the station account.'}
                      </Box>
                    </Stack.Item>
                    <Stack.Item>
                      <Button.Confirm
                        icon="exchange-alt"
                        color="bad"
                        confirmContent="Revoke payroll?"
                        disabled={account_number === station_account_number}
                        onClick={() => act('revoke_payroll')}
                      >
                        Revoke
                      </Button.Confirm>
                    </Stack.Item>
                  </Stack>
                </HazardBox>
              </Stack.Item>
            </>
          ) : (
            <Stack.Item grow minHeight={0}>
              <Section
                title={`NanoTrasen Accounts (${filteredAccounts.length})`}
                fill
                scrollable
                buttons={
                  <Input
                    placeholder="Filter accounts..."
                    width="170px"
                    value={search}
                    onInput={(_, val) => setSearch(val)}
                    onChange={(_, val) => setSearch(val)}
                  />
                }
              >
                {filteredAccounts.length === 0 ? (
                  <NoticeBox info>
                    {accounts.length === 0
                      ? 'There are no accounts available.'
                      : 'No accounts match the current filter.'}
                  </NoticeBox>
                ) : (
                  <Table>
                    <Table.Row header>
                      <Table.Cell collapsing>Account</Table.Cell>
                      <Table.Cell>Holder</Table.Cell>
                      <Table.Cell collapsing textAlign="right">
                        Balance
                      </Table.Cell>
                      <Table.Cell collapsing textAlign="right">
                        Status
                      </Table.Cell>
                    </Table.Row>
                    {filteredAccounts.map((acc) => (
                      <Table.Row
                        key={acc.account_number}
                        className="candystripe"
                      >
                        <Table.Cell collapsing>
                          <Button
                            onClick={() =>
                              act('view_account_detail', {
                                account_index: acc.account_index,
                              })
                            }
                          >
                            #{acc.account_number}
                          </Button>
                        </Table.Cell>
                        <Table.Cell>{acc.owner_name}</Table.Cell>
                        <Table.Cell collapsing textAlign="right">
                          {formatMoney(acc.money, currency)}
                        </Table.Cell>
                        <Table.Cell
                          collapsing
                          textAlign="right"
                          color={acc.suspended ? 'bad' : 'good'}
                        >
                          {acc.suspended ? 'SUSPENDED' : 'Active'}
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table>
                )}
              </Section>
            </Stack.Item>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};
