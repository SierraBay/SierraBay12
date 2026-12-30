import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type HarvesterMaterial = {
  material: string;
  rawamount: number;
  amount: number;
  harvest: BooleanLike;
};

type KineticHarvesterData = {
  id?: string;
  linked?: BooleanLike;
  status?: BooleanLike;
  materials?: HarvesterMaterial[];
};

export const KineticHarvester = () => {
  const { act, data } = useBackend<KineticHarvesterData>();
  const { id = 'unset', linked = true, status, materials = [] } = data;
  const isOnline = Boolean(status);

  return (
    <Window width={420} height={300} title="Kinetic Harvester">
      <Window.Content>
        <Stack vertical fill g={1}>
          <Stack.Item>
            <Section
              title="Harvester Control"
              buttons={
                <Button
                  width={7.5}
                  textAlign="center"
                  icon="power-off"
                  color={isOnline ? 'good' : 'bad'}
                  onClick={() => act('toggle_power')}
                >
                  {isOnline ? 'Online' : 'Offline'}
                </Button>
              }
            >
              <LabeledList>
                <LabeledList.Item label="Fusion Plant">
                  <Box color={id === 'unset' ? 'bad' : 'good'} bold>
                    {id}
                  </Box>
                </LabeledList.Item>
                <LabeledList.Item
                  label="Core Link"
                  color={linked ? 'good' : 'bad'}
                >
                  {linked ? 'Linked' : 'No core detected'}
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item grow minHeight={0}>
            <Section fill scrollable title="Harvestable Materials">
              {materials.length === 0 ? (
                <NoticeBox info>No materials available.</NoticeBox>
              ) : (
                <Table>
                  <Table.Row header>
                    <Table.Cell>Material</Table.Cell>
                    <Table.Cell collapsing textAlign="right">
                      Stored
                    </Table.Cell>
                    <Table.Cell collapsing textAlign="right">
                      Actions
                    </Table.Cell>
                  </Table.Row>
                  {materials.map((entry) => {
                    const collecting = Boolean(entry.harvest);
                    return (
                      <Table.Row key={entry.material} className="candystripe">
                        <Table.Cell bold>{entry.material}</Table.Cell>
                        <Table.Cell collapsing textAlign="right" pr={1}>
                          {entry.rawamount} ({entry.amount} sh.)
                        </Table.Cell>
                        <Table.Cell collapsing textAlign="right">
                          <Stack g={0.35} justify="flex-end">
                            <Stack.Item>
                              <Button
                                width={7}
                                textAlign="center"
                                selected={collecting}
                                onClick={() =>
                                  act('toggle_harvest', {
                                    material: entry.material,
                                  })
                                }
                              >
                                {collecting ? 'Collecting' : 'Paused'}
                              </Button>
                            </Stack.Item>
                            <Stack.Item>
                              <Button
                                icon="eject"
                                disabled={entry.amount <= 0}
                                onClick={() =>
                                  act('remove_mat', {
                                    material: entry.material,
                                  })
                                }
                              >
                                Eject
                              </Button>
                            </Stack.Item>
                          </Stack>
                        </Table.Cell>
                      </Table.Row>
                    );
                  })}
                </Table>
              )}
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
