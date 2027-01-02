import { useState } from 'react';
import {
  Box,
  Button,
  Input,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
  Tabs,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { sanitizePencodeHtml } from '../sanitize';

type Category = {
  name: string;
  ref: string;
};

type UplinkItem = {
  name: string;
  description: string;
  can_buy: BooleanLike;
  cost: number | string;
  ref: string;
};

type ExploitRecordSummary = {
  Name: string;
  id: number;
  exploit: number;
};

type ExploitField = {
  name: string;
  value: string;
};

type Data = {
  welcome: string;
  crystals: number;
  menu: number;
  discount_category: string;
  discount_name: string;
  discount_amount: number;
  offer_expiry: string;
  categories?: Category[];
  items?: UplinkItem[];
  exploit_records?: ExploitRecordSummary[];
  exploit_exists?: BooleanLike;
  exploit?: {
    fields?: ExploitField[];
  };
};

export const SyndicateUplink = () => {
  const { act, data } = useBackend<Data>();
  const [search, setSearch] = useState('');

  const {
    welcome,
    crystals = 0,
    menu = 0,
    discount_category,
    discount_name,
    discount_amount = 0,
    offer_expiry,
    categories = [],
    items = [],
    exploit_records = [],
    exploit_exists,
    exploit,
  } = data;

  const query = search.trim().toLowerCase();
  const filteredItems = query
    ? items.filter(
        (item) =>
          item.name.toLowerCase().includes(query) ||
          item.description.toLowerCase().includes(query),
      )
    : items;
  const filteredRecords = query
    ? exploit_records.filter((rec) =>
        (rec.Name || '').toLowerCase().includes(query),
      )
    : exploit_records;

  const hasDiscount = Boolean(discount_name) && discount_amount > 0;
  const showItemHeader = menu === 0 || menu === 1;

  return (
    <Window width={520} height={640} theme="syndicate">
      <Window.Content>
        <Stack vertical fill>
          <Stack.Item>
            <Section
              title={welcome || 'Welcome, Operative'}
              buttons={
                <Stack g={0.5}>
                  <Stack.Item>
                    <Button
                      icon="arrow-left"
                      disabled={menu === 0}
                      onClick={() => {
                        setSearch('');
                        act('return');
                      }}
                    >
                      Return
                    </Button>
                  </Stack.Item>
                  <Stack.Item>
                    <Button icon="lock" color="bad" onClick={() => act('lock')}>
                      Lock
                    </Button>
                  </Stack.Item>
                </Stack>
              }
            >
              <Tabs>
                <Tabs.Tab
                  icon="shopping-cart"
                  selected={menu === 0 || menu === 1}
                  onClick={() => {
                    setSearch('');
                    act('menu', { menu: 0 });
                  }}
                >
                  Request Items
                </Tabs.Tab>
                <Tabs.Tab
                  icon="id-card"
                  selected={menu === 2 || menu === 21}
                  onClick={() => {
                    setSearch('');
                    act('menu', { menu: 2 });
                  }}
                >
                  Exploitable Information
                </Tabs.Tab>
              </Tabs>
            </Section>
          </Stack.Item>

          {showItemHeader && (
            <Stack.Item>
              <Section>
                <LabeledList>
                  <LabeledList.Item label="Telecrystals">
                    <Box bold color="good">
                      {crystals} TC
                    </Box>
                  </LabeledList.Item>
                  {hasDiscount && (
                    <LabeledList.Item label="Currently Discounted">
                      <Box color="average">
                        {discount_category}: <b>{discount_name}</b> (
                        {discount_amount}% off)
                        {offer_expiry ? ` — expires at ${offer_expiry}` : ''}
                      </Box>
                    </LabeledList.Item>
                  )}
                </LabeledList>
              </Section>
            </Stack.Item>
          )}

          {menu === 0 && (
            <Stack.Item grow minHeight={0}>
              <Section title="Categories" fill scrollable>
                <Stack vertical g={0.5}>
                  {categories.map((cat) => (
                    <Stack.Item key={cat.ref}>
                      <Button
                        fluid
                        icon="folder"
                        onClick={() => {
                          setSearch('');
                          act('menu', { menu: 1, category: cat.ref });
                        }}
                      >
                        {cat.name}
                      </Button>
                    </Stack.Item>
                  ))}
                  {categories.length === 0 && (
                    <Box color="label">No categories available.</Box>
                  )}
                </Stack>
              </Section>
            </Stack.Item>
          )}

          {menu === 1 && (
            <>
              <Stack.Item>
                <Input
                  fluid
                  placeholder="Search items..."
                  value={search}
                  onInput={(_, value) => setSearch(value)}
                />
              </Stack.Item>
              <Stack.Item grow minHeight={0}>
                <Section
                  title="Request Items"
                  fill
                  scrollable
                  buttons={
                    <Box color="label" fontSize={0.9}>
                      Cost in telecrystals (TC)
                    </Box>
                  }
                >
                  <Stack vertical g={0.75}>
                    {filteredItems.map((item) => (
                      <Stack.Item key={item.ref}>
                        <Box
                          p={0.75}
                          backgroundColor="rgba(0, 0, 0, 0.25)"
                          style={{ borderRadius: '2px' }}
                        >
                          <Stack align="center" justify="space-between" g={0.5}>
                            <Stack.Item grow minWidth={0}>
                              <Button
                                fluid
                                icon="shopping-cart"
                                disabled={!item.can_buy}
                                onClick={() =>
                                  act('buy_item', { ref: item.ref })
                                }
                              >
                                {item.name}
                              </Button>
                            </Stack.Item>
                            <Stack.Item>
                              <Box
                                bold
                                color={item.can_buy ? 'good' : 'bad'}
                                style={{ minWidth: '48px', textAlign: 'right' }}
                              >
                                {item.cost} TC
                              </Box>
                            </Stack.Item>
                          </Stack>
                          {Boolean(item.description) && (
                            <Box
                              mt={0.5}
                              color="label"
                              fontSize={0.92}
                              style={{ whiteSpace: 'pre-line' }}
                            >
                              {item.description}
                            </Box>
                          )}
                        </Box>
                      </Stack.Item>
                    ))}
                    {filteredItems.length === 0 && (
                      <Box color="label">No matching items found.</Box>
                    )}
                  </Stack>
                </Section>
              </Stack.Item>
            </>
          )}

          {menu === 2 && (
            <>
              <Stack.Item>
                <Input
                  fluid
                  placeholder="Search crew records..."
                  value={search}
                  onInput={(_, value) => setSearch(value)}
                />
              </Stack.Item>
              <Stack.Item grow minHeight={0}>
                <Section title="Information Record List" fill scrollable>
                  <Stack vertical g={0.5}>
                    {filteredRecords.map((rec) => (
                      <Stack.Item key={rec.id}>
                        <Button
                          fluid
                          icon={rec.exploit ? 'exclamation-circle' : 'file-alt'}
                          color={rec.exploit ? 'danger' : undefined}
                          onClick={() => {
                            setSearch('');
                            act('menu', { menu: 21, id: rec.id });
                          }}
                        >
                          {rec.Name}
                        </Button>
                      </Stack.Item>
                    ))}
                    {filteredRecords.length === 0 && (
                      <Box color="label">No records found.</Box>
                    )}
                  </Stack>
                </Section>
              </Stack.Item>
            </>
          )}

          {menu === 21 && (
            <Stack.Item grow minHeight={0}>
              <Section title="Information Record" fill scrollable>
                {exploit_exists && exploit?.fields ? (
                  <LabeledList>
                    {exploit.fields.map((field, index) => (
                      <LabeledList.Item
                        key={`${field.name}-${index}`}
                        label={field.name}
                      >
                        <Box
                          color="average"
                          className="PencodeContent"
                          style={{
                            overflowWrap: 'anywhere',
                          }}
                          dangerouslySetInnerHTML={{
                            __html: sanitizePencodeHtml(
                              String(field.value ?? ''),
                              undefined,
                              ['class', 'background'],
                            ),
                          }}
                        />
                      </LabeledList.Item>
                    ))}
                  </LabeledList>
                ) : (
                  <NoticeBox>Record not found.</NoticeBox>
                )}
              </Section>
            </Stack.Item>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};
