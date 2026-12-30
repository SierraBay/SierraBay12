import { useState } from 'react';
import {
  Box,
  Button,
  Icon,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
  Tabs,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { EcgMonitor } from './common/EcgMonitor';

type Injury = {
  limb: string;
  issue: string;
};

type VictimInfo = {
  name: string;
};

type PatientMonitoringData = {
  connected_table: boolean;
  supports_controls?: boolean;
  beep?: boolean;
  read_alerts?: boolean;
  detailed?: boolean;
  victim: VictimInfo | null;
  cardiac_rhythm?: string;
  bpm?: number;
  rhythm_is_safe?: boolean;
  infarct_progress?: number;
  cardiac_status?: string;
  blood_pressure?: string;
  oxygenation?: number;
  bp_status?: string;
  oxy_status?: string;
  temperature?: number;
  breathing?: string;
  breath_status?: string;
  brain_activity?: string;
  brain_status?: string;
  injuries?: Injury[];
  alerts?: string[];
};

type MonitorTab = 'vitals' | 'anatomical';

const statusToColor = (status?: string) => {
  switch (status) {
    case 'danger':
      return 'bad';
    case 'warning':
      return 'average';
    case 'normal-pulse':
      return 'good';
    default:
      return undefined;
  }
};

export const PatientMonitoringConsole = () => {
  const { act, data } = useBackend<PatientMonitoringData>();
  const [tab, setTab] = useState<MonitorTab>('vitals');

  const {
    connected_table,
    supports_controls = false,
    beep = false,
    read_alerts = false,
    detailed = true,
    victim,
    cardiac_rhythm = 'Asystole',
    bpm = 0,
    rhythm_is_safe = false,
    infarct_progress = 0,
    cardiac_status = 'Unknown',
    blood_pressure = '0/0',
    oxygenation = 0,
    bp_status,
    oxy_status,
    temperature = 0,
    breathing = 'none',
    breath_status,
    brain_activity = 'none',
    brain_status,
    injuries = [],
    alerts = [],
  } = data;

  const activeTab: MonitorTab = detailed ? tab : 'vitals';
  const ecgRgb = rhythm_is_safe ? '0, 230, 118' : '255, 59, 48';
  const ecgHex = rhythm_is_safe ? '#00e676' : '#ff3b30';
  const spo2Color = statusToColor(oxy_status);
  const respColor = statusToColor(breath_status);

  return (
    <Window width={580} height={supports_controls ? 530 : 490}>
      <Window.Content>
        <Stack vertical fill>
          <Stack.Item>
            <Stack align="center" justify="space-between">
              <Stack.Item>
                <Tabs>
                  <Tabs.Tab
                    icon="heartbeat"
                    selected={activeTab === 'vitals'}
                    onClick={() => setTab('vitals')}
                  >
                    Physiological
                  </Tabs.Tab>
                  {Boolean(detailed) && (
                    <Tabs.Tab
                      icon="bone"
                      selected={activeTab === 'anatomical'}
                      color={injuries.length > 0 ? 'average' : undefined}
                      onClick={() => setTab('anatomical')}
                    >
                      Anatomical
                      {injuries.length > 0 ? ` (${injuries.length})` : ''}
                    </Tabs.Tab>
                  )}
                </Tabs>
              </Stack.Item>
              <Stack.Item pr={0.5}>
                <Stack g={1} align="center">
                  <Stack.Item>
                    <Box
                      fontSize={0.85}
                      color={connected_table ? 'good' : 'label'}
                    >
                      <Icon
                        name={connected_table ? 'link' : 'unlink'}
                        mr={0.4}
                      />
                      {connected_table ? 'TABLE LINKED' : 'UNLINKED'}
                    </Box>
                  </Stack.Item>
                  <Stack.Item color="label">·</Stack.Item>
                  <Stack.Item>
                    <Box
                      fontSize={0.95}
                      bold={Boolean(victim)}
                      color={victim ? 'default' : 'label'}
                    >
                      {victim ? victim.name : 'NO PATIENT'}
                    </Box>
                  </Stack.Item>
                </Stack>
              </Stack.Item>
            </Stack>
          </Stack.Item>

          {!victim && (
            <Stack.Item grow minHeight={0}>
              <Box
                p={1}
                style={{
                  backgroundColor: '#050708',
                  border: '1px solid #1e272c',
                  height: '100%',
                  fontFamily: 'monospace',
                }}
              >
                <Stack vertical fill justify="space-between">
                  <Stack.Item>
                    <NoticeBox info mb={1}>
                      {connected_table
                        ? 'Standby — waiting for patient placement on operating table.'
                        : 'Standby — waiting for connection or patient placement.'}
                    </NoticeBox>
                    <Stack vertical g={1}>
                      {[
                        { label: 'II · ECG', readout: 'HR (BPM)', color: '#3f5a4b' },
                        { label: 'Pleth', readout: 'SpO2 (%)', color: '#2b4f60' },
                        { label: 'Resp', readout: 'RESP', color: '#455259' },
                      ].map((ch) => (
                        <Stack.Item
                          key={ch.label}
                          py={0.5}
                          style={{ borderBottom: '1px solid #141c20' }}
                        >
                          <Stack align="center">
                            <Stack.Item grow>
                              <Box fontSize={0.85} style={{ color: ch.color }}>
                                {ch.label}
                              </Box>
                              <Box
                                mt={2.5}
                                style={{
                                  borderTop: `1px dashed ${ch.color}`,
                                  opacity: 0.55,
                                }}
                              />
                              <Box
                                mt={2.5}
                                fontSize={0.8}
                                color="label"
                                textAlign="center"
                              >
                                NO SIGNAL
                              </Box>
                            </Stack.Item>
                            <Stack.Item width="115px" pl={1}>
                              <Box fontSize={0.85} style={{ color: ch.color }}>
                                {ch.readout}
                              </Box>
                              <Box
                                bold
                                fontSize={2.4}
                                lineHeight={1.1}
                                style={{ color: '#324148' }}
                              >
                                ---
                              </Box>
                            </Stack.Item>
                          </Stack>
                        </Stack.Item>
                      ))}
                    </Stack>
                  </Stack.Item>

                  <Stack.Item pt={0.75}>
                    <Stack>
                      {[
                        { label: 'NBP (mmHg)', color: '#5d3434' },
                        { label: 'TEMP (°C)', color: '#5d5334' },
                        { label: 'EEG / BRAIN', color: '#455259' },
                      ].map((item) => (
                        <Stack.Item key={item.label} grow basis={0}>
                          <Box fontSize={0.85} style={{ color: item.color }}>
                            {item.label}
                          </Box>
                          <Box
                            bold
                            fontSize={1.8}
                            style={{ color: '#324148' }}
                          >
                            ---
                          </Box>
                        </Stack.Item>
                      ))}
                    </Stack>
                  </Stack.Item>
                </Stack>
              </Box>
            </Stack.Item>
          )}

          {Boolean(victim && activeTab === 'vitals') && (
            <Stack.Item grow>
              <Box
                p={1}
                style={{
                  backgroundColor: '#050708',
                  border: '1px solid #1e272c',
                  height: '100%',
                  fontFamily: 'monospace',
                }}
              >
                <Stack vertical fill>
                  <Stack.Item
                    pb={0.5}
                    style={{ borderBottom: '1px solid #141c20' }}
                  >
                    <Stack align="center">
                      <Stack.Item grow>
                        <Box fontSize={0.85} style={{ color: ecgHex }}>
                          II &middot; {cardiac_rhythm}
                        </Box>
                        <EcgMonitor
                          mode="ecg"
                          rhythm={cardiac_rhythm}
                          bpm={bpm}
                          infarctProgress={infarct_progress}
                          rgb={ecgRgb}
                          height={72}
                        />
                      </Stack.Item>
                      <Stack.Item width="115px" pl={1}>
                        <Box fontSize={0.85} style={{ color: ecgHex }}>
                          HR (BPM)
                        </Box>
                        <Box
                          bold
                          fontSize={2.4}
                          lineHeight={1.1}
                          style={{ color: ecgHex }}
                        >
                          {bpm}
                        </Box>
                        <Box fontSize={0.8} color="label">
                          {cardiac_status}
                        </Box>
                      </Stack.Item>
                    </Stack>
                  </Stack.Item>

                  <Stack.Item
                    py={0.5}
                    style={{ borderBottom: '1px solid #141c20' }}
                  >
                    <Stack align="center">
                      <Stack.Item grow>
                        <Box fontSize={0.85} style={{ color: '#29b6f6' }}>
                          Pleth
                        </Box>
                        <EcgMonitor
                          mode="pleth"
                          rhythm={cardiac_rhythm}
                          bpm={bpm}
                          oxygenation={oxygenation}
                          rgb="41, 182, 246"
                          height={68}
                        />
                      </Stack.Item>
                      <Stack.Item width="115px" pl={1}>
                        <Box fontSize={0.85} style={{ color: '#29b6f6' }}>
                          SpO2 (%)
                        </Box>
                        <Box
                          bold
                          fontSize={2.4}
                          lineHeight={1.1}
                          color={spo2Color === 'good' ? undefined : spo2Color}
                          style={
                            spo2Color === 'good'
                              ? { color: '#29b6f6' }
                              : undefined
                          }
                        >
                          {oxygenation}
                        </Box>
                      </Stack.Item>
                    </Stack>
                  </Stack.Item>

                  <Stack.Item
                    py={0.5}
                    style={{ borderBottom: '1px solid #141c20' }}
                  >
                    <Stack align="center">
                      <Stack.Item grow>
                        <Box fontSize={0.85} style={{ color: '#cfd8dc' }}>
                          Resp
                        </Box>
                        <EcgMonitor
                          mode="resp"
                          breathing={breathing}
                          rgb="207, 216, 220"
                          height={60}
                        />
                      </Stack.Item>
                      <Stack.Item width="115px" pl={1}>
                        <Box fontSize={0.85} style={{ color: '#cfd8dc' }}>
                          RESP
                        </Box>
                        <Box
                          bold
                          fontSize={1.3}
                          color={respColor === 'good' ? undefined : respColor}
                          style={
                            respColor === 'good'
                              ? { color: '#cfd8dc' }
                              : undefined
                          }
                        >
                          {breathing.toUpperCase()}
                        </Box>
                      </Stack.Item>
                    </Stack>
                  </Stack.Item>

                  <Stack.Item pt={0.75}>
                    <Stack>
                      <Stack.Item grow basis={0}>
                        <Box fontSize={0.85} style={{ color: '#ff5252' }}>
                          NBP (mmHg)
                        </Box>
                        <Box
                          bold
                          fontSize={1.8}
                          color={bp_status === 'danger' ? 'bad' : undefined}
                          style={
                            bp_status !== 'danger'
                              ? { color: '#ff5252' }
                              : undefined
                          }
                        >
                          {blood_pressure}
                        </Box>
                      </Stack.Item>
                      <Stack.Item grow basis={0}>
                        <Box fontSize={0.85} style={{ color: '#ffd54f' }}>
                          TEMP (°C)
                        </Box>
                        <Box bold fontSize={1.8} style={{ color: '#ffd54f' }}>
                          {temperature}
                        </Box>
                      </Stack.Item>
                      <Stack.Item grow basis={0}>
                        <Box fontSize={0.85} color="label">
                          EEG / BRAIN
                        </Box>
                        <Box
                          bold
                          fontSize={1.3}
                          color={statusToColor(brain_status)}
                        >
                          {brain_activity.toUpperCase()}
                        </Box>
                      </Stack.Item>
                    </Stack>
                  </Stack.Item>

                  {alerts.length > 0 && (
                    <Stack.Item pt={0.5}>
                      <NoticeBox danger mb={0}>
                        {alerts.join(' | ')}
                      </NoticeBox>
                    </Stack.Item>
                  )}
                </Stack>
              </Box>
            </Stack.Item>
          )}

          {Boolean(victim && activeTab === 'anatomical') && (
            <Stack.Item grow minHeight={0}>
              <Section
                fill
                scrollable
                title="NanoTrasen Anatomical Diagnostics"
              >
                {injuries.length === 0 ? (
                  <NoticeBox success>
                    No structural fractures or arterial bleeding detected.
                  </NoticeBox>
                ) : (
                  <LabeledList>
                    {injuries.map((injury, idx) => (
                      <LabeledList.Item
                        key={`${injury.limb}-${idx}`}
                        label={injury.limb}
                        color="average"
                      >
                        {injury.issue}
                      </LabeledList.Item>
                    ))}
                  </LabeledList>
                )}
              </Section>
            </Stack.Item>
          )}

          {Boolean(supports_controls) && (
            <Stack.Item>
              <Stack justify="flex-end">
                <Stack.Item>
                  <Button
                    icon={beep ? 'volume-up' : 'volume-mute'}
                    selected={beep}
                    onClick={() => act('toggle_beep')}
                  >
                    {beep ? 'Audio: On' : 'Audio: Mute'}
                  </Button>
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon={read_alerts ? 'bell' : 'bell-slash'}
                    selected={read_alerts}
                    onClick={() => act('toggle_alerts')}
                  >
                    {read_alerts ? 'Annunciator: Active' : 'Annunciator: Off'}
                  </Button>
                </Stack.Item>
                {connected_table ? (
                  <Stack.Item>
                    <Button
                      icon="unlink"
                      onClick={() => act('disconnect_table')}
                    >
                      Disconnect Table
                    </Button>
                  </Stack.Item>
                ) : (
                  Boolean(victim) && (
                    <Stack.Item>
                      <Button
                        icon="times"
                        onClick={() => act('release_patient')}
                      >
                        Release Patient
                      </Button>
                    </Stack.Item>
                  )
                )}
              </Stack>
            </Stack.Item>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};
