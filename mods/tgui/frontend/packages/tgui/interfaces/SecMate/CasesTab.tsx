import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Dropdown,
  Input,
  LabeledList,
  Section,
  Stack,
  Table,
  TextArea,
} from 'tgui-core/components';

import { useBackend } from '../../backend';
import { SecMateData } from './types';

type CasesTabProps = {
  forceNewCase?: boolean;
  onClearForceNew?: () => void;
  onCreateLinkedWarrant: (caseUid: number) => void;
  onCreateLinkedPunishment: (caseUid: number) => void;
};

export const CasesTab = (props: CasesTabProps) => {
  const {
    forceNewCase,
    onClearForceNew,
    onCreateLinkedWarrant,
    onCreateLinkedPunishment,
  } = props;
  const { act, data } = useBackend<SecMateData>();
  const {
    permissions,
    cases = [],
    selected_case,
    crew_list = [],
    warrants = [],
    punishments = [],
    case_statuses = [],
    case_roles = [],
    material_types = [],
  } = data;

  const canEdit = Boolean(permissions?.can_edit_security);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Active');
  const [creating, setCreating] = useState(Boolean(forceNewCase));
  const [editing, setEditing] = useState(false);

  // Create/Edit case form state
  const [title, setTitle] = useState('');
  const [leadOfficer, setLeadOfficer] = useState('');
  const [allegedViolations, setAllegedViolations] = useState('');
  const [summary, setSummary] = useState('');
  const [notes, setNotes] = useState('');

  // Participant add state
  const [partMode, setPartMode] = useState<'crew' | 'custom'>('crew');
  const [partCrewUid, setPartCrewUid] = useState<number>(0);
  const [partCustomName, setPartCustomName] = useState('');
  const [partCustomJob, setPartCustomJob] = useState('');
  const [partRole, setPartRole] = useState(case_roles[0] || 'Suspect');
  const [partNotes, setPartNotes] = useState('');

  // Material add state
  const [matType, setMatType] = useState(material_types[0] || 'Statement');
  const [matTitle, setMatTitle] = useState('');
  const [matContent, setMatContent] = useState('');

  // Link existing doc state
  const [linkWarrantUid, setLinkWarrantUid] = useState<number>(0);
  const [linkPunishUid, setLinkPunishUid] = useState<number>(0);

  useEffect(() => {
    if (forceNewCase) {
      setCreating(true);
      setEditing(false);
      setTitle('');
      setLeadOfficer(permissions?.operator_name || '');
      setAllegedViolations('');
      setSummary('');
      setNotes('');
      onClearForceNew?.();
    }
  }, [forceNewCase]);

  const startCreate = () => {
    setCreating(true);
    setEditing(false);
    setTitle('');
    setLeadOfficer(permissions?.operator_name || '');
    setAllegedViolations('');
    setSummary('');
    setNotes('');
  };

  const startEdit = () => {
    if (!selected_case) return;
    setEditing(true);
    setTitle(selected_case.title);
    setLeadOfficer(selected_case.lead_officer);
    setAllegedViolations(selected_case.alleged_violations);
    setSummary(selected_case.summary);
    setNotes(selected_case.notes);
  };

  if (creating) {
    return (
      <Section
        title="New Security Case"
        buttons={
          <Button icon="times" onClick={() => setCreating(false)}>
            Cancel
          </Button>
        }
      >
        <LabeledList>
          <LabeledList.Item label="Case Title">
            <Input
              fluid
              value={title}
              placeholder="Brief incident title"
              onInput={(_, val) => setTitle(val)}
              onChange={(_, val) => setTitle(val)}
            />
          </LabeledList.Item>
          <LabeledList.Item label="Lead Officer">
            <Input
              fluid
              value={leadOfficer}
              placeholder="Assigned investigator"
              onInput={(_, val) => setLeadOfficer(val)}
              onChange={(_, val) => setLeadOfficer(val)}
            />
          </LabeledList.Item>
          <LabeledList.Item label="Alleged Violations">
            <Input
              fluid
              value={allegedViolations}
              placeholder="e.g. Trespassing, Assault"
              onInput={(_, val) => setAllegedViolations(val)}
              onChange={(_, val) => setAllegedViolations(val)}
            />
          </LabeledList.Item>
          <LabeledList.Item label="Incident Summary">
            <TextArea
              fluid
              height="90px"
              value={summary}
              placeholder="Describe the incident..."
              onInput={(_, val) => setSummary(val)}
              onChange={(_, val) => setSummary(val)}
            />
          </LabeledList.Item>
          <LabeledList.Item label="Service Notes">
            <TextArea
              fluid
              height="60px"
              value={notes}
              placeholder="Internal notes..."
              onInput={(_, val) => setNotes(val)}
              onChange={(_, val) => setNotes(val)}
            />
          </LabeledList.Item>
        </LabeledList>
        <Box mt={1}>
          <Button
            icon="save"
            color="good"
            disabled={!canEdit || !title.trim()}
            onClick={() => {
              act('create_case', {
                title,
                lead_officer: leadOfficer,
                alleged_violations: allegedViolations,
                summary,
                notes,
              });
              setCreating(false);
            }}
          >
            Create Case
          </Button>
        </Box>
      </Section>
    );
  }

  if (selected_case) {
    const crewOptions = crew_list.map((cr) => ({
      displayText: `${cr.name} (${cr.job})`,
      value: String(cr.uid),
    }));
    const unlinkedWarrants = warrants
      .filter((w) => w.linked_case_uid !== selected_case.uid)
      .map((w) => ({
        displayText: `#${w.uid} ${w.namewarrant} (${w.arrestsearch})`,
        value: String(w.uid),
      }));
    const unlinkedPunishments = punishments
      .filter((p) => p.linked_case_uid !== selected_case.uid)
      .map((p) => ({
        displayText: `#${p.uid} ${p.offender_name} (${p.type})`,
        value: String(p.uid),
      }));

    return (
      <Stack vertical fill g={1}>
        <Stack.Item>
          <Section
            title={`${selected_case.case_code}: ${selected_case.title}`}
            buttons={
              <Stack g={0.5}>
                {canEdit && !editing && (
                  <>
                    <Stack.Item>
                      <Button icon="edit" onClick={startEdit}>
                        Edit Details
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button.Confirm
                        icon="trash"
                        color="bad"
                        confirmContent="Confirm?"
                        onClick={() => {
                          setEditing(false);
                          act('delete_case', { uid: selected_case.uid });
                        }}
                      >
                        Delete Case
                      </Button.Confirm>
                    </Stack.Item>
                  </>
                )}
                <Stack.Item>
                  <Button
                    icon="arrow-left"
                    onClick={() => {
                      setEditing(false);
                      act('select_case', { uid: 0 });
                    }}
                  >
                    Back to Registry
                  </Button>
                </Stack.Item>
              </Stack>
            }
          >
            {editing ? (
              <>
                <LabeledList>
                  <LabeledList.Item label="Title">
                    <Input
                      fluid
                      value={title}
                      onInput={(_, val) => setTitle(val)}
                      onChange={(_, val) => setTitle(val)}
                    />
                  </LabeledList.Item>
                  <LabeledList.Item label="Lead Officer">
                    <Input
                      fluid
                      value={leadOfficer}
                      onInput={(_, val) => setLeadOfficer(val)}
                      onChange={(_, val) => setLeadOfficer(val)}
                    />
                  </LabeledList.Item>
                  <LabeledList.Item label="Alleged Violations">
                    <Input
                      fluid
                      value={allegedViolations}
                      onInput={(_, val) => setAllegedViolations(val)}
                      onChange={(_, val) => setAllegedViolations(val)}
                    />
                  </LabeledList.Item>
                  <LabeledList.Item label="Incident Summary">
                    <TextArea
                      fluid
                      height="80px"
                      value={summary}
                      onInput={(_, val) => setSummary(val)}
                      onChange={(_, val) => setSummary(val)}
                    />
                  </LabeledList.Item>
                  <LabeledList.Item label="Service Notes">
                    <TextArea
                      fluid
                      height="60px"
                      value={notes}
                      onInput={(_, val) => setNotes(val)}
                      onChange={(_, val) => setNotes(val)}
                    />
                  </LabeledList.Item>
                </LabeledList>
                <Stack g={0.5} mt={1}>
                  <Stack.Item>
                    <Button
                      icon="save"
                      color="good"
                      disabled={!canEdit || !title.trim()}
                      onClick={() => {
                        act('update_case', {
                          uid: selected_case.uid,
                          version: selected_case.version,
                          title,
                          lead_officer: leadOfficer,
                          alleged_violations: allegedViolations,
                          summary,
                          notes,
                        });
                        setEditing(false);
                      }}
                    >
                      Save Changes
                    </Button>
                  </Stack.Item>
                  <Stack.Item>
                    <Button icon="times" onClick={() => setEditing(false)}>
                      Cancel
                    </Button>
                  </Stack.Item>
                </Stack>
              </>
            ) : (
              <LabeledList>
                <LabeledList.Item label="Status">
                  {canEdit ? (
                    <Dropdown
                      width="200px"
                      selected={selected_case.status}
                      options={case_statuses}
                      onSelected={(val) =>
                        act('set_case_status', {
                          uid: selected_case.uid,
                          version: selected_case.version,
                          status: val,
                        })
                      }
                    />
                  ) : (
                    selected_case.status
                  )}
                </LabeledList.Item>
                <LabeledList.Item label="Lead Officer">
                  {selected_case.lead_officer}
                </LabeledList.Item>
                <LabeledList.Item label="Created">
                  {selected_case.created_at} by {selected_case.author_name}
                </LabeledList.Item>
                <LabeledList.Item label="Alleged Violations">
                  {selected_case.alleged_violations || 'None specified'}
                </LabeledList.Item>
                <LabeledList.Item label="Incident Summary">
                  <Box preserveWhitespace>
                    {selected_case.summary || 'No summary provided.'}
                  </Box>
                </LabeledList.Item>
                {Boolean(selected_case.notes) && (
                  <LabeledList.Item label="Service Notes">
                    <Box preserveWhitespace>{selected_case.notes}</Box>
                  </LabeledList.Item>
                )}
              </LabeledList>
            )}
          </Section>
        </Stack.Item>

        <Stack.Item>
          <Section
            title={`Participants (${selected_case.participants.length})`}
          >
            {selected_case.participants.length > 0 && (
              <Table mb={1}>
                <Table.Row header>
                  <Table.Cell>Name</Table.Cell>
                  <Table.Cell>Position</Table.Cell>
                  <Table.Cell>Role</Table.Cell>
                  <Table.Cell>Notes</Table.Cell>
                  {canEdit && <Table.Cell />}
                </Table.Row>
                {selected_case.participants.map((p) => (
                  <Table.Row key={p.uid}>
                    <Table.Cell bold>{p.name}</Table.Cell>
                    <Table.Cell color="label">{p.job}</Table.Cell>
                    <Table.Cell>{p.role}</Table.Cell>
                    <Table.Cell>{p.notes}</Table.Cell>
                    {canEdit && (
                      <Table.Cell textAlign="right">
                        <Button
                          compact
                          color="bad"
                          icon="trash"
                          onClick={() =>
                            act('remove_case_participant', {
                              case_uid: selected_case.uid,
                              participant_uid: p.uid,
                            })
                          }
                        />
                      </Table.Cell>
                    )}
                  </Table.Row>
                ))}
              </Table>
            )}
            {canEdit && (
              <Stack wrap g={0.5} align="center">
                <Stack.Item>
                  <Button
                    selected={partMode === 'crew'}
                    onClick={() => setPartMode('crew')}
                  >
                    Crew Record
                  </Button>
                  <Button
                    selected={partMode === 'custom'}
                    onClick={() => setPartMode('custom')}
                  >
                    Unregistered / Custom
                  </Button>
                </Stack.Item>
                {partMode === 'crew' ? (
                  <Stack.Item grow>
                    <Dropdown
                      width="100%"
                      placeholder="Select crew member..."
                      selected={partCrewUid ? String(partCrewUid) : ''}
                      options={crewOptions}
                      displayText={
                        crewOptions.find((o) => o.value === String(partCrewUid))
                          ?.displayText
                      }
                      onSelected={(val) => setPartCrewUid(Number(val))}
                    />
                  </Stack.Item>
                ) : (
                  <>
                    <Stack.Item>
                      <Input
                        placeholder="Name"
                        value={partCustomName}
                        onInput={(_, val) => setPartCustomName(val)}
                        onChange={(_, val) => setPartCustomName(val)}
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <Input
                        placeholder="Job / Affiliation"
                        value={partCustomJob}
                        onInput={(_, val) => setPartCustomJob(val)}
                        onChange={(_, val) => setPartCustomJob(val)}
                      />
                    </Stack.Item>
                  </>
                )}
                <Stack.Item>
                  <Dropdown
                    width="150px"
                    selected={partRole}
                    options={case_roles}
                    onSelected={(val) => setPartRole(val)}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Input
                    placeholder="Notes (optional)"
                    value={partNotes}
                    onInput={(_, val) => setPartNotes(val)}
                    onChange={(_, val) => setPartNotes(val)}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="plus"
                    color="good"
                    onClick={() => {
                      act('add_case_participant', {
                        case_uid: selected_case.uid,
                        crew_record_uid: partMode === 'crew' ? partCrewUid : 0,
                        custom_name: partCustomName,
                        custom_job: partCustomJob,
                        role: partRole,
                        notes: partNotes,
                      });
                      setPartCustomName('');
                      setPartCustomJob('');
                      setPartNotes('');
                    }}
                  >
                    Add
                  </Button>
                </Stack.Item>
              </Stack>
            )}
          </Section>
        </Stack.Item>

        <Stack.Item>
          <Section
            title={`Investigation Materials (${selected_case.materials.length})`}
          >
            {selected_case.materials.map((m) => (
              <Box
                key={m.uid}
                mb={1}
                p={0.75}
                backgroundColor="rgba(0,0,0,0.2)"
              >
                <Stack
                  align="center"
                  justify="space-between"
                  g={0.5}
                  wrap
                  mb={0.25}
                >
                  <Stack.Item bold minWidth={0}>
                    [{m.material_type}] {m.title}
                  </Stack.Item>
                  <Stack.Item minWidth={0}>
                    <Stack align="center" g={0.5}>
                      <Stack.Item
                        color="label"
                        fontSize={0.9}
                        style={{ overflowWrap: 'anywhere' }}
                      >
                        {m.author_name} — {m.created_at}
                      </Stack.Item>
                      {canEdit && (
                        <Stack.Item>
                          <Button.Confirm
                            compact
                            color="bad"
                            icon="trash"
                            tooltip="Delete material"
                            confirmContent="?"
                            onClick={() =>
                              act('remove_case_material', {
                                case_uid: selected_case.uid,
                                material_uid: m.uid,
                              })
                            }
                          />
                        </Stack.Item>
                      )}
                    </Stack>
                  </Stack.Item>
                </Stack>
                <Box preserveWhitespace>{m.content}</Box>
              </Box>
            ))}
            {canEdit && (
              <Stack vertical g={0.5} mt={0.5}>
                <Stack.Item>
                  <Stack g={0.5}>
                    <Stack.Item>
                      <Dropdown
                        width="160px"
                        selected={matType}
                        options={material_types}
                        onSelected={(val) => setMatType(val)}
                      />
                    </Stack.Item>
                    <Stack.Item grow>
                      <Input
                        fluid
                        placeholder="Material title (e.g. Witness Statement)"
                        value={matTitle}
                        onInput={(_, val) => setMatTitle(val)}
                        onChange={(_, val) => setMatTitle(val)}
                      />
                    </Stack.Item>
                  </Stack>
                </Stack.Item>
                <Stack.Item>
                  <TextArea
                    fluid
                    height="65px"
                    placeholder="Material contents..."
                    value={matContent}
                    onInput={(_, val) => setMatContent(val)}
                    onChange={(_, val) => setMatContent(val)}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="plus"
                    disabled={!matTitle.trim() || !matContent.trim()}
                    onClick={() => {
                      act('add_case_material', {
                        case_uid: selected_case.uid,
                        material_type: matType,
                        title: matTitle,
                        content: matContent,
                      });
                      setMatTitle('');
                      setMatContent('');
                    }}
                  >
                    Add Material
                  </Button>
                </Stack.Item>
              </Stack>
            )}
          </Section>
        </Stack.Item>

        <Stack.Item>
          <Stack g={1}>
            <Stack.Item grow basis={0}>
              <Section
                title={`Linked Warrants (${selected_case.linked_warrants.length})`}
                buttons={
                  canEdit && (
                    <Button
                      compact
                      icon="plus"
                      onClick={() => onCreateLinkedWarrant(selected_case.uid)}
                    >
                      New Warrant
                    </Button>
                  )
                }
              >
                {selected_case.linked_warrants.map((w) => (
                  <Stack
                    key={w.uid}
                    justify="space-between"
                    align="center"
                    mb={0.5}
                  >
                    <Stack.Item>
                      #{w.uid} {w.namewarrant} ({w.arrestsearch})
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        compact
                        onClick={() =>
                          act('select_warrant', {
                            uid: w.uid,
                            switch_tab: 1,
                          })
                        }
                      >
                        Open
                      </Button>
                      {canEdit && (
                        <Button
                          compact
                          icon="unlink"
                          onClick={() =>
                            act('unlink_warrant_from_case', {
                              case_uid: selected_case.uid,
                              warrant_uid: w.uid,
                            })
                          }
                        />
                      )}
                    </Stack.Item>
                  </Stack>
                ))}
                {canEdit && unlinkedWarrants.length > 0 && (
                  <Stack g={0.5} mt={0.5}>
                    <Stack.Item grow>
                      <Dropdown
                        width="100%"
                        placeholder="Link existing warrant..."
                        selected={linkWarrantUid ? String(linkWarrantUid) : ''}
                        options={unlinkedWarrants}
                        displayText={
                          unlinkedWarrants.find(
                            (o) => o.value === String(linkWarrantUid),
                          )?.displayText
                        }
                        onSelected={(val) => setLinkWarrantUid(Number(val))}
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="link"
                        disabled={!linkWarrantUid}
                        onClick={() => {
                          act('link_warrant_to_case', {
                            case_uid: selected_case.uid,
                            warrant_uid: linkWarrantUid,
                          });
                          setLinkWarrantUid(0);
                        }}
                      >
                        Link
                      </Button>
                    </Stack.Item>
                  </Stack>
                )}
              </Section>
            </Stack.Item>

            <Stack.Item grow basis={0}>
              <Section
                title={`Linked Punishments (${selected_case.linked_punishments.length})`}
                buttons={
                  canEdit && (
                    <Button
                      compact
                      icon="plus"
                      onClick={() =>
                        onCreateLinkedPunishment(selected_case.uid)
                      }
                    >
                      New Punishment
                    </Button>
                  )
                }
              >
                {selected_case.linked_punishments.map((p) => (
                  <Stack
                    key={p.uid}
                    justify="space-between"
                    align="center"
                    mb={0.5}
                  >
                    <Stack.Item>
                      #{p.uid} {p.offender_name} ({p.type} — {p.status})
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        compact
                        onClick={() =>
                          act('select_punishment', {
                            uid: p.uid,
                            switch_tab: 1,
                          })
                        }
                      >
                        Open
                      </Button>
                      {canEdit && (
                        <Button
                          compact
                          icon="unlink"
                          onClick={() =>
                            act('unlink_punishment_from_case', {
                              case_uid: selected_case.uid,
                              punishment_uid: p.uid,
                            })
                          }
                        />
                      )}
                    </Stack.Item>
                  </Stack>
                ))}
                {canEdit && unlinkedPunishments.length > 0 && (
                  <Stack g={0.5} mt={0.5}>
                    <Stack.Item grow>
                      <Dropdown
                        width="100%"
                        placeholder="Link existing punishment..."
                        selected={linkPunishUid ? String(linkPunishUid) : ''}
                        options={unlinkedPunishments}
                        displayText={
                          unlinkedPunishments.find(
                            (o) => o.value === String(linkPunishUid),
                          )?.displayText
                        }
                        onSelected={(val) => setLinkPunishUid(Number(val))}
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="link"
                        disabled={!linkPunishUid}
                        onClick={() => {
                          act('link_punishment_to_case', {
                            case_uid: selected_case.uid,
                            punishment_uid: linkPunishUid,
                          });
                          setLinkPunishUid(0);
                        }}
                      >
                        Link
                      </Button>
                    </Stack.Item>
                  </Stack>
                )}
              </Section>
            </Stack.Item>
          </Stack>
        </Stack.Item>

        <Stack.Item>
          <Section title="Case Activity Log">
            <Table>
              {selected_case.activity_log.map((entry, idx) => (
                <Table.Row key={idx}>
                  <Table.Cell color="label" collapsing>
                    {entry.timestamp}
                  </Table.Cell>
                  <Table.Cell bold collapsing>
                    {entry.action}
                  </Table.Cell>
                  <Table.Cell>{entry.details}</Table.Cell>
                  <Table.Cell color="label" textAlign="right">
                    {entry.author}
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table>
          </Section>
        </Stack.Item>
      </Stack>
    );
  }

  const query = search.trim().toLowerCase();
  const filteredCases = cases.filter((c) => {
    if (
      statusFilter === 'Active' &&
      (c.status === 'Closed' || c.status === 'Archived')
    ) {
      return false;
    }
    if (
      statusFilter !== 'Active' &&
      statusFilter !== 'All' &&
      c.status !== statusFilter
    ) {
      return false;
    }
    if (!query) return true;
    return (
      c.case_code.toLowerCase().includes(query) ||
      c.title.toLowerCase().includes(query) ||
      c.lead_officer.toLowerCase().includes(query)
    );
  });

  return (
    <Section
      title="Case Registry"
      fill
      scrollable
      buttons={
        canEdit && (
          <Button icon="plus" color="good" onClick={startCreate}>
            New Case
          </Button>
        )
      }
    >
      <Stack g={0.75} mb={1}>
        <Stack.Item grow>
          <Input
            fluid
            placeholder="Search by code, title, or lead officer..."
            value={search}
            onInput={(_, val) => setSearch(val)}
            onChange={(_, val) => setSearch(val)}
          />
        </Stack.Item>
        <Stack.Item>
          <Dropdown
            width="180px"
            selected={statusFilter}
            options={['Active', 'All', ...case_statuses]}
            onSelected={(val) => setStatusFilter(val)}
          />
        </Stack.Item>
      </Stack>

      {filteredCases.length === 0 ? (
        <Box color="label">No matching cases found.</Box>
      ) : (
        <Table>
          <Table.Row header>
            <Table.Cell>Code</Table.Cell>
            <Table.Cell>Title</Table.Cell>
            <Table.Cell>Lead Officer</Table.Cell>
            <Table.Cell>Status</Table.Cell>
            <Table.Cell textAlign="center">Linked</Table.Cell>
            <Table.Cell />
          </Table.Row>
          {filteredCases.map((c) => (
            <Table.Row key={c.uid}>
              <Table.Cell bold collapsing>
                {c.case_code}
              </Table.Cell>
              <Table.Cell>{c.title}</Table.Cell>
              <Table.Cell color="label">{c.lead_officer}</Table.Cell>
              <Table.Cell>{c.status}</Table.Cell>
              <Table.Cell textAlign="center" color="label">
                {c.participant_count}P / {c.warrant_count}W /{' '}
                {c.punishment_count}S
              </Table.Cell>
              <Table.Cell textAlign="right">
                <Button
                  compact
                  onClick={() => act('select_case', { uid: c.uid })}
                >
                  Open
                </Button>
              </Table.Cell>
            </Table.Row>
          ))}
        </Table>
      )}
    </Section>
  );
};
