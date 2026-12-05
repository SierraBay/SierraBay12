import { useBackend, useLocalState } from '../backend';
import {
  Box,
  Button,
  Input,
  LabeledList,
  NoticeBox,
  NumberInput,
  Section,
  Stack,
  Table,
  Tabs,
} from '../components';
import { Window } from '../layouts';
import { AccessList } from './common/AccessList';

type AccessEntry = {
  desc: string;
  ref: string;
};

type AccessRegion = {
  name: string;
  regid: number;
  accesses: AccessEntry[];
};

type GuestPassData = {
  mode: number;
  internal_log: string[];
  serial: string;
  giv_name: string;
  reason: string;
  duration: number;
  giver: boolean;
  giver_name: string | null;
  selected_accesses: string[];
  access_regions: AccessRegion[];
};

const DURATION_PRESETS = [5, 15, 30, 60];

export const GuestPassTerminal = (props, context) => {
  const { act, data } = useBackend<GuestPassData>(context);
  const {
    mode,
    internal_log = [],
    serial,
    giv_name,
    reason,
    duration,
    giver,
    giver_name,
    selected_accesses = [],
    access_regions = [],
  } = data;

  const [draftName, setDraftName] = useLocalState<string | null>(
    context,
    'draftName',
    null
  );
  const [draftReason, setDraftReason] = useLocalState<string | null>(
    context,
    'draftReason',
    null
  );

  const handleIssue = () => {
    const payload: Record<string, unknown> = { duration };
    if (draftName !== null) {
      payload.giv_name = draftName;
      setDraftName(null);
    }
    if (draftReason !== null) {
      payload.reason = draftReason;
      setDraftReason(null);
    }
    act('issue', payload);
  };

  return (
    <Window width={580} height={600}>
      <Window.Content>
        <Stack fill vertical>
          <Stack.Item>
            <Stack align="center" justify="space-between">
              <Stack.Item>
                <Tabs>
                  <Tabs.Tab
                    icon="id-card"
                    selected={mode === 0}
                    onClick={() => act('mode', { mode: 0 })}
                  >
                    Issue Pass
                  </Tabs.Tab>
                  <Tabs.Tab
                    icon="clipboard-list"
                    selected={mode === 1}
                    onClick={() => act('mode', { mode: 1 })}
                  >
                    Activity Log ({internal_log.length})
                  </Tabs.Tab>
                </Tabs>
              </Stack.Item>
              <Stack.Item>
                <Button
                  icon={giver ? 'eject' : 'id-card'}
                  color={giver ? undefined : 'good'}
                  content={giver ? `Eject: ${giver_name}` : 'Insert ID Card'}
                  onClick={() => act('id')}
                />
              </Stack.Item>
            </Stack>
          </Stack.Item>

          {mode === 1 ? (
            <Stack.Item grow>
              <Section
                fill
                scrollable
                title={`Activity Log (#${serial})`}
                buttons={
                  <Button
                    icon="print"
                    content="Print Log"
                    disabled={internal_log.length === 0}
                    onClick={() => act('print')}
                  />
                }
              >
                {internal_log.length === 0 ? (
                  <NoticeBox>No passes issued yet.</NoticeBox>
                ) : (
                  <Table>
                    {internal_log.map((entry, idx) => (
                      <Table.Row key={idx} className="candystripe">
                        <Table.Cell p={0.75}>{entry}</Table.Cell>
                      </Table.Row>
                    ))}
                  </Table>
                )}
              </Section>
            </Stack.Item>
          ) : !giver ? (
            <Stack.Item grow>
              <Section fill title="Issuing Authorization">
                <NoticeBox info>
                  No ID card inserted. Swipe an ID card on the terminal or click{' '}
                  <b>Insert ID Card</b> while holding one to configure a guest
                  pass.
                </NoticeBox>
              </Section>
            </Stack.Item>
          ) : (
            <>
              <Stack.Item>
                <Section
                  title="Pass Details"
                  buttons={
                    <Stack align="center">
                      <Stack.Item>
                        <Box inline color="label" mr={1}>
                          {selected_accesses.length} selected
                        </Box>
                      </Stack.Item>
                      <Stack.Item>
                        <Button
                          icon="print"
                          color="good"
                          content="Issue Pass"
                          disabled={selected_accesses.length === 0}
                          onClick={handleIssue}
                        />
                      </Stack.Item>
                    </Stack>
                  }
                >
                  <LabeledList>
                    <LabeledList.Item label="Issued To">
                      <Input
                        fluid
                        value={draftName ?? giv_name}
                        onInput={(e, val) => setDraftName(val)}
                        onChange={(e, val) => {
                          setDraftName(null);
                          act('giv_name', { value: val });
                        }}
                      />
                    </LabeledList.Item>
                    <LabeledList.Item label="Reason">
                      <Input
                        fluid
                        value={draftReason ?? reason}
                        onInput={(e, val) => setDraftReason(val)}
                        onChange={(e, val) => {
                          setDraftReason(null);
                          act('reason', { value: val });
                        }}
                      />
                    </LabeledList.Item>
                    <LabeledList.Item label="Duration">
                      <Stack align="center">
                        <Stack.Item>
                          <NumberInput
                            value={duration}
                            minValue={1}
                            maxValue={60}
                            step={1}
                            unit="min"
                            width="74px"
                            mr={0.5}
                            onChange={(e, val) =>
                              act('duration', { value: val })
                            }
                          />
                        </Stack.Item>
                        {DURATION_PRESETS.map((preset) => (
                          <Stack.Item key={preset}>
                            <Button
                              content={`${preset}m`}
                              selected={duration === preset}
                              onClick={() =>
                                act('duration', { value: preset })
                              }
                            />
                          </Stack.Item>
                        ))}
                      </Stack>
                    </LabeledList.Item>
                  </LabeledList>
                </Section>
              </Stack.Item>

              <Stack.Item grow>
                {access_regions.length === 0 ? (
                  <Section fill title="Access">
                    <NoticeBox>
                      This ID card grants no station accesses.
                    </NoticeBox>
                  </Section>
                ) : (
                  <AccessList
                    accesses={access_regions}
                    selectedList={selected_accesses}
                    accessMod={(ref) => act('access', { access: ref })}
                    grantAll={() => act('grant_all')}
                    denyAll={() => act('clear_all')}
                    grantDep={(reg) => act('grant_region', { region: reg })}
                    denyDep={(reg) => act('deny_region', { region: reg })}
                  />
                )}
              </Stack.Item>
            </>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};
