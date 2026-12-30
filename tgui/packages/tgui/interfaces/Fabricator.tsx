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
import { capitalize } from 'tgui-core/string';

import { resolveAsset } from '../assets';
import { useBackend } from '../backend';
import { Window } from '../layouts';

type DiskInfo = {
  name: string;
  read_only: BooleanLike;
  license?: number;
};

type MaterialEntry = {
  name: string;
  id: string;
  amount: number;
  ejectable: BooleanLike;
};

type ReagentEntry = {
  name: string;
  amount: number;
};

type DesignCost = {
  id?: string;
  name: string;
  req: number;
};

type FabricatorDesign = {
  name: string;
  filename: string;
  icon?: string;
  point_cost?: number;
  time: number;
  materials?: DesignCost[];
  chemicals?: DesignCost[];
  adjust_materials?: BooleanLike;
  minimum_quality?: number;
  can_build?: BooleanLike;
};

type QueueItem = FabricatorDesign & {
  ind: number;
  error: number;
};

type FabricatorData = {
  have_disk: BooleanLike;
  have_disk2: BooleanLike;
  have_reagents: BooleanLike;
  have_materials: BooleanLike;
  have_design_selector: BooleanLike;
  error?: string | null;
  paused: BooleanLike;
  unfolded?: string | null;
  speed: number;
  mat_efficiency: number;
  mat_efficiency_percent: number;
  mat_capacity: number;
  uses_stat?: BooleanLike;
  max_quality?: number;
  container: BooleanLike;
  reagents?: ReagentEntry[];
  materials?: MaterialEntry[];
  disk?: DiskInfo;
  disk2?: DiskInfo;
  use_license?: BooleanLike;
  categories?: string[];
  show_category?: string;
  designs?: FabricatorDesign[];
  can_build_map?: Record<string, BooleanLike>;
  current?: FabricatorDesign;
  progress?: number;
  queue?: QueueItem[];
  queue_max?: number;
};

const formatCost = (req: number, efficiency: number, adjust?: BooleanLike) =>
  adjust ? Math.round(req * efficiency * 100) / 100 : Math.round(req * 100) / 100;

const DiskSlotItem = ({
  label,
  action,
  disk,
}: {
  label: string;
  action: 'disk' | 'disk2';
  disk?: DiskInfo;
}) => {
  const { act } = useBackend<FabricatorData>();
  return (
    <Stack.Item grow basis={0} minWidth="220px">
      <Stack align="center" g={0.75}>
        <Stack.Item>
          <Box color="label">{label}:</Box>
        </Stack.Item>
        <Stack.Item grow>
          <Box color={disk ? 'white' : 'label'} bold={Boolean(disk)}>
            {disk ? disk.name || 'data disk' : 'Empty'}
          </Box>
        </Stack.Item>
        <Stack.Item>
          <Button
            icon={disk ? 'eject' : 'compact-disc'}
            onClick={() => act(action)}
          >
            {disk ? 'Eject' : 'Insert'}
          </Button>
        </Stack.Item>
      </Stack>
    </Stack.Item>
  );
};

