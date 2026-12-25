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

type PortableScrubberData = {
  on: boolean;
  powered: boolean;
  connected: boolean;
  pressure: number;
  rate: number;
  min_rate: number;
  max_rate: number;
  power_draw: number;
  has_cell: boolean;
  cell_percent: number;
  holding: HoldingTank | null;
};

export const PortableScrubber = () => {
  const { act, data } = useBackend<PortableScrubberData>();
  const {
    on,
    powered,
    connected,
    pressure,
    rate,
    min_rate,
    max_rate,
    has_cell,
    cell_percent,
    holding,
  } = data;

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

        <Section title="Scrubbing">
          <LabeledList>
            <LabeledList.Item label="Flow Rate">
              <NumberInput
                animated
                value={rate}
                unit="L/s"
                width="75px"
                minValue={min_rate}
                maxValue={Math.max(max_rate, min_rate + 1)}
                step={5}
                onChange={(value) => act('rate', { rate: value })}
              />
            </LabeledList.Item>
            <LabeledList.Item label="Presets">
              <Button
                icon="minus"
                disabled={rate <= min_rate}
                onClick={() => act('rate', { rate: 'min' })}
              />
              <Button
                icon="sync"
                onClick={() => act('rate', { rate: 'reset' })}
              />
              <Button
                icon="plus"
                disabled={rate >= max_rate}
                onClick={() => act('rate', { rate: 'max' })}
              />
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
