import type { ReactNode } from 'react';
import {
  Box,
  Button,
  Icon,
  Input,
  NoticeBox,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type ServerEntry = {
  name: string;
  id: number;
  ref: string;
  operable: BooleanLike;
  is_public: BooleanLike;
  health: number;
  hdd_used: number;
  hdd_max: number;
  hdd_drives: number;
};

type ConsoleEntry = {
  name: string;
  id: number;
  has_upload: BooleanLike;
  has_download: BooleanLike;
};

type TechTreeEntry = {
  name: string;
  level: number;
  ref: string;
};

type CategoryEntry = {
  id: string;
  name: string;
};

type TechGroup = {
  category_id: string;
  category_name: string;
  nodes: { name: string; id: string; ref: string }[];
};

type TransferServer = {
  name: string;
  id: number;
  ref: string;
};

type DesignEntry = {
  name: string;
  id: string;
  ref: string;
  banned: BooleanLike;
  starts_unlocked: BooleanLike;
};

type DesignGroup = {
  category_name: string;
  designs: DesignEntry[];
};

type RdServerControlData = {
  screen: number;
  badmin?: BooleanLike;
  has_disk: BooleanLike;
  disk_has_blueprint?: BooleanLike;
  disk_blueprint_name?: string | null;
  server_name?: string;
  servers?: ServerEntry[];
  consoles?: ConsoleEntry[];
  tech_trees?: TechTreeEntry[];
  categories?: CategoryEntry[];
  selected_data_category?: string | null;
  categorized_technologies?: TechGroup[];
  transfer_servers?: TransferServer[];
  is_public_server?: BooleanLike;
  has_public_server?: BooleanLike;
  design_search?: string | null;
  selected_design_category?: string | null;
  design_categories?: CategoryEntry[];
  design_groups?: DesignGroup[];
  require_filter?: BooleanLike;
};

const SubHeader = ({
  title,
  right,
}: {
  title: string;
  right?: ReactNode;
}) => {
  const { act } = useBackend<RdServerControlData>();
  return (
    <Section>
      <Stack align="center" justify="space-between" g={1}>
        <Stack.Item>
          <Stack align="center" g={1}>
            <Stack.Item>
              <Button
                icon="arrow-left"
                onClick={() => act('go_screen', { screen: 0 })}
              >
                Back
              </Button>
            </Stack.Item>
            <Stack.Item>
              <Box fontSize="14px" bold>
                {title}
              </Box>
            </Stack.Item>
          </Stack>
        </Stack.Item>
        {Boolean(right) && <Stack.Item>{right}</Stack.Item>}
      </Stack>
    </Section>
  );
};

const ServerListScreen = () => {
  const { act, data } = useBackend<RdServerControlData>();
  const { servers = [] } = data;

  return (
    <Section title="Connected R&D Servers" fill scrollable>
      {servers.length === 0 ? (
        <NoticeBox info>No R&D servers detected.</NoticeBox>
      ) : (
        <Stack vertical g={0.75}>
          {servers.map((srv) => (
            <Stack.Item key={srv.ref}>
              <Box p={1} backgroundColor="rgba(255, 255, 255, 0.04)">
                <Stack align="center" justify="space-between" wrap g={1}>
                  <Stack.Item>
                    <Stack align="center" g={1} wrap>
                      <Stack.Item>
                        <Box bold fontSize="13px">
                          {srv.name}
                        </Box>
                      </Stack.Item>
                      <Stack.Item>
                        <Box color={srv.operable ? 'good' : 'bad'} bold>
                          {srv.operable ? 'ONLINE' : 'OFFLINE'}
                        </Box>
                      </Stack.Item>
                      {Boolean(srv.is_public) && (
                        <Stack.Item>
                          <Box color="average" bold>
                            [PUBLIC]
                          </Box>
                        </Stack.Item>
                      )}
                      <Stack.Item>
                        <Box
                          color={
                            srv.health <= 30
                              ? 'bad'
                              : srv.health <= 60
                                ? 'average'
                                : 'good'
                          }
                        >
                          ♥ {srv.health}%
                        </Box>
                      </Stack.Item>
                      <Stack.Item>
                        <Box color="label">
                          {srv.hdd_drives > 0
                            ? `${srv.hdd_used}/${srv.hdd_max} GQ (${srv.hdd_drives} HDD)`
                            : 'No drives'}
                        </Box>
                      </Stack.Item>
                    </Stack>
                  </Stack.Item>
                  <Stack.Item>
                    <Stack g={0.4} wrap>
                      <Stack.Item>
                        <Button
                          icon="lock"
                          onClick={() =>
                            act('select_server', {
                              select_server: srv.id,
                              server_ref: srv.ref,
                              target_screen: 1,
                            })
                          }
                        >
                          Access
                        </Button>
                      </Stack.Item>
                      <Stack.Item>
                        <Button
                          icon="database"
                          onClick={() =>
                            act('select_server', {
                              select_server: srv.id,
                              server_ref: srv.ref,
                              target_screen: 2,
                            })
                          }
                        >
                          Data
                        </Button>
                      </Stack.Item>
                      <Stack.Item>
                        <Button
                          icon="wrench"
                          onClick={() =>
                            act('select_server', {
                              select_server: srv.id,
                              server_ref: srv.ref,
                              target_screen: 4,
                            })
                          }
                        >
                          Designs
                        </Button>
                      </Stack.Item>
                      <Stack.Item>
                        <Button
                          icon="exchange-alt"
                          onClick={() =>
                            act('select_server', {
                              select_server: srv.id,
                              server_ref: srv.ref,
                              target_screen: 3,
                            })
                          }
                        >
                          Sync
                        </Button>
                      </Stack.Item>
                      {!srv.is_public && (
                        <Stack.Item>
                          <Button
                            icon="globe"
                            disabled={!srv.operable}
                            onClick={() =>
                              act('set_public_server', {
                                id: srv.id,
                                ref: srv.ref,
                              })
                            }
                          >
                            Set Public
                          </Button>
                        </Stack.Item>
                      )}
                    </Stack>
                  </Stack.Item>
                </Stack>
              </Box>
            </Stack.Item>
          ))}
        </Stack>
      )}
    </Section>
  );
};

const AccessRightsScreen = () => {
  const { act, data } = useBackend<RdServerControlData>();
  const { server_name, consoles = [] } = data;

  return (
    <Stack vertical fill g={1}>
      <Stack.Item>
        <SubHeader title={`${server_name} — Access Rights`} />
      </Stack.Item>
      <Stack.Item grow basis={0} minHeight={0}>
        <Section title="Console Permissions" fill scrollable>
          {consoles.length === 0 ? (
            <NoticeBox info>No synchronized consoles.</NoticeBox>
          ) : (
            <Table>
              <Table.Row header>
                <Table.Cell>Console</Table.Cell>
                <Table.Cell width="140px" textAlign="right">
                  Upload
                </Table.Cell>
                <Table.Cell width="140px" textAlign="right">
                  Download
                </Table.Cell>
              </Table.Row>
              {consoles.map((con) => (
                <Table.Row key={con.id} className="candystripe">
                  <Table.Cell>{con.name}</Table.Cell>
                  <Table.Cell textAlign="right">
                    <Button
                      icon={con.has_upload ? 'check' : 'times'}
                      color={con.has_upload ? 'good' : 'bad'}
                      onClick={() => act('upload_toggle', { id: con.id })}
                    >
                      {con.has_upload ? 'Enabled' : 'Disabled'}
                    </Button>
                  </Table.Cell>
                  <Table.Cell textAlign="right">
                    <Button
                      icon={con.has_download ? 'check' : 'times'}
                      color={con.has_download ? 'good' : 'bad'}
                      onClick={() => act('download_toggle', { id: con.id })}
                    >
                      {con.has_download ? 'Enabled' : 'Disabled'}
                    </Button>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table>
          )}
        </Section>
      </Stack.Item>
    </Stack>
  );
};

const DataManagementScreen = () => {
  const { act, data } = useBackend<RdServerControlData>();
  const {
    server_name,
    tech_trees = [],
    categories = [],
    selected_data_category,
    categorized_technologies = [],
  } = data;

  return (
    <Stack vertical fill g={1}>
      <Stack.Item>
        <SubHeader title={`${server_name} — Data Management`} />
      </Stack.Item>
      <Stack.Item>
        <Section title="Technology Trees">
          {tech_trees.length === 0 ? (
            <Box color="label" italic>
              No technology data.
            </Box>
          ) : (
            <Table>
              {tech_trees.map((tech) => (
                <Table.Row key={tech.ref} className="candystripe">
                  <Table.Cell>{tech.name}</Table.Cell>
                  <Table.Cell width="90px">Lvl {tech.level}</Table.Cell>
                  <Table.Cell width="110px" textAlign="right">
                    <Button.Confirm
                      icon="trash"
                      color="bad"
                      confirmContent="Reset?"
                      onClick={() => act('reset_tech', { ref: tech.ref })}
                    >
                      Reset
                    </Button.Confirm>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table>
          )}
        </Section>
      </Stack.Item>
      {categories.length > 0 && (
        <Stack.Item grow basis={0} minHeight={0}>
          <Section
            title="Researched Technologies"
            fill
            scrollable
            buttons={
              <Stack wrap g={0.4}>
                <Stack.Item>
                  <Button
                    selected={!selected_data_category}
                    onClick={() =>
                      act('select_data_category', { category: '__all__' })
                    }
                  >
                    All
                  </Button>
                </Stack.Item>
                {categories.map((cat) => (
                  <Stack.Item key={cat.id}>
                    <Button
                      selected={selected_data_category === cat.id}
                      onClick={() =>
                        act('select_data_category', { category: cat.id })
                      }
                    >
                      {cat.name}
                    </Button>
                  </Stack.Item>
                ))}
              </Stack>
            }
          >
            {categorized_technologies.length === 0 ? (
              <Box color="label" italic>
                No researched technologies in this category.
              </Box>
            ) : (
              <Stack vertical g={1}>
                {categorized_technologies.map((group) => (
                  <Stack.Item key={group.category_id}>
                    <Box color="label" bold mb={0.4}>
                      {group.category_name}
                    </Box>
                    <Table>
                      {group.nodes.map((node) => (
                        <Table.Row key={node.ref} className="candystripe">
                          <Table.Cell>{node.name}</Table.Cell>
                          <Table.Cell width="110px" textAlign="right">
                            <Button.Confirm
                              icon="trash"
                              color="bad"
                              confirmContent="Delete?"
                              onClick={() =>
                                act('reset_technology', { ref: node.ref })
                              }
                            >
                              Delete
                            </Button.Confirm>
                          </Table.Cell>
                        </Table.Row>
                      ))}
                    </Table>
                  </Stack.Item>
                ))}
              </Stack>
            )}
          </Section>
        </Stack.Item>
      )}
    </Stack>
  );
};

const TransferScreen = () => {
  const { act, data } = useBackend<RdServerControlData>();
  const { server_name, transfer_servers = [] } = data;

  return (
    <Stack vertical fill g={1}>
      <Stack.Item>
        <SubHeader title={`${server_name} — Server Transfer`} />
      </Stack.Item>
      <Stack.Item grow basis={0} minHeight={0}>
        <Section title="Target Server" fill scrollable>
          {transfer_servers.length === 0 ? (
            <NoticeBox info>No target servers available.</NoticeBox>
          ) : (
            <Table>
              {transfer_servers.map((srv) => (
                <Table.Row key={srv.ref} className="candystripe">
                  <Table.Cell>{srv.name}</Table.Cell>
                  <Table.Cell width="130px" textAlign="right">
                    <Button
                      icon="exchange-alt"
                      onClick={() =>
                        act('send_to', { id: srv.id, ref: srv.ref })
                      }
                    >
                      Transfer Data
                    </Button>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table>
          )}
        </Section>
      </Stack.Item>
    </Stack>
  );
};

const DesignManagementScreen = () => {
  const { act, data } = useBackend<RdServerControlData>();
  const {
    server_name,
    has_disk,
    disk_has_blueprint,
    is_public_server,
    has_public_server,
    design_search,
    selected_design_category,
    design_categories = [],
    design_groups = [],
    require_filter,
  } = data;

  return (
    <Stack vertical fill g={1}>
      <Stack.Item>
        <SubHeader
          title={`${server_name} — Design Management`}
          right={
            <Stack align="center" g={0.5}>
              <Stack.Item>
                <Input
                  placeholder="Search designs..."
                  value={design_search || ''}
                  width="200px"
                  onChange={(_, val) => act('design_search', { query: val })}
                />
              </Stack.Item>
              {Boolean(design_search) && (
                <Stack.Item>
                  <Button
                    icon="times"
                    onClick={() => act('clear_design_search')}
                  />
                </Stack.Item>
              )}
            </Stack>
          }
        />
      </Stack.Item>
      {design_categories.length > 0 && (
        <Stack.Item>
          <Section>
            <Stack wrap g={0.4}>
              <Stack.Item>
                <Button
                  selected={!selected_design_category}
                  onClick={() =>
                    act('select_design_category', { category: '__all__' })
                  }
                >
                  All
                </Button>
              </Stack.Item>
              {design_categories.map((cat) => (
                <Stack.Item key={cat.id}>
                  <Button
                    selected={selected_design_category === cat.id}
                    onClick={() =>
                      act('select_design_category', { category: cat.id })
                    }
                  >
                    {cat.name}
                  </Button>
                </Stack.Item>
              ))}
            </Stack>
          </Section>
        </Stack.Item>
      )}
      <Stack.Item grow basis={0} minHeight={0}>
        <Section title="Designs" fill scrollable>
          {require_filter ? (
            <NoticeBox info>
              Select a category or enter a search query to browse designs.
            </NoticeBox>
          ) : design_groups.length === 0 ? (
            <Box color="label" italic>
              No matching designs found.
            </Box>
          ) : (
            <Stack vertical g={1}>
              {design_groups.map((group) => (
                <Stack.Item key={group.category_name}>
                  <Box color="label" bold mb={0.4}>
                    {group.category_name}
                  </Box>
                  <Table>
                    {group.designs.map((design) => (
                      <Table.Row key={design.ref} className="candystripe">
                        <Table.Cell>
                          <Box color={design.banned ? 'bad' : 'white'}>
                            {Boolean(design.banned) && (
                              <Icon name="ban" mr={0.5} />
                            )}
                            {design.name}
                          </Box>
                        </Table.Cell>
                        <Table.Cell width="340px" textAlign="right">
                          <Stack justify="flex-end" g={0.4}>
                            <Stack.Item>
                              <Button
                                icon={design.banned ? 'check' : 'ban'}
                                color={design.banned ? 'good' : 'bad'}
                                onClick={() =>
                                  act('toggle_ban_design', { ref: design.ref })
                                }
                              >
                                {design.banned ? 'Unban' : 'Ban'}
                              </Button>
                            </Stack.Item>
                            <Stack.Item>
                              <Button
                                icon="save"
                                disabled={!has_disk || Boolean(disk_has_blueprint)}
                                onClick={() =>
                                  act('download_design_to_disk', {
                                    ref: design.ref,
                                  })
                                }
                              >
                                Disk
                              </Button>
                            </Stack.Item>
                            {!design.starts_unlocked && (
                              <>
                                {Boolean(has_public_server) &&
                                  !is_public_server && (
                                    <Stack.Item>
                                      <Button
                                        icon="globe"
                                        onClick={() =>
                                          act('publish_design', {
                                            ref: design.ref,
                                          })
                                        }
                                      >
                                        Public
                                      </Button>
                                    </Stack.Item>
                                  )}
                                <Stack.Item>
                                  <Button
                                    icon="copy"
                                    onClick={() =>
                                      act('copy_design_choose', {
                                        ref: design.ref,
                                      })
                                    }
                                  >
                                    Copy
                                  </Button>
                                </Stack.Item>
                                <Stack.Item>
                                  <Button.Confirm
                                    icon="trash"
                                    color="bad"
                                    confirmContent="?"
                                    onClick={() =>
                                      act('delete_design', { ref: design.ref })
                                    }
                                  />
                                </Stack.Item>
                              </>
                            )}
                          </Stack>
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table>
                </Stack.Item>
              ))}
            </Stack>
          )}
        </Section>
      </Stack.Item>
    </Stack>
  );
};

export const RdServerControl = () => {
  const { act, data } = useBackend<RdServerControlData>();
  const { screen = 0, has_disk, disk_has_blueprint, disk_blueprint_name } =
    data;

  return (
    <Window width={960} height={660}>
      <Window.Content>
        <Stack vertical fill g={1}>
          <Stack.Item>
            <Section
              title="R&D Server Controller"
              buttons={
                has_disk ? (
                  <Stack align="center" g={0.75}>
                    <Stack.Item>
                      <Box color={disk_has_blueprint ? 'good' : 'label'}>
                        Disk:{' '}
                        {disk_has_blueprint
                          ? disk_blueprint_name
                          : 'Empty'}
                      </Box>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="trash"
                        disabled={!disk_has_blueprint}
                        onClick={() => act('clear_disk')}
                      >
                        Clear
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="eject"
                        onClick={() => act('eject_disk')}
                      >
                        Eject
                      </Button>
                    </Stack.Item>
                  </Stack>
                ) : (
                  <Box color="label">No disk inserted</Box>
                )
              }
            />
          </Stack.Item>

          <Stack.Item grow basis={0} minHeight={0}>
            {screen === 0 && <ServerListScreen />}
            {screen === 1 && <AccessRightsScreen />}
            {screen === 2 && <DataManagementScreen />}
            {screen === 3 && <TransferScreen />}
            {screen === 4 && <DesignManagementScreen />}
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
