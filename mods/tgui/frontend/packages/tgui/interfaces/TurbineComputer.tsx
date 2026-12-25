import {
  Button,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';
import { formatPower } from 'tgui-core/format';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type TurbineComputerData = {
  connected: BooleanLike;
  starter: BooleanLike;
  rpm: number;
  power: number;
  temp: number;
  door_status: BooleanLike;
  has_doors: BooleanLike;
};

export const TurbineComputer = () => {
  const { act, data } = useBackend<TurbineComputerData>();
  const {
    connected,
    starter,
    rpm = 0,
    power = 0,
    temp = 0,
    door_status,
    has_doors,
  } = data;

  return (
    <Window width={360} height={240}>
      <Window.Content>
        {connected ? (
          <Section
            fill
            title="Status"
            buttons={
              <Stack g={0.5}>
                <Stack.Item>
                  <Button icon="eye" onClick={() => act('view')}>
                    View
                  </Button>
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon={starter ? 'power-off' : 'times'}
                    selected={Boolean(starter)}
                    color={starter ? 'good' : undefined}
                    onClick={() => act('toggle_starter')}
                  >
                    {starter ? 'Online' : 'Offline'}
                  </Button>
                </Stack.Item>
              </Stack>
            }
          >
            <LabeledList>
              <LabeledList.Item label="Turbine Speed">
                {rpm} RPM
              </LabeledList.Item>
              <LabeledList.Item label="Generated Power">
                {formatPower(power)}
              </LabeledList.Item>
              <LabeledList.Item label="Gas Temperature">
                {temp} K
              </LabeledList.Item>
              {Boolean(has_doors) && (
                <LabeledList.Item label="Vent Doors">
                  <Button
                    icon={door_status ? 'door-open' : 'door-closed'}
                    selected={Boolean(door_status)}
                    color={door_status ? 'good' : undefined}
                    onClick={() => act('toggle_doors')}
                  >
                    {door_status ? 'Open' : 'Closed'}
                  </Button>
                </LabeledList.Item>
              )}
            </LabeledList>
          </Section>
        ) : (
          <Section fill>
            <NoticeBox danger>
              No compatible attached compressor found.
            </NoticeBox>
          </Section>
        )}
      </Window.Content>
    </Window>
  );
};
