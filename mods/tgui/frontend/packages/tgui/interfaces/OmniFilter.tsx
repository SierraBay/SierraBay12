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

type OmniFilterPort = {
  dir: string;
  mode: 'none' | 'in' | 'out' | 'filter';
  filter_type: string | null;
};

type OmniFilterData = {
  power: boolean;
  config: boolean;
  ports: OmniFilterPort[];
  has_output: boolean;
  set_flow_rate: number;
  last_flow_rate: number;
  max_flow_rate: number;
  gas_modes: string[];
};

const MODE_LABELS: Record<string, string> = {
  none: 'Off',
  in: 'Input',
  out: 'Output',
  filter: 'Filter',
};

export const OmniFilter = () => {
  const { act, data } = useBackend<OmniFilterData>();
  const {
    power,
    config,
    ports = [],
    has_output,
    set_flow_rate = 0,
    last_flow_rate = 0,
    max_flow_rate = 1,
    gas_modes = [],
  } = data;

  const canConfigure = config && !power;

  return (
    <Window width={390} height={config ? 420 : 280}>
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
                        {port.mode === 'filter'
                          ? `Filter: ${port.filter_type || 'None'}`
                          : MODE_LABELS[port.mode] || port.mode}
                      </Box>
                    ) : (
                      <Stack vertical g={0.5}>
                        <Stack.Item>
                          <Stack g={0.5}>
                            <Stack.Item>
                              <Button
                                selected={port.mode === 'in'}
                                onClick={() =>
                                  act('switch_mode', {
                                    dir: port.dir,
                                    mode: 'in',
                                  })
                                }
                              >
                                In
                              </Button>
                            </Stack.Item>
                            <Stack.Item>
                              <Button
                                selected={port.mode === 'out'}
                                onClick={() =>
                                  act('switch_mode', {
                                    dir: port.dir,
                                    mode: 'out',
                                  })
                                }
                              >
                                Out
                              </Button>
                            </Stack.Item>
                          </Stack>
                        </Stack.Item>
                        {port.mode !== 'in' && port.mode !== 'out' && (
                          <Stack.Item>
                            <Stack wrap g={0.3}>
                              {gas_modes.map((gas) => {
                                const isSelected =
                                  gas === 'None'
                                    ? port.mode === 'none'
                                    : port.filter_type === gas;
                                return (
                                  <Stack.Item key={gas}>
                                    <Button
                                      selected={isSelected}
                                      onClick={() =>
                                        act('switch_filter', {
                                          dir: port.dir,
                                          gas,
                                        })
                                      }
                                    >
                                      {gas}
                                    </Button>
                                  </Stack.Item>
                                );
                              })}
                            </Stack>
                          </Stack.Item>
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
