import { useState } from 'react';
import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
  Table,
  Tabs,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type BiogenProduct = {
  product_index: number;
  name: string;
  cost: number;
};

type BiogenCategory = {
  type_name: string;
  products: BiogenProduct[];
};

type BiogeneratorData = {
  state?: number;
  points?: number;
  ingredients?: number;
  capacity?: number;
  has_beaker?: BooleanLike;
  beaker_name?: string | null;
  build_eff?: number;
  eat_eff?: number;
  types?: BiogenCategory[];
};

const BG_READY = 0;
const BG_PROCESSING = 1;
const BG_NO_BEAKER = 2;
const BG_COMPLETE = 3;
const BG_EMPTY = 4;

export const Biogenerator = () => {
  const { act, data } = useBackend<BiogeneratorData>();
  const {
    state = BG_READY,
    points = 0,
    ingredients = 0,
    capacity = 10,
    has_beaker,
    beaker_name,
    types = [],
  } = data;

  const [selectedTab, setSelectedTab] = useState<string>('');
  const activeCategory =
    types.find((t) => t.type_name === selectedTab) ?? types[0];

  return (
    <Window width={460} height={540} title="Biogenerator">
      <Window.Content>
        <Stack vertical fill g={1}>
          <Stack.Item>
            <Section
              title="Biogenerator Status"
              buttons={
                <Button
                  icon="play"
                  color="good"
                  disabled={state !== BG_READY}
                  onClick={() => act('activate')}
                >
                  Activate
                </Button>
              }
            >
              <LabeledList>
                <LabeledList.Item label="Biomass">
                  <Box bold color={points > 0 ? 'good' : 'label'}>
                    {points} points
                  </Box>
                </LabeledList.Item>
                <LabeledList.Item label="Produce Hopper">
                  <ProgressBar
                    value={ingredients}
                    minValue={0}
                    maxValue={Math.max(1, capacity)}
                    color={ingredients > 0 ? 'good' : undefined}
                  >
                    {ingredients} / {capacity}
                  </ProgressBar>
                </LabeledList.Item>
                <LabeledList.Item
                  label="Container"
                  buttons={
                    <Button
                      icon="eject"
                      disabled={!has_beaker || state === BG_PROCESSING}
                      onClick={() => act('detach')}
                    >
                      Detach
                    </Button>
                  }
                >
                  {has_beaker ? (
                    beaker_name || 'Inserted'
                  ) : (
                    <Box color="bad">None inserted</Box>
                  )}
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item grow minHeight={0}>
            {state === BG_PROCESSING ? (
              <Section title="Processing">
                <NoticeBox color="average">
                  Biogenerator is processing! Please wait...
                </NoticeBox>
              </Section>
            ) : state === BG_NO_BEAKER ? (
              <Section title="Missing Container">
                <NoticeBox danger>
                  No beaker inside. Please insert a beaker to resume.
                </NoticeBox>
              </Section>
            ) : state === BG_COMPLETE ? (
              <Section
                title="Production Complete"
                buttons={
                  <Button icon="undo" onClick={() => act('return')}>
                    Return to Menu
                  </Button>
                }
              >
                <NoticeBox success>Creation is complete.</NoticeBox>
              </Section>
            ) : state === BG_EMPTY ? (
              <Section
                title="Hopper Empty"
                buttons={
                  <Button icon="undo" onClick={() => act('return')}>
                    Return to Menu
                  </Button>
                }
              >
                <NoticeBox danger>
                  Error: No produce inside. Please load produce into the
                  reactor.
                </NoticeBox>
              </Section>
            ) : (
              <Section title="Catalog" fill scrollable>
                {types.length > 0 && (
                  <Tabs mb={1}>
                    {types.map((cat) => (
                      <Tabs.Tab
                        key={cat.type_name}
                        selected={activeCategory?.type_name === cat.type_name}
                        onClick={() => setSelectedTab(cat.type_name)}
                      >
                        {cat.type_name}
                      </Tabs.Tab>
                    ))}
                  </Tabs>
                )}
                {!activeCategory || activeCategory.products.length === 0 ? (
                  <Box color="label" italic>
                    No items available.
                  </Box>
                ) : (
                  <Table>
                    {activeCategory.products.map((product) => {
                      const canAfford = points >= product.cost;
                      return (
                        <Table.Row
                          key={`${activeCategory.type_name}-${product.product_index}`}
                          className="candystripe"
                        >
                          <Table.Cell>{product.name}</Table.Cell>
                          <Table.Cell
                            collapsing
                            textAlign="right"
                            color={canAfford ? 'good' : 'bad'}
                            pr={1}
                          >
                            {product.cost} pts
                          </Table.Cell>
                          <Table.Cell collapsing textAlign="right">
                            <Button
                              icon="cart-plus"
                              disabled={!canAfford}
                              onClick={() =>
                                act('create', {
                                  type: activeCategory.type_name,
                                  product_index: product.product_index,
                                })
                              }
                            >
                              Generate
                            </Button>
                          </Table.Cell>
                        </Table.Row>
                      );
                    })}
                  </Table>
                )}
              </Section>
            )}
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
