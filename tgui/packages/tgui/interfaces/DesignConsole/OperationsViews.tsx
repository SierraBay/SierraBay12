import { useState } from 'react';
import {
  Box,
  Button,
  Icon,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import { classes } from 'tgui-core/react';

import { resolveAsset } from '../../assets';
import { useBackend } from '../../backend';
import { sanitizeText } from '../../sanitize';
import type { NtosDesignConsoleData } from '../NtosDesignConsole';
import {
  ConsoleSearchBar,
  formatCost,
  getMaterialColor,
  QueueList,
} from './primitives';
import { TechnologyTree } from './TechTree';

const SCREEN_LABELS: Record<string, string> = {
  robotics_fabricator: 'Robofabricator',
  mech_fabricator: 'Mech fabricator',
  circuit_imprinter: 'Circuit imprinter',
  protolathe: 'Protolathe',
};

export const FabricatorView = () => {
  const { act, data } = useBackend<NtosDesignConsoleData>();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const materials = data.materials_data;
  const title = SCREEN_LABELS[data.screen ?? ''] ?? 'Fabricator';

  if (!materials) {
    return (
      <Section title={title}>
        <NoticeBox danger>Fabricator unavailable.</NoticeBox>
        <Button
          icon="arrow-left"
          onClick={() => act('go_screen', { value: 'main' })}
        >
          Return to Lab
        </Button>
      </Section>
    );
  }

  const capacity = materials.mat_capacity || 0;
  const storedMaterials = materials.materials ?? [];
  const totalStored = storedMaterials.reduce(
    (sum, item) => sum + Math.max(0, item.amount),
    0,
  );
  const selectedHdd =
    data.selected_category && data.hdd_capacities?.[data.selected_category];
  const hasFilters =
    !!data.all_categories?.length ||
    !!data.manufacturers?.length ||
    !!(selectedHdd && selectedHdd.max > 0);
  const designCount = data.possible_designs?.length ?? 0;

  return (
    <Stack vertical fill g={0.75}>
      <Stack.Item>
        <Section
          title={title}
          buttons={
            <Stack align="center" g={1.25} fontSize="12px">
              <Stack.Item>
                <Box as="span" color="label">
                  Speed:{' '}
                </Box>
                <Box
                  as="span"
                  color={materials.speed > 1 ? 'good' : undefined}
                  bold
                >
                  ×{materials.speed}
                </Box>
              </Stack.Item>
              <Stack.Item>
                <Box as="span" color="label">
                  Mat. cost:{' '}
                </Box>
                <Box
                  as="span"
                  color={materials.mat_efficiency < 1 ? 'good' : undefined}
                  bold
                >
                  {materials.mat_efficiency_percent}%
                </Box>
              </Stack.Item>
              <Stack.Item>
                <Box as="span" color="label">
                  Cap:{' '}
                </Box>
                <Box as="span" bold>
                  {capacity}
                </Box>
              </Stack.Item>
            </Stack>
          }
        >
          <Stack vertical g={0.6}>
            <Stack.Item>
              <ConsoleSearchBar />
            </Stack.Item>
            {hasFilters && (
              <Stack.Item>
                <Stack align="center" justify="space-between" g={0.75} wrap>
                  <Stack.Item grow minWidth={0}>
                    <Stack align="center" g={0.4} wrap>
                      {data.all_categories?.map((category) => (
                        <Stack.Item key={category}>
                          <Button
                            selected={category === data.selected_category}
                            onClick={() =>
                              act('select_category', { value: category })
                            }
                          >
                            {sanitizeText(category)}
                          </Button>
                        </Stack.Item>
                      ))}
                      {!!data.manufacturers?.length && (
                        <>
                          <Stack.Item>
                            <Box color="label" ml={data.all_categories?.length ? 0.75 : 0}>
                              Mfr:
                            </Box>
                          </Stack.Item>
                          {data.manufacturers.map(({ id, company }) => (
                            <Stack.Item key={id}>
                              <Button
                                selected={id === data.manufacturer}
                                onClick={() =>
                                  act('manufacturer', { value: id })
                                }
                              >
                                {sanitizeText(company)}
                              </Button>
                            </Stack.Item>
                          ))}
                        </>
                      )}
                    </Stack>
                  </Stack.Item>
                  {selectedHdd && selectedHdd.max > 0 && (
                    <Stack.Item basis="190px">
                      <ProgressBar
                        value={selectedHdd.used}
                        minValue={0}
                        maxValue={selectedHdd.max}
                        color={
                          selectedHdd.used / selectedHdd.max >= 0.9
                            ? 'bad'
                            : 'good'
                        }
                      >
                        HDD {selectedHdd.used}/{selectedHdd.max} GQ
                      </ProgressBar>
                    </Stack.Item>
                  )}
                </Stack>
              </Stack.Item>
            )}
          </Stack>
        </Section>
      </Stack.Item>

      <Stack.Item grow basis={0} minHeight={0}>
        <Stack fill g={0.75}>
          <Stack.Item grow basis={0} minWidth={0} minHeight={0}>
            <Section fill scrollable title={`Blueprints (${designCount})`}>
              {!designCount ? (
                <Box color="label" italic>
                  No matching designs.
                </Box>
              ) : (
                <div>
                  {data.possible_designs!.map((design) => {
                    const cannotAfford =
                      !design.banned && design.can_create < 1;
                    const isExpanded = expandedId === design.id;
                    const hasCosts =
                      !!design.data.materials?.length ||
                      !!design.data.chemicals?.length;

                    return (
                      <div
                        key={design.id}
                        className={classes([
                          'DesignConsole__designRow',
                          'candystripe',
                          cannotAfford && 'is-short',
                        ])}
                      >
                        <Stack align="center" g={0.75}>
                          {Boolean(design.data.icon) && (
                            <Stack.Item>
                              <div className="DesignConsole__designIcon">
                                <img
                                  src={resolveAsset(design.data.icon!)}
                                  width={22}
                                  height={22}
                                  alt=""
                                />
                              </div>
                            </Stack.Item>
                          )}
                          <Stack.Item grow minWidth={0}>
                            <Stack align="center" g={0.5} wrap>
                              <Stack.Item minWidth={0}>
                                <Box
                                  bold={!cannotAfford}
                                  color={
                                    design.banned
                                      ? 'bad'
                                      : cannotAfford
                                        ? 'label'
                                        : undefined
                                  }
                                  style={{ overflowWrap: 'anywhere' }}
                                >
                                  {sanitizeText(design.data.name)}
                                </Box>
                              </Stack.Item>
                              {!!design.banned && (
                                <Stack.Item>
                                  <Box color="bad" fontSize="11px" bold>
                                    Restricted
                                  </Box>
                                </Stack.Item>
                              )}
                            </Stack>
                            {hasCosts && (
                              <Box fontSize="11px" mt={0.15} color="label">
                                {[
                                  ...(design.data.materials?.map(
                                    ({ id, name, req }) => ({
                                      key: `m-${id}`,
                                      missing:
                                        design.missing_materials.includes(id),
                                      text: `${formatCost(
                                        req,
                                        materials.mat_efficiency,
                                        design.data.adjust_materials,
                                      )} ${sanitizeText(name)}`,
                                    }),
                                  ) ?? []),
                                  ...(design.data.chemicals?.map(
                                    ({ id, name, req }) => ({
                                      key: `c-${id}`,
                                      missing:
                                        design.missing_chemicals.includes(id),
                                      text: `${req} ${sanitizeText(name)}`,
                                    }),
                                  ) ?? []),
                                ].map((cost, idx) => (
                                  <Box as="span" key={cost.key}>
                                    {idx > 0 && ' · '}
                                    <Box
                                      as="span"
                                      color={cost.missing ? 'bad' : 'label'}
                                      bold={cost.missing}
                                    >
                                      {cost.text}
                                    </Box>
                                  </Box>
                                ))}
                              </Box>
                            )}
                          </Stack.Item>

                          <Stack.Item>
                            <Stack g={0.35} align="center">
                              <Stack.Item>
                                <Button
                                  icon="plus"
                                  disabled={
                                    !!design.banned || design.can_create < 1
                                  }
                                  onClick={() =>
                                    act('build', {
                                      value: design.id,
                                      amount: 1,
                                    })
                                  }
                                >
                                  Build
                                </Button>
                              </Stack.Item>
                              {data.screen === 'protolathe' &&
                                !design.banned &&
                                [3, 5]
                                  .filter(
                                    (amount) => design.can_create >= amount,
                                  )
                                  .map((amount) => (
                                    <Stack.Item key={amount}>
                                      <Button
                                        onClick={() =>
                                          act('build', {
                                            value: design.id,
                                            amount,
                                          })
                                        }
                                      >
                                        ×{amount}
                                      </Button>
                                    </Stack.Item>
                                  ))}
                              {!!design.data.desc && (
                                <Stack.Item>
                                  <Button
                                    icon={
                                      isExpanded
                                        ? 'chevron-up'
                                        : 'chevron-down'
                                    }
                                    selected={isExpanded}
                                    tooltip={
                                      isExpanded
                                        ? 'Hide description'
                                        : 'Show description'
                                    }
                                    onClick={() =>
                                      setExpandedId(
                                        isExpanded ? null : design.id,
                                      )
                                    }
                                  />
                                </Stack.Item>
                              )}
                            </Stack>
                          </Stack.Item>
                        </Stack>

                        {isExpanded && !!design.data.desc && (
                          <Box
                            color="label"
                            fontSize="11px"
                            mt={0.4}
                            ml={design.data.icon ? '30px' : 0}
                          >
                            {sanitizeText(design.data.desc)}
                          </Box>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </Section>
          </Stack.Item>

          <Stack.Item width="295px" minHeight={0}>
            <div className="DesignConsole__scrollCol">
              <Stack vertical g={0.75}>
                <Stack.Item>
                  <Section
                    title={
                      data.queue?.length
                        ? `Production queue (${data.queue.length})`
                        : 'Production queue'
                    }
                    buttons={
                      <Box
                        color={data.device_current ? 'good' : 'label'}
                        bold={!!data.device_current}
                      >
                        {data.device_current ? 'Busy' : 'Idle'}
                      </Box>
                    }
                  >
                    <QueueList
                      items={data.queue}
                      current={data.device_current ?? ''}
                      error={data.device_error}
                      onClear={() => act('clear_queue')}
                    />
                  </Section>
                </Stack.Item>

                <Stack.Item>
                  <Section title="Material hopper">
                    {capacity > 0 && (
                      <Box mb={0.75}>
                        <div
                          className="DesignConsole__hopperBar"
                          role="img"
                          aria-label={`Hopper ${totalStored} of ${capacity}`}
                        >
                          {storedMaterials.map((mat, index) => {
                            const share = Math.max(
                              0,
                              Math.min(100, (mat.amount / capacity) * 100),
                            );
                            return (
                              <div
                                key={mat.id}
                                className="DesignConsole__hopperSeg"
                                title={`${mat.name}: ${mat.amount}`}
                                style={{
                                  width: `${share}%`,
                                  backgroundColor: getMaterialColor(
                                    mat.id,
                                    index,
                                  ),
                                }}
                              />
                            );
                          })}
                        </div>
                        <Stack justify="space-between" mt={0.3} fontSize="11px">
                          <Stack.Item>
                            <Box color="label">Used: {totalStored}</Box>
                          </Stack.Item>
                          <Stack.Item>
                            <Box color="label">
                              Free: {Math.max(0, capacity - totalStored)}
                            </Box>
                          </Stack.Item>
                        </Stack>
                      </Box>
                    )}

                    {!storedMaterials.length ? (
                      <Box color="label" italic>
                        No materials loaded. Insert sheets into the machine to
                        build.
                      </Box>
                    ) : (
                      <Table>
                        {storedMaterials.map(
                          ({ id, name, amount, ejectable }, index) => (
                            <Table.Row key={id} className="candystripe">
                              <Table.Cell>
                                <Stack align="center" g={0.5}>
                                  <Stack.Item>
                                    <span
                                      className="DesignConsole__swatch"
                                      style={{
                                        backgroundColor: getMaterialColor(
                                          id,
                                          index,
                                        ),
                                      }}
                                    />
                                  </Stack.Item>
                                  <Stack.Item
                                    style={{ overflowWrap: 'anywhere' }}
                                  >
                                    {sanitizeText(name)}
                                  </Stack.Item>
                                </Stack>
                              </Table.Cell>
                              <Table.Cell collapsing textAlign="right" pr={0.75}>
                                {amount}
                              </Table.Cell>
                              <Table.Cell collapsing textAlign="right">
                                {!!ejectable && (
                                  <Stack g={0.2} justify="end">
                                    {[1, 5, 1000].map((count) => (
                                      <Stack.Item key={count}>
                                        <Button
                                          disabled={count === 5 && amount < 5}
                                          tooltip={
                                            count === 1000
                                              ? `Eject all ${name}`
                                              : `Eject ${count} ${name}`
                                          }
                                          onClick={() =>
                                            act('eject_sheet', {
                                              value: id,
                                              amount: count,
                                            })
                                          }
                                        >
                                          {count === 1000 ? 'All' : count}
                                        </Button>
                                      </Stack.Item>
                                    ))}
                                  </Stack>
                                )}
                              </Table.Cell>
                            </Table.Row>
                          ),
                        )}
                      </Table>
                    )}

                    {!!materials.reagents?.length && (
                      <Box mt={0.75}>
                        <Box color="label" fontSize="11px" mb={0.25}>
                          Reagents
                        </Box>
                        <Table>
                          {materials.reagents.map(({ name, amount }) => (
                            <Table.Row key={name} className="candystripe">
                              <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                                {sanitizeText(name)}
                              </Table.Cell>
                              <Table.Cell collapsing textAlign="right">
                                {amount} u
                              </Table.Cell>
                            </Table.Row>
                          ))}
                        </Table>
                      </Box>
                    )}
                  </Section>
                </Stack.Item>
              </Stack>
            </div>
          </Stack.Item>
        </Stack>
      </Stack.Item>
    </Stack>
  );
};

const PortableFabCard = ({
  target,
  designs,
  queue,
}: {
  target: 'robotics' | 'mech';
  designs?: { id: string; name: string }[];
  queue?: string[];
}) => {
  const { act } = useBackend<NtosDesignConsoleData>();
  const title = target === 'mech' ? 'Mech fabricator' : 'Robofabricator';
  return (
    <Section
      title={queue?.length ? `${title} (${queue.length} queued)` : title}
    >
      <Stack vertical g={0.75}>
        <Stack.Item>
          {designs?.length ? (
            <Stack g={0.4} wrap>
              {designs.map((design) => (
                <Stack.Item key={design.id}>
                  <Button
                    icon="plus"
                    onClick={() =>
                      act('build_to_fab', {
                        value: design.id,
                        fab_target: target,
                        amount: 1,
                      })
                    }
                  >
                    {sanitizeText(design.name)}
                  </Button>
                </Stack.Item>
              ))}
            </Stack>
          ) : (
            <Box color="label" italic>
              No designs available.
            </Box>
          )}
        </Stack.Item>
        <Stack.Item>
          <QueueList
            items={queue}
            onClear={() => act('clear_fab_queue', { fab_target: target })}
          />
        </Stack.Item>
      </Stack>
    </Section>
  );
};

export const CatalogView = () => {
  const { act, data } = useBackend<NtosDesignConsoleData>();
  const categories = (
    data.lite ? data.categories : data.disk_design_categories
  ) as string[] | undefined;
  const currentCategory = data.lite
    ? data.selected_category
    : data.selected_disk_category;
  const serverDesigns = data.lite ? data.terminal_designs : data.known_designs;
  const selectCategory = (value: string) =>
    act(data.lite ? 'set_category' : 'select_disk_category', { value });
  const diskLocked = !data.has_disk || !!data.disk_read_only;

  return (
    <Stack vertical fill g={0.75}>
      <Stack.Item>
        <Section>
          <Stack vertical g={0.6}>
            <Stack.Item>
              <ConsoleSearchBar />
            </Stack.Item>
            <Stack.Item>
              <Stack g={0.4} wrap>
                <Stack.Item>
                  <Button
                    selected={!currentCategory}
                    onClick={() =>
                      selectCategory(data.lite ? 'all' : '__all__')
                    }
                  >
                    All
                  </Button>
                </Stack.Item>
                {categories?.map((category) => (
                  <Stack.Item key={category}>
                    <Button
                      selected={category === currentCategory}
                      onClick={() => selectCategory(category)}
                    >
                      {sanitizeText(category)}
                    </Button>
                  </Stack.Item>
                ))}
              </Stack>
            </Stack.Item>
          </Stack>
        </Section>
      </Stack.Item>

      <Stack.Item grow basis={0} minHeight={0}>
        <Stack fill g={0.75}>
          <Stack.Item grow basis={0} minWidth={0} minHeight={0}>
            <Section
              fill
              scrollable
              title={`Server designs (${serverDesigns?.length ?? 0})`}
            >
              {diskLocked && (
                <Box color="label" mb={0.75} fontSize="11px">
                  <Icon name="circle-info" mr={0.5} />
                  {!data.has_disk
                    ? 'Insert a disk to save designs.'
                    : 'Disk is read-only — saving disabled.'}
                </Box>
              )}
              {!serverDesigns?.length ? (
                <Box color="label" italic>
                  No matching server designs.
                </Box>
              ) : (
                <Table>
                  {serverDesigns.map((design) => (
                    <Table.Row key={design.id} className="candystripe">
                      <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                        <span>{sanitizeText(design.name)}</span>
                        {!!design.banned && (
                          <Box as="span" ml={0.75} color="bad" fontSize="11px">
                            Restricted
                          </Box>
                        )}
                        {!!design.on_disk && (
                          <Box as="span" ml={0.75} color="good" fontSize="11px">
                            On disk
                          </Box>
                        )}
                      </Table.Cell>
                      <Table.Cell collapsing textAlign="right">
                        <Button
                          icon="save"
                          disabled={
                            diskLocked || !!design.on_disk || !!design.banned
                          }
                          onClick={() =>
                            act(
                              data.lite ? 'save_to_disk' : 'upload_disk_design',
                              { value: design.id },
                            )
                          }
                        >
                          Save to disk
                        </Button>
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table>
              )}
            </Section>
          </Stack.Item>

          <Stack.Item grow basis={0} minWidth={0} minHeight={0}>
            <Section
              fill
              scrollable
              title={
                data.has_disk
                  ? `Disk designs (${data.disk_designs?.length ?? 0})`
                  : 'Disk designs'
              }
              buttons={
                !data.has_disk ? <Box color="label">No disk</Box> : undefined
              }
            >
              {!data.disk_designs?.length ? (
                <Box color="label" italic>
                  No disk designs available.
                </Box>
              ) : (
                <Table>
                  {data.disk_designs.map((design) => (
                    <Table.Row key={design.id} className="candystripe">
                      <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                        <span>{sanitizeText(design.name)}</span>
                        {!!design.banned && (
                          <Box as="span" ml={0.75} color="bad" fontSize="11px">
                            Restricted
                          </Box>
                        )}
                      </Table.Cell>
                      <Table.Cell collapsing textAlign="right">
                        <Stack g={0.35} justify="end">
                          <Stack.Item>
                            <Button
                              icon="upload"
                              disabled={!data.has_server || !!design.banned}
                              onClick={() =>
                                act(
                                  data.lite
                                    ? 'load_from_disk'
                                    : 'download_disk_design',
                                  { value: design.id },
                                )
                              }
                            >
                              Send to server
                            </Button>
                          </Stack.Item>
                          {!data.lite && (
                            <Stack.Item>
                              <Button.Confirm
                                icon="trash"
                                color="bad"
                                confirmContent="Delete?"
                                disabled={!!data.disk_read_only}
                                onClick={() =>
                                  act('delete_disk_file', { value: design.id })
                                }
                              >
                                Delete
                              </Button.Confirm>
                            </Stack.Item>
                          )}
                        </Stack>
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table>
              )}
            </Section>
          </Stack.Item>
        </Stack>
      </Stack.Item>

      {!!data.lite && (!!data.has_robotics_fab || !!data.has_mech_fab) && (
        <Stack.Item>
          <Stack g={0.75}>
            {!!data.has_robotics_fab && (
              <Stack.Item grow basis={0} minWidth={0}>
                <PortableFabCard
                  target="robotics"
                  designs={data.robotics_designs}
                  queue={data.robotics_queue}
                />
              </Stack.Item>
            )}
            {!!data.has_mech_fab && (
              <Stack.Item grow basis={0} minWidth={0}>
                <PortableFabCard
                  target="mech"
                  designs={data.mech_designs}
                  queue={data.mech_queue}
                />
              </Stack.Item>
            )}
          </Stack>
        </Stack.Item>
      )}
    </Stack>
  );
};

export const TechnologyView = () => {
  const { act, data } = useBackend<NtosDesignConsoleData>();
  const category = data.lite
    ? data.selected_category_id
    : data.selected_category;
  const categories = data.lite
    ? data.corp_categories
    : (data.categories as { id: string; name: string }[] | undefined);
  const node = data.selected_node;
  const hasAccount = !!(data.has_account ?? data.has_science_account);
  const canPurchase = !!(data.can_purchase_designs ?? data.can_switch_account);
  const currency = sanitizeText(data.currency_short);

  const buyDisabledReason = !node
    ? undefined
    : node.isresearched
      ? undefined
      : !node.can_buy
        ? 'Requirements or funds not met'
        : !data.has_server
          ? 'Connect to an R&D server'
          : !hasAccount
            ? 'Link a billing account'
            : undefined;

  const nodeStatus = node
    ? node.isresearched
      ? { color: 'good', label: 'Unlocked' }
      : !node.can_buy
        ? { color: 'bad', label: 'Locked' }
        : !data.has_server
          ? { color: 'average', label: 'No server' }
          : !hasAccount
            ? { color: 'average', label: 'No account' }
            : { color: 'good', label: 'Available' }
    : null;

  const showReputation =
    node?.required_reputation !== undefined && node.required_reputation > 0;

  return (
    <Stack vertical fill g={0.75}>
      {(!!categories?.length || !!data.corp_trees?.length) && (
        <Stack.Item>
          <Section>
            <Stack vertical g={0.5}>
              {!!categories?.length && (
                <Stack.Item>
                  <Stack align="center" g={0.4} wrap>
                    <Stack.Item width="58px">
                      <Box color="label">Domain</Box>
                    </Stack.Item>
                    {categories.map((entry) => (
                      <Stack.Item key={entry.id}>
                        <Button
                          selected={entry.id === category}
                          onClick={() =>
                            act('select_tech_category', { value: entry.id })
                          }
                        >
                          {sanitizeText(entry.name)}
                        </Button>
                      </Stack.Item>
                    ))}
                  </Stack>
                </Stack.Item>
              )}
              {!!data.corp_trees?.length && (
                <Stack.Item>
                  <Stack align="center" g={0.4} wrap>
                    <Stack.Item width="58px">
                      <Box color="label">Corp</Box>
                    </Stack.Item>
                    {data.corp_trees.map((entry) => (
                      <Stack.Item key={entry.id}>
                        <Button
                          selected={entry.id === data.selected_corp}
                          onClick={() => act('select_corp', { value: entry.id })}
                        >
                          {sanitizeText(entry.name)}
                        </Button>
                      </Stack.Item>
                    ))}
                  </Stack>
                </Stack.Item>
              )}
            </Stack>
          </Section>
        </Stack.Item>
      )}

      <Stack.Item grow basis={0} minHeight={0}>
        <div className="DesignConsole__scrollCol">
          <Stack vertical g={0.75}>
            <Stack.Item>
              <Section
                title="Unlocks"
                buttons={
                  <Stack g={1} align="center" fontSize="11px">
                    <Stack.Item>
                      <span className="DesignConsole__legendItem">
                        <span className="DesignConsole__swatch is-good" />
                        Unlocked
                      </span>
                    </Stack.Item>
                    <Stack.Item>
                      <span className="DesignConsole__legendItem">
                        <span className="DesignConsole__swatch is-blue" />
                        Available
                      </span>
                    </Stack.Item>
                    <Stack.Item>
                      <span className="DesignConsole__legendItem">
                        <span className="DesignConsole__swatch is-bad" />
                        Locked
                      </span>
                    </Stack.Item>
                  </Stack>
                }
              >
                <TechnologyTree />
              </Section>
            </Stack.Item>

            {node && nodeStatus && (
              <Stack.Item>
                <Section
                  title={sanitizeText(node.name)}
                  buttons={
                    <Box color={nodeStatus.color} bold>
                      {nodeStatus.label}
                    </Box>
                  }
                >
                  <Stack g={1.5} align="start">
                    <Stack.Item grow basis={0} minWidth={0}>
                      <Stack vertical g={0.6}>
                        <Stack.Item>
                          <Box>{sanitizeText(node.desc)}</Box>
                        </Stack.Item>
                        {node.unlocks.length > 0 && (
                          <Stack.Item>
                            <Box color="label" fontSize="11px" mb={0.2}>
                              Unlocks designs:
                            </Box>
                            <Box>
                              {node.unlocks
                                .map(({ text }) => sanitizeText(text))
                                .join(' · ')}
                            </Box>
                          </Stack.Item>
                        )}
                      </Stack>
                    </Stack.Item>

                    <Stack.Item width="280px" minWidth={0}>
                      <Stack vertical g={0.6}>
                        {!!node.requirements.length && (
                          <Stack.Item>
                            <Box color="label" fontSize="11px" mb={0.2}>
                              Prerequisites
                            </Box>
                            <Stack vertical g={0.2}>
                              {node.requirements.map(
                                ({ text, isgood }, index) => (
                                  <Stack.Item key={index}>
                                    <Box color={isgood ? 'good' : 'bad'}>
                                      <Icon
                                        name={isgood ? 'check' : 'xmark'}
                                        mr={0.5}
                                      />
                                      {sanitizeText(text)}
                                    </Box>
                                  </Stack.Item>
                                ),
                              )}
                            </Stack>
                          </Stack.Item>
                        )}

                        {showReputation && (
                          <Stack.Item>
                            <Box color="label" fontSize="11px" mb={0.25}>
                              {sanitizeText(node.corp_id ?? '')} reputation
                            </Box>
                            <ProgressBar
                              value={node.current_reputation ?? 0}
                              minValue={0}
                              maxValue={node.required_reputation!}
                              color={node.reputation_met ? 'good' : 'bad'}
                            >
                              {node.current_reputation ?? 0}/
                              {node.required_reputation}
                            </ProgressBar>
                          </Stack.Item>
                        )}

                        {canPurchase && (
                          <Stack.Item>
                            <Button
                              fluid
                              icon="cart-shopping"
                              color={
                                node.isresearched ||
                                (node.can_buy && data.has_server && hasAccount)
                                  ? 'good'
                                  : undefined
                              }
                              disabled={
                                !node.can_buy ||
                                !!node.isresearched ||
                                !data.has_server ||
                                !hasAccount
                              }
                              onClick={() =>
                                act('buy_corp_node', {
                                  value: data.selected_node_id,
                                })
                              }
                            >
                              {node.isresearched
                                ? 'Unlocked'
                                : `Purchase · ${node.price} ${currency}`}
                            </Button>
                            {buyDisabledReason && (
                              <Box color="label" mt={0.3} fontSize="11px">
                                {buyDisabledReason}
                              </Box>
                            )}
                          </Stack.Item>
                        )}
                      </Stack>
                    </Stack.Item>
                  </Stack>
                </Section>
              </Stack.Item>
            )}
          </Stack>
        </div>
      </Stack.Item>
    </Stack>
  );
};

export const CorporationsView = () => {
  const { act, data } = useBackend<NtosDesignConsoleData>();
  const corps = data.corporations ?? [];
  const selected = data.selected_corp_dialogue;

  return (
    <Stack fill g={0.75}>
      <Stack.Item width="280px" minHeight={0}>
        <Section
          fill
          scrollable
          title={corps.length ? `Corporations (${corps.length})` : 'Corporations'}
        >
          {!corps.length ? (
            <Box color="label" italic>
              No corporation records available.
            </Box>
          ) : (
            <Table>
              {corps.map((entry) => {
                const isSelected = entry.id === data.selected_dialogue_corp_id;
                return (
                  <Table.Row
                    key={entry.id}
                    className={classes([
                      'DesignConsole__corpRow',
                      'candystripe',
                      isSelected && 'is-selected',
                    ])}
                    onClick={() =>
                      act('select_corp_dialogue', { value: entry.id })
                    }
                  >
                    <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                      <Box bold={isSelected}>{sanitizeText(entry.name)}</Box>
                    </Table.Cell>
                    <Table.Cell collapsing textAlign="right" color="label">
                      {entry.reputation}/50
                    </Table.Cell>
                  </Table.Row>
                );
              })}
            </Table>
          )}
        </Section>
      </Stack.Item>

      <Stack.Item grow basis={0} minWidth={0} minHeight={0}>
        <Section
          fill
          scrollable
          title={selected ? sanitizeText(selected.name) : 'Dossier'}
          buttons={
            selected ? (
              <Box color={selected.reputation >= 35 ? 'good' : 'label'} bold>
                Reputation {selected.reputation}/50
              </Box>
            ) : undefined
          }
        >
          {!selected ? (
            <Box color="label" italic>
              Select a corporation to inspect reputation and briefing.
            </Box>
          ) : (
            <Stack vertical g={0.75}>
              <Stack.Item>
                <ProgressBar
                  value={selected.reputation}
                  minValue={0}
                  maxValue={50}
                  color={
                    selected.reputation >= 35
                      ? 'good'
                      : selected.reputation >= 15
                        ? 'average'
                        : undefined
                  }
                >
                  Reputation {selected.reputation}/50
                </ProgressBar>
              </Stack.Item>
              <Stack.Item>
                <Box preserveWhitespace lineHeight={1.45}>
                  {sanitizeText(selected.info.replace(/<br\s*\/?\s*>/gi, '\n'))}
                </Box>
              </Stack.Item>
            </Stack>
          )}
        </Section>
      </Stack.Item>
    </Stack>
  );
};
