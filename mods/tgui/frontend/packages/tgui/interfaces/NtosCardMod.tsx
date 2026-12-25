import { useState } from 'react';
import {
  Box,
  Button,
  Divider,
  Icon,
  Input,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
  Tabs,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { CrewManifestBody, ManifestDepartment } from './NtosCrewManifest';

type JobDepartment = {
  id: string;
  name: string;
  color: string;
  jobs: string[];
};

type AccessEntry = {
  desc: string;
  ref: string;
};

type AccessRegion = {
  name: string;
  regid: number;
  accesses: AccessEntry[];
};

export type NtosCardModData = NTOSData & {
  station_name?: string;
  centcom_access?: BooleanLike;
  has_ranks?: BooleanLike;
  job_departments?: JobDepartment[];
  military_branches?: string[];
  access_regions?: AccessRegion[];
  have_id_slot?: BooleanLike;
  have_printer?: BooleanLike;
  authenticated?: BooleanLike;
  authorized?: BooleanLike;
  mmode?: number;
  assignments?: BooleanLike;
  id_name?: string;
  id_owner?: string;
  id_rank?: string;
  id_account_number?: number | null;
  id_email_login?: string;
  id_email_password?: string;
  id_military_branch?: string;
  id_military_rank?: string;
  id_accesses?: string[];
  military_ranks?: string[];
  grantable_accesses?: string[];
  manifest_departments?: ManifestDepartment[] | null;
};

type EditableField = 'name' | 'account' | 'elogin' | 'epswd';

const DIFF_MAP = {
  0: { icon: 'times-circle', color: 'bad' },
  1: { icon: 'stop-circle', color: undefined },
  2: { icon: 'check-circle', color: 'good' },
} as const;

const EditableDetailRow = (props: {
  label: string;
  displayValue: string;
  initialInputValue?: string;
  placeholder?: string;
  disabled?: boolean;
  editing: boolean;
  onStartEdit: () => void;
  onCancel: () => void;
  onSave: (value: string) => void;
}) => {
  const {
    label,
    displayValue,
    initialInputValue = '',
    placeholder,
    disabled,
    editing,
    onStartEdit,
    onCancel,
    onSave,
  } = props;
  const [draft, setDraft] = useState(initialInputValue);

  const handleOpen = () => {
    setDraft(initialInputValue);
    onStartEdit();
  };

  const handleSave = () => {
    onSave(draft);
  };

  return (
    <LabeledList.Item label={label}>
      {editing ? (
        <Stack g={0.5} align="center">
          <Stack.Item grow>
            <Input
              fluid
              value={draft}
              placeholder={placeholder}
              onInput={(_, value) => setDraft(value)}
              onChange={(_, value) => setDraft(value)}
              onEnter={(_, value) => onSave(value)}
            />
          </Stack.Item>
          <Stack.Item>
            <Button icon="check" color="good" onClick={handleSave}>
              Save
            </Button>
          </Stack.Item>
          <Stack.Item>
            <Button icon="times" onClick={onCancel}>
              Cancel
            </Button>
          </Stack.Item>
        </Stack>
      ) : (
        <Button
          icon="pen"
          disabled={disabled}
          onClick={handleOpen}
          tooltip={
            disabled ? 'Requires ID modification access' : `Edit ${label}`
          }
        >
          {displayValue}
        </Button>
      )}
    </LabeledList.Item>
  );
};

export const NtosCardMod = () => {
  const { act, data } = useBackend<NtosCardModData>();
  const {
    station_name,
    centcom_access,
    has_ranks,
    have_id_slot,
    have_printer,
    authenticated,
    authorized,
    mmode,
    assignments,
    has_id,
    id_name = '-----',
    id_owner = '-----',
    id_rank = 'Unassigned',
    id_account_number,
    id_email_login = '',
    id_email_password = '',
    id_military_branch = 'Unset',
    id_military_rank = 'Unset',
  } = data;

  const job_departments = data.job_departments ?? [];
  const military_branches = data.military_branches ?? [];
  const access_regions = data.access_regions ?? [];
  const id_accesses = data.id_accesses ?? [];
  const military_ranks = data.military_ranks ?? [];
  const grantable_accesses = data.grantable_accesses ?? [];
  const manifest_departments = data.manifest_departments ?? [];

  const [editingField, setEditingField] = useState<EditableField | null>(null);
  const [customTitle, setCustomTitle] = useState('');
  const [selectedRegionName, setSelectedRegionName] = useState<string | null>(
    null,
  );
  const [accessSearch, setAccessSearch] = useState('');

  const canModMode = Boolean(have_id_slot) && Boolean(have_printer);
  const inModMode = Boolean(mmode) && canModMode;
  const canEditIdentity = Boolean(authorized) && Boolean(has_id);

  const selectedSet = new Set(id_accesses);
  const grantableSet = new Set(grantable_accesses);

  const activeRegion =
    access_regions.find((region) => region.name === selectedRegionName) ||
    access_regions[0];

  const accessQuery = accessSearch.trim().toLowerCase();
  const visibleAccessEntries = (activeRegion?.accesses || [])
    .filter(
      (entry) => !accessQuery || entry.desc.toLowerCase().includes(accessQuery),
    )
    .slice()
    .sort((a, b) => a.desc.localeCompare(b.desc));

  const getRegionDiffState = (entries: AccessEntry[]) => {
    let anyAllowed = false;
    let anyDenied = false;
    for (const entry of entries) {
      if (selectedSet.has(entry.ref)) {
        anyAllowed = true;
      } else {
        anyDenied = true;
      }
    }
    if (!anyAllowed && anyDenied) {
      return 0;
    }
    if (anyAllowed && anyDenied) {
      return 1;
    }
    return 2;
  };

  const canModifyRegion = (entries: AccessEntry[]) =>
    entries.some((entry) => grantableSet.has(entry.ref));

  return (
    <NtosWindow title="ID Card Modification Program" width={680} height={740}>
      <NtosWindow.Content scrollable>
        <Stack vertical g={1}>
          <Stack.Item>
            <Section>
              <Stack align="center" justify="space-between" wrap g={0.5}>
                <Stack.Item>
                  <Tabs>
                    <Tabs.Tab
                      icon="id-card"
                      selected={inModMode}
                      onClick={() => {
                        if (canModMode) {
                          act('switchm', { target: 'mod' });
                        }
                      }}
                    >
                      Access Modification
                    </Tabs.Tab>
                    <Tabs.Tab
                      icon="users"
                      selected={!inModMode}
                      onClick={() => act('switchm', { target: 'manifest' })}
                    >
                      Crew Manifest
                    </Tabs.Tab>
                  </Tabs>
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="print"
                    disabled={
                      !have_printer || (inModMode && (!has_id || !authorized))
                    }
                    tooltip={
                      !have_printer
                        ? 'No printer installed'
                        : inModMode
                          ? 'Print access report'
                          : 'Print crew manifest'
                    }
                    onClick={() => act('print')}
                  >
                    {inModMode ? 'Print Report' : 'Print Manifest'}
                  </Button>
                </Stack.Item>
              </Stack>
              {!canModMode && (
                <Box mt={0.5} color="label" fontSize={0.9}>
                  ID modification requires both a card slot and a printer
                  module.
                </Box>
              )}
            </Section>
          </Stack.Item>

          {!inModMode ? (
            <Stack.Item>
              <CrewManifestBody
                departments={manifest_departments || []}
                hasPrinter={have_printer}
              />
            </Stack.Item>
          ) : (
            <>
              <Stack.Item>
                <Section
                  title="Target Identity"
                  buttons={
                    <Button
                      icon={has_id ? 'eject' : 'sign-in-alt'}
                      color={has_id ? undefined : 'good'}
                      onClick={() => {
                        setEditingField(null);
                        act('eject');
                      }}
                    >
                      {has_id ? 'Eject Card' : 'Insert Card'}
                    </Button>
                  }
                >
                  <LabeledList>
                    <LabeledList.Item label="Inserted ID">
                      <Box bold>{id_name}</Box>
                    </LabeledList.Item>
                    {Boolean(has_id) && (
                      <LabeledList.Item label="Current Rank">
                        <Box>{id_rank}</Box>
                      </LabeledList.Item>
                    )}
                  </LabeledList>
                </Section>
              </Stack.Item>

              {!has_id ? (
                <Stack.Item>
                  <NoticeBox info>
                    Please insert an ID card into the terminal slot to proceed.
                  </NoticeBox>
                </Stack.Item>
              ) : !authenticated ? (
                <Stack.Item>
                  <NoticeBox danger>Authentication failed.</NoticeBox>
                </Stack.Item>
              ) : (
                <>
                  {!authorized && (
                    <Stack.Item>
                      <NoticeBox warning>
                        Full identity and assignment changes require an ID card
                        with ID Modification access. Department heads may still
                        modify accesses within their authorized regions.
                      </NoticeBox>
                    </Stack.Item>
                  )}

                  <Stack.Item>
                    <Section
                      title="Card Details"
                      buttons={
                        <Button.Confirm
                          icon="user-slash"
                          color="bad"
                          confirmContent="Confirm Terminate?"
                          disabled={
                            !canEditIdentity || id_rank === 'Terminated'
                          }
                          onClick={() => act('terminate')}
                        >
                          Terminate
                        </Button.Confirm>
                      }
                    >
                      <LabeledList>
                        <EditableDetailRow
                          label="Registered Name"
                          displayValue={id_owner}
                          initialInputValue={
                            id_owner === '-----' ? '' : id_owner
                          }
                          placeholder="Full name"
                          disabled={!canEditIdentity}
                          editing={editingField === 'name'}
                          onStartEdit={() => setEditingField('name')}
                          onCancel={() => setEditingField(null)}
                          onSave={(value) => {
                            act('edit', { field: 'name', value });
                            setEditingField(null);
                          }}
                        />
                        <EditableDetailRow
                          label="Account Number"
                          displayValue={
                            id_account_number !== null &&
                            id_account_number !== undefined
                              ? `#${id_account_number}`
                              : 'Unset'
                          }
                          initialInputValue={
                            id_account_number !== null &&
                            id_account_number !== undefined
                              ? String(id_account_number)
                              : ''
                          }
                          placeholder="Account number"
                          disabled={!canEditIdentity}
                          editing={editingField === 'account'}
                          onStartEdit={() => setEditingField('account')}
                          onCancel={() => setEditingField(null)}
                          onSave={(value) => {
                            act('edit', { field: 'account', value });
                            setEditingField(null);
                          }}
                        />
                        <EditableDetailRow
                          label="Email Login"
                          displayValue={id_email_login || 'Unset'}
                          initialInputValue={id_email_login}
                          placeholder="user@domain"
                          disabled={!canEditIdentity}
                          editing={editingField === 'elogin'}
                          onStartEdit={() => setEditingField('elogin')}
                          onCancel={() => setEditingField(null)}
                          onSave={(value) => {
                            act('edit', { field: 'elogin', value });
                            setEditingField(null);
                          }}
                        />
                        <EditableDetailRow
                          label="Email Password"
                          displayValue={id_email_password || 'Unset'}
                          initialInputValue=""
                          placeholder="New password"
                          disabled={!canEditIdentity}
                          editing={editingField === 'epswd'}
                          onStartEdit={() => setEditingField('epswd')}
                          onCancel={() => setEditingField(null)}
                          onSave={(value) => {
                            act('edit', { field: 'epswd', value });
                            setEditingField(null);
                          }}
                        />
                        {Boolean(has_ranks) && (
                          <>
                            <LabeledList.Item label="Branch">
                              {id_military_branch}
                            </LabeledList.Item>
                            <LabeledList.Item label="Rank">
                              {id_military_rank}
                            </LabeledList.Item>
                          </>
                        )}
                      </LabeledList>
                    </Section>
                  </Stack.Item>

                  {Boolean(authorized) && (
                    <>
                      <Stack.Item>
                        <Section
                          title="Assignment"
                          buttons={
                            <Button
                              icon={assignments ? 'chevron-up' : 'chevron-down'}
                              selected={Boolean(assignments)}
                              onClick={() => act('togglea')}
                            >
                              {assignments
                                ? 'Hide Assignments'
                                : 'Show Assignments'}
                            </Button>
                          }
                        >
                          {!assignments ? (
                            <Box color="label">
                              Current assignment:{' '}
                              <Box as="span" bold>
                                {id_rank}
                              </Box>
                            </Box>
                          ) : (
                            <Stack vertical g={1}>
                              <Stack.Item>
                                <Stack g={0.5} align="center">
                                  <Stack.Item>
                                    <Box color="label" width="95px">
                                      Custom Title
                                    </Box>
                                  </Stack.Item>
                                  <Stack.Item grow>
                                    <Input
                                      fluid
                                      placeholder="Enter custom assignment..."
                                      value={customTitle}
                                      onInput={(_, val) => setCustomTitle(val)}
                                      onChange={(_, val) => setCustomTitle(val)}
                                      onEnter={(_, val) => {
                                        if (val.trim()) {
                                          act('assign', {
                                            assign_target: 'Custom',
                                            custom_title: val,
                                          });
                                          setCustomTitle('');
                                        }
                                      }}
                                    />
                                  </Stack.Item>
                                  <Stack.Item>
                                    <Button
                                      icon="check"
                                      disabled={!customTitle.trim()}
                                      onClick={() => {
                                        act('assign', {
                                          assign_target: 'Custom',
                                          custom_title: customTitle,
                                        });
                                        setCustomTitle('');
                                      }}
                                    >
                                      Apply
                                    </Button>
                                  </Stack.Item>
                                </Stack>
                              </Stack.Item>
                              {job_departments.map((dept) => {
                                const deptJobs = dept.jobs ?? [];
                                return deptJobs.length > 0 ? (
                                  <Stack.Item key={dept.id}>
                                    <Stack align="start" g={1}>
                                      <Stack.Item width="95px">
                                        <Box bold color={dept.color} pt={0.25}>
                                          {dept.name}
                                        </Box>
                                      </Stack.Item>
                                      <Stack.Item grow>
                                        <Stack wrap g={0.5}>
                                          {deptJobs.map((job) => (
                                            <Stack.Item key={job}>
                                              <Button
                                                selected={id_rank === job}
                                                onClick={() => {
                                                  if (id_rank !== job) {
                                                    act('assign', {
                                                      assign_target: job,
                                                    });
                                                  }
                                                }}
                                              >
                                                {job}
                                              </Button>
                                            </Stack.Item>
                                          ))}
                                        </Stack>
                                      </Stack.Item>
                                    </Stack>
                                  </Stack.Item>
                                ) : null;
                              })}
                            </Stack>
                          )}
                        </Section>
                      </Stack.Item>

                      {Boolean(has_ranks) && (
                        <Stack.Item>
                          <Section title="Military Branch & Rank">
                            <LabeledList>
                              <LabeledList.Item label="Branch">
                                <Stack wrap g={0.5}>
                                  {military_branches.map((branch) => (
                                    <Stack.Item key={branch}>
                                      <Button
                                        selected={id_military_branch === branch}
                                        onClick={() => {
                                          if (id_military_branch !== branch) {
                                            act('set_military_branch', {
                                              branch_target: branch,
                                            });
                                          }
                                        }}
                                      >
                                        {branch}
                                      </Button>
                                    </Stack.Item>
                                  ))}
                                </Stack>
                              </LabeledList.Item>
                              {military_ranks.length > 0 && (
                                <LabeledList.Item label="Rank">
                                  <Stack wrap g={0.5}>
                                    {military_ranks.map((rank) => (
                                      <Stack.Item key={rank}>
                                        <Button
                                          selected={id_military_rank === rank}
                                          onClick={() => {
                                            if (id_military_rank !== rank) {
                                              act('set_military_rank', {
                                                rank_target: rank,
                                              });
                                            }
                                          }}
                                        >
                                          {rank}
                                        </Button>
                                      </Stack.Item>
                                    ))}
                                  </Stack>
                                </LabeledList.Item>
                              )}
                            </LabeledList>
                          </Section>
                        </Stack.Item>
                      )}
                    </>
                  )}

                  <Stack.Item>
                    <Section
                      title={
                        centcom_access
                          ? 'Central Command Access'
                          : `${station_name || 'Station'} Access`
                      }
                      buttons={
                        <>
                          <Button
                            icon="check-double"
                            color="good"
                            disabled={grantable_accesses.length === 0}
                            onClick={() => act('grant_all')}
                          >
                            Select All
                          </Button>
                          <Button
                            icon="undo"
                            color="bad"
                            disabled={grantable_accesses.length === 0}
                            onClick={() => act('deny_all')}
                          >
                            Deselect All
                          </Button>
                        </>
                      }
                    >
                      {access_regions.length === 0 ? (
                        <NoticeBox info>
                          No access regions configured.
                        </NoticeBox>
                      ) : (
                        <Stack>
                          <Stack.Item basis="28%">
                            <Tabs vertical>
                              {access_regions.map((region) => {
                                const state = getRegionDiffState(
                                  region.accesses,
                                );
                                return (
                                  <Tabs.Tab
                                    key={region.name}
                                    leftSlot={
                                      <Icon
                                        name={DIFF_MAP[state].icon}
                                        color={DIFF_MAP[state].color}
                                      />
                                    }
                                    selected={region === activeRegion}
                                    onClick={() =>
                                      setSelectedRegionName(region.name)
                                    }
                                  >
                                    {region.name}
                                  </Tabs.Tab>
                                );
                              })}
                            </Tabs>
                          </Stack.Item>
                          <Stack.Item>
                            <Divider vertical />
                          </Stack.Item>
                          <Stack.Item grow minWidth={0}>
                            <Stack vertical g={0.75}>
                              <Stack.Item>
                                <Input
                                  fluid
                                  placeholder="Filter accesses in region..."
                                  value={accessSearch}
                                  onInput={(_, val) => setAccessSearch(val)}
                                  onChange={(_, val) => setAccessSearch(val)}
                                />
                              </Stack.Item>
                              {activeRegion && (
                                <Stack.Item>
                                  <Stack g={0.5}>
                                    <Stack.Item grow>
                                      <Button
                                        fluid
                                        icon="check"
                                        color="good"
                                        disabled={
                                          !canModifyRegion(
                                            activeRegion.accesses,
                                          )
                                        }
                                        onClick={() =>
                                          act('grant_region', {
                                            region: activeRegion.regid,
                                          })
                                        }
                                      >
                                        Grant Region
                                      </Button>
                                    </Stack.Item>
                                    <Stack.Item grow>
                                      <Button
                                        fluid
                                        icon="times"
                                        color="bad"
                                        disabled={
                                          !canModifyRegion(
                                            activeRegion.accesses,
                                          )
                                        }
                                        onClick={() =>
                                          act('deny_region', {
                                            region: activeRegion.regid,
                                          })
                                        }
                                      >
                                        Revoke Region
                                      </Button>
                                    </Stack.Item>
                                  </Stack>
                                </Stack.Item>
                              )}
                              <Stack.Item>
                                {visibleAccessEntries.length === 0 ? (
                                  <Box color="label">
                                    No accesses match filter.
                                  </Box>
                                ) : (
                                  visibleAccessEntries.map((entry) => (
                                    <Button.Checkbox
                                      fluid
                                      key={entry.ref}
                                      checked={selectedSet.has(entry.ref)}
                                      disabled={!grantableSet.has(entry.ref)}
                                      onClick={() =>
                                        act('access', {
                                          access_target: entry.ref,
                                        })
                                      }
                                    >
                                      {entry.desc}
                                    </Button.Checkbox>
                                  ))
                                )}
                              </Stack.Item>
                            </Stack>
                          </Stack.Item>
                        </Stack>
                      )}
                    </Section>
                  </Stack.Item>
                </>
              )}
            </>
          )}
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
