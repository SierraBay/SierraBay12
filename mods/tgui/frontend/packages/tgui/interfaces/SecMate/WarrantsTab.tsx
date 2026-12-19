import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Dropdown,
  Input,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
  Table,
  TextArea,
} from 'tgui-core/components';

import { useBackend } from '../../backend';
import { SecMateData } from './types';

type WarrantsTabProps = {
  draftRequest?: { wtype: 'arrest' | 'search'; caseUid?: number } | null;
  onClearDraftRequest?: () => void;
};

export const WarrantsTab = (props: WarrantsTabProps) => {
  const { draftRequest, onClearDraftRequest } = props;
  const { act, data } = useBackend<SecMateData>();
  const {
    permissions,
    warrants = [],
    selected_warrant,
    crew_list = [],
    cases = [],
    has_printer,
    station_name,
    system_name,
  } = data;

  const canEdit = Boolean(permissions?.can_edit_security);
  const canGrantAccess = Boolean(permissions?.can_grant_warrant_access);

  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(false);
  const [editingUid, setEditingUid] = useState<number>(0);
  const [editingVersion, setEditingVersion] = useState<number>(1);
  const [subjectMode, setSubjectMode] = useState<'crew' | 'custom'>('crew');
  const [crewRecordUid, setCrewRecordUid] = useState<number>(0);
  const [nameWarrant, setNameWarrant] = useState('');
  const [jobWarrant, setJobWarrant] = useState('');
  const [warrantType, setWarrantType] = useState<'arrest' | 'search'>('arrest');
  const [charges, setCharges] = useState('');
  const [linkedCaseUid, setLinkedCaseUid] = useState<number>(0);

  useEffect(() => {
    if (draftRequest) {
      setEditing(true);
      setEditingUid(0);
      setEditingVersion(1);
      setSubjectMode('crew');
      setCrewRecordUid(0);
      setNameWarrant('');
      setJobWarrant('');
      setWarrantType(draftRequest.wtype);
      setCharges('');
      setLinkedCaseUid(draftRequest.caseUid || 0);
      onClearDraftRequest?.();
    }
  }, [draftRequest]);

  const startNew = (wtype: 'arrest' | 'search') => {
    setEditing(true);
    setEditingUid(0);
    setEditingVersion(1);
    setSubjectMode('crew');
    setCrewRecordUid(0);
    setNameWarrant('');
    setJobWarrant('');
    setWarrantType(wtype);
    setCharges('');
    setLinkedCaseUid(0);
  };

  const startEditExisting = () => {
    if (!selected_warrant) return;
    setEditing(true);
    setEditingUid(selected_warrant.uid);
    setEditingVersion(selected_warrant.version);
    setSubjectMode('custom');
    setCrewRecordUid(0);
    setNameWarrant(selected_warrant.namewarrant);
    setJobWarrant(selected_warrant.jobwarrant);
    setWarrantType(
      selected_warrant.arrestsearch === 'search' ? 'search' : 'arrest',
    );
    setCharges(selected_warrant.charges);
    setLinkedCaseUid(selected_warrant.linked_case_uid || 0);
  };

  const crewOptions = crew_list.map((cr) => ({
    displayText: `${cr.name} (${cr.job})`,
    value: String(cr.uid),
  }));
  const caseOptions = [
    { displayText: 'None (Standalone Warrant)', value: '0' },
    ...cases.map((c) => ({
      displayText: `${c.case_code}: ${c.title}`,
      value: String(c.uid),
    })),
  ];

  if (editing) {
    return (
      <Section
        title={editingUid ? `Edit Warrant #${editingUid}` : 'New Warrant'}
        buttons={
          <Button icon="times" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        }
      >
        {editingUid > 0 && selected_warrant?.auth !== 'Unauthorized' && (
          <NoticeBox info mb={1}>
            Modifying subject, type, or charges on an authorized warrant will
            revoke its authorization and require re-authorization.
          </NoticeBox>
        )}
        <LabeledList>
          <LabeledList.Item label="Warrant Type">
            <Button
              selected={warrantType === 'arrest'}
              onClick={() => setWarrantType('arrest')}
            >
              Arrest Warrant
            </Button>
            <Button
              selected={warrantType === 'search'}
              onClick={() => setWarrantType('search')}
            >
              Search Warrant
            </Button>
          </LabeledList.Item>
          <LabeledList.Item label="Suspect Source">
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
            <LabeledList.Item label="Crew Member">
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
                    setNameWarrant(found.name);
                    setJobWarrant(found.job);
                  }
                }}
              />
            </LabeledList.Item>
          ) : (
            <>
              <LabeledList.Item
                label={
                  warrantType === 'search' ? 'Suspect / Location' : 'Suspect'
                }
              >
                <Input
                  fluid
                  value={nameWarrant}
                  placeholder="Suspect name or search location"
                  onInput={(_, val) => setNameWarrant(val)}
                  onChange={(_, val) => setNameWarrant(val)}
                />
              </LabeledList.Item>
              <LabeledList.Item label="Position">
                <Input
                  fluid
                  value={jobWarrant}
                  placeholder="Job or N/A"
                  onInput={(_, val) => setJobWarrant(val)}
                  onChange={(_, val) => setJobWarrant(val)}
                />
              </LabeledList.Item>
            </>
          )}
          <LabeledList.Item
            label={warrantType === 'search' ? 'Reason' : 'Charges'}
          >
            <TextArea
              fluid
              height="90px"
              value={charges}
              placeholder="Enter charges or search justification..."
              onInput={(_, val) => setCharges(val)}
              onChange={(_, val) => setCharges(val)}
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
              act('save_warrant', {
                uid: editingUid,
                version: editingVersion,
                arrestsearch: warrantType,
                crew_record_uid: subjectMode === 'crew' ? crewRecordUid : 0,
                namewarrant: nameWarrant,
                jobwarrant: jobWarrant,
                charges,
                linked_case_uid: linkedCaseUid,
              });
              setEditing(false);
            }}
          >
            Save Warrant
          </Button>
        </Box>
      </Section>
    );
  }

  if (selected_warrant) {
    const isAuth = selected_warrant.auth !== 'Unauthorized';
    const isIdAuth = selected_warrant.idauth !== 'Unauthorized';
    return (
      <Stack vertical fill g={1}>
        <Stack.Item>
          <Section
            title={`${selected_warrant.arrestsearch === 'arrest' ? 'Arrest' : 'Search'} Warrant #${selected_warrant.uid}`}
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
                      act('print_warrant', { uid: selected_warrant.uid })
                    }
                  >
                    Print
                  </Button>
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="arrow-left"
                    onClick={() => act('select_warrant', { uid: 0 })}
                  >
                    Back
                  </Button>
                </Stack.Item>
              </Stack>
            }
          >
            <LabeledList>
              <LabeledList.Item
                label={
                  selected_warrant.arrestsearch === 'search'
                    ? 'Suspect / Location'
                    : 'Suspect'
                }
              >
                {selected_warrant.namewarrant}
              </LabeledList.Item>
              <LabeledList.Item label="Position">
                {selected_warrant.jobwarrant}
              </LabeledList.Item>
              <LabeledList.Item
                label={
                  selected_warrant.arrestsearch === 'search'
                    ? 'Reason'
                    : 'Charges'
                }
              >
                <Box preserveWhitespace>{selected_warrant.charges}</Box>
              </LabeledList.Item>
              <LabeledList.Item label="Authorization">
                <Box color={isAuth ? 'good' : 'average'}>
                  {selected_warrant.auth}
                </Box>
              </LabeledList.Item>
              {selected_warrant.arrestsearch === 'arrest' && (
                <LabeledList.Item label="Access Authorization">
                  <Box color={isIdAuth ? 'good' : 'label'}>
                    {selected_warrant.idauth}
                  </Box>
                  {selected_warrant.access_names.length > 0 && (
                    <Box color="label" fontSize={0.9}>
                      Granted: {selected_warrant.access_names.join(', ')}
                    </Box>
                  )}
                </LabeledList.Item>
              )}
              <LabeledList.Item label="Linked Case">
                {selected_warrant.linked_case_code ? (
                  <Button
                    compact
                    onClick={() =>
                      act('select_case', {
                        uid: selected_warrant.linked_case_uid,
                        switch_tab: 1,
                      })
                    }
                  >
                    {selected_warrant.linked_case_code}
                  </Button>
                ) : (
                  'None'
                )}
              </LabeledList.Item>
            </LabeledList>

            {canEdit && (
              <Stack wrap g={0.5} mt={1}>
                <Stack.Item>
                  <Button
                    icon="check"
                    color="good"
                    onClick={() =>
                      act('authorize_warrant', { uid: selected_warrant.uid })
                    }
                  >
                    Authorize Warrant
                  </Button>
                </Stack.Item>
                {selected_warrant.arrestsearch === 'arrest' &&
                  canGrantAccess && (
                    <Stack.Item>
                      <Button
                        icon="id-card"
                        onClick={() =>
                          act('grant_warrant_access', {
                            uid: selected_warrant.uid,
                          })
                        }
                      >
                        Authorize Warrant Access
                      </Button>
                    </Stack.Item>
                  )}
                <Stack.Item>
                  <Button
                    icon={selected_warrant.archived ? 'undo' : 'archive'}
                    onClick={() =>
                      act('archive_warrant', {
                        uid: selected_warrant.uid,
                        archived: selected_warrant.archived ? 0 : 1,
                      })
                    }
                  >
                    {selected_warrant.archived ? 'Restore' : 'Archive'}
                  </Button>
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="trash"
                    color="bad"
                    onClick={() =>
                      act('delete_warrant', { uid: selected_warrant.uid })
                    }
                  >
                    Delete
                  </Button>
                </Stack.Item>
              </Stack>
            )}
          </Section>
        </Stack.Item>

        <Stack.Item>
          <Section title="Document Preview">
            <Box
              p={1}
              backgroundColor="rgba(0,0,0,0.25)"
              style={{ fontFamily: 'monospace' }}
            >
              <Box bold textAlign="center" mb={0.5}>
                {station_name || 'Station'}{' '}
                {selected_warrant.arrestsearch === 'arrest'
                  ? 'Arrest'
                  : 'Search'}{' '}
                Warrant
              </Box>
              <Box>System: {system_name || 'N/A'}</Box>
              <Box>Warrant: #{selected_warrant.uid}</Box>
              <Box>
                {selected_warrant.arrestsearch === 'search'
                  ? 'Suspect Name / Location'
                  : 'Suspect Name'}
                : {selected_warrant.namewarrant}
              </Box>
              <Box>Position: {selected_warrant.jobwarrant}</Box>
              <Box>
                {selected_warrant.arrestsearch === 'search'
                  ? 'Reason'
                  : 'Charges'}
                : {selected_warrant.charges}
              </Box>
              <Box>
                Linked Case: {selected_warrant.linked_case_code || 'None'}
              </Box>
              <Box mt={0.5}>Authorized by: {selected_warrant.auth}</Box>
              {selected_warrant.arrestsearch !== 'search' && (
                <Box>Access authorized by: {selected_warrant.idauth}</Box>
              )}
            </Box>
          </Section>
        </Stack.Item>
      </Stack>
    );
  }

  const query = search.trim().toLowerCase();
  const activeWarrants = warrants.filter((w) => {
    if (w.archived) return false;
    if (!query) return true;
    return (
      w.namewarrant.toLowerCase().includes(query) ||
      w.charges_short.toLowerCase().includes(query) ||
      w.arrestsearch.toLowerCase().includes(query)
    );
  });
  const arrestWarrants = activeWarrants.filter(
    (w) => w.arrestsearch === 'arrest',
  );
  const searchWarrants = activeWarrants.filter(
    (w) => w.arrestsearch === 'search',
  );

  return (
    <Stack vertical fill g={1}>
      <Stack.Item>
        <Section
          title="Warrants"
          buttons={
            canEdit && (
              <Stack g={0.5}>
                <Stack.Item>
                  <Button
                    icon="gavel"
                    color="good"
                    onClick={() => startNew('arrest')}
                  >
                    New Arrest Warrant
                  </Button>
                </Stack.Item>
                <Stack.Item>
                  <Button icon="search" onClick={() => startNew('search')}>
                    New Search Warrant
                  </Button>
                </Stack.Item>
              </Stack>
            )
          }
        >
          <Input
            fluid
            placeholder="Filter warrants by name or charges..."
            value={search}
            onInput={(_, val) => setSearch(val)}
            onChange={(_, val) => setSearch(val)}
          />
        </Section>
      </Stack.Item>

      <Stack.Item grow>
        <Section title={`Arrest Warrants (${arrestWarrants.length})`}>
          {arrestWarrants.length === 0 ? (
            <Box color="label">No active arrest warrants.</Box>
          ) : (
            <Table>
              <Table.Row header>
                <Table.Cell>Suspect</Table.Cell>
                <Table.Cell>Charges</Table.Cell>
                <Table.Cell>Authorization</Table.Cell>
                <Table.Cell />
              </Table.Row>
              {arrestWarrants.map((w) => (
                <Table.Row key={w.uid}>
                  <Table.Cell bold>{w.namewarrant}</Table.Cell>
                  <Table.Cell>{w.charges_short}</Table.Cell>
                  <Table.Cell
                    color={w.auth === 'Unauthorized' ? 'average' : 'good'}
                  >
                    {w.auth}
                  </Table.Cell>
                  <Table.Cell textAlign="right">
                    <Button
                      compact
                      onClick={() => act('select_warrant', { uid: w.uid })}
                    >
                      Open
                    </Button>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table>
          )}
        </Section>
      </Stack.Item>

      <Stack.Item grow>
        <Section title={`Search Warrants (${searchWarrants.length})`}>
          {searchWarrants.length === 0 ? (
            <Box color="label">No active search warrants.</Box>
          ) : (
            <Table>
              <Table.Row header>
                <Table.Cell>Suspect / Location</Table.Cell>
                <Table.Cell>Reason</Table.Cell>
                <Table.Cell>Authorization</Table.Cell>
                <Table.Cell />
              </Table.Row>
              {searchWarrants.map((w) => (
                <Table.Row key={w.uid}>
                  <Table.Cell bold>{w.namewarrant}</Table.Cell>
                  <Table.Cell>{w.charges_short}</Table.Cell>
                  <Table.Cell
                    color={w.auth === 'Unauthorized' ? 'average' : 'good'}
                  >
                    {w.auth}
                  </Table.Cell>
                  <Table.Cell textAlign="right">
                    <Button
                      compact
                      onClick={() => act('select_warrant', { uid: w.uid })}
                    >
                      Open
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
