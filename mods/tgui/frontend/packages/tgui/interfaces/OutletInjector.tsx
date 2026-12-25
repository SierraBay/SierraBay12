import { useEffect, useState } from 'react';
import {
  AnimatedNumber,
  Box,
  Button,
  Input,
  LabeledList,
  NumberInput,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type OutletInjectorData = {
  on: boolean;
  id: string;
  frequency: number;
  flow_rate: number;
  max_flow_rate: number;
  last_flow_rate: number;
};

export const OutletInjector = () => {
  const { act, data } = useBackend<OutletInjectorData>();
  const { on, id, frequency, flow_rate, max_flow_rate, last_flow_rate } = data;

  const [tagDraft, setTagDraft] = useState(id || '');
  const [freqDraft, setFreqDraft] = useState(String(frequency || 1439));

  useEffect(() => {
    setTagDraft(id || '');
  }, [id]);

  useEffect(() => {
    setFreqDraft(String(frequency || 1439));
  }, [frequency]);

  const maxFlow = Math.max(Math.round(max_flow_rate), 1);

  return (
    <Window width={390} height={260}>
      <Window.Content>
        <Section
          title="Status"
          buttons={
            <Button
              icon={on ? 'power-off' : 'times'}
              selected={on}
              onClick={() => act('power')}
            >
              {on ? 'On' : 'Off'}
            </Button>
          }
        >
          <LabeledList>
            <LabeledList.Item label="Flow Rate">
              <AnimatedNumber
                value={last_flow_rate}
                format={(v) => `${v.toFixed(1)} L/s`}
              />
            </LabeledList.Item>
            <LabeledList.Item label="Flow Limit">
              <Stack g={0.5}>
                <Stack.Item>
                  <NumberInput
                    animated
                    value={Math.round(flow_rate * 10) / 10}
                    unit="L/s"
                    width="85px"
                    minValue={0}
                    maxValue={maxFlow}
                    step={5}
                    onChange={(value) => act('set_flow_rate', { value })}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Button
                    disabled={flow_rate >= max_flow_rate}
                    onClick={() => act('set_flow_rate', { value: 'max' })}
                  >
                    Max
                  </Button>
                </Stack.Item>
              </Stack>
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section title="Network">
          <LabeledList>
            <LabeledList.Item label="ID Tag">
              <Stack g={0.5}>
                <Stack.Item grow minWidth={0}>
                  <Input
                    fluid
                    value={tagDraft}
                    onInput={(_, value) => setTagDraft(value)}
                    onEnter={(_, value) => act('set_tag', { value })}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Button onClick={() => act('set_tag', { value: tagDraft })}>
                    Set
                  </Button>
                </Stack.Item>
              </Stack>
            </LabeledList.Item>
            <LabeledList.Item label="Frequency">
              <Stack g={0.5}>
                <Stack.Item>
                  <Input
                    width="90px"
                    value={freqDraft}
                    onInput={(_, value) => setFreqDraft(value)}
                    onEnter={(_, value) =>
                      act('set_frequency', { value: Number(value) })
                    }
                  />
                </Stack.Item>
                <Stack.Item>
                  <Button
                    onClick={() =>
                      act('set_frequency', { value: Number(freqDraft) })
                    }
                  >
                    Set
                  </Button>
                </Stack.Item>
                <Stack.Item>
                  <Box color="label">
                    {((frequency || 0) / 10).toFixed(1)} MHz
                  </Box>
                </Stack.Item>
              </Stack>
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
