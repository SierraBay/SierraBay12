import { ReactNode, useState } from 'react';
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
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { sanitizePencodeHtml } from '../sanitize';

const REPORTS_VIEW = 1;
const REPORTS_DOWNLOAD = 2;

const REPORT_ALLOWED_TAGS = [
  'b',
  'br',
  'center',
  'code',
  'div',
  'em',
  'font',
  'h1',
  'h2',
  'h3',
  'h4',
  'hr',
  'i',
  'li',
  'menu',
  'ol',
  'p',
  'pre',
  'small',
  'span',
  'strong',
  'table',
  'td',
  'th',
  'tr',
  'u',
  'ul',
];

export type ReportField = {
  ID: number;
  name: string;
  value: string | number | null;
  access?: BooleanLike;
  access_edit?: BooleanLike;
  can_edit?: BooleanLike;
  needs_big_box?: BooleanLike;
  ignore_value?: BooleanLike;
};

export type ReportData = {
  name: string;
  uid: number;
  creator?: string | null;
  file_time?: string | null;
  access?: BooleanLike;
  access_edit?: BooleanLike;
  fields: ReportField[];
};

export type DownloadableReport = {
  name: string;
  uid: number;
};

export type NtosReportEditorData = NTOSData & {
  prog_state?: number;
  report_data?: ReportData | null;
  view_only?: BooleanLike;
  has_printer?: BooleanLike;
  has_hdd?: BooleanLike;
  reports?: DownloadableReport[];
};

