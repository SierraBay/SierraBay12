import { Box, Button, Section, Stack, Table } from 'tgui-core/components';

import { useBackend } from '../../backend';
import { SecMateData, SecMateTab } from './types';

type OverviewTabProps = {
  onQuickCreateCase: () => void;
  onQuickCreateWarrant: (wtype: 'arrest' | 'search') => void;
  onQuickCreatePunishment: () => void;
  onNavigate: (tab: SecMateTab) => void;
};

export const OverviewTab = (props: OverviewTabProps) => {
  const {
    onQuickCreateCase,
    onQuickCreateWarrant,
    onQuickCreatePunishment,
    onNavigate,
  } = props;
  const { act, data } = useBackend<SecMateData>();
  const {
    permissions,
    cases = [],
    warrants = [],
    punishments = [],
    activity_log = [],
    active_brig_timers = [],
  } = data;

  const canEdit = Boolean(permissions?.can_edit_security);
  const canViewCases = Boolean(permissions?.can_view_cases);
  const canViewPersonnel = Boolean(permissions?.can_view_personnel);

  const openCases = cases.filter(
    (c) => c.status !== 'Closed' && c.status !== 'Archived',
  );
  const activeWarrants = warrants.filter((w) => !w.archived);
  const pendingAuthWarrants = activeWarrants.filter(
    (w) => w.auth === 'Unauthorized',
  );
  const activePunishments = punishments.filter((p) => p.status === 'Active');
  const pendingAuthPunishments = activePunishments.filter(
    (p) => p.authorized_by === 'Unauthorized',
  );

  return (
    <Stack vertical fill g={1}>
      <Stack.Item>
        <Section title="Quick Actions">
          <Stack wrap g={0.75}>
            <Stack.Item>
              <Button
                icon="folder-plus"
                disabled={!canEdit}
                onClick={onQuickCreateCase}
              >
                Create Case
              </Button>
            </Stack.Item>
            <Stack.Item>
              <Button
                icon="gavel"
                disabled={!canEdit}
                onClick={() => onQuickCreateWarrant('arrest')}
              >
                Issue Arrest Warrant
              </Button>
            </Stack.Item>
            <Stack.Item>
              <Button
                icon="search"
                disabled={!canEdit}
                onClick={() => onQuickCreateWarrant('search')}
              >
                Issue Search Warrant
              </Button>
            </Stack.Item>
            <Stack.Item>
              <Button
                icon="balance-scale"
                disabled={!canEdit}
                onClick={onQuickCreatePunishment}
              >
                Register Punishment
              </Button>
            </Stack.Item>
            {canViewPersonnel && (
              <Stack.Item>
                <Button icon="user" onClick={() => onNavigate('personnel')}>
                  Find Personnel
                </Button>
              </Stack.Item>
            )}
          </Stack>
        </Section>
      </Stack.Item>

      <Stack.Item>
        <Stack g={1}>
          <Stack.Item grow basis={0}>
            <Section
              title={`Pending Authorization (${pendingAuthWarrants.length + pendingAuthPunishments.length})`}
            >
              {pendingAuthWarrants.length === 0 &&
              pendingAuthPunishments.length === 0 ? (
                <Box color="label">No documents awaiting authorization.</Box>
              ) : (
                <Table>
                  {pendingAuthWarrants.slice(0, 5).map((w) => (
                    <Table.Row key={`pw-${w.uid}`}>
                      <Table.Cell color="average">
                        {w.arrestsearch === 'arrest' ? 'Arrest' : 'Search'}{' '}
                        Warrant
                      </Table.Cell>
                      <Table.Cell>{w.namewarrant}</Table.Cell>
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
                  {pendingAuthPunishments.slice(0, 5).map((p) => (
                    <Table.Row key={`pp-${p.uid}`}>
                      <Table.Cell color="average">{p.type}</Table.Cell>
                      <Table.Cell>{p.offender_name}</Table.Cell>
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

          <Stack.Item grow basis={0}>
            <Section title={`Active Warrants (${activeWarrants.length})`}>
              {activeWarrants.length === 0 ? (
                <Box color="label">No active warrants.</Box>
              ) : (
                <Table>
                  {activeWarrants.slice(0, 6).map((w) => (
                    <Table.Row key={`aw-${w.uid}`}>
                      <Table.Cell bold>{w.namewarrant}</Table.Cell>
                      <Table.Cell color="label">{w.arrestsearch}</Table.Cell>
                      <Table.Cell
                        color={w.auth === 'Unauthorized' ? 'average' : 'good'}
                      >
                        {w.auth === 'Unauthorized' ? 'Pending' : 'Authorized'}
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
                          View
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

      {canViewCases && (
        <Stack.Item>
          <Stack g={1}>
            <Stack.Item grow basis={0}>
              <Section title={`Open Cases (${openCases.length})`}>
                {openCases.length === 0 ? (
                  <Box color="label">No open cases.</Box>
                ) : (
                  <Table>
                    {openCases.slice(0, 6).map((c) => (
                      <Table.Row key={`oc-${c.uid}`}>
                        <Table.Cell bold>{c.case_code}</Table.Cell>
                        <Table.Cell>{c.title}</Table.Cell>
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
              <Section
                title={`Active Brig Sentences (${active_brig_timers.length})`}
              >
                {active_brig_timers.length === 0 ? (
                  <Box color="label">No active cell timers.</Box>
                ) : (
                  <Table>
                    {active_brig_timers.map((t) => (
                      <Table.Row key={t.cell}>
                        <Table.Cell bold>{t.cell}</Table.Cell>
                        <Table.Cell>{t.offender}</Table.Cell>
                        <Table.Cell textAlign="right">{t.timeleft}s</Table.Cell>
                      </Table.Row>
                    ))}
                  </Table>
                )}
              </Section>
            </Stack.Item>
          </Stack>
        </Stack.Item>
      )}

      {canViewCases && (
        <Stack.Item grow>
          <Section title="Recent Activity" fill scrollable>
            {activity_log.length === 0 ? (
              <Box color="label">No activity recorded yet.</Box>
            ) : (
              <Table>
                {activity_log.slice(0, 12).map((entry, idx) => (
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
            )}
          </Section>
        </Stack.Item>
      )}
    </Stack>
  );
};
