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
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type BinaryTrait = {
  label: string;
  tone?: 'good' | 'average' | 'bad' | 'info' | 'neutral';
};

type SeedTraits = {
  endurance?: number;
  yield?: number;
  maturation?: number;
  production?: number;
  potency?: number;
  harvest?: BooleanLike;
  ideal_heat?: number;
  ideal_light?: number;
  nutrient_consumption?: string;
  water_consumption?: string;
};

type SeedEntry = {
  id: number;
  name: string;
  variety: number | string;
  amount: number;
  traits?: SeedTraits;
  binary_traits?: BinaryTrait[];
};

type SeedStorageData = {
  scanner?: string[];
  seeds?: SeedEntry[];
};

function getTraitColor(tone?: string): string | undefined {
  switch (tone) {
    case 'good':
    case 'average':
    case 'bad':
      return tone;
    case 'info':
      return 'teal';
    default:
      return undefined;
  }
}

export const SeedStorage = () => {
  const { act, data } = useBackend<SeedStorageData>();
  const { scanner = [], seeds = [] } = data;
  const [search, setSearch] = useState('');

  const showStats = scanner.includes('stats');
  const showTemp = scanner.includes('temperature');
  const showLight = scanner.includes('light');
  const showSoil = scanner.includes('soil');

  const query = search.trim().toLowerCase();
  const filtered = query
    ? seeds.filter(
        (s) =>
          s.name.toLowerCase().includes(query) ||
          String(s.variety).toLowerCase().includes(query) ||
          (s.binary_traits ?? []).some((t) =>
            t.label.toLowerCase().includes(query),
          ),
      )
    : seeds;

  const totalPackets = seeds.reduce((sum, s) => sum + (s.amount || 0), 0);

  return (
    <Window width={860} height={520} title="Seed Storage">
      <Window.Content>
        <Stack vertical fill g={1}>
          <Stack.Item>
            <Section>
              <Stack align="center" g={1}>
                <Stack.Item grow>
                  <Input
                    fluid
                    placeholder="Filter by seed name, variety, or trait..."
                    value={search}
                    onInput={(_, val) => setSearch(val)}
                    onChange={(_, val) => setSearch(val)}
                  />
                </Stack.Item>
                {query && (
                  <Stack.Item>
                    <Button icon="times" onClick={() => setSearch('')}>
                      Reset
                    </Button>
                  </Stack.Item>
                )}
                <Stack.Item>
                  <Box color="label" bold>
                    {filtered.length} Varieties · {totalPackets} Packets
                  </Box>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          <Stack.Item grow minHeight={0}>
            <Section fill scrollable title="Stored Seeds">
              {filtered.length === 0 ? (
                <NoticeBox info>
                  {seeds.length === 0
                    ? 'No seeds available in storage.'
                    : 'No seeds match the current filter.'}
                </NoticeBox>
              ) : (
                <Table>
                  <Table.Row header>
                    <Table.Cell>Name</Table.Cell>
                    <Table.Cell collapsing textAlign="center">
                      Var.
                    </Table.Cell>
                    {showStats && (
                      <>
                        <Table.Cell collapsing textAlign="center">
                          End.
                        </Table.Cell>
                        <Table.Cell collapsing textAlign="center">
                          Yld.
                        </Table.Cell>
                        <Table.Cell collapsing textAlign="center">
                          Mat.
                        </Table.Cell>
                        <Table.Cell collapsing textAlign="center">
                          Prod.
                        </Table.Cell>
                        <Table.Cell collapsing textAlign="center">
                          Pot.
                        </Table.Cell>
                        <Table.Cell collapsing textAlign="center">
                          Hvst.
                        </Table.Cell>
                      </>
                    )}
                    {showTemp && (
                      <Table.Cell collapsing textAlign="center">
                        Temp.
                      </Table.Cell>
                    )}
                    {showLight && (
                      <Table.Cell collapsing textAlign="center">
                        Light
                      </Table.Cell>
                    )}
                    {showSoil && (
                      <>
                        <Table.Cell collapsing textAlign="center">
                          Nutr.
                        </Table.Cell>
                        <Table.Cell collapsing textAlign="center">
                          Water
                        </Table.Cell>
                      </>
                    )}
                    <Table.Cell>Notes</Table.Cell>
                    <Table.Cell collapsing textAlign="right">
                      Qty
                    </Table.Cell>
                    <Table.Cell collapsing textAlign="right">
                      Actions
                    </Table.Cell>
                  </Table.Row>
                  {filtered.map((seed) => {
                    const t = seed.traits ?? {};
                    const traits = seed.binary_traits ?? [];
                    return (
                      <Table.Row key={seed.id} className="candystripe">
                        <Table.Cell bold>{seed.name}</Table.Cell>
                        <Table.Cell collapsing textAlign="center" color="label">
                          {seed.variety}
                        </Table.Cell>
                        {showStats && (
                          <>
                            <Table.Cell collapsing textAlign="center">
                              {t.endurance}
                            </Table.Cell>
                            <Table.Cell collapsing textAlign="center">
                              {t.yield}
                            </Table.Cell>
                            <Table.Cell collapsing textAlign="center">
                              {t.maturation}
                            </Table.Cell>
                            <Table.Cell collapsing textAlign="center">
                              {t.production}
                            </Table.Cell>
                            <Table.Cell collapsing textAlign="center">
                              {t.potency}
                            </Table.Cell>
                            <Table.Cell collapsing textAlign="center">
                              {t.harvest ? 'Multi' : 'Single'}
                            </Table.Cell>
                          </>
                        )}
                        {showTemp && (
                          <Table.Cell collapsing textAlign="center">
                            {t.ideal_heat}K
                          </Table.Cell>
                        )}
                        {showLight && (
                          <Table.Cell collapsing textAlign="center">
                            {t.ideal_light}L
                          </Table.Cell>
                        )}
                        {showSoil && (
                          <>
                            <Table.Cell collapsing textAlign="center">
                              {t.nutrient_consumption}
                            </Table.Cell>
                            <Table.Cell collapsing textAlign="center">
                              {t.water_consumption}
                            </Table.Cell>
                          </>
                        )}
                        <Table.Cell>
                          <Stack wrap g={0.3}>
                            {traits.map((bt, idx) => (
                              <Stack.Item key={`${bt.label}-${idx}`}>
                                <Box
                                  px={0.5}
                                  py={0.15}
                                  fontSize="10px"
                                  bold
                                  color={getTraitColor(bt.tone) || 'label'}
                                  style={{
                                    border:
                                      '1px solid rgba(255, 255, 255, 0.16)',
                                    borderRadius: 'var(--border-radius-small)',
                                    backgroundColor:
                                      'rgba(255, 255, 255, 0.05)',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {bt.label}
                                </Box>
                              </Stack.Item>
                            ))}
                          </Stack>
                        </Table.Cell>
                        <Table.Cell collapsing textAlign="right" bold>
                          {seed.amount}
                        </Table.Cell>
                        <Table.Cell collapsing textAlign="right">
                          <Stack g={0.3} justify="flex-end">
                            <Stack.Item>
                              <Button
                                icon="arrow-circle-down"
                                disabled={seed.amount <= 0}
                                onClick={() => act('vend', { id: seed.id })}
                              >
                                Vend
                              </Button>
                            </Stack.Item>
                            <Stack.Item>
                              <Button.Confirm
                                icon="trash"
                                color="bad"
                                confirmContent="Purge?"
                                disabled={seed.amount <= 0}
                                onClick={() => act('purge', { id: seed.id })}
                              >
                                Purge
                              </Button.Confirm>
                            </Stack.Item>
                          </Stack>
                        </Table.Cell>
                      </Table.Row>
                    );
                  })}
                </Table>
              )}
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
