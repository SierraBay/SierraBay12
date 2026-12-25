import {
  AnimatedNumber,
  Button,
  LabeledList,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type OxygenRegeneratorData = {
  on: boolean;
  power_setting: number;
  gas_processed: number;
  air1_pressure: number;
  air2_pressure: number;
  tank_pressure: number;
  target_pressure: number;
  phase: string;
  co2: number;
  o2: number;
};

const PHASE_LABELS: Record<string, string> = {
  filling: 'Filling',
  processing: 'Processing',
  releasing: 'Releasing',
};

export const OxygenRegenerator = () => {
  const { act, data } = useBackend<OxygenRegeneratorData>();
  const {
    on,
    power_setting,
    gas_processed,
    air1_pressure,
    air2_pressure,
    tank_pressure,
    target_pressure,
    phase,
    co2,
    o2,
  } = data;

  const phaseLabel = PHASE_LABELS[phase] || phase;

  return (
    <Window width={400} height={290}>
      <Window.Content>
        <Section
          title="Status"
          buttons={
            <Button
              icon={on ? 'power-off' : 'times'}
              selected={on}
              onClick={() => act('toggle_power')}
            >
              {on ? 'On' : 'Off'}
            </Button>
          }
        >
          <LabeledList>
            <LabeledList.Item
              label="Phase"
              color={on ? 'good' : 'label'}
            >
              {on ? phaseLabel : 'Standby'}
            </LabeledList.Item>
            <LabeledList.Item label="Gas Processed">
              <AnimatedNumber
                value={gas_processed}
                format={(v) => `${v.toFixed(2)} mol/s`}
              />
            </LabeledList.Item>
            <LabeledList.Item label="Input Pressure">
              <AnimatedNumber
                value={air1_pressure}
                format={(v) => `${Math.round(v)} kPa`}
              />
            </LabeledList.Item>
            <LabeledList.Item label="Tank Pressure">
              <AnimatedNumber
                value={tank_pressure}
                format={(v) => `${Math.round(v)} kPa`}
              />
              {` / ${Math.round(target_pressure)} kPa`}
            </LabeledList.Item>
            <LabeledList.Item label="Output Pressure">
              <AnimatedNumber
                value={air2_pressure}
                format={(v) => `${Math.round(v)} kPa`}
              />
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section title="Internal Tank & Power">
          <LabeledList>
            <LabeledList.Item label="Oxygen (O₂)">
              <ProgressBar value={o2 / 100} color="good">
                {`${Math.round(o2)}%`}
              </ProgressBar>
            </LabeledList.Item>
            <LabeledList.Item label="CO₂">
              <ProgressBar value={co2 / 100} color="average">
                {`${Math.round(co2)}%`}
              </ProgressBar>
            </LabeledList.Item>
            <LabeledList.Item label="Power Level">
              <Stack>
                {[1, 2, 3, 4, 5].map((level) => (
                  <Stack.Item key={level}>
                    <Button
                      selected={power_setting === level}
                      onClick={() => act('set_power', { value: level })}
                    >
                      {level}
                    </Button>
                  </Stack.Item>
                ))}
              </Stack>
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
