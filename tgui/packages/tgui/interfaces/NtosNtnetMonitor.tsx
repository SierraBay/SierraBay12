import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { type NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { sanitizeText } from '../sanitize';
import { mapNtosProgramIcon } from './common/ntos';

export type FakeSkillEntry = {
  key: string;
  value: string | number;
};

export type NtosNtnetMonitorData = NTOSData & {
  terminal?: BooleanLike;
  ntnet_unavailable?: BooleanLike;
  skill_fail?: FakeSkillEntry[] | null;
  ntnetstatus?: BooleanLike;
  ntnetrelays?: number;
  idsstatus?: BooleanLike;
  idsalarm?: BooleanLike;
  config_softwaredownload?: BooleanLike;
  config_peertopeer?: BooleanLike;
  config_communication?: BooleanLike;
  config_systemcontrol?: BooleanLike;
  ntnetlogs?: string[];
  ntnetmaxlogs?: number;
  min_logs?: number;
  max_logs?: number;
  banned_nids?: (number | string)[];
};

const FIREWALL_RULES: {
  id: number;
  label: string;
  field:
    | 'config_softwaredownload'
    | 'config_peertopeer'
    | 'config_communication'
    | 'config_systemcontrol';
}[] = [
  { id: 1, label: 'Software Downloads', field: 'config_softwaredownload' },
  { id: 2, label: 'Peer to Peer Traffic', field: 'config_peertopeer' },
  { id: 3, label: 'Communication Systems', field: 'config_communication' },
  { id: 4, label: 'Remote System Control', field: 'config_systemcontrol' },
];

export const NtosNtnetMonitor = () => {
  const { act, data } = useBackend<NtosNtnetMonitorData>();
  const {
    terminal,
    ntnet_unavailable,
    skill_fail,
    ntnetstatus,
    ntnetrelays = 0,
    idsstatus,
    idsalarm,
    ntnetlogs = [],
    ntnetmaxlogs = 0,
    banned_nids = [],
  } = data;

  const wrenchIcon = mapNtosProgramIcon('wrench');

  return (
    <NtosWindow width={600} height={700}>
      <NtosWindow.Content scrollable>
        <Stack vertical fill>
          {ntnet_unavailable ? (
            <Stack.Item>
              <Section title="NTNet Diagnostics">
                <NoticeBox danger>
                  NTNet global subsystem is currently unavailable.
                </NoticeBox>
              </Section>
            </Stack.Item>
          ) : Array.isArray(skill_fail) && skill_fail.length > 0 ? (
            <Stack.Item>
              <Section title="System Diagnostics">
                <LabeledList>
                  {skill_fail.map((entry, index) => (
                    <LabeledList.Item
                      key={`${entry.key}-${index}`}
                      label={sanitizeText(String(entry.key))}
                    >
                      {sanitizeText(String(entry.value))}
                    </LabeledList.Item>
                  ))}
                </LabeledList>
              </Section>
            </Stack.Item>
          ) : (
            <>
              <Stack.Item>
                <Section
                  title="Wireless Connectivity"
                  buttons={
                    ntnetrelays > 0 ? (
                      <Button
                        icon="wifi"
                        color={ntnetstatus ? 'good' : 'bad'}
                        onClick={() => act('toggleWireless')}
                      >
                        {ntnetstatus ? 'Disable' : 'Enable'}
                      </Button>
                    ) : undefined
                  }
                >
                  <LabeledList>
                    <LabeledList.Item label="Active NTNet Relays">
                      <Box bold>{ntnetrelays}</Box>
                    </LabeledList.Item>
                    {ntnetrelays > 0 && (
                      <LabeledList.Item label="System Status">
                        <Box bold color={ntnetstatus ? 'good' : 'bad'}>
                          {ntnetstatus ? 'ENABLED' : 'DISABLED'}
                        </Box>
                      </LabeledList.Item>
                    )}
                  </LabeledList>
                  {ntnetrelays > 0 ? (
                    <NoticeBox info mt={1}>
                      Caution — Disabling wireless transmitters when using a
                      wireless device may prevent you from re-enabling them
                      again!
                    </NoticeBox>
                  ) : (
                    <NoticeBox warning mt={1}>
                      Wireless coverage unavailable, no relays are connected.
                    </NoticeBox>
                  )}
                </Section>
              </Stack.Item>

              <Stack.Item>
                <Section title="Firewall Configuration">
                  <Table>
                    <Table.Row header>
                      <Table.Cell>Protocol</Table.Cell>
                      <Table.Cell textAlign="center" width="110px">
                        Status
                      </Table.Cell>
                      <Table.Cell textAlign="right" width="110px">
                        Control
                      </Table.Cell>
                    </Table.Row>
                    {FIREWALL_RULES.map((rule) => {
                      const enabled = Boolean(data[rule.field]);
                      return (
                        <Table.Row key={rule.id}>
                          <Table.Cell bold>{rule.label}</Table.Cell>
                          <Table.Cell
                            textAlign="center"
                            bold
                            color={enabled ? 'good' : 'bad'}
                          >
                            {enabled ? 'ENABLED' : 'DISABLED'}
                          </Table.Cell>
                          <Table.Cell textAlign="right">
                            <Button
                              icon={wrenchIcon}
                              onClick={() =>
                                act('toggle_function', { function: rule.id })
                              }
                            >
                              Toggle
                            </Button>
                          </Table.Cell>
                        </Table.Row>
                      );
                    })}
                  </Table>
                </Section>
              </Stack.Item>

              <Stack.Item>
                <Section title="Security Systems">
                  {Boolean(idsalarm) && (
                    <NoticeBox danger>
                      <Box bold>NETWORK INCURSION DETECTED</Box>
                      <Box italic>
                        Abnormal activity has been detected in the network.
                        Please verify system logs for more information.
                      </Box>
                    </NoticeBox>
                  )}
                  <LabeledList>
                    <LabeledList.Item label="Intrusion Detection">
                      <Box bold color={idsstatus ? 'good' : 'bad'}>
                        {idsstatus ? 'ENABLED' : 'DISABLED'}
                      </Box>
                    </LabeledList.Item>
                    <LabeledList.Item label="Maximal Log Count">
                      <Box bold>{ntnetmaxlogs}</Box>
                    </LabeledList.Item>
                    <LabeledList.Item label="Blacklisted NIDs">
                      {banned_nids.length > 0 ? (
                        <Stack wrap g={0.5}>
                          {banned_nids.map((nid) => (
                            <Stack.Item key={String(nid)}>
                              <Button
                                icon="times"
                                color="bad"
                                tooltip="Unban this NID"
                                onClick={() =>
                                  act('unban_nid', { nid: Number(nid) })
                                }
                              >
                                {sanitizeText(String(nid))}
                              </Button>
                            </Stack.Item>
                          ))}
                        </Stack>
                      ) : (
                        <Box color="label">None</Box>
                      )}
                    </LabeledList.Item>
                  </LabeledList>
                  <Stack wrap g={0.5} mt={1}>
                    <Stack.Item>
                      <Button
                        icon="sync"
                        color={idsalarm ? 'bad' : undefined}
                        onClick={() => act('resetIDS')}
                      >
                        Reset IDS
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button icon="shield-alt" onClick={() => act('toggleIDS')}>
                        Toggle IDS
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="pen"
                        onClick={() => act('updatemaxlogs')}
                      >
                        Set Log Limit
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="trash"
                        color="bad"
                        onClick={() => act('purgelogs')}
                      >
                        Purge Logs
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button icon="ban" onClick={() => act('ban_nid')}>
                        Add Blacklist Entry
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button icon="check" onClick={() => act('unban_nid')}>
                        Remove Blacklist Entry
                      </Button>
                    </Stack.Item>
                  </Stack>
                </Section>
              </Stack.Item>

              <Stack.Item grow>
                <Section title={`System Logs (${ntnetlogs.length})`}>
                  {ntnetlogs.length === 0 ? (
                    <NoticeBox info>No network logs recorded.</NoticeBox>
                  ) : (
                    <Box
                      p={0.75}
                      style={{
                        maxHeight: '220px',
                        overflowY: 'auto',
                      }}
                    >
                      {ntnetlogs.map((line, index) => (
                        <Box key={index} fontFamily="monospace">
                          {sanitizeText(line)}
                        </Box>
                      ))}
                    </Box>
                  )}
                </Section>
              </Stack.Item>
            </>
          )}

          {Boolean(terminal) && (
            <Stack.Item>
              <Section title="Manual System Access">
                <Button
                  icon="terminal"
                  onClick={() => act('PC_terminal')}
                >
                  Activate Terminal
                </Button>
              </Section>
            </Stack.Item>
          )}
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
