import {
  AnimatedNumber,
  Button,
  LabeledList,
  NumberInput,
  Section,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type GasHeaterData = {
  on: boolean;
  pressure: number;
  temperature: number;
  hot: boolean;
  target: number;
  maximum: number;
  power: number;
};

export const GasHeater = () => {
  const { act, data } = useBackend<GasHeaterData>();
  const { on, pressure, temperature, target, maximum, power } = data;

  return (
    <Window width={360} height={265}>
      <Window.Content>
        <Section title="Status">
          <LabeledList>
            <LabeledList.Item label="Temperature">
              <AnimatedNumber value={temperature} />
              {' K'}
            </LabeledList.Item>
            <LabeledList.Item label="Pressure">
              <AnimatedNumber value={pressure} />
              {' kPa'}
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section
          title="Controls"
          buttons={
            <Button
              icon={on ? 'power-off' : 'times'}
              content={on ? 'On' : 'Off'}
              selected={on}
              onClick={() => act('set_power', { value: on ? 0 : 1 })}
            />
          }
        >
          <LabeledList>
            <LabeledList.Item label="Target Temperature">
              <NumberInput
                animated
                value={Math.round(target)}
                unit="K"
                width="62px"
                minValue={0}
                maxValue={Math.max(Math.round(maximum), 1)}
                step={5}
                stepPixelSize={3}
                onChange={(value) => act('target', { value })}
              />
            </LabeledList.Item>
            <LabeledList.Item label="Presets">
              <Button
                icon="fast-backward"
                disabled={target <= 0}
                tooltip="Minimum temperature (0 K)"
                onClick={() => act('target', { value: 0 })}
              />
              <Button
                icon="sync"
                disabled={target === 293}
                tooltip="Room temperature (293 K)"
                onClick={() => act('target', { value: 293 })}
              />
              <Button
                icon="fast-forward"
                disabled={target >= maximum}
                tooltip={`Maximum temperature (${maximum} K)`}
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
