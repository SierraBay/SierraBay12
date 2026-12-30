import { useState } from 'react';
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
} from 'tgui-core/components';

import { useBackend } from '../../backend';
import { sanitizePencodeHtml } from '../../sanitize';
import { SecMateData } from './types';

export const PersonnelTab = () => {
  const { act, data } = useBackend<SecMateData>();
  const {
    permissions,
    crew_list = [],
    selected_person,
    security_statuses = [],
  } = data;

  const [search, setSearch] = useState('');
  const canViewPersonnel = Boolean(permissions?.can_view_personnel);
  const canSyncStatus = Boolean(permissions?.can_sync_criminal_status);

  if (!canViewPersonnel) {
    return (
      <Section title="Personnel Lookup">
        <NoticeBox danger>
          Access Denied: Security records access is required to view personnel
          dossiers.
        </NoticeBox>
      </Section>
    );
  }

  if (selected_person) {
    return (
      <Stack vertical fill g={1}>
        <Stack.Item>
          <Section
            title={`${selected_person.name} — ${selected_person.job}`}
            buttons={
              <Button
                icon="arrow-left"
                onClick={() => act('select_person', { uid: 0 })}
              >
                Back to Directory
              </Button>
            }
          >
            <Stack g={1.5}>
              {Boolean(selected_person.photo_front) && (
                <Stack.Item>
                  <img
                    src={`data:image/png;base64,${selected_person.photo_front}`}
                    width={96}
                    height={96}
                    style={{ imageRendering: 'pixelated' }}
                  />
                </Stack.Item>
              )}
              <Stack.Item grow>
                <LabeledList>
                  <LabeledList.Item label="Name">
                    {selected_person.name}
                  </LabeledList.Item>
                  <LabeledList.Item label="Position">
                    {selected_person.job}
                  </LabeledList.Item>
                  <LabeledList.Item label="Criminal Status">
                    {canSyncStatus ? (
                      <Dropdown
                        width="200px"
                        selected={selected_person.criminal_status}
                        options={security_statuses}
                        onSelected={(val) =>
                          act('sync_criminal_status', {
                            crew_record_uid: selected_person.uid,
                            criminal_status: val,
                          })
                        }
                      />
                    ) : (
                      selected_person.criminal_status
                    )}
                  </LabeledList.Item>
                  {Boolean(selected_person.sec_record) && (
                    <LabeledList.Item label="Security Notes">
                      <Box
                        preserveWhitespace
                        className="PencodeContent"
                        dangerouslySetInnerHTML={{
                          __html: sanitizePencodeHtml(
                            selected_person.sec_record,
                            undefined,
                            ['class', 'background'],
                          ),
                        }}
                      />
                    </LabeledList.Item>
                  )}
                </LabeledList>
              </Stack.Item>
            </Stack>
          </Section>
        </Stack.Item>

        {selected_person.active_timers.length > 0 && (
          <Stack.Item>
            <Section title="Active Brig Sentences">
              <Table>
                {selected_person.active_timers.map((t) => (
                  <Table.Row key={t.cell}>
                    <Table.Cell bold>{t.cell}</Table.Cell>
                    <Table.Cell textAlign="right" color="average">
                      {t.timeleft}s remaining
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table>
            </Section>
          </Stack.Item>
        )}

        <Stack.Item>
          <Stack g={1}>
            <Stack.Item grow basis={0}>
              <Section
                title={`Related Cases (${selected_person.cases.length})`}
              >
                {selected_person.cases.length === 0 ? (
                  <Box color="label">No linked cases.</Box>
                ) : (
                  <Table>
                    {selected_person.cases.map((c) => (
                      <Table.Row key={c.uid}>
                        <Table.Cell bold>{c.case_code}</Table.Cell>
                        <Table.Cell>{c.role}</Table.Cell>
                        <Table.Cell color="label">{c.status}</Table.Cell>
                        <Table.Cell textAlign="right">
                          <Button
                            compact
                            onClick={() =>
                              act('select_case', {
                                uid: c.uid,
                                switch_tab: 1,
                              })
                            }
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

            <Stack.Item grow basis={0}>
              <Section title={`Warrants (${selected_person.warrants.length})`}>
                {selected_person.warrants.length === 0 ? (
                  <Box color="label">No warrants on file.</Box>
                ) : (
                  <Table>
                    {selected_person.warrants.map((w) => (
                      <Table.Row key={w.uid}>
                        <Table.Cell bold>{w.arrestsearch}</Table.Cell>
                        <Table.Cell>
                          {w.archived ? 'Archived' : w.auth}
                        </Table.Cell>
                        <Table.Cell textAlign="right">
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
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table>
                )}
              </Section>
            </Stack.Item>
          </Stack>
        </Stack.Item>

        <Stack.Item>
          <Section
            title={`Punishment History (${selected_person.punishments.length})`}
          >
            {selected_person.punishments.length === 0 ? (
              <Box color="label">No punishments recorded.</Box>
            ) : (
              <Table>
                <Table.Row header>
                  <Table.Cell>Type</Table.Cell>
                  <Table.Cell>Charges</Table.Cell>
                  <Table.Cell>Status</Table.Cell>
                  <Table.Cell>Issued</Table.Cell>
                  <Table.Cell />
                </Table.Row>
                {selected_person.punishments.map((p) => (
                  <Table.Row key={p.uid}>
                    <Table.Cell bold>{p.type}</Table.Cell>
                    <Table.Cell>{p.charges}</Table.Cell>
                    <Table.Cell>{p.status}</Table.Cell>
                    <Table.Cell color="label">{p.issued}</Table.Cell>
                    <Table.Cell textAlign="right">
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
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table>
            )}
          </Section>
        </Stack.Item>
      </Stack>
    );
  }

  const query = search.trim().toLowerCase();
  const filtered = crew_list.filter((cr) => {
    if (!query) return true;
    return (
      cr.name.toLowerCase().includes(query) ||
      cr.job.toLowerCase().includes(query) ||
      (cr.criminal_status || '').toLowerCase().includes(query)
    );
  });

  return (
    <Section title="Personnel Directory" fill scrollable>
      <Input
        fluid
        mb={1}
        placeholder="Search personnel by name, position, or criminal status..."
        value={search}
        onInput={(_, val) => setSearch(val)}
        onChange={(_, val) => setSearch(val)}
      />
      {filtered.length === 0 ? (
        <Box color="label">No matching personnel found.</Box>
      ) : (
        <Table>
          <Table.Row header>
            <Table.Cell>Name</Table.Cell>
            <Table.Cell>Position</Table.Cell>
            <Table.Cell>Criminal Status</Table.Cell>
            <Table.Cell />
          </Table.Row>
          {filtered.map((cr) => (
            <Table.Row key={cr.uid}>
              <Table.Cell bold>{cr.name}</Table.Cell>
              <Table.Cell color="label">{cr.job}</Table.Cell>
              <Table.Cell>{cr.criminal_status || 'Unknown'}</Table.Cell>
              <Table.Cell textAlign="right">
                <Button
                  compact
                  onClick={() => act('select_person', { uid: cr.uid })}
                >
                  Inspect
                </Button>
              </Table.Cell>
            </Table.Row>
          ))}
        </Table>
      )}
    </Section>
  );
};
