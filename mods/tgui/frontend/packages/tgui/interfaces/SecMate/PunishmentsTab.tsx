import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Dropdown,
  Input,
  LabeledList,
  NumberInput,
  Section,
  Stack,
  Table,
  TextArea,
} from 'tgui-core/components';

import { useBackend } from '../../backend';
import { SecMateData } from './types';

type PunishmentsTabProps = {
  draftCaseUid?: number | null;
  onClearDraft?: () => void;
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'Served':
      return 'good';
    case 'Active':
      return 'average';
    case 'Voided':
      return 'bad';
    default:
      return 'label';
  }
};

export const PunishmentsTab = (props: PunishmentsTabProps) => {
  const { draftCaseUid, onClearDraft } = props;
  const { act, data } = useBackend<SecMateData>();
  const {
    permissions,
    punishments = [],
    selected_punishment,
    crew_list = [],
    cases = [],
    punishment_types = [],
    punishment_statuses = [],
    security_statuses = [],
    has_printer,
    currency_symbol = 'Cr',
  } = data;

  const canEdit = Boolean(permissions?.can_edit_security);
  const canSyncStatus = Boolean(permissions?.can_sync_criminal_status);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [editing, setEditing] = useState(false);
  const [editingUid, setEditingUid] = useState<number>(0);
  const [editingVersion, setEditingVersion] = useState<number>(1);
  const [subjectMode, setSubjectMode] = useState<'crew' | 'custom'>('crew');
  const [crewRecordUid, setCrewRecordUid] = useState<number>(0);
  const [offenderName, setOffenderName] = useState('');
  const [offenderJob, setOffenderJob] = useState('');
  const [punishmentType, setPunishmentType] = useState(
    punishment_types[0] || 'Warning',
  );
  const [charges, setCharges] = useState('');
  const [brigMinutes, setBrigMinutes] = useState<number>(0);
  const [fineAmount, setFineAmount] = useState<number>(0);
  const [notes, setNotes] = useState('');
  const [criminalStatus, setCriminalStatus] = useState(
    security_statuses[0] || 'None',
  );
  const [linkedCaseUid, setLinkedCaseUid] = useState<number>(0);

  useEffect(() => {
    if (draftCaseUid !== null && draftCaseUid !== undefined) {
      setEditing(true);
      setEditingUid(0);
      setEditingVersion(1);
      setSubjectMode('crew');
      setCrewRecordUid(0);
      setOffenderName('');
      setOffenderJob('');
      setPunishmentType(punishment_types[0] || 'Warning');
      setCharges('');
      setBrigMinutes(0);
      setFineAmount(0);
      setNotes('');
      setCriminalStatus(security_statuses[0] || 'None');
      setLinkedCaseUid(draftCaseUid);
      onClearDraft?.();
    }
  }, [draftCaseUid]);

  const startNew = () => {
    setEditing(true);
    setEditingUid(0);
    setEditingVersion(1);
    setSubjectMode('crew');
    setCrewRecordUid(0);
    setOffenderName('');
    setOffenderJob('');
    setPunishmentType(punishment_types[0] || 'Warning');
    setCharges('');
    setBrigMinutes(0);
    setFineAmount(0);
    setNotes('');
    setCriminalStatus(security_statuses[0] || 'None');
    setLinkedCaseUid(0);
  };

  const startEditExisting = () => {
    if (!selected_punishment) return;
    setEditing(true);
    setEditingUid(selected_punishment.uid);
    setEditingVersion(selected_punishment.version);
    setSubjectMode('custom');
    setCrewRecordUid(0);
    setOffenderName(selected_punishment.offender_name);
    setOffenderJob(selected_punishment.offender_job);
    setPunishmentType(selected_punishment.type);
    setCharges(selected_punishment.charges);
    setBrigMinutes(Number(selected_punishment.brig_minutes) || 0);
    setFineAmount(Number(selected_punishment.fine_amount) || 0);
    setNotes(selected_punishment.notes || '');
    setCriminalStatus(
      selected_punishment.criminal_status || security_statuses[0] || 'None',
    );
    setLinkedCaseUid(selected_punishment.linked_case_uid || 0);
  };

  const crewOptions = crew_list.map((cr) => ({
    displayText: `${cr.name} (${cr.job})`,
    value: String(cr.uid),
  }));
  const caseOptions = [
    { displayText: 'None (Standalone Punishment)', value: '0' },
    ...cases.map((c) => ({
      displayText: `${c.case_code}: ${c.title}`,
      value: String(c.uid),
    })),
  ];

  if (editing) {
    return (
      <Section
        title={
          editingUid
            ? `Edit Punishment #${editingUid}`
            : 'Register New Punishment'
        }
        buttons={
          <Button icon="times" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        }
      >
        <LabeledList>
          <LabeledList.Item label="Offender Source">
            <Button
              selected={subjectMode === 'crew'}
              onClick={() => setSubjectMode('crew')}
            >
              Crew Records
            </Button>
            <Button
              selected={subjectMode === 'custom'}
              onClick={() => setSubjectMode('custom')}
            >
              Manual / Unknown
            </Button>
          </LabeledList.Item>
          {subjectMode === 'crew' ? (
            <LabeledList.Item label="Offender">
              <Dropdown
                width="100%"
                placeholder="Select from crew records..."
                selected={crewRecordUid ? String(crewRecordUid) : ''}
                options={crewOptions}
                displayText={
                  crewOptions.find((o) => o.value === String(crewRecordUid))
                    ?.displayText
                }
                onSelected={(val) => {
                  const uidNum = Number(val);
                  setCrewRecordUid(uidNum);
                  const found = crew_list.find((c) => c.uid === uidNum);
                  if (found) {
                    setOffenderName(found.name);
                    setOffenderJob(found.job);
                  }
                }}
              />
            </LabeledList.Item>
          ) : (
            <>
              <LabeledList.Item label="Offender Name">
                <Input
                  fluid
                  value={offenderName}
                  onInput={(_, val) => setOffenderName(val)}
                  onChange={(_, val) => setOffenderName(val)}
                />
              </LabeledList.Item>
              <LabeledList.Item label="Position">
                <Input
                  fluid
                  value={offenderJob}
                  onInput={(_, val) => setOffenderJob(val)}
                  onChange={(_, val) => setOffenderJob(val)}
                />
              </LabeledList.Item>
            </>
          )}
          <LabeledList.Item label="Punishment Type">
            <Dropdown
              width="220px"
              selected={punishmentType}
              options={punishment_types}
              onSelected={(val) => setPunishmentType(val)}
            />
          </LabeledList.Item>
          <LabeledList.Item label="Charges">
            <TextArea
              fluid
              height="80px"
              value={charges}
              placeholder="Specify charges..."
              onInput={(_, val) => setCharges(val)}
              onChange={(_, val) => setCharges(val)}
            />
          </LabeledList.Item>
          <LabeledList.Item label="Brig Sentence (min)">
            <NumberInput
              minValue={0}
              maxValue={240}
              step={1}
              value={brigMinutes}
              onChange={(val) => setBrigMinutes(val)}
            />
          </LabeledList.Item>
          <LabeledList.Item label={`Fine Amount (${currency_symbol})`}>
            <NumberInput
              minValue={0}
              maxValue={1000000}
              step={10}
              value={fineAmount}
              onChange={(val) => setFineAmount(val)}
            />
          </LabeledList.Item>
          <LabeledList.Item label="Criminal Status">
            <Dropdown
              width="220px"
              selected={criminalStatus}
              options={security_statuses}
              onSelected={(val) => setCriminalStatus(val)}
            />
          </LabeledList.Item>
          <LabeledList.Item label="Notes">
            <TextArea
              fluid
              height="60px"
              value={notes}
              placeholder="Additional notes..."
              onInput={(_, val) => setNotes(val)}
              onChange={(_, val) => setNotes(val)}
            />
          </LabeledList.Item>
          <LabeledList.Item label="Linked Case">
            <Dropdown
              width="100%"
              selected={String(linkedCaseUid || 0)}
              options={caseOptions}
              displayText={
                caseOptions.find((o) => o.value === String(linkedCaseUid || 0))
                  ?.displayText
              }
              onSelected={(val) => setLinkedCaseUid(Number(val))}
            />
          </LabeledList.Item>
        </LabeledList>
        <Box mt={1}>
          <Button
            icon="save"
            color="good"
            disabled={!canEdit}
            onClick={() => {
              act('save_punishment', {
                uid: editingUid,
                version: editingVersion,
                crew_record_uid: subjectMode === 'crew' ? crewRecordUid : 0,
                offender_name: offenderName,
                offender_job: offenderJob,
                type: punishmentType,
                charges,
                brig_minutes: brigMinutes,
                fine_amount: fineAmount,
                notes,
                criminal_status: criminalStatus,
                linked_case_uid: linkedCaseUid,
              });
              setEditing(false);
            }}
          >
            Save Punishment
          </Button>
        </Box>
      </Section>
    );
  }

  if (selected_punishment) {
    const isFine = selected_punishment.type === 'Fine';
    const fineNum = Number(selected_punishment.fine_amount) || 0;
    return (
      <Section
        title={`Punishment #${selected_punishment.uid} — ${selected_punishment.offender_name}`}
        buttons={
          <Stack g={0.5}>
            {canEdit && (
              <Stack.Item>
                <Button icon="edit" onClick={startEditExisting}>
                  Edit
                </Button>
              </Stack.Item>
            )}
            <Stack.Item>
              <Button
                icon="print"
                disabled={!has_printer}
                onClick={() =>
                  act('print_punishment', { uid: selected_punishment.uid })
                }
              >
                Print
              </Button>
            </Stack.Item>
            <Stack.Item>
              <Button
                icon="arrow-left"
                onClick={() => act('select_punishment', { uid: 0 })}
              >
                Back
              </Button>
            </Stack.Item>
          </Stack>
        }
      >
        <LabeledList>
          <LabeledList.Item label="Offender">
            {selected_punishment.offender_name} (
            {selected_punishment.offender_job})
          </LabeledList.Item>
          <LabeledList.Item label="Type">
            {selected_punishment.type}
          </LabeledList.Item>
          <LabeledList.Item label="Status">
            {canEdit ? (
              <Dropdown
                width="180px"
                selected={selected_punishment.status}
                options={punishment_statuses}
                onSelected={(val) =>
                  act('set_punishment_status', {
                    uid: selected_punishment.uid,
                    status: val,
                  })
                }
              />
            ) : (
              <Box color={getStatusColor(selected_punishment.status)}>
                {selected_punishment.status}
              </Box>
            )}
          </LabeledList.Item>
          <LabeledList.Item label="Charges">
            <Box preserveWhitespace>{selected_punishment.charges}</Box>
          </LabeledList.Item>
          {Boolean(selected_punishment.brig_minutes) && (
            <LabeledList.Item label="Brig Sentence">
              {selected_punishment.brig_minutes} minutes
            </LabeledList.Item>
          )}
          {fineNum > 0 && (
            <LabeledList.Item label="Fine">
              <Stack align="center" g={1}>
                <Stack.Item>
                  {currency_symbol}
                  {fineNum}
                </Stack.Item>
                <Stack.Item
                  color={selected_punishment.fine_paid ? 'good' : 'bad'}
                >
                  [{selected_punishment.fine_payment_status}]
                </Stack.Item>
                {canEdit && isFine && !selected_punishment.fine_paid && (
                  <Stack.Item>
                    <Button
                      compact
                      icon="credit-card"
                      onClick={() =>
                        act('collect_fine', { uid: selected_punishment.uid })
                      }
                    >
                      Collect Fine
                    </Button>
                  </Stack.Item>
                )}
              </Stack>
            </LabeledList.Item>
          )}
          <LabeledList.Item label="Criminal Status">
            <Stack align="center" g={1}>
              <Stack.Item>{selected_punishment.criminal_status}</Stack.Item>
              {canSyncStatus && (
                <Stack.Item>
                  <Button
                    compact
                    icon="sync"
                    onClick={() =>
                      act('sync_criminal_status', {
                        uid: selected_punishment.uid,
                      })
                    }
                  >
                    Sync to Crew Record
                  </Button>
                </Stack.Item>
              )}
            </Stack>
          </LabeledList.Item>
          {Boolean(selected_punishment.notes) && (
            <LabeledList.Item label="Notes">
              <Box preserveWhitespace>{selected_punishment.notes}</Box>
            </LabeledList.Item>
          )}
          <LabeledList.Item label="Issued">
            {selected_punishment.issued}
          </LabeledList.Item>
          <LabeledList.Item label="Authorized By">
            <Box
              color={
                selected_punishment.authorized_by === 'Unauthorized'
                  ? 'average'
                  : 'good'
              }
            >
              {selected_punishment.authorized_by}
            </Box>
          </LabeledList.Item>
          <LabeledList.Item label="Linked Case">
            {selected_punishment.linked_case_code ? (
              <Button
                compact
                onClick={() =>
                  act('select_case', {
                    uid: selected_punishment.linked_case_uid,
                    switch_tab: 1,
                  })
                }
              >
                {selected_punishment.linked_case_code}
              </Button>
            ) : (
              'None'
            )}
          </LabeledList.Item>
        </LabeledList>

        {canEdit && (
          <Stack g={0.5} mt={1}>
            <Stack.Item>
              <Button
                icon="check"
                color="good"
                onClick={() =>
                  act('authorize_punishment', { uid: selected_punishment.uid })
                }
              >
                Authorize
              </Button>
            </Stack.Item>
            <Stack.Item>
              <Button
                icon="trash"
                color="bad"
                onClick={() =>
                  act('delete_punishment', { uid: selected_punishment.uid })
                }
              >
                Delete
              </Button>
            </Stack.Item>
          </Stack>
        )}
      </Section>
    );
  }

  const query = search.trim().toLowerCase();
  const filtered = punishments.filter((p) => {
    if (statusFilter !== 'All' && p.status !== statusFilter) return false;
    if (!query) return true;
    return (
      p.offender_name.toLowerCase().includes(query) ||
      p.type.toLowerCase().includes(query) ||
      p.charges_short.toLowerCase().includes(query)
    );
  });

  return (
    <Section
      title="Punishment Registry"
      fill
      scrollable
      buttons={
        canEdit && (
          <Button icon="plus" color="good" onClick={startNew}>
            Register Punishment
          </Button>
        )
      }
    >
      <Stack g={0.75} mb={1}>
        <Stack.Item grow>
          <Input
            fluid
            placeholder="Filter by offender, type, or charges..."
            value={search}
            onInput={(_, val) => setSearch(val)}
            onChange={(_, val) => setSearch(val)}
          />
        </Stack.Item>
        <Stack.Item>
          <Dropdown
            width="160px"
            selected={statusFilter}
            options={['All', ...punishment_statuses]}
            onSelected={(val) => setStatusFilter(val)}
          />
        </Stack.Item>
      </Stack>

      {filtered.length === 0 ? (
        <Box color="label">No punishment records found.</Box>
      ) : (
        <Table>
          <Table.Row header>
            <Table.Cell>Offender</Table.Cell>
            <Table.Cell>Type</Table.Cell>
            <Table.Cell>Charges</Table.Cell>
            <Table.Cell>Status</Table.Cell>
            <Table.Cell>Issued</Table.Cell>
            <Table.Cell />
          </Table.Row>
          {filtered.map((p) => (
            <Table.Row key={p.uid}>
              <Table.Cell bold>{p.offender_name}</Table.Cell>
              <Table.Cell>{p.type}</Table.Cell>
              <Table.Cell>{p.charges_short}</Table.Cell>
              <Table.Cell color={getStatusColor(p.status)}>
                {p.status}
              </Table.Cell>
              <Table.Cell color="label">{p.issued}</Table.Cell>
              <Table.Cell textAlign="right">
                <Button
                  compact
                  onClick={() => act('select_punishment', { uid: p.uid })}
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
