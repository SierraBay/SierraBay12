import { Button, LabeledList, NoticeBox, Section } from 'tgui-core/components';
import { formatPower } from 'tgui-core/format';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type GasTurbineData = {
  connected: BooleanLike;
  starter: BooleanLike;
  rpm: number;
  power: number;
};

export const GasTurbine = () => {
  const { act, data } = useBackend<GasTurbineData>();
  const { connected, starter, rpm = 0, power = 0 } = data;

  return (
    <Window width={320} height={180}>
      <Window.Content>
        {connected ? (
          <Section
            fill
            title="Gas Turbine Generator"
            buttons={
              <Button
                icon={starter ? 'power-off' : 'times'}
                selected={Boolean(starter)}
                color={starter ? 'good' : undefined}
                onClick={() => act('toggle_starter')}
              >
                {starter ? 'Starter On' : 'Starter Off'}
              </Button>
            }
          >
            <LabeledList>
              <LabeledList.Item label="Generated Power">
                {formatPower(power)}
              </LabeledList.Item>
              <LabeledList.Item label="Turbine Speed">
                {rpm} RPM
              </LabeledList.Item>
            </LabeledList>
          </Section>
        ) : (
          <Section fill>
            <NoticeBox danger>No compatible compressor attached.</NoticeBox>
          </Section>
        )}
      </Window.Content>
    </Window>
  );
};
