import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { type NTOSData, NtosWindow } from '../layouts/NtosWindow';

type Data = NTOSData & {
  currency?: string;
  temp: string | null;
  mode: BooleanLike;
  last_comms: string | null;
  pad: BooleanLike;
  bank: number;
  traderName?: string;
  origin?: string;
  hailed?: BooleanLike;
  trades?: string[];
};

export const MerchantList = () => {
  const { act, data } = useBackend<Data>();
  const {
    currency = 'credits',
    temp,
    mode,
    last_comms,
    pad,
    bank = 0,
    traderName,
    origin,
    hailed,
    trades,
  } = data;

  const isPadConnected = Boolean(pad);
  const inTraderView = Boolean(mode);
  const isHailed = Boolean(hailed);

  return (
    <NtosWindow title="Merchant List" width={640} height={620}>
      <NtosWindow.Content>
        {temp ? (
          <Section title="Notice" fill>
            <Stack vertical align="center" justify="center" fill g={1}>
              <Stack.Item>
                <NoticeBox textAlign="center">{temp}</NoticeBox>
              </Stack.Item>
              <Stack.Item>
                <Button icon="check" onClick={() => act('PRG_continue')}>
                  Continue
                </Button>
              </Stack.Item>
            </Stack>
          </Section>
        ) : (
          <Stack vertical fill>
            <Stack.Item>
              <Section
                title={`Balance: ${bank} ${currency}`}
                buttons={
                  <Box color={isPadConnected ? 'good' : 'bad'} bold>
                    Pad: {isPadConnected ? 'Connected' : 'Disconnected'}
                  </Box>
                }
              >
                {inTraderView && (
                  <Stack align="center" justify="space-between">
                    <Stack.Item>
                      <Button
                        icon="arrow-left"
                        onClick={() => act('PRG_scroll', { dir: 'left' })}
                      >
                        Prev
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button icon="home" onClick={() => act('PRG_main_menu')}>
                        Main Menu
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="arrow-right"
                        onClick={() => act('PRG_scroll', { dir: 'right' })}
                      >
                        Next
                      </Button>
                    </Stack.Item>
                  </Stack>
                )}
              </Section>
            </Stack.Item>

            {!inTraderView ? (
              <Stack.Item grow>
                <Section title="Main Menu" fill>
                  <Stack vertical g={0.75} maxWidth="320px" mx="auto" mt={2}>
                    <Stack.Item>
                      <Button
                        fluid
                        textAlign="center"
                        icon="satellite-dish"
                        onClick={() => act('PRG_merchant_list')}
                      >
                        Open Communications
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        fluid
                        textAlign="center"
                        icon="bolt"
                        onClick={() => act('PRG_test_fire')}
                      >
                        Test Fire Transporter
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        fluid
                        textAlign="center"
                        icon="plug"
                        onClick={() => act('PRG_connect_pad')}
                      >
                        Connect Pad (
                        {isPadConnected ? 'Connected' : 'DISCONNECTED'})
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        fluid
                        textAlign="center"
                        icon="arrow-down"
                        onClick={() => act('PRG_transfer_to_bank')}
                      >
                        Deposit Money
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        fluid
                        textAlign="center"
                        icon="arrow-up"
                        onClick={() => act('PRG_get_money')}
                      >
                        Retrieve Money
                      </Button>
                    </Stack.Item>
                  </Stack>
                </Section>
              </Stack.Item>
            ) : (
              <>
                <Stack.Item>
                  <Section title={traderName || 'Unknown Trader'}>
                    <LabeledList>
                      <LabeledList.Item label="Signal Origin">
                        {origin || 'Unknown'}
                      </LabeledList.Item>
                      {Boolean(last_comms) && (
                        <LabeledList.Item label="Transmission">
                          <Box italic color="average">
                            {last_comms}
                          </Box>
                        </LabeledList.Item>
                      )}
                    </LabeledList>
                  </Section>
                </Stack.Item>

                {!isHailed ? (
                  <Stack.Item grow>
                    <Section fill>
                      <Stack align="center" justify="center" fill>
                        <Stack.Item>
                          <Button
                            icon="broadcast-tower"
                            fontSize={1.1}
                            onClick={() => act('PRG_hail')}
                          >
                            Hail Trader
                          </Button>
                        </Stack.Item>
                      </Stack>
                    </Section>
                  </Stack.Item>
                ) : trades ? (
                  <Stack.Item grow minHeight={0}>
                    <Section
                      title="Trade Goods"
                      fill
                      scrollable
                      buttons={
                        <Button
                          icon="arrow-left"
                          onClick={() => act('PRG_show_trades')}
                        >
                          Go Back
                        </Button>
                      }
                    >
                      <Table>
                        {trades.map((tradeName, index) => (
                          <Table.Row
                            key={`${tradeName}-${index}`}
                            className="candystripe"
                          >
                            <Table.Cell
                              bold
                              style={{ overflowWrap: 'anywhere' }}
                            >
                              {tradeName}
                            </Table.Cell>
                            <Table.Cell collapsing>
                              <Stack g={0.25}>
                                <Stack.Item>
                                  <Button
                                    onClick={() =>
                                      act('PRG_offer_item', { index })
                                    }
                                  >
                                    Trade
                                  </Button>
                                </Stack.Item>
                                <Stack.Item>
                                  <Button
                                    onClick={() =>
                                      act('PRG_offer_item_for_bulk', { index })
                                    }
                                  >
                                    Bulk Trade
                                  </Button>
                                </Stack.Item>
                                <Stack.Item>
                                  <Button
                                    onClick={() =>
                                      act('PRG_offer_money_for_item', { index })
                                    }
                                  >
                                    Buy
                                  </Button>
                                </Stack.Item>
                                <Stack.Item>
                                  <Button
                                    onClick={() =>
                                      act('PRG_offer_money_for_bulk', { index })
                                    }
                                  >
                                    Bulk Buy
                                  </Button>
                                </Stack.Item>
                                <Stack.Item>
                                  <Button
                                    onClick={() =>
                                      act('PRG_how_much_do_you_want', { index })
                                    }
                                  >
                                    Ask Cost
                                  </Button>
                                </Stack.Item>
                              </Stack>
                            </Table.Cell>
                          </Table.Row>
                        ))}
                      </Table>
                      {trades.length === 0 && (
                        <Box color="label">No trade goods available.</Box>
                      )}
                    </Section>
                  </Stack.Item>
                ) : (
                  <Stack.Item grow>
                    <Section title="Actions" fill>
                      <Stack
                        vertical
                        g={0.75}
                        maxWidth="360px"
                        mx="auto"
                        mt={1}
                      >
                        <Stack.Item>
                          <Button
                            fluid
                            textAlign="center"
                            icon="list"
                            onClick={() => act('PRG_show_trades')}
                          >
                            List Goods
                          </Button>
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            fluid
                            textAlign="center"
                            icon="dollar-sign"
                            onClick={() => act('PRG_sell_items')}
                          >
                            Sell Items
                          </Button>
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            fluid
                            textAlign="center"
                            icon="smile"
                            onClick={() => act('PRG_compliment')}
                          >
                            Compliment
                          </Button>
                        </Stack.Item>
                        <Stack.Item>
                          <LabeledList>
                            <LabeledList.Item label="Pay to stay longer">
                              <Stack g={0.5}>
                                {[100, 500, 1000].map((amount) => (
                                  <Stack.Item key={amount}>
                                    <Button
                                      disabled={bank < amount}
                                      onClick={() =>
                                        act('PRG_bribe', { amount })
                                      }
                                    >
                                      {amount}
                                    </Button>
                                  </Stack.Item>
                                ))}
                              </Stack>
                            </LabeledList.Item>
                          </LabeledList>
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            fluid
                            textAlign="center"
                            icon="question-circle"
                            onClick={() => act('PRG_what_do_you_want')}
                          >
                            Ask What They Want
                          </Button>
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            fluid
                            textAlign="center"
                            icon="angry"
                            color="caution"
                            onClick={() => act('PRG_insult')}
                          >
                            Insult
                          </Button>
                        </Stack.Item>
                      </Stack>
                    </Section>
                  </Stack.Item>
                )}
              </>
            )}
          </Stack>
        )}
      </NtosWindow.Content>
    </NtosWindow>
  );
};
