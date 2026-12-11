import {
  Button,
  LabeledList,
  ProgressBar,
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
  const { on, pressure, temperature, hot, target, maximum, power } = data;

  return (
    <Window width={430} height={300}>
      <Window.Content>
        <Section title="Controls">
          <LabeledList>
            <LabeledList.Item label="Status">
              <Button
                selected={on}
                onClick={() => act('set_power', { value: 1 })}
              >
                On
              </Button>
              <Button
                selected={!on}
                onClick={() => act('set_power', { value: 0 })}
              >
                Off
              </Button>
            </LabeledList.Item>
            <LabeledList.Item label="Power level">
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
            <LabeledList.Item label="Gas pressure">
              {pressure} kPa
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section title="Gas Temperature">
          <LabeledList>
            <LabeledList.Item label="Current">
              <ProgressBar
                value={temperature}
                maxValue={maximum || 1}
                color={hot ? 'bad' : 'default'}
              >
                {temperature} K
              </ProgressBar>
            </LabeledList.Item>
            <LabeledList.Item label="Target">
              <ProgressBar value={target} maxValue={maximum || 1}>
                {target} K
              </ProgressBar>
              {[-100, -10, -1, 1, 10, 100].map((value) => (
                <Button
                  key={value}
                  disabled={value < 0 ? target <= 0 : target >= maximum}
                  onClick={() => act('temperature', { value })}
                >
                  {value > 0 ? '+' : ''}
                  {value}
                </Button>
              ))}
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
