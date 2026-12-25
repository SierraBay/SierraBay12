import {
  AnimatedNumber,
  Box,
  Button,
  LabeledList,
  NumberInput,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type OmniMixerPort = {
  dir: string;
  mode: 'none' | 'in' | 'out';
  concentration: number;
  con_lock: boolean;
};

type OmniMixerData = {
  power: boolean;
  config: boolean;
  ports: OmniMixerPort[];
  has_output: boolean;
  input_count: number;
  set_flow_rate: number;
  last_flow_rate: number;
  max_flow_rate: number;
};

const MODE_LABELS: Record<string, string> = {
  none: 'Off',
  in: 'Input',
  out: 'Output',
};

export const OmniMixer = () => {
  const { act, data } = useBackend<OmniMixerData>();
  const {
    power,
    config,
    ports = [],
    has_output,
    input_count = 0,
    set_flow_rate = 0,
    last_flow_rate = 0,
    max_flow_rate = 1,
  } = data;

  const canConfigure = config && !power;

  return (
    <Window width={410} height={config ? 340 : 280}>
      <Window.Content>
        <Section
          title="Controls"
          buttons={
            <>
              <Button
                icon="cog"
                selected={config}
                onClick={() => act('configure')}
              >
                Configure
              </Button>
              <Button
                icon={power ? 'power-off' : 'times'}
                selected={power}
                disabled={config}
                onClick={() => act('power')}
              >
                {power ? 'On' : 'Off'}
              </Button>
            </>
          }
        >
          <LabeledList>
            <LabeledList.Item label="Flow Rate">
              <AnimatedNumber
                value={last_flow_rate}
                format={(v) => `${v.toFixed(1)} L/s`}
              />
            </LabeledList.Item>
            {has_output && (
              <LabeledList.Item label="Flow Limit">
                {canConfigure ? (
                  <NumberInput
                    animated
                    value={Math.round(set_flow_rate * 10) / 10}
                    unit="L/s"
                    width="80px"
                    minValue={0}
                    maxValue={Math.max(Math.round(max_flow_rate), 1)}
                    step={5}
                    onChange={(value) => act('set_flow_rate', { value })}
                  />
                ) : (
                  `${set_flow_rate.toFixed(1)} L/s`
                )}
              </LabeledList.Item>
            )}
          </LabeledList>
        </Section>
        <Section title="Ports">
          {ports.length === 0 ? (
            <Box color="label">No active ports configured.</Box>
          ) : (
            <Table>
              {ports.map((port) => (
                <Table.Row key={port.dir} className="candystripe">
                  <Table.Cell bold collapsing pr={1}>
                    {port.dir}
                  </Table.Cell>
                  <Table.Cell>
                    {!canConfigure ? (
                      <Box color={port.mode === 'none' ? 'label' : undefined}>
                        {port.mode === 'in'
                          ? `Input (${port.concentration}%)`
                          : MODE_LABELS[port.mode] || port.mode}
                      </Box>
                    ) : (
                      <Stack g={0.5} align="center">
                        <Stack.Item>
                          <Button
                            selected={port.mode === 'none'}
                            disabled={
                              port.mode === 'out' ||
                              (port.mode === 'in' && input_count <= 2)
                            }
                            onClick={() =>
                              act('switch_mode', {
                                dir: port.dir,
                                mode: 'none',
                              })
                            }
                          >
                            Off
                          </Button>
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            selected={port.mode === 'in'}
                            disabled={port.mode === 'out'}
                            onClick={() =>
                              act('switch_mode', { dir: port.dir, mode: 'in' })
                            }
                          >
                            In
                          </Button>
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            selected={port.mode === 'out'}
                            onClick={() =>
                              act('switch_mode', { dir: port.dir, mode: 'out' })
                            }
                          >
                            Out
                          </Button>
                        </Stack.Item>
                        {port.mode === 'in' && (
                          <>
                            <Stack.Item ml={1}>
                              <NumberInput
                                animated
                                value={port.concentration}
                                unit="%"
                                width="58px"
                                minValue={0}
                                maxValue={100}
                                step={1}
                                disabled={port.con_lock}
                                onChange={(value) =>
                                  act('set_concentration', {
                                    dir: port.dir,
                                    value,
                                  })
                                }
                              />
                            </Stack.Item>
                            <Stack.Item>
                              <Button
                                icon={port.con_lock ? 'lock' : 'unlock'}
                                selected={port.con_lock}
                                tooltip="Lock concentration"
                                onClick={() =>
                                  act('toggle_conlock', { dir: port.dir })
                                }
                              />
                            </Stack.Item>
                          </>
                        )}
                      </Stack>
                    )}
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table>
          )}
        </Section>
      </Window.Content>
    </Window>
  );
};
