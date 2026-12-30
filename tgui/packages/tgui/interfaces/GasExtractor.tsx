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

type GasExtractorData = {
  on: boolean;
  id: string;
  target_pressure: number;
  max_pressure: number;
  external_mode: boolean;
  frequency: number;
  last_flow_rate: number;
};

export const GasExtractor = () => {
  const { act, data } = useBackend<GasExtractorData>();
  const {
    on,
    id,
    target_pressure,
    max_pressure,
    external_mode,
    frequency,
    last_flow_rate,
  } = data;

  const [tagDraft, setTagDraft] = useState(id || '');
  const [freqDraft, setFreqDraft] = useState(String(frequency || 1439));

  useEffect(() => {
    setTagDraft(id || '');
  }, [id]);

  useEffect(() => {
    setFreqDraft(String(frequency || 1439));
  }, [frequency]);

  const maxP = Math.max(Math.round(max_pressure), 1);

  return (
    <Window width={390} height={295}>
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
            <LabeledList.Item label="Pressure Check">
              <Stack g={0.5} align="center">
                <Stack.Item>
                  <Button
                    selected={!external_mode}
                    onClick={() => {
                      if (external_mode) act('toggle_mode');
                    }}
                  >
                    Internal
                  </Button>
                </Stack.Item>
                <Stack.Item>
                  <Button
                    selected={external_mode}
                    onClick={() => {
                      if (!external_mode) act('toggle_mode');
                    }}
                  >
                    External
                  </Button>
                </Stack.Item>
              </Stack>
              <Box color="label" fontSize={0.85} mt={0.25}>
                Switching mode turns the extractor off.
              </Box>
            </LabeledList.Item>
            <LabeledList.Item label="Target Pressure">
              <Stack g={0.5}>
                <Stack.Item>
                  <NumberInput
                    animated
                    value={Math.round(target_pressure * 100) / 100}
                    unit="kPa"
                    width="85px"
                    minValue={0}
                    maxValue={maxP}
                    step={10}
                    onChange={(value) => act('set_pressure', { value })}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Button
                    disabled={target_pressure >= max_pressure}
                    onClick={() => act('set_pressure', { value: 'max' })}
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