const ResourcesPane = () => {
  const { act, data } = useBackend<FabricatorData>();
  const {
    have_materials,
    have_reagents,
    mat_capacity = 30000,
    materials = [],
    container,
    reagents = [],
  } = data;

  if (!have_materials && !have_reagents) {
    return null;
  }

  return (
    <Stack.Item width="225px" minHeight={0}>
      <Stack vertical fill g={1}>
        {Boolean(have_materials) && (
          <Stack.Item grow basis={0} minHeight={0}>
            <Section
              title="Materials"
              fill
              scrollable
              buttons={
                <Button icon="recycle" onClick={() => act('insert')}>
                  Insert
                </Button>
              }
            >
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
                          <Stack align="center" g={0.5}>
                            <Stack.Item grow>
                              <Box fontSize="11px">{capitalize(mat.name)}</Box>
                            </Stack.Item>
                            <Stack.Item>
                              <Button
                                icon="eject"
                                disabled={!mat.ejectable}
                                onClick={() =>
                                  act('eject_material', { material: mat.id })
                                }
                              />
                            </Stack.Item>
                          </Stack>
                        </Stack.Item>
                        <Stack.Item>
                          <ProgressBar
                            value={mat.amount}
                            minValue={0}
                            maxValue={Math.max(1, mat_capacity)}
                            color="good"
                          >
                            {Math.round(mat.amount * 100) / 100} /{' '}
                            {mat_capacity}
                          </ProgressBar>
                        </Stack.Item>
                      </Stack>
                    </Stack.Item>
                  ))}
                </Stack>
              )}
            </Section>
          </Stack.Item>
        )}

        {Boolean(have_reagents) && (
          <Stack.Item
            grow={have_materials ? undefined : true}
            basis={have_materials ? undefined : 0}
            minHeight={0}
          >
            <Section
              title="Beaker"
              fill={!have_materials}
              scrollable={!have_materials}
              buttons={
                <Button icon="eject" onClick={() => act('container')}>
                  {container ? 'Eject' : 'Insert'}
                </Button>
              }
            >
              {!container ? (
                <Box color="label" italic>
                  No beaker inserted.
                </Box>
              ) : reagents.length === 0 ? (
                <Box color="label" italic>
                  Beaker is empty.
                </Box>
              ) : (
                <Stack vertical g={0.4}>
                  {reagents.map((r) => (
                    <Stack.Item key={r.name}>
                      <Stack justify="space-between">
                        <Stack.Item>{r.name}</Stack.Item>
                        <Stack.Item>
                          <Box color="good">
                            {Math.round(r.amount * 100) / 100} u
                          </Box>
                        </Stack.Item>
                      </Stack>
                    </Stack.Item>
                  ))}
                </Stack>
              )}
            </Section>
          </Stack.Item>
        )}
      </Stack>
    </Stack.Item>
  );
};

