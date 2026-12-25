import { useState } from 'react';
import {
  Box,
  Button,
  Input,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type ManufacturerEntry = {
  id: string;
  company: string;
};

type DesignCost = {
  name: string;
  amount: number;
};

type MechfabDesign = {
  id: string;
  name: string;
  category: string;
  costs: DesignCost[];
  time: string;
  can_build: BooleanLike;
};

type QueueEntry = {
  index: number;
  name: string;
};

type MaterialEntry = {
  id: string;
  name: string;
  amount: number;
};

type RoboticsFabricatorData = {
  machine_name?: string;
  has_files?: BooleanLike;
  busy?: BooleanLike;
  speed?: number;
  mat_efficiency_percent?: number;
  current?: string | null;
  builtperc?: number;
  queue?: QueueEntry[];
  categories?: string[];
  category?: string | null;
  manufacturers?: ManufacturerEntry[];
  manufacturer?: string | null;
  buildable?: MechfabDesign[];
  materials?: MaterialEntry[];
  maxres?: number;
  sync?: string;
};

const EJECT_OPTIONS: { label: string; amount: number; threshold: number }[] = [
  { label: 'x1', amount: 1, threshold: 2000 },
  { label: 'x5', amount: 5, threshold: 10000 },
  { label: 'x10', amount: 10, threshold: 20000 },
  { label: 'Stack', amount: 0, threshold: 1 },
  { label: 'All', amount: -1, threshold: 1 },
];

export const RoboticsFabricator = () => {
  const { act, data } = useBackend<RoboticsFabricatorData>();
  const {
    machine_name = 'Exosuit Fabricator',
    has_files = true,
    busy,
    speed = 1,
    mat_efficiency_percent = 100,
    current,
    builtperc = 0,
    queue = [],
    categories = [],
    category,
    manufacturers = [],
    manufacturer,
    buildable = [],
    materials = [],
    maxres = 200000,
    sync = '',
  } = data;

  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();

  const designsInCat = category
    ? buildable.filter((d) => d.category === category)
    : buildable;
  const filteredDesigns = query
    ? designsInCat.filter((d) => d.name.toLowerCase().includes(query))
    : designsInCat;

  const statusLabel = busy ? 'Fabricating' : current ? 'Waiting' : 'Idle';
  const statusColor = busy ? 'good' : current ? 'average' : 'label';

  return (
    <Window width={880} height={600} title={machine_name}>
      <Window.Content>
        <Stack vertical fill g={1}>
          <Stack.Item>
            <Section
              title="Fabricator Status"
              buttons={
                <Stack align="center" g={1.25}>
                  <Stack.Item>
                    <Box color="label">
                      Speed:{' '}
                      <Box as="span" color={speed > 1 ? 'good' : 'white'} bold>
                        ×{speed}
                      </Box>
                    </Box>
                  </Stack.Item>
                  <Stack.Item>
                    <Box color="label">
                      Cost:{' '}
                      <Box
                        as="span"
                        color={mat_efficiency_percent < 100 ? 'good' : 'white'}
                        bold
                      >
                        {mat_efficiency_percent}%
                      </Box>
                    </Box>
                  </Stack.Item>
                  <Stack.Item>
                    <Box color={statusColor} bold>
                      {statusLabel}
                    </Box>
                  </Stack.Item>
                  <Stack.Item>
                    <Button icon="sync" onClick={() => act('sync')}>
                      Sync
                    </Button>
                  </Stack.Item>
                </Stack>
              }
            >
              {sync && (
                <Box
                  color={sync.startsWith('Error') ? 'bad' : 'good'}
                  mb={manufacturers.length > 0 ? 0.5 : 0}
                >
                  {sync}
                </Box>
              )}
              {manufacturers.length > 0 && (
                <Stack wrap g={0.5} align="center">
                  <Stack.Item>
                    <Box color="label" mr={0.5}>
                      Manufacturer:
                    </Box>
                  </Stack.Item>
                  {manufacturers.map((mfg) => (
                    <Stack.Item key={mfg.id}>
                      <Button
                        selected={mfg.id === manufacturer}
                        onClick={() =>
                          act('manufacturer', { manufacturer: mfg.id })
                        }
                      >
                        {mfg.company}
                      </Button>
                    </Stack.Item>
                  ))}
                </Stack>
              )}
            </Section>
          </Stack.Item>

          {categories.length > 0 && (
            <Stack.Item>
              <Section>
                <Stack wrap g={0.5}>
                  {categories.map((cat) => (
                    <Stack.Item key={cat}>
                      <Button
                        selected={cat === category}
                        onClick={() => act('category', { category: cat })}
                      >
                        {cat}
                      </Button>
                    </Stack.Item>
                  ))}
                </Stack>
              </Section>
            </Stack.Item>
          )}

          <Stack.Item grow basis={0} minHeight={0}>
            <Stack fill g={1}>
              <Stack.Item width="250px" minHeight={0}>
                <Section title="Materials" fill scrollable>
                  {materials.length === 0 ? (
                    <Box color="label" italic>
                      No stored materials.
                    </Box>
                  ) : (
                    <Stack vertical g={0.75}>
                      {materials.map((mat) => (
                        <Stack.Item key={mat.id}>
                          <Stack vertical g={0.25}>
                            <Stack.Item>
                              <Stack align="center" justify="space-between">
                                <Stack.Item>
                                  <Box fontSize="11px" bold>
                                    {mat.name}
                                  </Box>
                                </Stack.Item>
                                <Stack.Item>
                                  <Box fontSize="11px" color="label">
                                    {mat.amount} / {maxres}
                                  </Box>
                                </Stack.Item>
                              </Stack>
                            </Stack.Item>
                            <Stack.Item>
                              <ProgressBar
                                value={mat.amount}
                                minValue={0}
                                maxValue={Math.max(1, maxres)}
                                color={mat.amount > 0 ? 'good' : undefined}
                              />
                            </Stack.Item>
                            <Stack.Item>
                              <Stack g={0.25}>
                                {EJECT_OPTIONS.map((opt) => (
                                  <Stack.Item key={opt.label} grow>
                                    <Button
                                      fluid
                                      textAlign="center"
                                      fontSize="10px"
                                      disabled={mat.amount < opt.threshold}
                                      onClick={() =>
                                        act('eject', {
                                          material: mat.id,
                                          amount: opt.amount,
                                        })
                                      }
                                    >
                                      {opt.label}
                                    </Button>
                                  </Stack.Item>
                                ))}
                              </Stack>
                            </Stack.Item>
                          </Stack>
                        </Stack.Item>
                      ))}
                    </Stack>
                  )}
                </Section>
              </Stack.Item>

              <Stack.Item grow basis={0} minWidth={0} minHeight={0}>
                <Section
                  title="Build Menu"
                  fill
                  scrollable
                  buttons={
                    <Input
                      placeholder="Filter designs..."
                      value={search}
                      width="160px"
                      onInput={(_, val) => setSearch(val)}
                      onChange={(_, val) => setSearch(val)}
                    />
                  }
                >
                  {!has_files ? (
                    <NoticeBox info>
                      No research database linked. Press Sync near an R&amp;D
                      console.
                    </NoticeBox>
                  ) : filteredDesigns.length === 0 ? (
                    <Box color="label" italic>
                      {buildable.length === 0
                        ? 'No known designs available.'
                        : 'No matching designs.'}
                    </Box>
                  ) : (
                    <Stack vertical g={0.5}>
                      {filteredDesigns.map((design) => (
                        <Stack.Item key={design.id}>
                          <Box
                            p={0.75}
                            backgroundColor={
                              design.can_build
                                ? 'rgba(255, 255, 255, 0.04)'
                                : 'rgba(180, 40, 40, 0.14)'
                            }
                          >
                            <Stack align="center" g={0.75}>
                              <Stack.Item grow minWidth={0}>
                                <Box
                                  bold
                                  color={design.can_build ? 'white' : 'bad'}
                                  style={{
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {design.name}
                                </Box>
                                <Box color="label" fontSize="11px">
                                  {design.costs
                                    .map((c) => `${c.name}: ${c.amount}`)
                                    .join(', ')}
                                  {design.time ? ` · ${design.time}` : ''}
                                </Box>
                              </Stack.Item>
                              <Stack.Item>
                                <Button
                                  icon="plus"
                                  onClick={() =>
                                    act('build', { id: design.id })
                                  }
                                >
                                  Queue
                                </Button>
                              </Stack.Item>
                            </Stack>
                          </Box>
                        </Stack.Item>
                      ))}
                    </Stack>
                  )}
                </Section>
              </Stack.Item>

              <Stack.Item width="235px" minHeight={0}>
                <Section
                  title={`Queue (${queue.length + (current ? 1 : 0)})`}
                  fill
                  scrollable
                  buttons={
                    current ? (
                      <Button
                        icon="times"
                        color="bad"
                        onClick={() => act('remove', { index: 1 })}
                      >
                        Cancel
                      </Button>
                    ) : null
                  }
                >
                  <Stack vertical g={0.75}>
                    <Stack.Item>
                      {current ? (
                        <Box
                          p={0.75}
                          backgroundColor="rgba(255, 255, 255, 0.05)"
                        >
                          <Box bold mb={0.5}>
                            {current}
                          </Box>
                          <ProgressBar
                            value={builtperc}
                            minValue={0}
                            maxValue={100}
                            color={busy ? 'good' : 'average'}
                          >
                            {builtperc}%
                          </ProgressBar>
                        </Box>
                      ) : (
                        <Box color="label" italic textAlign="center" p={1}>
                          Nothing is being produced.
                        </Box>
                      )}
                    </Stack.Item>

                    {queue.length > 0 && (
                      <Stack.Item>
                        <Stack vertical g={0.4}>
                          {queue.map((item) => (
                            <Stack.Item key={`${item.index}-${item.name}`}>
                              <Stack align="center" g={0.4}>
                                <Stack.Item grow minWidth={0}>
                                  <Box
                                    fontSize="11px"
                                    style={{
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      whiteSpace: 'nowrap',
                                    }}
                                  >
                                    {item.index}: {item.name}
                                  </Box>
                                </Stack.Item>
                                <Stack.Item>
                                  <Button
                                    icon="times"
                                    color="bad"
                                    onClick={() =>
                                      act('remove', { index: item.index })
                                    }
                                  />
                                </Stack.Item>
                              </Stack>
                            </Stack.Item>
                          ))}
                        </Stack>
                      </Stack.Item>
                    )}
                  </Stack>
                </Section>
              </Stack.Item>
            </Stack>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
