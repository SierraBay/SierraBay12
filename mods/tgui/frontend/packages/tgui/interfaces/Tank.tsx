import { useBackend } from '../backend';
import {
  Button,
  LabeledControls,
  NoticeBox,
  NumberInput,
  RoundGauge,
  Section,
} from '../components';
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

export const Tank = (props, context) => {
  const { act, data } = useBackend<TankData>(context);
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
    <Window width={348} height={185}>
      <Window.Content>
        <Section>
          <LabeledControls>
            <LabeledControls.Item label="Tank pressure">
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
            <LabeledControls.Item label="Pressure regulator">
              <Button
                icon="fast-backward"
                tooltip="Minimum pressure"
                disabled={releasePressure <= 0}
                onClick={() => act('pressure', { pressure: 0 })}
              />
              <NumberInput
                value={releasePressure}
                minValue={0}
                maxValue={maxReleasePressure}
                step={1}
                stepPixelSize={4}
                width="65px"
                unit="kPa"
                onChange={(_, value) => act('pressure', { pressure: value })}
              />
              <Button
                icon="fast-forward"
                content="Max"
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
            <LabeledControls.Item label="Mask valve">
              <Button
                icon={valveOpen ? 'unlock' : 'lock'}
                selected={valveOpen}
                disabled={!maskConnected && !valveOpen}
                onClick={() => act('valve')}
              >
                {valveOpen ? 'Open' : 'Closed'}
              </Button>
            </LabeledControls.Item>
          </LabeledControls>
        </Section>
        {!maskConnected && (
          <NoticeBox warning>
            Connect an airtight mask or helmet to open the valve.
          </NoticeBox>
        )}
      </Window.Content>
    </Window>
  );
};
