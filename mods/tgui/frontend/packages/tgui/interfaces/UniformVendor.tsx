import { useState } from 'react';
import {
  Box,
  Button,
  Input,
  NoticeBox,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type UniformItem = {
  name: string;
  path: string;
  icon: string | null;
};

type UniformData = {
  has_id: boolean;
  id_info: string | null;
  selected: string[];
  issued: string[];
  categories: { name: string; items: UniformItem[] }[];
};

export const UniformVendor = () => {
  const { act, data } = useBackend<UniformData>();
  const { has_id, id_info, selected = [], issued = [], categories = [] } = data;
  const selected_count = selected.length;
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();

  return (
    <Window width={431} height={570}>
      <Window.Content>
        <Stack fill vertical>
          <Stack.Item>
            <Section>
              <Stack align="center">
                <Stack.Item grow>
                  {has_id
                    ? id_info
                    : 'Insert an ID to view your uniform entitlement.'}
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="id-card"
                    onClick={() => {
                      setSearch('');
                      act('id');
                    }}
                  >
                    {has_id ? 'Eject ID' : 'Insert ID'}
                  </Button>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>
          {Boolean(has_id) && (
            <Stack.Item grow>
              <Section
                fill
                scrollable
                title="Uniforms"
                buttons={
                  <Input
                    placeholder="Search items…"
                    value={search}
                    onInput={(_, value) => setSearch(value)}
                  />
                }
              >
                {categories.length === 0 && (
                  <NoticeBox>No uniforms found for this ID.</NoticeBox>
                )}
                {categories.map((category) => {
                  const items = category.items.filter((item) =>
                    item.name.toLowerCase().includes(query),
                  );
                  if (query && items.length === 0) return null;

                  return (
                    <Section
                      key={category.name}
                      title={category.name}
                      buttons={
                        <Button
                          icon="check-double"
                          disabled={category.items.every(
                            (item) =>
                              issued.includes(item.path) ||
                              selected.includes(item.path),
                          )}
                          onClick={() =>
                            act('get_all', { category: category.name })
                          }
                        >
                          Select All
                        </Button>
                      }
                    >
                      {items.length === 0 ? (
                        <Box color="label">None available</Box>
                      ) : (
                        <Table>
                          {items.map((item) => (
                            <Table.Row key={item.path}>
                              <Table.Cell width="32px">
                                {item.icon && (
                                  <img
                                    alt=""
                                    width={24}
                                    height={24}
                                    src={`data:image/png;base64,${item.icon}`}
                                  />
                                )}
                              </Table.Cell>
                              <Table.Cell>{item.name}</Table.Cell>
                              <Table.Cell textAlign="right">
                                {issued.includes(item.path) ? (
                                  <Box color="label">Issued</Box>
                                ) : (
                                  <Button.Checkbox
                                    checked={selected.includes(item.path)}
                                    onClick={() =>
                                      act('toggle_piece', { path: item.path })
                                    }
                                  >
                                    {selected.includes(item.path)
                                      ? 'Selected'
                                      : 'Select'}
                                  </Button.Checkbox>
                                )}
                              </Table.Cell>
                            </Table.Row>
                          ))}
                        </Table>
                      )}
                    </Section>
                  );
                })}
                {query &&
                  categories.length > 0 &&
                  !categories.some(({ items }) =>
                    items.some(({ name }) =>
                      name.toLowerCase().includes(query),
                    ),
                  ) && <NoticeBox>No matching uniforms.</NoticeBox>}
              </Section>
            </Stack.Item>
          )}
          {Boolean(has_id) && (
            <Stack.Item>
              <Section>
                <Stack align="center">
                  <Stack.Item grow>{selected_count} selected</Stack.Item>
                  <Stack.Item>
                    <Button
                      icon="times"
                      disabled={!selected_count}
                      onClick={() => act('clear')}
                    >
                      Clear
                    </Button>
                    <Button
                      icon="box-open"
                      color="good"
                      disabled={!selected_count}
                      onClick={() => act('vend')}
                    >
                      Dispense
                    </Button>
                  </Stack.Item>
                </Stack>
              </Section>
            </Stack.Item>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};
