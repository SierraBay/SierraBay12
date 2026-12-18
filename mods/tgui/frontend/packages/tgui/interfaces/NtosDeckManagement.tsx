import { ReactNode } from 'react';
import {
  Box,
  Button,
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
import type { ReportData, ReportField } from './NtosReportEditor';

const DECK_HOME = 1;
const DECK_ALL_MISSIONS = 2;
const DECK_MISSION_DETAILS = 3;
const DECK_REPORT_EDIT = 4;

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

export type DeckShuttleSummary = {
  name: string;
  access?: BooleanLike;
  mission?: BooleanLike;
  mission_name?: string;
  mission_ID?: number;
  flight_plan?: BooleanLike;
  status?: string;
  departure?: string;
};

export type DeckMissionData = {
  ID: number;
  name: string;
  status?: string;
  departure?: string;
  return_time?: string;
  is_current?: BooleanLike;
  queued?: BooleanLike;
};

export type DeckOtherReport = {
  name: string;
  index: number;
  exists?: BooleanLike;
  access_edit?: BooleanLike;
};

export type NtosDeckManagementData = NTOSData & {
  prog_state?: number;
  default_access?: BooleanLike;
  shuttles?: DeckShuttleSummary[];
  shuttle_access?: BooleanLike;
  shuttle_name?: string | null;
  mission_data?: DeckMissionData | DeckMissionData[] | null;
  queued_data?: DeckMissionData[];
  flight_plan?: ReportData | null;
  crew?: string | null;
  other_reports?: DeckOtherReport[];
  report_data?: ReportData | null;
  view_only?: BooleanLike;
};

function renderReportFields(
  fields: ReportField[],
  canEditReport: boolean,
  onEdit: (id: number) => void,
): ReactNode[] {
  const blocks: ReactNode[] = [];
  let inlineGroup: ReportField[] = [];

  const flushInlineGroup = (keyPrefix: string) => {
    if (inlineGroup.length === 0) {
      return;
    }
    const group = inlineGroup;
    inlineGroup = [];
    blocks.push(
      <LabeledList key={keyPrefix}>
        {group.map((field) => {
          const canEditField = Boolean(
            canEditReport && field.can_edit && field.access_edit,
          );
          const hasAccess = field.access === undefined || Boolean(field.access);
          return (
            <LabeledList.Item
              key={field.ID}
              label={field.name}
              buttons={
                canEditField && (
                  <Button
                    icon="pen"
                    tooltip={`Edit ${field.name}`}
                    onClick={() => onEdit(field.ID)}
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
      blocks.push(
        <Box
          key={`label-${field.ID}-${index}`}
          mt={index > 0 ? 1 : 0}
          mb={0.5}
          bold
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
        canEditReport && field.can_edit && field.access_edit,
      );
      const hasAccess = field.access === undefined || Boolean(field.access);
      blocks.push(
        <Section
          key={`box-${field.ID}-${index}`}
          title={field.name}
          mt={1}
          buttons={
            canEditField && (
              <Button icon="pen" onClick={() => onEdit(field.ID)}>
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
  return blocks;
}

export const NtosDeckManagement = () => {
  const { act, data } = useBackend<NtosDeckManagementData>();
  const {
    prog_state = DECK_HOME,
    default_access,
    shuttles = [],
    shuttle_access,
    shuttle_name,
    mission_data,
    queued_data = [],
    flight_plan,
    crew,
    other_reports = [],
    report_data,
    view_only,
  } = data;

  const hasProgramAccess = Boolean(default_access);
  const hasShuttleAccess = Boolean(shuttle_access);
  const isViewOnly = Boolean(view_only);

  const renderContent = () => {
    if (!hasProgramAccess) {
      return (
        <NoticeBox danger>You do not have program access.</NoticeBox>
      );
    }

    if (prog_state === DECK_HOME) {
      return (
        <Stack vertical fill>
          <Stack.Item>
            <Section title="Shuttles">
              {shuttles.length === 0 ? (
                <NoticeBox info>
                  There are no shuttles in the system.
                </NoticeBox>
              ) : (
                <Stack vertical g={1}>
                  {shuttles.map((shuttle) => {
                    const canAccessShuttle = Boolean(shuttle.access);
                    const hasMission = Boolean(shuttle.mission);
                    const hasFlightPlan = Boolean(shuttle.flight_plan);
                    return (
                      <Stack.Item key={shuttle.name}>
                        <Section
                          title={shuttle.name}
                          buttons={
                            hasMission && shuttle.status ? (
                              <Box color="good" bold>
                                {shuttle.status}
                              </Box>
                            ) : (
                              <Box color="label">Idle</Box>
                            )
                          }
                        >
                          <LabeledList>
                            <LabeledList.Item label="Current Mission">
                              {hasMission
                                ? shuttle.mission_name || 'Unnamed Mission'
                                : 'None Planned.'}
                            </LabeledList.Item>
                            {hasMission && (
                              <>
                                <LabeledList.Item label="Mission Status">
                                  {shuttle.status || 'Unknown.'}
                                </LabeledList.Item>
                                <LabeledList.Item label="Departure Time">
                                  {shuttle.departure || 'N/A'}
                                </LabeledList.Item>
                              </>
                            )}
                          </LabeledList>
                          <Stack wrap g={0.5} mt={1}>
                            <Stack.Item>
                              <Button
                                icon="plus"
                                color="good"
                                disabled={!canAccessShuttle}
                                onClick={() =>
                                  act('new_mission', { shuttle: shuttle.name })
                                }
                              >
                                Create Mission
                              </Button>
                            </Stack.Item>
                            <Stack.Item>
                              <Button
                                icon="info-circle"
                                disabled={!hasMission}
                                onClick={() =>
                                  act('details', {
                                    shuttle: shuttle.name,
                                    mission: shuttle.mission_ID,
                                  })
                                }
                              >
                                View Mission Details
                              </Button>
                            </Stack.Item>
                            <Stack.Item>
                              <Button
                                icon="history"
                                onClick={() =>
                                  act('history', { shuttle: shuttle.name })
                                }
                              >
                                View All Missions
                              </Button>
                            </Stack.Item>
                            <Stack.Item>
                              <Button
                                icon={hasFlightPlan ? 'pen' : 'file-alt'}
                                disabled={!canAccessShuttle || !hasMission}
                                onClick={() =>
                                  act('report', {
                                    flight_plan: 1,
                                    shuttle: shuttle.name,
                                    mission: shuttle.mission_ID,
                                  })
                                }
                              >
                                {hasFlightPlan
                                  ? 'Edit Flight Plan'
                                  : 'Create Flight Plan'}
                              </Button>
                            </Stack.Item>
                          </Stack>
                        </Section>
                      </Stack.Item>
                    );
                  })}
                </Stack>
              )}
            </Section>
          </Stack.Item>
        </Stack>
      );
    }

    if (prog_state === DECK_ALL_MISSIONS) {
      const missions = Array.isArray(mission_data) ? mission_data : [];
      return (
        <Stack vertical fill>
          <Stack.Item>
            <Section
              title={`Shuttle: ${shuttle_name || 'Unknown'}`}
              buttons={
                <Stack g={0.5}>
                  <Stack.Item>
                    <Button icon="home" onClick={() => act('home')}>
                      Home
                    </Button>
                  </Stack.Item>
                  <Stack.Item>
                    <Button
                      icon="plus"
                      color="good"
                      disabled={!hasShuttleAccess || !shuttle_name}
                      onClick={() =>
                        act('new_mission', { shuttle: shuttle_name })
                      }
                    >
                      Create Mission
                    </Button>
                  </Stack.Item>
                </Stack>
              }
            >
              <Box color="label">
                Browse mission history and manage scheduled flights.
              </Box>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title={`Mission History (${missions.length})`}>
              {missions.length === 0 ? (
                <Box color="label">No past missions logged.</Box>
              ) : (
                <Table>
                  <Table.Row header>
                    <Table.Cell>Mission</Table.Cell>
                    <Table.Cell>Status</Table.Cell>
                    <Table.Cell>Departure</Table.Cell>
                    <Table.Cell>Return</Table.Cell>
                    <Table.Cell collapsing textAlign="right">
                      Action
                    </Table.Cell>
                  </Table.Row>
                  {missions.map((mission) => (
                    <Table.Row key={mission.ID}>
                      <Table.Cell>
                        <Box inline bold={Boolean(mission.is_current)}>
                          {mission.name}
                        </Box>
                        {Boolean(mission.is_current) && (
                          <Box inline color="good" ml={1} bold>
                            (ACTIVE MISSION)
                          </Box>
                        )}
                      </Table.Cell>
                      <Table.Cell>{mission.status || 'Unknown.'}</Table.Cell>
                      <Table.Cell>{mission.departure || 'N/A'}</Table.Cell>
                      <Table.Cell>{mission.return_time || 'N/A'}</Table.Cell>
                      <Table.Cell collapsing textAlign="right">
                        <Button
                          icon="info-circle"
                          onClick={() =>
                            act('details', {
                              shuttle: shuttle_name,
                              mission: mission.ID,
                            })
                          }
                        >
                          View Mission Details
                        </Button>
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table>
              )}
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title={`Scheduled Missions (${queued_data.length})`}>
              {queued_data.length === 0 ? (
                <Box color="label">No missions scheduled.</Box>
              ) : (
                <Table>
                  <Table.Row header>
                    <Table.Cell>Mission</Table.Cell>
                    <Table.Cell>Status</Table.Cell>
                    <Table.Cell>Departure</Table.Cell>
                    <Table.Cell>Return</Table.Cell>
                    <Table.Cell collapsing textAlign="right">
                      Actions
                    </Table.Cell>
                  </Table.Row>
                  {queued_data.map((mission) => (
                    <Table.Row key={mission.ID}>
                      <Table.Cell>
                        <Box inline bold={Boolean(mission.is_current)}>
                          {mission.name}
                        </Box>
                        {Boolean(mission.is_current) && (
                          <Box inline color="good" ml={1} bold>
                            (ACTIVE MISSION)
                          </Box>
                        )}
                      </Table.Cell>
                      <Table.Cell>{mission.status || 'Unknown.'}</Table.Cell>
                      <Table.Cell>{mission.departure || 'N/A'}</Table.Cell>
                      <Table.Cell>{mission.return_time || 'N/A'}</Table.Cell>
                      <Table.Cell collapsing textAlign="right">
                        <Stack g={0.5} justify="flex-end">
                          <Stack.Item>
                            <Button
                              icon="info-circle"
                              onClick={() =>
                                act('details', {
                                  shuttle: shuttle_name,
                                  mission: mission.ID,
                                })
                              }
                            >
                              Details
                            </Button>
                          </Stack.Item>
                          <Stack.Item>
                            <Button
                              icon="arrow-up"
                              tooltip="Move Up"
                              disabled={!hasShuttleAccess}
                              onClick={() =>
                                act('modify', {
                                  modify: 'move_up',
                                  shuttle: shuttle_name,
                                  mission: mission.ID,
                                })
                              }
                            />
                          </Stack.Item>
                          <Stack.Item>
                            <Button
                              icon="arrow-down"
                              tooltip="Move Down"
                              disabled={!hasShuttleAccess}
                              onClick={() =>
                                act('modify', {
                                  modify: 'move_down',
                                  shuttle: shuttle_name,
                                  mission: mission.ID,
                                })
                              }
                            />
                          </Stack.Item>
                        </Stack>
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

    if (prog_state === DECK_MISSION_DETAILS) {
      const mission =
        mission_data && !Array.isArray(mission_data) ? mission_data : null;
      if (!mission) {
        return (
          <NoticeBox danger>
            Mission data is unavailable.
            <Box mt={1}>
              <Button icon="home" onClick={() => act('home')}>
                Home
              </Button>
            </Box>
          </NoticeBox>
        );
      }

      const hasCrew = Boolean(crew);
      const flightPlanFields = flight_plan?.fields ?? [];
      const visibleFlightPlanFields = flightPlanFields.filter(
        (field) => !field.ignore_value,
      );

      return (
        <Stack vertical fill>
          <Stack.Item>
            <Section
              title={`Shuttle: ${shuttle_name || 'Unknown'} — ${mission.name}`}
              buttons={
                <Stack g={0.5}>
                  <Stack.Item>
                    <Button icon="home" onClick={() => act('home')}>
                      Home
                    </Button>
                  </Stack.Item>
                  <Stack.Item>
                    <Button
                      icon="history"
                      onClick={() =>
                        act('history', { shuttle: shuttle_name })
                      }
                    >
                      All Missions
                    </Button>
                  </Stack.Item>
                </Stack>
              }
            >
              <LabeledList>
                <LabeledList.Item label="Mission">
                  <Box inline>{mission.name}</Box>
                  {Boolean(mission.is_current) && (
                    <Box inline color="good" ml={1} bold>
                      (ACTIVE MISSION)
                    </Box>
                  )}
                </LabeledList.Item>
                <LabeledList.Item label="Mission Status">
                  {mission.status || 'Unknown.'}
                </LabeledList.Item>
                <LabeledList.Item label="Departure Time">
                  {mission.departure || 'N/A'}
                </LabeledList.Item>
                <LabeledList.Item label="Return Time">
                  {mission.return_time || 'N/A'}
                </LabeledList.Item>
              </LabeledList>
              <Stack wrap g={0.5} mt={1}>
                <Stack.Item>
                  <Button
                    icon="pen"
                    disabled={!hasShuttleAccess}
                    onClick={() =>
                      act('modify', {
                        modify: 'rename',
                        shuttle: shuttle_name,
                        mission: mission.ID,
                      })
                    }
                  >
                    Rename Mission
                  </Button>
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="trash"
                    color="bad"
                    disabled={!hasShuttleAccess || !mission.queued}
                    onClick={() =>
                      act('modify', {
                        modify: 'delete',
                        shuttle: shuttle_name,
                        mission: mission.ID,
                        warning: 1,
                      })
                    }
                  >
                    Delete Mission
                  </Button>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section
              title="Flight Plan"
              buttons={
                flight_plan?.creator ? (
                  <Box color="label">Submitted by {flight_plan.creator}.</Box>
                ) : undefined
              }
            >
              {flight_plan ? (
                <Stack vertical g={1}>
                  {renderReportFields(
                    visibleFlightPlanFields,
                    false,
                    () => undefined,
                  ).map((block, index) => (
                    <Stack.Item key={index}>{block}</Stack.Item>
                  ))}
                </Stack>
              ) : (
                <Box color="label">None submitted.</Box>
              )}
              <Stack wrap g={0.5} mt={1}>
                <Stack.Item>
                  <Button
                    icon={flight_plan ? 'pen' : 'file-alt'}
                    disabled={!hasShuttleAccess}
                    onClick={() =>
                      act('report', {
                        flight_plan: 1,
                        shuttle: shuttle_name,
                        mission: mission.ID,
                      })
                    }
                  >
                    {flight_plan ? 'Edit Flight Plan' : 'Create Flight Plan'}
                  </Button>
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="bullhorn"
                    disabled={!hasShuttleAccess || !hasCrew}
                    onClick={() =>
                      act('summon_crew', {
                        shuttle: shuttle_name,
                        mission: mission.ID,
                      })
                    }
                  >
                    Summon Crew
                  </Button>
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="envelope"
                    disabled={!hasCrew}
                    onClick={() =>
                      act('email_crew', {
                        shuttle: shuttle_name,
                        mission: mission.ID,
                      })
                    }
                  >
                    Email Crew
                  </Button>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          {other_reports.length > 0 && (
            <Stack.Item>
              <Section title="Additional Reports">
                <LabeledList>
                  {other_reports.map((report) => {
                    const exists = Boolean(report.exists);
                    const canEditReport = Boolean(report.access_edit);
                    return (
                      <LabeledList.Item key={report.index} label={report.name}>
                        <Stack wrap g={0.5}>
                          <Stack.Item>
                            <Button
                              icon="eye"
                              disabled={!exists}
                              onClick={() =>
                                act('report', {
                                  view: 1,
                                  index: report.index,
                                  shuttle: shuttle_name,
                                  mission: mission.ID,
                                })
                              }
                            >
                              View Report
                            </Button>
                          </Stack.Item>
                          <Stack.Item>
                            <Button
                              icon={exists ? 'pen' : 'file-alt'}
                              disabled={!canEditReport}
                              onClick={() =>
                                act('report', {
                                  index: report.index,
                                  shuttle: shuttle_name,
                                  mission: mission.ID,
                                })
                              }
                            >
                              {exists ? 'Edit Report' : 'Create Report'}
                            </Button>
                          </Stack.Item>
                        </Stack>
                      </LabeledList.Item>
                    );
                  })}
                </LabeledList>
              </Section>
            </Stack.Item>
          )}
        </Stack>
      );
    }

    if (prog_state === DECK_REPORT_EDIT) {
      const mission =
        mission_data && !Array.isArray(mission_data) ? mission_data : null;
      const canEditReport = Boolean(report_data?.access_edit && !isViewOnly);
      const warningFlag = canEditReport ? 1 : 0;
      const fields = report_data?.fields ?? [];

      return (
        <Stack vertical fill>
          <Stack.Item>
            <Section
              title="Report Editor"
              buttons={
                <Box color={isViewOnly ? 'label' : 'good'} bold>
                  {isViewOnly ? 'VIEW ONLY' : 'EDITING'}
                </Box>
              }
            >
              <Stack wrap g={0.5}>
                <Stack.Item>
                  <Button
                    icon="home"
                    onClick={() => act('home', { warning: warningFlag })}
                  >
                    Home
                  </Button>
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="history"
                    onClick={() =>
                      act('history', {
                        shuttle: shuttle_name,
                        warning: warningFlag,
                      })
                    }
                  >
                    All Missions
                  </Button>
                </Stack.Item>
                {mission && (
                  <Stack.Item>
                    <Button
                      icon="info-circle"
                      onClick={() =>
                        act('details', {
                          shuttle: shuttle_name,
                          mission: mission.ID,
                          warning: warningFlag,
                        })
                      }
                    >
                      Mission Details
                    </Button>
                  </Stack.Item>
                )}
              </Stack>
            </Section>
          </Stack.Item>

          {report_data ? (
            <>
              <Stack.Item grow>
                <Section title={report_data.name}>
                  <Box color="label" mb={1}>
                    Shuttle: {shuttle_name || 'Unknown'}
                    {mission ? ` | Mission: ${mission.name}` : ''}
                  </Box>
                  <Stack vertical g={1}>
                    {renderReportFields(fields, canEditReport, (id) =>
                      act('edit', { ID: id }),
                    ).map((block, index) => (
                      <Stack.Item key={index}>{block}</Stack.Item>
                    ))}
                  </Stack>
                </Section>
              </Stack.Item>

              <Stack.Item>
                <Section>
                  {isViewOnly ? (
                    <Button
                      icon="arrow-left"
                      onClick={() =>
                        act('details', {
                          shuttle: shuttle_name,
                          mission: mission?.ID,
                        })
                      }
                    >
                      Back
                    </Button>
                  ) : (
                    <Stack wrap g={0.5}>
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
                    </Stack>
                  )}
                </Section>
              </Stack.Item>
            </>
          ) : (
            <Stack.Item>
              <NoticeBox danger>Report data is unavailable.</NoticeBox>
            </Stack.Item>
          )}
        </Stack>
      );
    }

    return <NoticeBox danger>Unknown program state.</NoticeBox>;
  };

  return (
    <NtosWindow width={720} height={700}>
      <NtosWindow.Content scrollable>{renderContent()}</NtosWindow.Content>
    </NtosWindow>
  );
};
