import { useState } from 'react';
import { useBackend } from 'tgui/backend';
import {
  Box,
  Button,
  Input,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';

import { NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { sanitizePencodeHtml } from '../sanitize';

type CrewRecordSummary = {
  id: number;
  name: string;
  rank: string;
  milrank: string;
};

type RecordField = {
  ID: number;
  name: string;
  value: string | number | null;
  access?: boolean | number;
  access_edit?: boolean | number;
  can_edit?: boolean | number;
  needs_big_box?: boolean | number;
  ignore_value?: boolean | number;
};

type ViolationEntry = {
  type: string;
  charges: string;
  status: string;
  authorized_by: string;
  issued: string;
};

type NtosCrewRecordsData = NTOSData & {
  message?: string | null;
  has_printer?: boolean;
  uid?: number | null;
  name?: string;
  pic_edit?: boolean | number;
  photo_front?: string | null;
  photo_side?: string | null;
  fields?: RecordField[];
  can_view_violations?: boolean | number;
  violations?: ViolationEntry[];
  all_records?: CrewRecordSummary[];
  creation?: boolean | number;
  dnasearch?: boolean | number;
  fingersearch?: boolean | number;
};

export const NtosCrewRecords = () => {
  const { act, data } = useBackend<NtosCrewRecordsData>();
  const [filterText, setFilterText] = useState('');

  const {
    message,
    has_printer,
    uid,
    pic_edit,
    photo_front,
    photo_side,
    fields,
    can_view_violations,
    violations,
    all_records,
    creation,
    dnasearch,
    fingersearch,
  } = data;

  const safeFields = fields ?? [];
  const safeViolations = violations ?? [];
  const safeRecords = all_records ?? [];

  const query = filterText.trim().toLowerCase();
  const filteredRecords = query
    ? safeRecords.filter(
        (rec) =>
          rec.name?.toLowerCase().includes(query) ||
          rec.rank?.toLowerCase().includes(query) ||
          rec.milrank?.toLowerCase().includes(query),
      )
    : safeRecords;

  const visibleFields = safeFields.filter((f) => f.access && !f.ignore_value);
  const inlineFields = visibleFields.filter((f) => !f.needs_big_box);
  const longFields = visibleFields.filter((f) => f.needs_big_box);

  return (
    <NtosWindow width={760} height={600}>
      <NtosWindow.Content scrollable>
        <Stack vertical fill>
          {Boolean(message) && (
            <Stack.Item>
              <NoticeBox info>
                <Stack align="center" justify="space-between">
                  <Stack.Item>{message}</Stack.Item>
                  <Stack.Item>
                    <Button
                      icon="times"
                      tooltip="Dismiss"
                      onClick={() => act('clear_message')}
                    />
                  </Stack.Item>
                </Stack>
              </NoticeBox>
            </Stack.Item>
          )}

          {uid ? (
            <>
              <Stack.Item>
                <Section>
                  <Stack align="center" justify="space-between">
                    <Stack.Item>
                      <Button
                        icon="arrow-left"
                        onClick={() => act('clear_active')}
                      >
                        Back to List
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="print"
                        disabled={has_printer === false}
                        tooltip={
                          has_printer === false
                            ? 'No printer installed'
                            : 'Print record'
                        }
                        onClick={() => act('print_active')}
                      >
                        Print Record
                      </Button>
                    </Stack.Item>
                  </Stack>
                </Section>
              </Stack.Item>

              <Stack.Item>
                <Section title="Identification & Mugshots">
                  <Stack justify="center" g={3}>
                    <Stack.Item>
                      <Stack vertical align="center" g={1}>
                        <Stack.Item>
                          {photo_front ? (
                            <img
                              src={`data:image/png;base64,${photo_front}`}
                              alt="Front Mugshot"
                              style={{
                                width: '96px',
                                height: '96px',
                                imageRendering: 'pixelated',
                                border: '1px solid rgba(255, 255, 255, 0.2)',
                              }}
                            />
                          ) : (
                            <Box
                              p={3}
                              color="label"
                              style={{
                                width: '96px',
                                height: '96px',
                                border: '1px solid rgba(255, 255, 255, 0.2)',
                                textAlign: 'center',
                              }}
                            >
                              No Photo
                            </Box>
                          )}
                        </Stack.Item>
                        <Stack.Item>
                          <Box color="label" fontSize={0.9}>
                            Front
                          </Box>
                        </Stack.Item>
                        {Boolean(pic_edit) && (
                          <Stack.Item>
                            <Button
                              icon="camera"
                              onClick={() => act('edit_photo_front')}
                            >
                              Edit Front
                            </Button>
                          </Stack.Item>
                        )}
                      </Stack>
                    </Stack.Item>

                    <Stack.Item>
                      <Stack vertical align="center" g={1}>
                        <Stack.Item>
                          {photo_side ? (
                            <img
                              src={`data:image/png;base64,${photo_side}`}
                              alt="Side Mugshot"
                              style={{
                                width: '96px',
                                height: '96px',
                                imageRendering: 'pixelated',
                                border: '1px solid rgba(255, 255, 255, 0.2)',
                              }}
                            />
                          ) : (
                            <Box
                              p={3}
                              color="label"
                              style={{
                                width: '96px',
                                height: '96px',
                                border: '1px solid rgba(255, 255, 255, 0.2)',
                                textAlign: 'center',
                              }}
                            >
                              No Photo
                            </Box>
                          )}
                        </Stack.Item>
                        <Stack.Item>
                          <Box color="label" fontSize={0.9}>
                            Side
                          </Box>
                        </Stack.Item>
                        {Boolean(pic_edit) && (
                          <Stack.Item>
                            <Button
                              icon="camera"
                              onClick={() => act('edit_photo_side')}
                            >
                              Edit Side
                            </Button>
                          </Stack.Item>
                        )}
                      </Stack>
                    </Stack.Item>
                  </Stack>
                </Section>
              </Stack.Item>

              <Stack.Item>
                <Section title="Generic Information">
                  <LabeledList>
                    {inlineFields.map((field) => (
                      <LabeledList.Item
                        key={field.ID}
                        label={field.name}
                        buttons={
                          Boolean(field.access_edit && field.can_edit) && (
                            <Button
                              icon="pen"
                              tooltip={`Edit ${field.name}`}
                              onClick={() =>
                                act('edit_field', { id: field.ID })
                              }
                            />
                          )
                        }
                      >
                        <Box
                          inline
                          className="PencodeContent"
                          dangerouslySetInnerHTML={{
                            __html: sanitizePencodeHtml(
                              String(field.value ?? ''),
                            ),
                          }}
                        />
                      </LabeledList.Item>
                    ))}
                  </LabeledList>
                </Section>
              </Stack.Item>

              {longFields.map((field) => (
                <Stack.Item key={field.ID}>
                  <Section
                    title={field.name}
                    buttons={
                      Boolean(field.access_edit && field.can_edit) && (
                        <Button
                          icon="pen"
                          onClick={() => act('edit_field', { id: field.ID })}
                        >
                          Edit
                        </Button>
                      )
                    }
                  >
                    <Box
                      preserveWhitespace
                      className="PencodeContent"
                      dangerouslySetInnerHTML={{
                        __html: sanitizePencodeHtml(String(field.value ?? '')),
                      }}
                    />
                  </Section>
                </Stack.Item>
              ))}

              {Boolean(can_view_violations) && (
                <Stack.Item>
                  <Section title="Violations">
                    {safeViolations.length > 0 ? (
                      <Table>
                        <Table.Row header>
                          <Table.Cell>Type</Table.Cell>
                          <Table.Cell>Charges</Table.Cell>
                          <Table.Cell>Status</Table.Cell>
                          <Table.Cell>Authorized By</Table.Cell>
                          <Table.Cell>Issued</Table.Cell>
                        </Table.Row>
                        {safeViolations.map((v, idx) => (
                          <Table.Row key={idx} className="candystripe">
                            <Table.Cell>{v.type}</Table.Cell>
                            <Table.Cell>{v.charges}</Table.Cell>
                            <Table.Cell>{v.status}</Table.Cell>
                            <Table.Cell>{v.authorized_by}</Table.Cell>
                            <Table.Cell>{v.issued}</Table.Cell>
                          </Table.Row>
                        ))}
                      </Table>
                    ) : (
                      <Box color="label" textAlign="center">
                        No violations on file.
                      </Box>
                    )}
                  </Section>
                </Stack.Item>
              )}
            </>
          ) : (
            <>
              <Stack.Item>
                <Section>
                  <Stack align="center" wrap g={1}>
                    {Boolean(creation) && (
                      <Stack.Item>
                        <Button
                          icon="plus"
                          color="good"
                          onClick={() => act('new_record')}
                        >
                          New Record
                        </Button>
                      </Stack.Item>
                    )}
                    <Stack.Item grow>
                      <Input
                        fluid
                        placeholder="Filter records by name, job, or rank..."
                        value={filterText}
                        onChange={(_e, value) => setFilterText(value)}
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="search"
                        onClick={() => act('search', { field: 'Name' })}
                      >
                        Name Search
                      </Button>
                    </Stack.Item>
                    {Boolean(dnasearch) && (
                      <Stack.Item>
                        <Button
                          icon="dna"
                          onClick={() => act('search', { field: 'DNA' })}
                        >
                          DNA Search
                        </Button>
                      </Stack.Item>
                    )}
                    {Boolean(fingersearch) && (
                      <Stack.Item>
                        <Button
                          icon="fingerprint"
                          onClick={() =>
                            act('search', { field: 'Fingerprint' })
                          }
                        >
                          Fingerprint Search
                        </Button>
                      </Stack.Item>
                    )}
                  </Stack>
                </Section>
              </Stack.Item>

              <Stack.Item grow>
                <Section
                  fill
                  scrollable
                  title={`Available Records (${filteredRecords.length})`}
                >
                  {filteredRecords.length > 0 ? (
                    <Table>
                      <Table.Row header>
                        <Table.Cell>Name</Table.Cell>
                        <Table.Cell>Position</Table.Cell>
                        <Table.Cell>Rank</Table.Cell>
                      </Table.Row>
                      {filteredRecords.map((rec) => (
                        <Table.Row key={rec.id} className="candystripe">
                          <Table.Cell>
                            <Button
                              icon="user"
                              onClick={() => act('set_active', { id: rec.id })}
                            >
                              {rec.name}
                            </Button>
                          </Table.Cell>
                          <Table.Cell>{rec.rank}</Table.Cell>
                          <Table.Cell>{rec.milrank}</Table.Cell>
                        </Table.Row>
                      ))}
                    </Table>
                  ) : (
                    <Box color="label" p={2} textAlign="center">
                      No matching crew records found.
                    </Box>
                  )}
                </Section>
              </Stack.Item>
            </>
          )}
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