export const NtosReportEditor = () => {
  const { act, data } = useBackend<NtosReportEditorData>();
  const [searchQuery, setSearchQuery] = useState('');

  const {
    prog_state = REPORTS_VIEW,
    report_data,
    view_only,
    has_printer,
    has_hdd = true,
    reports = [],
  } = data;

  const isViewOnly = Boolean(view_only);
  const hasHdd = Boolean(has_hdd);
  const hasPrinter = Boolean(has_printer);
  const hasEditableReport = Boolean(report_data && !isViewOnly);
  const warningFlag = hasEditableReport ? 1 : 0;

  if (prog_state === REPORTS_DOWNLOAD) {
    const query = searchQuery.trim().toLowerCase();
    const filteredReports = query
      ? reports.filter((report) => report.name?.toLowerCase().includes(query))
      : reports;

    return (
      <NtosWindow width={700} height={700}>
        <NtosWindow.Content scrollable>
          <Stack vertical fill>
            <Stack.Item>
              <Section
                title="Report Download"
                buttons={
                  <Button icon="arrow-left" onClick={() => act('home')}>
                    Back
                  </Button>
                }
              >
                <Input
                  fluid
                  placeholder="Filter available report forms..."
                  value={searchQuery}
                  onInput={(_, value) => setSearchQuery(value)}
                />
              </Section>
            </Stack.Item>

            <Stack.Item grow>
              <Section
                fill
                scrollable
                title={`Available Forms (${filteredReports.length})`}
              >
                {filteredReports.length === 0 ? (
                  <Box color="label">
                    {reports.length === 0
                      ? 'There are no reports available for downloading.'
                      : 'No report forms match your filter.'}
                  </Box>
                ) : (
                  <Table>
                    <Table.Row header>
                      <Table.Cell>Form Name</Table.Cell>
                      <Table.Cell collapsing textAlign="right">
                        Action
                      </Table.Cell>
                    </Table.Row>
                    {filteredReports.map((report) => (
                      <Table.Row key={report.uid}>
                        <Table.Cell>{report.name}</Table.Cell>
                        <Table.Cell collapsing textAlign="right">
                          <Button
                            icon="download"
                            onClick={() =>
                              act('get_report', { report: report.uid })
                            }
                          >
                            Download
                          </Button>
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table>
                )}
              </Section>
            </Stack.Item>
          </Stack>
        </NtosWindow.Content>
      </NtosWindow>
    );
  }

  const fields = report_data?.fields ?? [];
  const fieldBlocks: ReactNode[] = [];
  let inlineGroup: ReportField[] = [];

  const flushInlineGroup = (keyPrefix: string) => {
    if (inlineGroup.length === 0) {
      return;
    }
    const group = inlineGroup;
    inlineGroup = [];
    fieldBlocks.push(
      <LabeledList key={keyPrefix}>
        {group.map((field) => {
          const canEditField = Boolean(
            field.can_edit && field.access_edit && !isViewOnly,
          );
          const hasAccess = Boolean(field.access);
          return (
            <LabeledList.Item
              key={field.ID}
              label={field.name}
              buttons={
                canEditField && (
                  <Button
                    icon="pen"
                    tooltip={`Edit ${field.name}`}
                    onClick={() => act('edit', { ID: field.ID })}
                  />
                )
              }
            >
              {hasAccess ? (
                <Box
                  inline
                  className="PencodeContent"
                  dangerouslySetInnerHTML={{
                    __html: sanitizePencodeHtml(
                      String(field.value ?? ''),
                      REPORT_ALLOWED_TAGS,
                    ),
                  }}
                />
              ) : (
                <Box inline color="bad">
                  Access Denied.
                </Box>
              )}
            </LabeledList.Item>
          );
        })}
      </LabeledList>,
    );
  };

  fields.forEach((field, index) => {
    if (field.ignore_value) {
      flushInlineGroup(`inline-before-${field.ID}-${index}`);
      fieldBlocks.push(
        <Box
          key={`label-${field.ID}-${index}`}
          mt={index > 0 ? 1 : 0}
          mb={0.5}
          className="PencodeContent"
          dangerouslySetInnerHTML={{
            __html: sanitizePencodeHtml(
              String(field.name ?? ''),
              REPORT_ALLOWED_TAGS,
            ),
          }}
        />,
      );
      return;
    }

    if (field.needs_big_box) {
      flushInlineGroup(`inline-before-${field.ID}-${index}`);
      const canEditField = Boolean(
        field.can_edit && field.access_edit && !isViewOnly,
      );
      const hasAccess = Boolean(field.access);
      fieldBlocks.push(
        <Section
          key={`box-${field.ID}-${index}`}
          title={field.name}
          mt={1}
          buttons={
            canEditField && (
              <Button
                icon="pen"
                onClick={() => act('edit', { ID: field.ID })}
              >
                Edit
              </Button>
            )
          }
        >
          {hasAccess ? (
            <Box
              preserveWhitespace
              className="PencodeContent"
              dangerouslySetInnerHTML={{
                __html: sanitizePencodeHtml(
                  String(field.value ?? ''),
                  REPORT_ALLOWED_TAGS,
                ),
              }}
            />
          ) : (
            <Box color="bad">Access Denied.</Box>
          )}
        </Section>,
      );
      return;
    }

    inlineGroup.push(field);
  });
  flushInlineGroup('inline-tail');

  return (
    <NtosWindow width={700} height={700}>
      <NtosWindow.Content scrollable>
        <Stack vertical fill>
          <Stack.Item>
            <Section
              title="Report Editor"
              buttons={
                report_data ? (
                  <Box color={isViewOnly ? 'label' : 'good'} bold>
                    {isViewOnly ? 'VIEW ONLY' : 'EDITING'}
                  </Box>
                ) : undefined
              }
            >
              <Stack wrap g={0.5}>
                <Stack.Item>
                  <Button
                    icon="folder-open"
                    disabled={!hasHdd}
                    tooltip={hasHdd ? undefined : 'No hard drive installed'}
                    onClick={() => act('load', { warning: warningFlag })}
                  >
                    Load Report
                  </Button>
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="save"
                    disabled={!hasEditableReport || !hasHdd}
                    onClick={() => act('save', { save_as: 0 })}
                  >
                    Save Report
                  </Button>
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="copy"
                    disabled={!hasEditableReport || !hasHdd}
                    onClick={() => act('save', { save_as: 1 })}
                  >
                    Save Copy
                  </Button>
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="file-alt"
                    onClick={() => act('download', { warning: warningFlag })}
                  >
                    New Report
                  </Button>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          {!hasHdd && (
            <Stack.Item>
              <NoticeBox danger>
                No hard drive detected. Saving, loading, and exporting are
                unavailable.
              </NoticeBox>
            </Stack.Item>
          )}

          {report_data ? (
            <>
              <Stack.Item grow>
                <Section title={report_data.name}>
                  {(report_data.creator || report_data.file_time) && (
                    <Box mb={1} color="label" fontSize={0.9}>
                      {report_data.creator && (
                        <Box inline mr={2}>
                          Submitted by: {report_data.creator}
                        </Box>
                      )}
                      {report_data.file_time && (
                        <Box inline>Time: {report_data.file_time}</Box>
                      )}
                    </Box>
                  )}
                  <Stack vertical g={1}>
                    {fieldBlocks.map((block, index) => (
                      <Stack.Item key={index}>{block}</Stack.Item>
                    ))}
                  </Stack>
                </Section>
              </Stack.Item>

              <Stack.Item>
                <Section>
                  <Stack wrap justify="space-between" g={1}>
                    <Stack.Item>
                      <Stack wrap g={0.5}>
                        <Stack.Item>
                          <Button
                            icon="print"
                            disabled={!hasPrinter}
                            tooltip={
                              hasPrinter ? undefined : 'No printer installed'
                            }
                            onClick={() => act('print', { print_mode: 0 })}
                          >
                            Print Copy
                          </Button>
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            icon="print"
                            disabled={!hasPrinter}
                            tooltip={
                              hasPrinter ? undefined : 'No printer installed'
                            }
                            onClick={() => act('print', { print_mode: 1 })}
                          >
                            Print With Fields
                          </Button>
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            icon="file-export"
                            disabled={!hasHdd}
                            onClick={() => act('export')}
                          >
                            Export to Text
                          </Button>
                        </Stack.Item>
                      </Stack>
                    </Stack.Item>

                    <Stack.Item>
                      <Stack wrap g={0.5}>
                        {!isViewOnly ? (
                          <>
                            <Stack.Item>
                              <Button
                                icon="paper-plane"
                                color="good"
                                disabled={!report_data.access_edit}
                                onClick={() => act('submit')}
                              >
                                Submit Report
                              </Button>
                            </Stack.Item>
                            <Stack.Item>
                              <Button
                                icon="trash"
                                color="bad"
                                disabled={!report_data.access_edit}
                                onClick={() => act('discard', { warning: 1 })}
                              >
                                Discard Changes
                              </Button>
                            </Stack.Item>
                          </>
                        ) : (
                          <Stack.Item>
                            <Button
                              icon="times"
                              onClick={() => act('discard')}
                            >
                              Close Report
                            </Button>
                          </Stack.Item>
                        )}
                      </Stack>
                    </Stack.Item>
                  </Stack>
                </Section>
              </Stack.Item>
            </>
          ) : (
            <Stack.Item grow>
              <Section fill>
                <NoticeBox info>
                  No report is currently open. Load a saved report from your
                  hard drive or download a new form from NTNet.
                </NoticeBox>
              </Section>
            </Stack.Item>
          )}
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
