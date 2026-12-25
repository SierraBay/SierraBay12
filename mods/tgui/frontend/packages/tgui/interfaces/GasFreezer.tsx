import {
  AnimatedNumber,
  Button,
  LabeledList,
  NumberInput,
  Section,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type GasFreezerData = {
  on: boolean;
  cooling: boolean;
  pressure: number;
  temperature: number;
  temperature_class: string;
  target: number;
  minimum: number;
  maximum: number;
  power: number;
};

export const GasFreezer = () => {
  const { act, data } = useBackend<GasFreezerData>();
  const {
    on,
    cooling,
    pressure,
    temperature,
    temperature_class,
    target,
    minimum,
    maximum,
    power,
  } = data;

  return (
    <Window width={400} height={280}>
      <Window.Content>
        <Section title="Status">
          <LabeledList>
            <LabeledList.Item label="Temperature" color={temperature_class}>
              <AnimatedNumber value={temperature} />
              {' K'}
            </LabeledList.Item>
            <LabeledList.Item label="Pressure">
              <AnimatedNumber value={pressure} />
              {' kPa'}
            </LabeledList.Item>
            <LabeledList.Item
              label="State"
              color={!on ? 'label' : cooling ? 'good' : 'average'}
            >
              {!on ? 'Off' : cooling ? 'Cooling' : 'Standby'}
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section
          title="Controls"
          buttons={
            <Button
              icon={on ? 'power-off' : 'times'}
              selected={on}
              onClick={() => act('set_power', { value: on ? 0 : 1 })}
            >
              {on ? 'On' : 'Off'}
            </Button>
          }
        >
          <LabeledList>
            <LabeledList.Item label="Target Temperature">
              <NumberInput
                animated
                value={Math.round(target)}
                unit="K"
                width="62px"
                minValue={minimum}
                maxValue={Math.max(Math.round(maximum), 1)}
                step={5}
                stepPixelSize={3}
                onChange={(value) => act('target', { value })}
              />
            </LabeledList.Item>
            <LabeledList.Item label="Presets">
              <Button
                icon="fast-backward"
                disabled={target <= minimum}
                tooltip={`Minimum (${minimum} K)`}
                onClick={() => act('target', { value: minimum })}
              />
              <Button
                disabled={target === 90}
                tooltip="Liquid oxygen (90 K)"
                onClick={() => act('target', { value: 90 })}
              >
                90 K
              </Button>
              <Button
                icon="sync"
                disabled={target === 293}
                tooltip="Room temperature (293 K)"
                onClick={() => act('target', { value: 293 })}
              />
              <Button
                icon="fast-forward"
                disabled={target >= maximum}
                tooltip={`Maximum (${maximum} K)`}
                onClick={() => act('target', { value: maximum })}
              />
            </LabeledList.Item>
            <LabeledList.Item label="Power Level">
              {[20, 40, 60, 80, 100].map((level) => (
                <Button
                  key={level}
                  selected={power === level}
                  onClick={() => act('power_level', { value: level })}
                >
                  {level}%
                </Button>
              ))}
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
