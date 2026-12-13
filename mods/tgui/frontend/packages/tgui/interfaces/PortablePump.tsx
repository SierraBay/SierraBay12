import {
  AnimatedNumber,
  Box,
  Button,
  LabeledList,
  NumberInput,
  Section,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type HoldingTank = {
  name: string;
  pressure: number;
};

type PortablePumpData = {
  on: boolean;
  powered: boolean;
  direction: boolean;
  connected: boolean;
  pressure: number;
  target_pressure: number;
  min_pressure: number;
  max_pressure: number;
  power_draw: number;
  flow_rate: number;
  has_cell: boolean;
  cell_percent: number;
  holding: HoldingTank | null;
};

export const PortablePump = () => {
  const { act, data } = useBackend<PortablePumpData>();
  const {
    on,
    powered,
    direction,
    connected,
    pressure,
    target_pressure,
    min_pressure,
    max_pressure,
    has_cell,
    cell_percent,
    holding,
  } = data;

  const pumpOrPort = connected ? 'Port' : 'Pump';
  const areaOrTank = holding ? 'Tank' : 'Area';

  return (
    <Window width={310} height={350}>
      <Window.Content>
        <Section
          title="Status"
          buttons={
            <Button
              icon={on ? 'power-off' : 'times'}
              content={on ? 'On' : 'Off'}
              selected={Boolean(on)}
              color={on && !powered ? 'average' : undefined}
              onClick={() => act('power')}
            />
          }
        >
          <LabeledList>
            <LabeledList.Item label="Pressure">
              <AnimatedNumber value={pressure} />
              {' kPa'}
            </LabeledList.Item>
            <LabeledList.Item
              label="Port"
              color={connected ? 'good' : 'average'}
            >
              {connected ? 'Connected' : 'Not Connected'}
            </LabeledList.Item>
            <LabeledList.Item
              label="Cell"
              color={
                !has_cell
                  ? 'bad'
                  : cell_percent >= 50
                    ? 'good'
                    : cell_percent >= 25
                      ? 'average'
                      : 'bad'
              }
            >
              {has_cell ? `${cell_percent}%` : 'Removed'}
            </LabeledList.Item>
          </LabeledList>
        </Section>

        <Section
          title="Holding Tank"
          minHeight="82px"
          buttons={
            <Button
              icon="eject"
              disabled={!holding}
              onClick={() => act('eject')}
            >
              Eject
            </Button>
          }
        >
          {holding ? (
            <LabeledList>
              <LabeledList.Item label="Label">{holding.name}</LabeledList.Item>
              <LabeledList.Item label="Pressure">
                <AnimatedNumber value={holding.pressure} />
                {' kPa'}
              </LabeledList.Item>
            </LabeledList>
          ) : (
            <Box color="average">No holding tank</Box>
          )}
        </Section>

        <Section
          title="Pumping"
          buttons={
            <Button
              color={!direction && !holding ? 'caution' : undefined}
              onClick={() => act('direction')}
            >
              {direction
                ? `${areaOrTank} → ${pumpOrPort}`
                : `${pumpOrPort} → ${areaOrTank}`}
            </Button>
          }
        >
          <LabeledList>
            <LabeledList.Item label="Output">
              <NumberInput
                animated
                value={target_pressure}
                unit="kPa"
                width="75px"
                minValue={min_pressure}
                maxValue={max_pressure}
                step={10}
                onChange={(value) => act('pressure', { pressure: value })}
              />
            </LabeledList.Item>
            <LabeledList.Item label="Presets">
              <Button
                icon="minus"
                disabled={target_pressure <= min_pressure}
                onClick={() => act('pressure', { pressure: 'min' })}
              />
              <Button
                icon="sync"
                disabled={target_pressure === 101}
                onClick={() => act('pressure', { pressure: 'reset' })}
              />
              <Button
                icon="plus"
                disabled={target_pressure >= max_pressure}
                onClick={() => act('pressure', { pressure: 'max' })}
              />
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
