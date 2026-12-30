import {
  Box,
  Button,
  LabeledControls,
  NumberInput,
  RoundGauge,
  Section,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type EmergencyOxygenPumpData = {
  tank_installed: boolean;
  tank_pressure: number;
  release_pressure: number;
  default_release_pressure: number;
  max_release_pressure: number;
  mask_connected: boolean;
};

export const EmergencyOxygenPump = () => {
  const { act, data } = useBackend<EmergencyOxygenPumpData>();
  const {
    tank_installed = false,
    tank_pressure = 0,
    release_pressure = 0,
    default_release_pressure = 101,
    max_release_pressure = 304,
    mask_connected = false,
  } = data;

  const gaugeMax = Math.max(max_release_pressure * 10, 3040);

  return (
    <Window width={380} height={140}>
      <Window.Content>
        <Section>
          <LabeledControls>
            <LabeledControls.Item label="Tank Pressure">
              <RoundGauge
                value={tank_installed ? tank_pressure : 0}
                minValue={0}
                maxValue={gaugeMax}
                size={2}
                ranges={{
                  bad: [0, 100],
                  average: [100, 300],
                  good: [300, gaugeMax],
                }}
                format={(value) =>
                  tank_installed ? `${Math.round(value)} kPa` : 'No Tank'
                }
              />
            </LabeledControls.Item>
            <LabeledControls.Item label="Release Pressure">
              <NumberInput
                animated
                value={release_pressure}
                minValue={0}
                maxValue={Math.max(max_release_pressure, 1)}
                step={1}
                stepPixelSize={4}
                width="65px"
                unit="kPa"
                disabled={!tank_installed}
                onChange={(value) => act('pressure', { value })}
              />
              <Button
                icon="undo"
                tooltip={`Reset to ${default_release_pressure} kPa`}
                disabled={
                  !tank_installed ||
                  release_pressure === default_release_pressure
                }
                onClick={() => act('pressure', { value: 'reset' })}
              />
              <Button
                icon="fast-forward"
                tooltip={`Maximum (${max_release_pressure} kPa)`}
                disabled={
                  !tank_installed || release_pressure >= max_release_pressure
                }
                onClick={() => act('pressure', { value: 'max' })}
              />
            </LabeledControls.Item>
            <LabeledControls.Item label="Mask">
              <Box color={mask_connected ? 'good' : 'label'}>
                {mask_connected ? 'Connected' : 'Stowed'}
              </Box>
            </LabeledControls.Item>
          </LabeledControls>
        </Section>
      </Window.Content>
    </Window>
  );
};
