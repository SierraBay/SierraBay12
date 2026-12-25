import {
  Box,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type CirculatorData = {
  dir: string;
  output: number;
  flowCapacity: number;
  inletPressure: number;
  inletTemperature: number;
  outletPressure: number;
  outletTemperature: number;
};

type ThermoelectricGeneratorData = {
  totalOutput: number;
  maxTotalOutput: number;
  thermalOutput: number;
  circConnected: BooleanLike;
  primary?: CirculatorData | null;
  secondary?: CirculatorData | null;
};

const CirculatorSection = (props: {
  title: string;
  loop: CirculatorData;
  accent?: string;
}) => {
  const { title, loop, accent } = props;
  return (
    <Section
      fill
      title={
        <Box color={accent} bold>
          {title} ({loop.dir})
        </Box>
      }
    >
      <LabeledList>
        <LabeledList.Item label="Turbine Output">
          {loop.output.toFixed(1)} kW
        </LabeledList.Item>
        <LabeledList.Item label="Flow Capacity">
          {loop.flowCapacity.toFixed(1)} %
        </LabeledList.Item>
        <LabeledList.Divider />
        <LabeledList.Item label="Inlet Pressure">
          {loop.inletPressure.toFixed(1)} kPa
        </LabeledList.Item>
        <LabeledList.Item label="Inlet Temp">
          {loop.inletTemperature.toFixed(1)} K
        </LabeledList.Item>
        <LabeledList.Divider />
        <LabeledList.Item label="Outlet Pressure">
          {loop.outletPressure.toFixed(1)} kPa
        </LabeledList.Item>
        <LabeledList.Item label="Outlet Temp">
          {loop.outletTemperature.toFixed(1)} K
        </LabeledList.Item>
      </LabeledList>
    </Section>
  );
};

export const ThermoelectricGenerator = () => {
  const { data } = useBackend<ThermoelectricGeneratorData>();
  const {
    totalOutput = 0,
    maxTotalOutput = 1,
    thermalOutput = 0,
    circConnected,
    primary,
    secondary,
  } = data;

  return (
    <Window width={520} height={360}>
      <Window.Content>
        <Stack vertical fill g={1}>
          <Stack.Item>
            <Section title="Generator Output">
              <LabeledList>
                <LabeledList.Item label="Total Output">
                  <ProgressBar
                    value={Math.max(0, totalOutput)}
                    minValue={0}
                    maxValue={Math.max(1, maxTotalOutput)}
                    color="good"
                  >
                    {totalOutput.toFixed(1)} kW
                  </ProgressBar>
                </LabeledList.Item>
                <LabeledList.Item label="Thermal Output">
                  {thermalOutput.toFixed(1)} kW
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item grow basis={0} minHeight={0}>
            {circConnected && primary && secondary ? (
              <Stack fill g={1}>
                <Stack.Item grow basis={0}>
                  <CirculatorSection
                    title="Primary Circulator"
                    loop={primary}
                    accent="average"
                  />
                </Stack.Item>
                <Stack.Item grow basis={0}>
                  <CirculatorSection
                    title="Secondary Circulator"
                    loop={secondary}
                    accent="good"
                  />
                </Stack.Item>
              </Stack>
            ) : (
              <Section fill>
                <NoticeBox danger>
                  ERROR: Both circulators must be connected and wrenched
                  adjacent to the generator.
                </NoticeBox>
              </Section>
            )}
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
