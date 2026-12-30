import {
  Box,
  Divider,
  Flex,
  LabeledList,
  RoundGauge,
  Section,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { HazardBox } from './common/AirlockInstruments';

type SupermatterCrystalData = {
  integrity_percentage?: number;
  ambient_temp?: number;
  ambient_pressure?: number;
  critical_temperature?: number;
  detonating?: BooleanLike;
  energy?: number;
  shutdown_phase?: number;
  status_code?: number;
};

const INTEGRITY_RANGES: Record<string, [number, number]> = {
  bad: [0, 25],
  average: [25, 90],
  good: [90, 100],
};

function getTempColor(temp: number, criticalTemp: number): string {
  if (temp >= criticalTemp) return 'bad';
  if (temp >= criticalTemp * 0.8) return 'average';
  return 'good';
}

function getIntegrityColor(pct: number): string {
  if (pct >= 90) return 'good';
  if (pct >= 25) return 'average';
  return 'bad';
}

export const SupermatterCrystal = () => {
  const { data } = useBackend<SupermatterCrystalData>();
  const {
    integrity_percentage = 0,
    ambient_temp = 0,
    ambient_pressure = 0,
    critical_temperature = 5000,
    detonating,
    energy = 0,
    shutdown_phase = 0,
  } = data;

  const tempMax = Math.max(10000, critical_temperature * 2);
  const tempRanges: Record<string, [number, number]> = {
    good: [0, critical_temperature * 0.8],
    average: [critical_temperature * 0.8, critical_temperature],
    bad: [critical_temperature, tempMax],
  };

  return (
    <Window
      width={400}
      height={detonating ? 120 : 255}
      title="Supermatter Crystal"
    >
      <Window.Content>
        {detonating ? (
          <HazardBox>
            <Box color="white" fontSize="16px" bold textAlign="center" mb={0.5}>
              CRYSTAL DELAMINATING
            </Box>
            <Box color="average" textAlign="center">
              Evacuate area immediately!
            </Box>
          </HazardBox>
        ) : (
          <Section
            title="Core Telemetry"
            buttons={
              <Box
                bold
                color={
                  shutdown_phase > 0
                    ? 'average'
                    : getIntegrityColor(integrity_percentage)
                }
              >
                {shutdown_phase === 2
                  ? 'Halted'
                  : shutdown_phase === 1
                    ? 'Shutting Down'
                    : integrity_percentage >= 90
                      ? 'Nominal'
                      : integrity_percentage >= 25
                        ? 'Unstable'
                        : 'Critical'}
              </Box>
            }
          >
            <Flex justify="space-around" align="center">
              <Flex.Item>
                <Box textAlign="center">
                  <Box fontSize="11px" color="label" mb={0.25}>
                    Integrity
                  </Box>
                  <RoundGauge
                    value={Math.max(0, Math.min(100, integrity_percentage))}
                    minValue={0}
                    maxValue={100}
                    size={1.6}
                    format={() => ''}
                    ranges={INTEGRITY_RANGES}
                  />
                  <Box
                    fontFamily="monospace"
                    bold
                    color={getIntegrityColor(integrity_percentage)}
                  >
                    {integrity_percentage}%
                  </Box>
                </Box>
              </Flex.Item>

              <Flex.Item>
                <Box textAlign="center">
                  <Box fontSize="11px" color="label" mb={0.25}>
                    Temperature
                  </Box>
                  <RoundGauge
                    value={Math.max(0, Math.min(tempMax, ambient_temp))}
                    minValue={0}
                    maxValue={tempMax}
                    size={1.6}
                    format={() => ''}
                    ranges={tempRanges}
                  />
                  <Box
                    fontFamily="monospace"
                    bold
                    color={getTempColor(ambient_temp, critical_temperature)}
                  >
                    {ambient_temp} K
                  </Box>
                </Box>
              </Flex.Item>
            </Flex>

            <Divider />

            <LabeledList>
              <LabeledList.Item label="Pressure">
                {ambient_pressure} kPa
              </LabeledList.Item>
              <LabeledList.Item label="Relative EER">
                {energy} MeV/cm³
              </LabeledList.Item>
              <LabeledList.Item label="Critical Temp">
                {critical_temperature} K
              </LabeledList.Item>
            </LabeledList>
          </Section>
        )}
      </Window.Content>
    </Window>
  );
};
