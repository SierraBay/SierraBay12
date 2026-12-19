import { Fragment, useState } from 'react';
import {
  Box,
  Button,
  Icon,
  Input,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
  Table,
  Tabs,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { type NTOSData, NtosWindow } from '../layouts/NtosWindow';

type SupplyPart = {
  name: string;
  pack_ref: string;
};

type SupplyPack = {
  name: string;
  cost: number;
  ref: string;
  select_part?: BooleanLike;
  parts?: SupplyPart[];
};

type SupplyContentItem = {
  name: string;
  amount: number;
};

type PointBreakdownEntry = {
  desc: string;
  points: number;
};

type SupplyOrder = {
  id: number;
  time: string;
  object: string;
  orderer: string;
  cost: number;
  payer: string;
  reason: string;
  list_id: number;
};

type NtosSupplyData = NTOSData & {
  is_admin: BooleanLike;
  shopping_cart_length?: number;
  request_length?: number;
  screen: number;
  credits: number;
  currency: string;
  currency_short: string;
  card_inserted: BooleanLike;
  money?: number;
  card_use?: BooleanLike;
  categories?: string[];
  category?: string;
  possible_purchases?: SupplyPack[];
  showing_contents_of?: string;
  contents_of_order?: SupplyContentItem[];
  point_breakdown?: PointBreakdownEntry[];
  can_print?: BooleanLike;
  shuttle_name?: string;
  shuttle_location?: string;
  shuttle_status?: string;
  shuttle_can_control?: BooleanLike;
  cart?: SupplyOrder[];
  requests?: SupplyOrder[];
  done?: SupplyOrder[];
  is_NTOS?: BooleanLike;
  notifications_enabled?: BooleanLike;
};

export const NtosSupply = () => {
  const { act, data } = useBackend<NtosSupplyData>();
  const {
    is_admin,
    shopping_cart_length = 0,
    request_length = 0,
    screen = 1,
    credits = 0,
    currency = 'Credits',
    card_inserted,
    money = 0,
    card_use,
  } = data;

  return (
    <NtosWindow width={960} height={680}>
      <NtosWindow.Content>
        <Stack vertical fill g={1}>
          <Stack.Item>
            <Stack g={1}>
              <Stack.Item grow>
                <NoticeBox info={!is_admin} color={is_admin ? 'good' : undefined}>
                  {is_admin
                    ? 'Authenticated: Full supply management access.'
                    : 'Unauthenticated: Ordering only (cargo access required for approvals & shuttle).'}
                </NoticeBox>
              </Stack.Item>
              {Boolean(is_admin) && (
                <Stack.Item grow>
                  <NoticeBox
                    info={request_length === 0 && shopping_cart_length === 0}
                  >
                    {request_length === 0 && shopping_cart_length === 0
                      ? 'All orders caught up.'
                      : `Pending: ${request_length} | Awaiting shuttle: ${shopping_cart_length}`}
                  </NoticeBox>
                </Stack.Item>
              )}
            </Stack>
          </Stack.Item>

          <Stack.Item>
            <Section>
              <Stack align="center" justify="space-between" wrap g={1}>
                <Stack.Item>
                  <Box fontSize="14px">
                    <Box as="span" color="label">
                      Department Balance:{' '}
                    </Box>
                    <Box as="span" color="good" bold>
                      {credits} {currency}
                    </Box>
                  </Box>
                </Stack.Item>
                {Boolean(card_inserted) && (
                  <Stack.Item>
                    <Stack align="center" g={1}>
                      <Stack.Item>
                        <Box>
                          <Box as="span" color="label">
                            Card Balance:{' '}
                          </Box>
                          <Box as="span" color="average" bold>
                            {money} {currency}
                          </Box>
                        </Box>
                      </Stack.Item>
                      <Stack.Item>
                        <Button
                          icon={card_use ? 'check-square-o' : 'square-o'}
                          color={card_use ? 'average' : undefined}
                          onClick={() => act('use_card')}
                        >
                          Use Card Payment
                        </Button>
                      </Stack.Item>
                    </Stack>
                  </Stack.Item>
                )}
              </Stack>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Tabs>
              <Tabs.Tab
                icon="shopping-cart"
                selected={screen === 1}
                onClick={() => act('set_screen', { screen: 1 })}
              >
                Browse Goods
              </Tabs.Tab>
              <Tabs.Tab
                icon="calculator"
                selected={screen === 2}
                onClick={() => act('set_screen', { screen: 2 })}
              >
                Statistics
              </Tabs.Tab>
              <Tabs.Tab
                icon="rocket"
                selected={screen === 3}
                onClick={() => act('set_screen', { screen: 3 })}
              >
                Shuttle Control
              </Tabs.Tab>
              <Tabs.Tab
                icon="list-alt"
                selected={screen === 4}
                onClick={() => act('set_screen', { screen: 4 })}
              >
                Browse Orders
                {Boolean(is_admin) &&
                request_length + shopping_cart_length > 0
                  ? ` (${request_length + shopping_cart_length})`
                  : ''}
              </Tabs.Tab>
            </Tabs>
          </Stack.Item>

          <Stack.Item grow basis={0} minHeight={0}>
            {screen === 1 && <BrowseGoodsTab />}
            {screen === 2 && <StatisticsTab />}
            {screen === 3 && <ShuttleTab />}
            {screen === 4 && <OrdersTab />}
          </Stack.Item>
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};

const BrowseGoodsTab = () => {
  const { act, data } = useBackend<NtosSupplyData>();
  const {
    categories = [],
    category,
    possible_purchases = [],
    showing_contents_of,
    contents_of_order = [],
    currency = 'Credits',
  } = data;

  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const filtered = query
    ? possible_purchases.filter((p) => p.name.toLowerCase().includes(query))
    : possible_purchases;

  return (
    <Stack fill g={1}>
      <Stack.Item width="200px" minHeight={0}>
        <Section title="Categories" fill scrollable>
          <Stack vertical g={0.5}>
            {categories.map((cat) => (
              <Stack.Item key={cat}>
                <Button
                  fluid
                  selected={category === cat}
                  onClick={() => act('select_category', { category: cat })}
                >
                  {cat}
                </Button>
              </Stack.Item>
            ))}
          </Stack>
        </Section>
      </Stack.Item>
      <Stack.Item grow basis={0} minWidth={0} minHeight={0}>
        <Section
          title={category || 'Select a category'}
          fill
          scrollable
          buttons={
            Boolean(category) && (
              <Input
                placeholder="Filter packs..."
                value={search}
                width="180px"
                onInput={(_, val) => setSearch(val)}
                onChange={(_, val) => setSearch(val)}
              />
            )
          }
        >
          {!category ? (
            <Box color="label">Choose a category on the left to browse.</Box>
          ) : filtered.length === 0 ? (
            <Box color="label">No matching supply packs.</Box>
          ) : (
            <Table>
              <Table.Row header>
                <Table.Cell>Item</Table.Cell>
                <Table.Cell width="140px">Cost</Table.Cell>
                <Table.Cell width="180px" textAlign="right">
                  Options
                </Table.Cell>
              </Table.Row>
              {filtered.map((pack) => {
                const isExpanded = showing_contents_of === pack.ref;
                return (
                  <Fragment key={pack.ref}>
                    <Table.Row className="candystripe">
                      <Table.Cell>{pack.name}</Table.Cell>
                      <Table.Cell>
                        {pack.cost} {currency}
                      </Table.Cell>
                      <Table.Cell textAlign="right">
                        {pack.select_part ? (
                          <Button
                            icon={isExpanded ? 'chevron-up' : 'list'}
                            selected={isExpanded}
                            onClick={() =>
                              act(
                                isExpanded ? 'hide_contents' : 'show_contents',
                                { ref: pack.ref },
                              )
                            }
                          >
                            {isExpanded ? 'Close' : 'Select Part'}
                          </Button>
                        ) : (
                          <Stack justify="flex-end" g={0.5}>
                            <Stack.Item>
                              <Button
                                icon="shopping-cart"
                                onClick={() => act('order', { ref: pack.ref })}
                              >
                                Order
                              </Button>
                            </Stack.Item>
                            <Stack.Item>
                              <Button
                                width="88px"
                                textAlign="left"
                                icon={isExpanded ? 'chevron-up' : 'search'}
                                selected={isExpanded}
                                onClick={() =>
                                  act(
                                    isExpanded
                                      ? 'hide_contents'
                                      : 'show_contents',
                                    { ref: pack.ref },
                                  )
                                }
                              >
                                {isExpanded ? 'Close' : 'Contents'}
                              </Button>
                            </Stack.Item>
                          </Stack>
                        )}
                      </Table.Cell>
                    </Table.Row>
                    {isExpanded && (
                      <Table.Row>
                        <Table.Cell colSpan={3}>
                          <Box p={1} backgroundColor="rgba(0, 0, 0, 0.25)">
                            {pack.select_part ? (
                              <Stack wrap g={0.5}>
                                {(pack.parts || []).map((part) => (
                                  <Stack.Item key={part.name}>
                                    <Button
                                      onClick={() =>
                                        act('order', {
                                          ref: part.pack_ref,
                                          order_part: part.name,
                                        })
                                      }
                                    >
                                      {part.name}
                                    </Button>
                                  </Stack.Item>
                                ))}
                              </Stack>
                            ) : (
                              <Stack vertical g={0.25}>
                                <Stack.Item>
                                  <Box color="label" bold>
                                    Contents:
                                  </Box>
                                </Stack.Item>
                                {contents_of_order.map((item, idx) => (
                                  <Stack.Item key={`${item.name}-${idx}`}>
                                    <Box ml={1}>
                                      • {item.name}
                                      {item.amount > 1
                                        ? ` × ${item.amount}`
                                        : ''}
                                    </Box>
                                  </Stack.Item>
                                ))}
                              </Stack>
                            )}
                          </Box>
                        </Table.Cell>
                      </Table.Row>
                    )}
                  </Fragment>
                );
              })}
            </Table>
          )}
        </Section>
      </Stack.Item>
    </Stack>
  );
};

const StatisticsTab = () => {
  const { act, data } = useBackend<NtosSupplyData>();
  const {
    point_breakdown = [],
    currency_short = 'Cr',
    can_print,
  } = data;

  return (
    <Section
      title="Export Overview"
      fill
      scrollable
      buttons={
        <Button
          icon="print"
          disabled={!can_print}
          onClick={() => act('print_summary')}
        >
          Print Summary
        </Button>
      }
    >
      <LabeledList>
        {point_breakdown.map((entry) => (
          <LabeledList.Item key={entry.desc} label={entry.desc}>
            {entry.points} {currency_short}
          </LabeledList.Item>
        ))}
      </LabeledList>
    </Section>
  );
};

const ShuttleTab = () => {
  const { act, data } = useBackend<NtosSupplyData>();
  const {
    shuttle_name = 'Supply Shuttle',
    shuttle_location = 'Unknown',
    shuttle_status = 'Unknown',
    shuttle_can_control,
    is_admin,
  } = data;

  return (
    <Section title={shuttle_name} fill>
      <LabeledList>
        <LabeledList.Item label="Location">{shuttle_location}</LabeledList.Item>
        <LabeledList.Item label="Status">{shuttle_status}</LabeledList.Item>
        <LabeledList.Item label="Commands">
          <Button
            icon="rocket"
            disabled={!is_admin || !shuttle_can_control}
            onClick={() => act('launch_shuttle')}
          >
            Launch Shuttle
          </Button>
        </LabeledList.Item>
      </LabeledList>
    </Section>
  );
};

const OrderTable = ({
  orders,
  currencyShort,
  credits,
  canPrint,
  mode,
}: {
  orders: SupplyOrder[];
  currencyShort: string;
  credits: number;
  canPrint: BooleanLike;
  mode: 'request' | 'cart' | 'done';
}) => {
  const { act } = useBackend<NtosSupplyData>();

  if (orders.length === 0) {
    return <Box color="label">No orders in this list.</Box>;
  }

  return (
    <Table>
      <Table.Row header>
        <Table.Cell width="45px">ID</Table.Cell>
        <Table.Cell width="55px">Time</Table.Cell>
        <Table.Cell>Item</Table.Cell>
        <Table.Cell>Ordered by</Table.Cell>
        <Table.Cell>Reason</Table.Cell>
        <Table.Cell width="75px">Cost</Table.Cell>
        <Table.Cell>Paid by</Table.Cell>
        <Table.Cell width="195px" textAlign="right">
          Options
        </Table.Cell>
      </Table.Row>
      {orders.map((order) => (
        <Table.Row key={order.id} className="candystripe">
          <Table.Cell>#{order.id}</Table.Cell>
          <Table.Cell>{order.time}</Table.Cell>
          <Table.Cell>{order.object}</Table.Cell>
          <Table.Cell>{order.orderer}</Table.Cell>
          <Table.Cell>
            {order.reason || (
              <Box as="span" color="label" italic>
                No reason provided.
              </Box>
            )}
          </Table.Cell>
          <Table.Cell>
            {order.cost} {currencyShort}
          </Table.Cell>
          <Table.Cell>{order.payer}</Table.Cell>
          <Table.Cell textAlign="right">
            <Stack justify="flex-end" g={0.5}>
              {mode === 'request' && (
                <>
                  <Stack.Item>
                    <Button
                      icon="check"
                      color="good"
                      disabled={order.cost > credits}
                      onClick={() => act('approve_order', { id: order.id })}
                    >
                      Approve
                    </Button>
                  </Stack.Item>
                  <Stack.Item>
                    <Button.Confirm
                      icon="times"
                      color="bad"
                      confirmContent="Deny?"
                      onClick={() => act('deny_order', { id: order.id })}
                    >
                      Deny
                    </Button.Confirm>
                  </Stack.Item>
                </>
              )}
              {mode === 'cart' && (
                <>
                  <Stack.Item>
                    <Button.Confirm
                      icon="times"
                      color="bad"
                      confirmContent="Cancel?"
                      onClick={() => act('cancel_order', { id: order.id })}
                    >
                      Cancel
                    </Button.Confirm>
                  </Stack.Item>
                  <Stack.Item>
                    <Button
                      icon="arrow-up"
                      onClick={() =>
                        act('order_back_to_pending', { id: order.id })
                      }
                    >
                      Pending
                    </Button>
                  </Stack.Item>
                </>
              )}
              {mode === 'done' && (
                <Stack.Item>
                  <Button.Confirm
                    icon="trash"
                    color="bad"
                    confirmContent="Delete?"
                    onClick={() => act('delete_order', { id: order.id })}
                  >
                    Delete
                  </Button.Confirm>
                </Stack.Item>
              )}
              <Stack.Item>
                <Button
                  icon="print"
                  disabled={!canPrint}
                  onClick={() =>
                    act('print_receipt', {
                      id: order.id,
                      list_id: order.list_id,
                    })
                  }
                />
              </Stack.Item>
            </Stack>
          </Table.Cell>
        </Table.Row>
      ))}
    </Table>
  );
};

const OrdersTab = () => {
  const { act, data } = useBackend<NtosSupplyData>();
  const {
    is_admin,
    is_NTOS,
    notifications_enabled,
    requests = [],
    cart = [],
    done = [],
    currency_short = 'Cr',
    credits = 0,
    can_print,
  } = data;

  if (!is_admin) {
    return (
      <NoticeBox danger>
        <Icon name="lock" mr={0.75} />
        Access denied: Missing identification or insufficient permissions.
      </NoticeBox>
    );
  }

  return (
    <Section
      title="Order Management"
      fill
      scrollable
      buttons={
        Boolean(is_NTOS) && (
          <Button
            icon={notifications_enabled ? 'bell' : 'bell-slash'}
            selected={Boolean(notifications_enabled)}
            onClick={() => act('toggle_notifications')}
          >
            {notifications_enabled
              ? 'Notifications: On'
              : 'Notifications: Off'}
          </Button>
        )
      }
    >
      <Stack vertical g={1.5}>
        <Stack.Item>
          <Section title={`Pending Orders (${requests.length})`}>
            <OrderTable
              orders={requests}
              currencyShort={currency_short}
              credits={credits}
              canPrint={can_print}
              mode="request"
            />
          </Section>
        </Stack.Item>
        <Stack.Item>
          <Section title={`Approved Orders (${cart.length})`}>
            <OrderTable
              orders={cart}
              currencyShort={currency_short}
              credits={credits}
              canPrint={can_print}
              mode="cart"
            />
          </Section>
        </Stack.Item>
        <Stack.Item>
          <Section title={`Filled Orders (${done.length})`}>
            <OrderTable
              orders={done}
              currencyShort={currency_short}
              credits={credits}
              canPrint={can_print}
              mode="done"
            />
          </Section>
        </Stack.Item>
      </Stack>
    </Section>
  );
};
