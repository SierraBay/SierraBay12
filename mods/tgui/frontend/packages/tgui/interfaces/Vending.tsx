import { createSearch } from 'common/string';
import { useBackend, useLocalState } from '../backend';
import {
  Box,
  Button,
  Flex,
  ImageButton,
  Input,
  NoticeBox,
  Section,
  Stack,
  Table,
} from '../components';
import { Window } from '../layouts';

type ProductEntry = {
  key: number;
  name: string;
  price: number;
  color: string | null;
  amount: number;
};

type VendProduct = {
  key: string;
  name: string;
  price: number;
};

type VendingData = {
  icons?: Record<string, string>;
  ad?: string | null;
  currency?: string;
  on_vend: boolean;
  vend_ready: boolean;
  vend_product?: VendProduct;
  message?: string;
  message_err?: boolean;
  products?: ProductEntry[];
  coin: string | null;
  panel: boolean;
  speaker: boolean;
  is_ai: boolean;
};

const getStockColor = (amount: number): string => {
  if (amount <= 0) {
    return 'bad';
  }
  if (amount <= 3) {
    return 'average';
  }
  return 'good';
};

export const Vending = (props, context) => {
  const { act, data } = useBackend<VendingData>(context);
  const {
    icons = {},
    ad,
    currency = '$',
    on_vend,
    vend_ready,
    vend_product,
    message = '',
    message_err,
    products = [],
    coin,
    panel,
    speaker,
    is_ai,
  } = data;

  const [searchText, setSearchText] = useLocalState<string>(
    context,
    'searchText',
    ''
  );
  const [gridView, setGridView] = useLocalState<boolean>(
    context,
    'gridView',
    false
  );

  const searcher = createSearch(searchText, (p: ProductEntry) => p.name);
  const filteredProducts = products.filter(searcher);

  return (
    <Window width={450} height={600}>
      <Window.Content>
        <Stack fill vertical>
          {Boolean(ad) && (
            <Stack.Item>
              <Section>
                <Box textAlign="center" italic color="label">
                  {ad}
                </Box>
              </Section>
            </Stack.Item>
          )}

          {(Boolean(coin) || Boolean(panel)) && (
            <Stack.Item>
              <Section>
                <Stack align="center" justify="space-between">
                  {Boolean(coin) && (
                    <Stack.Item>
                      <Button
                        icon="eject"
                        disabled={Boolean(is_ai)}
                        content={`Eject Coin: ${coin}`}
                        onClick={() => act('remove_coin')}
                      />
                    </Stack.Item>
                  )}
                  {Boolean(panel) && (
                    <Stack.Item>
                      <Button
                        icon={speaker ? 'volume-up' : 'volume-mute'}
                        color={speaker ? 'good' : 'bad'}
                        content={speaker ? 'Speaker: On' : 'Speaker: Off'}
                        onClick={() => act('togglevoice')}
                      />
                    </Stack.Item>
                  )}
                </Stack>
              </Section>
            </Stack.Item>
          )}

          {Boolean(on_vend) && vend_product ? (
            <Stack.Item grow>
              <Section
                fill
                title="Payment"
                buttons={
                  <Button
                    icon="arrow-left"
                    color="bad"
                    content="Cancel"
                    onClick={() => act('cancelpurchase')}
                  />
                }
              >
                <Stack vertical>
                  <Stack.Item>
                    <Stack align="center">
                      {Boolean(icons[vend_product.key]) && (
                        <Stack.Item>
                          <img
                            src={`data:image/png;base64,${icons[vend_product.key]}`}
                            style={{
                              width: '36px',
                              height: '36px',
                              '-ms-interpolation-mode': 'nearest-neighbor',
                              'image-rendering': 'pixelated',
                            }}
                          />
                        </Stack.Item>
                      )}
                      <Stack.Item grow>
                        <Box bold fontSize="1.15em">
                          {vend_product.name}
                        </Box>
                        <Box color="gold" bold>
                          {currency}
                          {vend_product.price}
                        </Box>
                      </Stack.Item>
                    </Stack>
                  </Stack.Item>
                  <Stack.Item>
                    <NoticeBox
                      danger={Boolean(message_err)}
                      info={!message_err}
                    >
                      {message}
                    </NoticeBox>
                  </Stack.Item>
                </Stack>
              </Section>
            </Stack.Item>
          ) : (
            <Stack.Item grow>
              <Section
                fill
                scrollable
                title="Products"
                buttons={
                  <Stack align="center">
                    <Stack.Item>
                      <Input
                        width="175px"
                        placeholder="Search..."
                        value={searchText}
                        onInput={(_, val) => setSearchText(val)}
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon={gridView ? 'list' : 'th-large'}
                        tooltip={
                          gridView ? 'List View' : 'Grid View'
                        }
                        onClick={() => setGridView(!gridView)}
                      />
                    </Stack.Item>
                  </Stack>
                }
              >
                {filteredProducts.length === 0 ? (
                  <NoticeBox>No items available!</NoticeBox>
                ) : gridView ? (
                  <Flex wrap="wrap" justify="flex-start">
                    {filteredProducts.map((product) => {
                      const icon = icons[String(product.key)];
                      const outOfStock = product.amount <= 0;
                      const priceText =
                        product.price > 0
                          ? `${currency}${product.price}`
                          : 'Free';
                      return (
                        <Flex.Item key={product.key} m={0.4}>
                          <ImageButton
                            vertical
                            imageSize="48px"
                            imageUrl={
                              icon
                                ? `data:image/png;base64,${icon}`
                                : undefined
                            }
                            disabled={outOfStock || !vend_ready}
                            tooltip={`${product.name} (${outOfStock ? 'Out of stock' : `${product.amount} left`})`}
                            content={`${priceText} · ${outOfStock ? '0' : product.amount}`}
                            disabledContent="Out of Stock"
                            onClick={() => act('vend', { key: product.key })}
                          />
                        </Flex.Item>
                      );
                    })}
                  </Flex>
                ) : (
                  <Table>
                    {filteredProducts.map((product) => {
                      const icon = icons[String(product.key)];
                      const outOfStock = product.amount <= 0;
                      return (
                        <Table.Row key={product.key} className="candystripe">
                          <Table.Cell collapsing>
                            {icon ? (
                              <img
                                src={`data:image/png;base64,${icon}`}
                                style={{
                                  width: '32px',
                                  height: '32px',
                                  'vertical-align': 'middle',
                                  '-ms-interpolation-mode': 'nearest-neighbor',
                                  'image-rendering': 'pixelated',
                                  opacity: outOfStock ? 0.35 : 1,
                                }}
                              />
                            ) : (
                              <Box width="32px" height="32px" />
                            )}
                          </Table.Cell>
                          <Table.Cell>
                            <Box
                              bold
                              color={product.color || undefined}
                              style={{ opacity: outOfStock ? 0.45 : 1 }}
                            >
                              {product.name}
                            </Box>
                          </Table.Cell>
                          <Table.Cell collapsing textAlign="right">
                            <Box bold color={getStockColor(product.amount)}>
                              {outOfStock ? 'OUT' : `${product.amount} left`}
                            </Box>
                          </Table.Cell>
                          <Table.Cell collapsing textAlign="right">
                            <Button
                              minWidth="68px"
                              textAlign="center"
                              icon={
                                product.price > 0
                                  ? 'shopping-cart'
                                  : 'arrow-circle-down'
                              }
                              disabled={outOfStock || !vend_ready}
                              content={
                                product.price > 0
                                  ? `${currency}${product.price}`
                                  : 'Vend'
                              }
                              onClick={() => act('vend', { key: product.key })}
                            />
                          </Table.Cell>
                        </Table.Row>
                      );
                    })}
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
