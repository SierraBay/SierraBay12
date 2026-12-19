import { useState } from 'react';
import {
  Box,
  Button,
  Dropdown,
  Input,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';

import { useBackend } from '../../backend';
import { SecMateData } from './types';

export const ArchiveTab = () => {
  const { act, data } = useBackend<SecMateData>();
  const { permissions, cases = [], warrants = [] } = data;

  const canEdit = Boolean(permissions?.can_edit_security);
  const canViewCases = Boolean(permissions?.can_view_cases);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');

  const archivedCases = canViewCases
    ? cases.filter((c) => c.status === 'Closed' || c.status === 'Archived')
    : [];
  const archivedWarrants = warrants.filter((w) => Boolean(w.archived));

  const query = search.trim().toLowerCase();

  const matchingCases =
    typeFilter === 'Warrants'
      ? []
      : archivedCases.filter((c) => {
          if (!query) return true;
          return (
            c.case_code.toLowerCase().includes(query) ||
            c.title.toLowerCase().includes(query) ||
            c.status.toLowerCase().includes(query) ||
            c.lead_officer.toLowerCase().includes(query)
          );
        });

  const matchingWarrants =
    typeFilter === 'Cases'
      ? []
      : archivedWarrants.filter((w) => {
          if (!query) return true;
          return (
            String(w.uid).includes(query) ||
            w.namewarrant.toLowerCase().includes(query) ||
            w.arrestsearch.toLowerCase().includes(query) ||
            w.charges_short.toLowerCase().includes(query)
          );
        });

  return (
    <Stack vertical fill g={1}>
      <Stack.Item>
        <Section title="Archive">
          <Stack g={0.75}>
            <Stack.Item grow>
              <Input
                fluid
                placeholder="Search by name, ID/code, type, or status..."
                value={search}
                onInput={(_, val) => setSearch(val)}
                onChange={(_, val) => setSearch(val)}
              />
            </Stack.Item>
            <Stack.Item>
              <Dropdown
                width="160px"
                selected={typeFilter}
                options={['All', 'Cases', 'Warrants']}
                onSelected={(val) => setTypeFilter(val)}
              />
            </Stack.Item>
          </Stack>
        </Section>
      </Stack.Item>

      {canViewCases && typeFilter !== 'Warrants' && (
        <Stack.Item>
          <Section title={`Closed & Archived Cases (${matchingCases.length})`}>
            {matchingCases.length === 0 ? (
              <Box color="label">No closed or archived cases.</Box>
            ) : (
              <Table>
                <Table.Row header>
                  <Table.Cell>Code</Table.Cell>
                  <Table.Cell>Title</Table.Cell>
                  <Table.Cell>Lead Officer</Table.Cell>
                  <Table.Cell>Status</Table.Cell>
                  <Table.Cell />
                </Table.Row>
                {matchingCases.map((c) => (
                  <Table.Row key={c.uid}>
                    <Table.Cell bold>{c.case_code}</Table.Cell>
                    <Table.Cell>{c.title}</Table.Cell>
                    <Table.Cell color="label">{c.lead_officer}</Table.Cell>
                    <Table.Cell>{c.status}</Table.Cell>
                    <Table.Cell textAlign="right">
                      <Button
                        compact
                        onClick={() =>
                          act('select_case', { uid: c.uid, switch_tab: 1 })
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
      )}

      {typeFilter !== 'Cases' && (
        <Stack.Item grow>
          <Section title={`Archived Warrants (${matchingWarrants.length})`}>
            {matchingWarrants.length === 0 ? (
              <Box color="label">No archived warrants.</Box>
            ) : (
              <Table>
                <Table.Row header>
                  <Table.Cell>ID</Table.Cell>
                  <Table.Cell>Suspect / Location</Table.Cell>
                  <Table.Cell>Type</Table.Cell>
                  <Table.Cell>Charges / Reason</Table.Cell>
                  <Table.Cell />
                </Table.Row>
                {matchingWarrants.map((w) => (
                  <Table.Row key={w.uid}>
                    <Table.Cell color="label">#{w.uid}</Table.Cell>
                    <Table.Cell bold>{w.namewarrant}</Table.Cell>
                    <Table.Cell>{w.arrestsearch}</Table.Cell>
                    <Table.Cell>{w.charges_short}</Table.Cell>
                    <Table.Cell textAlign="right">
                      <Stack g={0.5} justify="flex-end">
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
                        </Stack.Item>
                        {canEdit && (
                          <Stack.Item>
                            <Button
                              compact
                              icon="undo"
                              onClick={() =>
                                act('archive_warrant', {
                                  uid: w.uid,
                                  archived: 0,
                                })
                              }
                            >
                              Restore
                            </Button>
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
      )}
    </Stack>
  );
};
