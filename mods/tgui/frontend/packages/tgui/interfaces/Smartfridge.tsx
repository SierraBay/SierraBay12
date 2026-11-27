import { createSearch } from 'common/string';
import { useBackend, useLocalState } from '../backend';
import {
  Box,
  Button,
  Input,
  NoticeBox,
  Section,
  Stack,
  Table,
} from '../components';
import { Window } from '../layouts';

type FridgeItem = {
  display_name: string;
  vend: number;
  quantity: number;
  icon: string | null;
};

type SmartfridgeData = {
  electrified: boolean;
  shoot_inventory: boolean;
  locked: number;
  secure: boolean;
  contents: FridgeItem[];
};

export const Smartfridge = (props, context) => {
  const { act, data } = useBackend<SmartfridgeData>(context);
  const { locked, secure, contents = [] } = data;

  const [searchText, setSearchText] = useLocalState<string>(
    context,
    'searchText',
    ''
  );

  const searcher = createSearch(searchText, (item: FridgeItem) =>
    item.display_name
  );
  const filtered = contents.filter(searcher);
  const totalCount = contents.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <Window width={470} height={500}>
      <Window.Content>
        <Stack fill vertical>
          {Boolean(secure) && (
            <Stack.Item>
              <NoticeBox info={locked !== -1} danger={locked === -1}>
                {locked === -1
                  ? "Sec.re ACC_** //):securi_nt.diag=>##'or 1=1'%($..."
                  : 'Secure Access: Please have your identification ready.'}
              </NoticeBox>
            </Stack.Item>
          )}
          <Stack.Item grow>
            <Section
              fill
              scrollable
              title="Storage"
              buttons={
                <Stack align="center">
                  <Stack.Item>
                    <Input
                      placeholder="Search..."
                      value={searchText}
                      onInput={(e, value) => setSearchText(value)}
                      width="150px"
                    />
                  </Stack.Item>
                  <Stack.Item>
                    <Box inline color="label" ml={1}>
                      {totalCount} items
                    </Box>
                  </Stack.Item>
                </Stack>
              }
            >
              {filtered.length === 0 ? (
                <NoticeBox>
                  {contents.length === 0
                    ? 'No products loaded.'
                    : 'No matching items found.'}
                </NoticeBox>
              ) : (
                <Table>
                  {filtered.map((item) => (
                    <Table.Row
                      key={item.vend}
                      className="candystripe"
                    >
                      <Table.Cell collapsing verticalAlign="middle" p={0.5}>
                        {Boolean(item.icon) && (
                          <img
                            src={`data:image/png;base64,${item.icon}`}
                            width={24}
                            height={24}
                            style={{
                              display: 'block',
                              'image-rendering': 'pixelated',
                            }}
                          />
                        )}
                      </Table.Cell>
                      <Table.Cell verticalAlign="middle">
                        <Box bold inline>
                          {item.display_name}
                        </Box>{' '}
                        <Box inline color="label">
                          ({item.quantity})
                        </Box>
                      </Table.Cell>
                      <Table.Cell
                        collapsing
                        verticalAlign="middle"
                        textAlign="right"
                        p={0.5}
                      >
                        <Button
                          content="x1"
                          onClick={() =>
                            act('vend', { index: item.vend, amount: 1 })
                          }
                        />
                        {item.quantity >= 5 && (
                          <Button
                            content="x5"
                            onClick={() =>
                              act('vend', { index: item.vend, amount: 5 })
                            }
                          />
                        )}
                        {item.quantity >= 10 && (
                          <Button
                            content="x10"
                            onClick={() =>
                              act('vend', { index: item.vend, amount: 10 })
                            }
                          />
                        )}
                        {item.quantity >= 25 && (
                          <Button
                            content="x25"
                            onClick={() =>
                              act('vend', { index: item.vend, amount: 25 })
                            }
                          />
                        )}
                        {item.quantity > 1 && (
                          <Button
                            content="All"
                            onClick={() =>
                              act('vend', {
                                index: item.vend,
                                amount: item.quantity,
                              })
                            }
                          />
                        )}
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table>
              )}
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