const DesignsPane = () => {
  const { act, data } = useBackend<FabricatorData>();
  const {
    have_disk,
    have_design_selector,
    unfolded,
    mat_efficiency = 1,
    disk,
    designs = [],
    can_build_map,
  } = data;

  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const filteredDesigns = query
    ? designs.filter((d) => d.name.toLowerCase().includes(query))
    : designs;

  return (
    <Stack.Item grow basis={0} minWidth={0} minHeight={0}>
      <Section
        title="Designs"
        fill
        scrollable
        buttons={
          <Input
            placeholder="Filter designs..."
            value={search}
            width="170px"
            onInput={(_, val) => setSearch(val)}
            onChange={(_, val) => setSearch(val)}
          />
        }
      >
        {filteredDesigns.length === 0 ? (
          <Box color="label" italic>
            {!disk && have_disk
              ? 'No disk inserted.'
              : !have_design_selector
                ? 'Controlled remotely.'
                : 'No matching designs.'}
          </Box>
        ) : (
          <Stack vertical g={0.5}>
            {filteredDesigns.map((design) => {
              const isUnfolded = unfolded === design.filename;
              const canBuild = can_build_map
                ? Boolean(can_build_map[design.filename])
                : Boolean(design.can_build);
              return (
                <Stack.Item key={design.filename}>
                  <Box
                    p={0.75}
                    backgroundColor={
                      canBuild
                        ? 'rgba(255, 255, 255, 0.04)'
                        : 'rgba(180, 40, 40, 0.14)'
                    }
                  >
                    <Stack align="center" g={0.75}>
                      {Boolean(design.icon) && (
                        <Stack.Item>
                          <img
                            src={resolveAsset(design.icon!)}
                            width={22}
                            height={22}
                            style={{ display: 'block' }}
                          />
                        </Stack.Item>
                      )}
                      <Stack.Item grow minWidth={0}>
                        <Box
                          color={canBuild ? 'white' : 'bad'}
                          style={{
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {design.name}
                        </Box>
                      </Stack.Item>
                      {Boolean(design.point_cost && design.point_cost > 0) && (
                        <Stack.Item>
                          <Box color="label" fontSize="11px">
                            {design.point_cost} LP
                          </Box>
                        </Stack.Item>
                      )}
                      <Stack.Item>
                        <Stack g={0.3}>
                          <Stack.Item>
                            <Button
                              icon="plus"
                              onClick={() =>
                                act('add_to_queue', {
                                  filename: design.filename,
                                })
                              }
                            />
                          </Stack.Item>
                          <Stack.Item>
                            <Button
                              icon="calculator"
                              onClick={() =>
                                act('add_to_queue', {
                                  filename: design.filename,
                                  several: 1,
                                })
                              }
                            />
                          </Stack.Item>
                          <Stack.Item>
                            <Button
                              icon={isUnfolded ? 'chevron-up' : 'chevron-down'}
                              selected={isUnfolded}
                              onClick={() =>
                                act('unfold', { filename: design.filename })
                              }
                            />
                          </Stack.Item>
                        </Stack>
                      </Stack.Item>
                    </Stack>

                    {isUnfolded && (
                      <Box mt={0.5} pt={0.5} color="label" fontSize="11px">
                        {Boolean(design.materials?.length) && (
                          <Box mb={0.25}>
                            <b>Materials:</b>{' '}
                            {design.materials!
                              .map(
                                (m) =>
                                  `${m.name}: ${formatCost(m.req, mat_efficiency, design.adjust_materials)}`,
                              )
                              .join(', ')}
                          </Box>
                        )}
                        {Boolean(design.chemicals?.length) && (
                          <Box mb={0.25}>
                            <b>Reagents:</b>{' '}
                            {design.chemicals!
                              .map(
                                (c) =>
                                  `${c.name}: ${Math.round(c.req * 100) / 100}`,
                              )
                              .join(', ')}
                          </Box>
                        )}
                        <Box>
                          <b>Time:</b> {design.time} ticks
                          {typeof design.minimum_quality === 'number' &&
                            design.minimum_quality > -2 && (
                              <>
                                {' · '}
                                <b>Min Quality:</b>{' '}
                                {design.minimum_quality < 0
                                  ? design.minimum_quality
                                  : `+${design.minimum_quality}`}
                              </>
                            )}
                        </Box>
                      </Box>
                    )}
                  </Box>
                </Stack.Item>
              );
            })}
          </Stack>
        )}
      </Section>
    </Stack.Item>
  );
};

const QueuePane = () => {
  const { act, data } = useBackend<FabricatorData>();
  const { error, paused, current, progress = 0, queue = [], queue_max = 0 } =
    data;

  return (
    <Stack.Item width="245px" minHeight={0}>
      <Section
        title={
          queue_max > 0 ? `Queue (${queue.length}/${queue_max})` : 'Fabrication'
        }
        fill
        scrollable
        buttons={
          <Stack g={0.3}>
            <Stack.Item>
              <Button
                icon={paused ? 'play' : 'pause'}
                color={paused ? 'average' : undefined}
                onClick={() => act('pause')}
              />
            </Stack.Item>
            {Boolean(current) && (
              <Stack.Item>
                <Button
                  icon="times"
                  color="bad"
                  onClick={() => act('abort_print')}
                />
              </Stack.Item>
            )}
          </Stack>
        }
      >
        <Stack vertical g={1}>
          <Stack.Item>
            {current ? (
              <Box p={0.75} backgroundColor="rgba(255, 255, 255, 0.05)">
                <Stack align="center" g={0.75} mb={0.5}>
                  {Boolean(current.icon) && (
                    <Stack.Item>
                      <img
                        src={resolveAsset(current.icon!)}
                        width={28}
                        height={28}
                        style={{ display: 'block' }}
                      />
                    </Stack.Item>
                  )}
                  <Stack.Item grow minWidth={0}>
                    <Box
                      bold
                      style={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {current.name}
                    </Box>
                  </Stack.Item>
                </Stack>
                {error ? (
                  <NoticeBox danger mb={0}>
                    {error}
                  </NoticeBox>
                ) : (
                  <ProgressBar
                    value={progress}
                    minValue={0}
                    maxValue={Math.max(1, current.time || 1)}
                    color="good"
                  >
                    {Math.round(
                      (progress / Math.max(1, current.time || 1)) * 100,
                    )}
                    %
                  </ProgressBar>
                )}
              </Box>
            ) : (
              <Box color="label" italic textAlign="center" p={1}>
                Idle
              </Box>
            )}
          </Stack.Item>

          {Boolean(queue_max) && (
            <Stack.Item>
              {queue.length === 0 ? (
                <Box color="label" italic textAlign="center">
                  Queue empty
                </Box>
              ) : (
                <Stack vertical g={0.4}>
                  {queue.map((item, idx) => (
                    <Stack.Item key={`${item.filename}-${item.ind}-${idx}`}>
                      <Stack align="center" g={0.4}>
                        {Boolean(item.icon) && (
                          <Stack.Item>
                            <img
                              src={resolveAsset(item.icon!)}
                              width={18}
                              height={18}
                              style={{ display: 'block' }}
                            />
                          </Stack.Item>
                        )}
                        <Stack.Item grow minWidth={0}>
                          <Box
                            fontSize="11px"
                            color={
                              item.error >= 2
                                ? 'bad'
                                : item.error === 1
                                  ? 'average'
                                  : 'white'
                            }
                            style={{
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {item.name}
                          </Box>
                        </Stack.Item>
                        <Stack.Item>
                          <Stack g={0.2}>
                            {item.ind > 1 && (
                              <Stack.Item>
                                <Button
                                  icon="chevron-up"
                                  onClick={() =>
                                    act('move_up_queue', { index: item.ind })
                                  }
                                />
                              </Stack.Item>
                            )}
                            {item.ind < queue.length && (
                              <Stack.Item>
                                <Button
                                  icon="chevron-down"
                                  onClick={() =>
                                    act('move_down_queue', { index: item.ind })
                                  }
                                />
                              </Stack.Item>
                            )}
                            <Stack.Item>
                              <Button
                                icon="times"
                                color="bad"
                                onClick={() =>
                                  act('remove_from_queue', { index: item.ind })
                                }
                              />
                            </Stack.Item>
                          </Stack>
                        </Stack.Item>
                      </Stack>
                    </Stack.Item>
                  ))}
                </Stack>
              )}
            </Stack.Item>
          )}
        </Stack>
      </Section>
    </Stack.Item>
  );
};

export const Fabricator = () => {
  const { act, data } = useBackend<FabricatorData>();
  const {
    have_disk,
    have_disk2,
    paused,
    speed = 1,
    mat_efficiency = 1,
    mat_efficiency_percent = 100,
    uses_stat,
    max_quality = 0,
    disk,
    disk2,
    categories = [],
    show_category,
    current,
  } = data;

  const statusLabel = paused ? 'Paused' : current ? 'Fabricating' : 'Idle';
  const statusColor = paused ? 'average' : current ? 'good' : 'label';

  return (
    <Window width={880} height={640}>
      <Window.Content>
        <Stack vertical fill g={1}>
          <Stack.Item>
            <Section
              title="Fabricator Status"
              buttons={
                <Stack align="center" g={1.5}>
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
                      Material Cost:{' '}
                      <Box
                        as="span"
                        color={mat_efficiency < 1 ? 'good' : 'white'}
                        bold
                      >
                        {mat_efficiency_percent}%
                      </Box>
                    </Box>
                  </Stack.Item>
                  {Boolean(uses_stat) && (
                    <Stack.Item>
                      <Box color="label">
                        Quality:{' '}
                        <Box
                          as="span"
                          color={max_quality >= 0 ? 'good' : 'average'}
                          bold
                        >
                          {max_quality < 0 ? max_quality : `+${max_quality}`}
                        </Box>
                      </Box>
                    </Stack.Item>
                  )}
                  <Stack.Item>
                    <Box color={statusColor} bold>
                      {statusLabel}
                    </Box>
                  </Stack.Item>
                </Stack>
              }
            >
              {(Boolean(have_disk) || Boolean(have_disk2)) && (
                <Stack wrap g={1}>
                  {Boolean(have_disk) && (
                    <DiskSlotItem label="Disk 1" action="disk" disk={disk} />
                  )}
                  {Boolean(have_disk2) && (
                    <DiskSlotItem label="Disk 2" action="disk2" disk={disk2} />
                  )}
                </Stack>
              )}
            </Section>
          </Stack.Item>

          {categories.length > 0 && (
            <Stack.Item>
              <Section>
                <Stack wrap g={0.5}>
                  {categories.map((cat, idx) => (
                    <Stack.Item key={cat}>
                      <Button
                        selected={cat === show_category}
                        onClick={() => act('category', { index: idx + 1 })}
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
              <ResourcesPane />
              <DesignsPane />
              <QueuePane />
            </Stack>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
