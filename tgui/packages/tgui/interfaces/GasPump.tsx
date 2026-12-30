import {
  AnimatedNumber,
  Button,
  LabeledList,
  NumberInput,
  Section,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type GasPumpData = {
  on: boolean;
  pressure_set: number;
  max_pressure: number;
  default_pressure: number;
  last_flow_rate: number;
  last_power_draw: number;
  max_power_draw: number;
};

export const GasPump = () => {
  const { act, data } = useBackend<GasPumpData>();
  const {
    on,
    pressure_set,
    max_pressure,
    default_pressure,
    last_flow_rate,
    last_power_draw,
    max_power_draw,
  } = data;
  const maxP = Math.max(Math.round(max_pressure), 1);

  return (
    <Window width={360} height={235}>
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
            <LabeledList.Item label="Load">
              <AnimatedNumber
                value={last_power_draw}
                format={(v) => `${Math.round(v)} W`}
              />
              {` / ${Math.round(max_power_draw)} W`}
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section title="Controls">
          <LabeledList>
            <LabeledList.Item label="Output Pressure">
              <NumberInput
                animated
                value={Math.round(pressure_set * 100) / 100}
                unit="kPa"
                width="80px"
                minValue={0}
                maxValue={maxP}
                step={10}
                stepPixelSize={2}
                onChange={(value) => act('pressure', { value })}
              />
            </LabeledList.Item>
            <LabeledList.Item label="Presets">
              <Button
                icon="fast-backward"
                tooltip="Minimum (0 kPa)"
                disabled={pressure_set <= 0}
                onClick={() => act('pressure', { value: 'min' })}
              />
              <Button
                icon="sync"
                tooltip={`Standard (${Math.round(default_pressure)} kPa)`}
                disabled={Math.abs(pressure_set - default_pressure) < 0.1}
                onClick={() => act('pressure', { value: 'default' })}
              />
              <Button
                icon="fast-forward"
                tooltip={`Maximum (${maxP} kPa)`}
                disabled={pressure_set >= max_pressure}
                onClick={() => act('pressure', { value: 'max' })}
              />
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
