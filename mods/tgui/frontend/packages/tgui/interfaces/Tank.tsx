import {
  Button,
  LabeledControls,
  NumberInput,
  RoundGauge,
  Section,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type TankData = {
  tankPressure: number;
  releasePressure: number;
  defaultReleasePressure: number;
  maxReleasePressure: number;
  leakPressure?: number;
  fragmentPressure?: number;
  valveOpen: boolean;
  maskConnected: boolean;
};

export const Tank = () => {
  const { act, data } = useBackend<TankData>();
  const {
    tankPressure = 0,
    releasePressure = 0,
    defaultReleasePressure = 0,
    maxReleasePressure = 1,
    leakPressure = 3040,
    fragmentPressure = 5066,
    valveOpen = false,
    maskConnected = false,
  } = data;
  const gaugeMax = fragmentPressure * 1.15;

  return (
    <Window width={360} height={125}>
      <Window.Content>
        <Section>
          <LabeledControls>
            <LabeledControls.Item label="Pressure">
              <RoundGauge
                value={tankPressure}
                minValue={0}
                maxValue={gaugeMax}
                alertAfter={leakPressure}
                size={2}
                ranges={{
                  good: [0, leakPressure],
                  average: [leakPressure, fragmentPressure],
                  bad: [fragmentPressure, gaugeMax],
                }}
                format={(value) => `${Math.round(value)} kPa`}
              />
            </LabeledControls.Item>
            <LabeledControls.Item label="Pressure Regulator">
              <Button
                icon="fast-backward"
                tooltip="Minimum pressure"
                disabled={releasePressure <= 0}
                onClick={() => act('pressure', { pressure: 0 })}
              />
              <NumberInput
                animated
                value={releasePressure}
                minValue={0}
                maxValue={maxReleasePressure}
                step={1}
                stepPixelSize={4}
                width="60px"
                unit="kPa"
                onChange={(value) => act('pressure', { pressure: value })}
              />
              <Button
                icon="fast-forward"
                tooltip="Maximum pressure"
                disabled={releasePressure >= maxReleasePressure}
                onClick={() => act('pressure', { pressure: 'max' })}
              />
              <Button
                icon="undo"
                tooltip={`Reset to ${defaultReleasePressure} kPa`}
                disabled={releasePressure === defaultReleasePressure}
                onClick={() => act('pressure', { pressure: 'reset' })}
              />
            </LabeledControls.Item>
            <LabeledControls.Item label="Valve">
              <Button
                icon={valveOpen ? 'unlock' : 'lock'}
                selected={valveOpen}
                disabled={!maskConnected && !valveOpen}
                tooltip={
                  maskConnected
                    ? 'Toggle tank valve'
                    : 'Connect an airtight mask or helmet first'
                }
                onClick={() => act('valve')}
              />
            </LabeledControls.Item>
          </LabeledControls>
        </Section>
      </Window.Content>
    </Window>
  );
};
