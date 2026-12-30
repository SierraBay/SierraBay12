import {
  Box,
  Button,
  LabeledList,
  ProgressBar,
  Section,
  Slider,
  Stack,
  Table,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type JammerMethod = {
  name: string;
  cost: number;
  ref: string;
};

type Data = {
  active: BooleanLike;
  current_charge: number;
  max_charge: number;
  range: number;
  max_range: number;
  methods: JammerMethod[];
  current_method: string;
  current_cost: number;
  total_cost: number;
};

export const SuitSensorJammer = () => {
  const { act, data } = useBackend<Data>();
  const {
    active,
    current_charge = 0,
    max_charge = 0,
    range = 0,
    max_range = 14,
    methods = [],
    current_method,
    total_cost = 0,
  } = data;

  const isActive = Boolean(active);
  const safeMaxRange = Math.max(1, max_range);
  const chargePercent = max_charge > 0 ? current_charge / max_charge : 0;
  const chargeColor =
    chargePercent <= 0.25 ? 'bad' : chargePercent <= 0.5 ? 'average' : 'good';

  return (
    <Window width={340} height={470}>
      <Window.Content>
        <Stack vertical fill>
          <Stack.Item>
            <Section
              title="Status"
              buttons={
                <Box color={isActive ? 'good' : 'label'} bold>
                  {isActive ? 'Enabled' : 'Disabled'}
                </Box>
              }
            >
              <Stack>
                <Stack.Item grow>
                  <Button
                    fluid
                    icon="power-off"
                    textAlign="center"
                    selected={isActive}
                    onClick={() => act('enable_jammer')}
                  >
                    Enable
                  </Button>
                </Stack.Item>
                <Stack.Item grow>
                  <Button
                    fluid
                    icon="ban"
                    textAlign="center"
                    selected={!isActive}
                    onClick={() => act('disable_jammer')}
                  >
                    Disable
                  </Button>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section
              title="Range"
              buttons={<Box color="average">{range} m</Box>}
            >
              <Stack align="center">
                <Stack.Item>
                  <Button
                    icon="minus"
                    disabled={range <= 0}
                    onClick={() => act('decrease_range')}
                  />
                </Stack.Item>
                <Stack.Item grow>
                  <Slider
                    minValue={0}
                    maxValue={safeMaxRange}
                    step={1}
                    value={Math.min(Math.max(range, 0), safeMaxRange)}
                    format={(value) => `${value} m`}
                    onChange={(_, value) => act('set_range', { range: value })}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="plus"
                    disabled={range >= safeMaxRange}
                    onClick={() => act('increase_range')}
                  />
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          <Stack.Item grow minHeight={0}>
            <Section title="Jamming Mode" fill scrollable>
              <Table>
                <Table.Row header>
                  <Table.Cell>Mode</Table.Cell>
                  <Table.Cell collapsing textAlign="right">
                    Cost
                  </Table.Cell>
                </Table.Row>
                {methods.map((method) => (
                  <Table.Row key={method.ref}>
                    <Table.Cell>
                      <Button
                        fluid
                        selected={current_method === method.ref}
                        onClick={() =>
                          act('select_method', { ref: method.ref })
                        }
                      >
                        {method.name}
                      </Button>
                    </Table.Cell>
                    <Table.Cell collapsing textAlign="right">
                      {method.cost} W
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title="Power">
              <LabeledList>
                <LabeledList.Item label="Charge">
                  <ProgressBar
                    value={current_charge}
                    minValue={0}
                    maxValue={Math.max(1, max_charge)}
                    color={chargeColor}
                  >
                    {current_charge}/{max_charge} W
                  </ProgressBar>
                </LabeledList.Item>
                <LabeledList.Item label="Energy Consumption">
                  <Box color="average">~{total_cost} W</Box>
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
