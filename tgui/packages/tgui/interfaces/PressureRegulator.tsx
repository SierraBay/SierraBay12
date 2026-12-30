import {
  AnimatedNumber,
  Button,
  LabeledList,
  NumberInput,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type PressureRegulatorData = {
  on: boolean;
  flowing: boolean;
  pressure_set: number;
  max_pressure: number;
  default_pressure: number;
  input_pressure: number;
  output_pressure: number;
  regulate_mode: number;
  set_flow_rate: number;
  max_flow_rate: number;
  last_flow_rate: number;
};

const REGULATE_MODES = [
  { id: 0, label: 'Off' },
  { id: 1, label: 'Input' },
  { id: 2, label: 'Output' },
];

export const PressureRegulator = () => {
  const { act, data } = useBackend<PressureRegulatorData>();
  const {
    on,
    flowing,
    pressure_set,
    max_pressure,
    default_pressure,
    input_pressure,
    output_pressure,
    regulate_mode,
    set_flow_rate,
    max_flow_rate,
    last_flow_rate,
  } = data;

  const maxP = Math.max(Math.round(max_pressure), 1);
  const maxFlow = Math.max(Math.round(max_flow_rate), 1);

  return (
    <Window width={390} height={315}>
      <Window.Content>
        <Section
          title="Status"
          buttons={
            <Button
              icon={on ? 'unlock' : 'lock'}
              selected={on}
              onClick={() => act('toggle_valve')}
            >
              {on ? 'Open' : 'Closed'}
            </Button>
          }
        >
          <LabeledList>
            <LabeledList.Item
              label="State"
              color={!on ? 'label' : flowing ? 'good' : 'average'}
            >
              {!on ? 'Valve Closed' : flowing ? 'Flowing' : 'Holding'}
            </LabeledList.Item>
            <LabeledList.Item label="Input Pressure">
              <AnimatedNumber
                value={input_pressure}
                format={(v) => `${v.toFixed(1)} kPa`}
              />
            </LabeledList.Item>
            <LabeledList.Item label="Output Pressure">
              <AnimatedNumber
                value={output_pressure}
                format={(v) => `${v.toFixed(1)} kPa`}
              />
            </LabeledList.Item>
            <LabeledList.Item label="Flow Rate">
              <AnimatedNumber
                value={last_flow_rate}
                format={(v) => `${v.toFixed(1)} L/s`}
              />
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section title="Controls">
          <LabeledList>
            <LabeledList.Item label="Regulation">
              <Stack>
                {REGULATE_MODES.map((mode) => (
                  <Stack.Item key={mode.id}>
                    <Button
                      selected={regulate_mode === mode.id}
                      onClick={() => act('regulate_mode', { mode: mode.id })}
                    >
                      {mode.label}
                    </Button>
                  </Stack.Item>
                ))}
              </Stack>
            </LabeledList.Item>
            <LabeledList.Item label="Target Pressure">
              <Stack>
                <Stack.Item>
                  <NumberInput
                    animated
                    value={Math.round(pressure_set * 100) / 100}
                    unit="kPa"
                    width="80px"
                    minValue={0}
                    maxValue={maxP}
                    step={10}
                    onChange={(value) => act('set_pressure', { value })}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="fast-backward"
                    tooltip="Minimum (0 kPa)"
                    disabled={pressure_set <= 0}
                    onClick={() => act('set_pressure', { value: 'min' })}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="sync"
                    tooltip={`Standard (${Math.round(default_pressure)} kPa)`}
                    disabled={Math.abs(pressure_set - default_pressure) < 0.1}
                    onClick={() => act('set_pressure', { value: 'default' })}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="fast-forward"
                    tooltip={`Maximum (${maxP} kPa)`}
                    disabled={pressure_set >= max_pressure}
                    onClick={() => act('set_pressure', { value: 'max' })}
                  />
                </Stack.Item>
              </Stack>
            </LabeledList.Item>
            <LabeledList.Item label="Flow Limit">
              <Stack>
                <Stack.Item>
                  <NumberInput
                    animated
                    value={Math.round(set_flow_rate * 10) / 10}
                    unit="L/s"
                    width="80px"
                    minValue={0}
                    maxValue={maxFlow}
                    step={5}
                    onChange={(value) => act('set_flow_rate', { value })}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Button
                    disabled={set_flow_rate <= 0}
                    onClick={() => act('set_flow_rate', { value: 'min' })}
                  >
                    0
                  </Button>
                </Stack.Item>
                <Stack.Item>
                  <Button
                    disabled={set_flow_rate >= max_flow_rate}
                    onClick={() => act('set_flow_rate', { value: 'max' })}
                  >
                    Max
                  </Button>
                </Stack.Item>
              </Stack>
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
