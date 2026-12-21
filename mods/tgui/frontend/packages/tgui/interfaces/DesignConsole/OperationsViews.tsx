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
  StatusPill,
} from './primitives';
import { CorporationMark, TechnologyTree } from './TechTree';

const SCREEN_LABELS: Record<string, string> = {
  robotics_fabricator: 'Robofabricator',
  mech_fabricator: 'Mech fabricator',
  circuit_imprinter: 'Circuit imprinter',
  protolathe: 'Protolathe',
};

export const FabricatorView = () => {
  const { act, data } = useBackend<NtosDesignConsoleData>();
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

  return (
    <Stack vertical fill g={0.75}>
      <Stack.Item>
        <Section title={title}>
          <Stack vertical g={0.65}>
            <Stack.Item>
              <ConsoleSearchBar />
            </Stack.Item>
            <Stack.Item>
              <Stack align="center" justify="space-between" g={0.75} wrap>
                <Stack.Item grow minWidth={0}>
                  <Stack g={0.4} wrap>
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
                  </Stack>
                </Stack.Item>
                {selectedHdd && selectedHdd.max > 0 && (
                  <Stack.Item basis="210px">
                    <div className="DesignConsole__inlineMeter">
                      <span className="DesignConsole__microLabel">
                        Server HDD
                      </span>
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
                        <span className="DesignConsole__num">
                          {selectedHdd.used}/{selectedHdd.max} GQ
                        </span>
                      </ProgressBar>
                    </div>
                  </Stack.Item>
                )}
              </Stack>
            </Stack.Item>
          </Stack>
        </Section>
      </Stack.Item>

      <Stack.Item grow minHeight={0}>
        <div className="DesignConsole__fabGrid">
          <Section
            fill
            scrollable
            title="Blueprints"
            buttons={
              <StatusPill
                tone="muted"
                label={`${data.possible_designs?.length ?? 0} designs`}
              />
            }
          >
            {!data.possible_designs?.length ? (
              <div className="DesignConsole__emptySlot">
                No matching designs.
              </div>
            ) : (
              <div className="DesignConsole__designList">
                {data.possible_designs.map((design) => {
                  const cannotAfford = !design.banned && design.can_create < 1;
                  return (
                    <div key={design.id} className="DesignConsole__designRow">
                      <Stack align="start" justify="space-between" g={0.75}>
                        {Boolean(design.data.icon) && (
                          <Stack.Item>
                            <div className="DesignConsole__designIcon">
                              <img
                                src={resolveAsset(design.data.icon!)}
                                width={24}
                                height={24}
                                alt=""
                              />
                            </div>
                          </Stack.Item>
                        )}
                        <Stack.Item grow minWidth={0}>
                          <Stack align="center" g={0.5} wrap>
                            <Stack.Item>
                              <Box bold style={{ overflowWrap: 'anywhere' }}>
                                {sanitizeText(design.data.name)}
                              </Box>
                            </Stack.Item>
                            {!!design.banned && (
                              <Stack.Item>
                                <StatusPill
                                  tone="bad"
                                  icon="ban"
                                  label="Restricted"
                                />
                              </Stack.Item>
                            )}
                            {cannotAfford && (
                              <Stack.Item>
                                <StatusPill
                                  tone="average"
                                  icon="triangle-exclamation"
                                  label="Low supply"
                                />
                              </Stack.Item>
                            )}
                          </Stack>
                          {!!design.data.desc && (
                            <Box color="label" mt={0.25} fontSize={0.9}>
                              {sanitizeText(design.data.desc)}
                            </Box>
                          )}
                        </Stack.Item>

                        <Stack.Item>
                          <Stack g={0.4}>
                            <Stack.Item>
                              <Button
                                icon="plus"
                                disabled={
                                  !!design.banned || design.can_create < 1
                                }
                                onClick={() =>
                                  act('build', { value: design.id, amount: 1 })
                                }
                              >
                                Build
                              </Button>
                            </Stack.Item>
                            {data.screen === 'protolathe' &&
                              !design.banned &&
                              [3, 5]
                                .filter((amount) => design.can_create >= amount)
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
                          </Stack>
                        </Stack.Item>
                      </Stack>

                      {(!!design.data.materials?.length ||
                        !!design.data.chemicals?.length) && (
                        <div className="DesignConsole__chipRow DesignConsole__chipRow--tight">
                          {design.data.materials?.map(({ id, name, req }) => {
                            const missing =
                              design.missing_materials.includes(id);
                            return (
                              <span
                                key={`m-${id}`}
                                className={classes([
                                  'DesignConsole__costChip',
                                  missing && 'is-missing',
                                ])}
                              >
                                {missing && (
                                  <Icon name="circle-exclamation" mr={0.4} />
                                )}
                                <span className="DesignConsole__num">
                                  {formatCost(
                                    req,
                                    materials.mat_efficiency,
                                    design.data.adjust_materials,
                                  )}
                                </span>{' '}
                                {sanitizeText(name)}
                              </span>
                            );
                          })}
                          {design.data.chemicals?.map(({ id, name, req }) => {
                            const missing =
                              design.missing_chemicals.includes(id);
                            return (
                              <span
                                key={`c-${id}`}
                                className={classes([
                                  'DesignConsole__costChip',
                                  missing && 'is-missing',
                                ])}
                              >
                                {missing && (
                                  <Icon name="circle-exclamation" mr={0.4} />
                                )}
                                <span className="DesignConsole__num">
                                  {req}
                                </span>{' '}
                                {sanitizeText(name)}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Section>

          <div className="DesignConsole__scrollCol">
            <Stack vertical g={0.75}>
              <Stack.Item>
                <Section
                  title="Production queue"
                  buttons={
                    <StatusPill
                      tone={data.device_current ? 'good' : 'muted'}
                      label={data.device_current ? 'Busy' : 'Idle'}
                    />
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
                <Section title="Fabricator specs">
                  <div className="DesignConsole__specGrid">
                    <div className="DesignConsole__kpi">
                      <span className="DesignConsole__microLabel">Speed</span>
                      <span className="DesignConsole__kpiValue DesignConsole__num">
                        ×{materials.speed}
                      </span>
                    </div>
                    <div className="DesignConsole__kpi">
                      <span className="DesignConsole__microLabel">
                        Mat. cost
                      </span>
                      <span className="DesignConsole__kpiValue DesignConsole__num">
                        {materials.mat_efficiency_percent}%
                      </span>
                    </div>
                    <div className="DesignConsole__kpi">
                      <span className="DesignConsole__microLabel">
                        Capacity
                      </span>
                      <span className="DesignConsole__kpiValue DesignConsole__num">
                        {capacity}
                      </span>
                    </div>
                  </div>
                  {!!data.manufacturers?.length && (
                    <Box mt={0.75}>
                      <div className="DesignConsole__microLabel">
                        Manufacturer
                      </div>
                      <Stack g={0.4} wrap mt={0.4}>
                        {data.manufacturers.map(({ id, company }) => (
                          <Stack.Item key={id}>
                            <Button
                              selected={id === data.manufacturer}
                              onClick={() => act('manufacturer', { value: id })}
                            >
                              {sanitizeText(company)}
                            </Button>
                          </Stack.Item>
                        ))}
                      </Stack>
                    </Box>
                  )}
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
                      <Stack
                        justify="space-between"
                        mt={0.35}
                        className="DesignConsole__num"
                      >
                        <Stack.Item>
                          <Box color="label" fontSize={0.9}>
                            Used: {totalStored}
                          </Box>
                        </Stack.Item>
                        <Stack.Item>
                          <Box color="label" fontSize={0.9}>
                            Free: {Math.max(0, capacity - totalStored)}
                          </Box>
                        </Stack.Item>
                      </Stack>
                    </Box>
                  )}

                  {!storedMaterials.length ? (
                    <div className="DesignConsole__emptySlot">
                      No materials loaded.
                    </div>
                  ) : (
                    <Table className="DesignConsole__table">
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
                            <Table.Cell
                              collapsing
                              textAlign="right"
                              className="DesignConsole__num"
                            >
                              {amount}
                            </Table.Cell>
                            <Table.Cell collapsing textAlign="right">
                              {!!ejectable && (
                                <Stack g={0.25} justify="end">
                                  {[1, 5, 1000].map((count) => (
                                    <Stack.Item key={count}>
                                      <Button
                                        icon="eject"
                                        disabled={count === 5 && amount < 5}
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
                      <div className="DesignConsole__microLabel">Reagents</div>
                      <Table className="DesignConsole__table" mt={0.35}>
                        {materials.reagents.map(({ name, amount }) => (
                          <Table.Row key={name} className="candystripe">
                            <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                              {sanitizeText(name)}
                            </Table.Cell>
                            <Table.Cell
                              collapsing
                              textAlign="right"
                              className="DesignConsole__num"
                            >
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
        </div>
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
  return (
    <Section
      title={target === 'mech' ? 'Mech fabricator' : 'Robofabricator'}
      buttons={
        <StatusPill
          tone={queue?.length ? 'good' : 'muted'}
          label={`${queue?.length ?? 0} queued`}
        />
      }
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
            <div className="DesignConsole__emptySlot">
              No designs available.
            </div>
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
        <Section title="Design catalog">
          <Stack vertical g={0.65}>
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

      <Stack.Item grow minHeight={0}>
        <div className="DesignConsole__catalogGrid">
          <Section
            fill
            scrollable
            title="Server designs"
            buttons={
              <StatusPill
                tone="muted"
                label={`${serverDesigns?.length ?? 0}`}
              />
            }
          >
            {diskLocked && (
              <Box color="label" mb={0.75} fontSize={0.9}>
                <Icon name="circle-info" mr={0.5} />
                {!data.has_disk
                  ? 'Insert a disk to save designs.'
                  : 'Disk is read-only — saving disabled.'}
              </Box>
            )}
            {!serverDesigns?.length ? (
              <div className="DesignConsole__emptySlot">
                No matching server designs.
              </div>
            ) : (
              <Table className="DesignConsole__table">
                {serverDesigns.map((design) => (
                  <Table.Row key={design.id} className="candystripe">
                    <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                      <Stack align="center" g={0.5} wrap>
                        <Stack.Item>{sanitizeText(design.name)}</Stack.Item>
                        {!!design.banned && (
                          <Stack.Item>
                            <StatusPill tone="bad" label="Restricted" />
                          </Stack.Item>
                        )}
                        {!!design.on_disk && (
                          <Stack.Item>
                            <StatusPill tone="good" label="On disk" />
                          </Stack.Item>
                        )}
                      </Stack>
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

          <Section
            fill
            scrollable
            title="Disk designs"
            buttons={
              <StatusPill
                tone={data.has_disk ? 'good' : 'muted'}
                label={
                  data.has_disk
                    ? `${data.disk_designs?.length ?? 0}`
                    : 'No disk'
                }
              />
            }
          >
            {!data.disk_designs?.length ? (
              <div className="DesignConsole__emptySlot">
                No disk designs available.
              </div>
            ) : (
              <Table className="DesignConsole__table">
                {data.disk_designs.map((design) => (
                  <Table.Row key={design.id} className="candystripe">
                    <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                      <span>{sanitizeText(design.name)}</span>
                      {!!design.banned && (
                        <Box inline ml={0.5} color="bad" fontSize={0.9}>
                          · Restricted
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
        </div>
      </Stack.Item>

      {!!data.lite && (!!data.has_robotics_fab || !!data.has_mech_fab) && (
        <Stack.Item>
          <div className="DesignConsole__portableGrid">
            {!!data.has_robotics_fab && (
              <PortableFabCard
                target="robotics"
                designs={data.robotics_designs}
                queue={data.robotics_queue}
              />
            )}
            {!!data.has_mech_fab && (
              <PortableFabCard
                target="mech"
                designs={data.mech_designs}
                queue={data.mech_queue}
              />
            )}
          </div>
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

  const buyDisabledReason = !data.has_server
    ? 'Connect to an R&D server'
    : !hasAccount
      ? 'Link a billing account'
      : !node?.can_buy && !node?.isresearched
        ? 'Requirements or funds not met'
        : undefined;

  return (
    <Stack vertical fill g={0.75}>
      <Stack.Item>
        <Section title="Technology categories">
          <Stack vertical g={0.6}>
            {!!categories?.length && (
              <Stack.Item>
                <Stack align="center" g={0.4} wrap>
                  <Stack.Item>
                    <span className="DesignConsole__filterLabel">Domain</span>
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
                  <Stack.Item>
                    <span className="DesignConsole__filterLabel">Corp</span>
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

      <Stack.Item grow minHeight={0}>
        <div className="DesignConsole__scrollCol">
          <Stack vertical g={0.75}>
            <Stack.Item>
              <Section
                title="Unlocks"
                buttons={
                  <Stack g={0.6} align="center">
                    <Stack.Item>
                      <StatusPill tone="good" label="Unlocked" />
                    </Stack.Item>
                    <Stack.Item>
                      <StatusPill tone="info" label="Available" />
                    </Stack.Item>
                    <Stack.Item>
                      <StatusPill tone="bad" label="Locked" />
                    </Stack.Item>
                  </Stack>
                }
              >
                <TechnologyTree />
              </Section>
            </Stack.Item>

            {node && (
              <Stack.Item>
                <Section
                  title={sanitizeText(node.name)}
                  buttons={
                    <StatusPill
                      tone={
                        node.isresearched
                          ? 'good'
                          : node.can_buy
                            ? 'info'
                            : 'bad'
                      }
                      label={
                        node.isresearched
                          ? 'Unlocked'
                          : node.can_buy
                            ? 'Ready'
                            : 'Locked'
                      }
                    />
                  }
                >
                  <div className="DesignConsole__inspectorGrid">
                    <Stack vertical g={0.6} minWidth={0}>
                      <Stack.Item>
                        <CorporationMark className="RndTree__corporation" />
                        <Box>{sanitizeText(node.desc)}</Box>
                      </Stack.Item>
                      {node.unlocks.length > 0 && (
                        <Stack.Item>
                          <div className="DesignConsole__microLabel">
                            Unlocks designs
                          </div>
                          <div className="DesignConsole__chipRow DesignConsole__chipRow--tight">
                            {node.unlocks.map(({ text }, idx) => (
                              <span
                                key={`${text}-${idx}`}
                                className="DesignConsole__costChip"
                              >
                                {sanitizeText(text)}
                              </span>
                            ))}
                          </div>
                        </Stack.Item>
                      )}
                    </Stack>

                    <Stack vertical g={0.6} minWidth={0}>
                      {!!node.requirements.length && (
                        <Stack.Item>
                          <div className="DesignConsole__microLabel">
                            Prerequisites
                          </div>
                          <Stack vertical g={0.25} mt={0.35}>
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

                      {node.required_reputation !== undefined && (
                        <Stack.Item>
                          <div className="DesignConsole__microLabel">
                            {sanitizeText(node.corp_id ?? '')} reputation
                          </div>
                          <Box mt={0.35}>
                            {node.required_reputation > 0 ? (
                              <ProgressBar
                                value={node.current_reputation ?? 0}
                                minValue={0}
                                maxValue={node.required_reputation}
                                color={node.reputation_met ? 'good' : 'bad'}
                              >
                                <span className="DesignConsole__num">
                                  {node.current_reputation ?? 0}/
                                  {node.required_reputation}
                                </span>
                              </ProgressBar>
                            ) : (
                              <Box
                                color={node.reputation_met ? 'good' : 'bad'}
                                className="DesignConsole__num"
                              >
                                {node.current_reputation ?? 0}/
                                {node.required_reputation}
                              </Box>
                            )}
                          </Box>
                        </Stack.Item>
                      )}

                      {canPurchase && (
                        <Stack.Item>
                          <Button
                            fluid
                            icon="cart-shopping"
                            color={
                              node.isresearched
                                ? 'good'
                                : node.can_buy && data.has_server && hasAccount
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
                            <Box color="label" mt={0.35} fontSize={0.9}>
                              {buyDisabledReason}
                            </Box>
                          )}
                        </Stack.Item>
                      )}
                    </Stack>
                  </div>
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
    <div className="DesignConsole__corpGrid">
      <Section
        fill
        scrollable
        title="Corporations"
        buttons={<StatusPill tone="muted" label={`${corps.length}`} />}
      >
        {!corps.length ? (
          <div className="DesignConsole__emptySlot">
            No corporation records available.
          </div>
        ) : (
          <Stack vertical g={0.5}>
            {corps.map((entry) => {
              const isSelected = entry.id === data.selected_dialogue_corp_id;
              return (
                <Stack.Item key={entry.id}>
                  <button
                    type="button"
                    className={classes([
                      'DesignConsole__corpCard',
                      isSelected && 'is-selected',
                    ])}
                    onClick={() =>
                      act('select_corp_dialogue', { value: entry.id })
                    }
                  >
                    <Stack justify="space-between" align="center" g={0.5}>
                      <Stack.Item
                        grow
                        minWidth={0}
                        style={{ overflowWrap: 'anywhere', textAlign: 'left' }}
                      >
                        <Box bold>{sanitizeText(entry.name)}</Box>
                      </Stack.Item>
                      <Stack.Item className="DesignConsole__num">
                        {entry.reputation}/50
                      </Stack.Item>
                    </Stack>
                    <Box mt={0.4}>
                      <ProgressBar
                        value={entry.reputation}
                        minValue={0}
                        maxValue={50}
                        color={
                          entry.reputation >= 35
                            ? 'good'
                            : entry.reputation >= 15
                              ? 'average'
                              : undefined
                        }
                      />
                    </Box>
                  </button>
                </Stack.Item>
              );
            })}
          </Stack>
        )}
      </Section>

      <Section
        fill
        scrollable
        title={selected ? sanitizeText(selected.name) : 'Dossier'}
        buttons={
          selected ? (
            <StatusPill
              tone={selected.reputation >= 35 ? 'good' : 'info'}
              label={`Rep ${selected.reputation}/50`}
            />
          ) : undefined
        }
      >
        {!selected ? (
          <div className="DesignConsole__emptySlot DesignConsole__emptySlot--tall">
            Select a corporation to inspect reputation and briefing.
          </div>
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
                <span className="DesignConsole__num">
                  Reputation {selected.reputation}/50
                </span>
              </ProgressBar>
            </Stack.Item>
            <Stack.Item>
              <div className="DesignConsole__dossier">
                <Box preserveWhitespace>
                  {sanitizeText(selected.info.replace(/<br\s*\/?\s*>/gi, '\n'))}
                </Box>
              </div>
            </Stack.Item>
          </Stack>
        )}
      </Section>
    </div>
  );
};
