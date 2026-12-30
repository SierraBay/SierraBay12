import {
  Box,
  Button,
  NoticeBox,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type ScrubberEntry = {
  ref: string;
  name: string;
  on: BooleanLike;
  pressure: number;
  flow_rate: number;
  load: number;
};

type AreaAtmosComputerData = {
  zone?: string;
  status?: string;
  scrubbers: ScrubberEntry[];
};

export const AreaAtmosComputer = () => {
  const { act, data } = useBackend<AreaAtmosComputerData>();
  const { zone, status, scrubbers = [] } = data;

  return (
    <Window width={500} height={420}>
      <Window.Content>
        <Stack vertical fill g={1}>
          <Stack.Item>
            <Section
              title="Area Air Control"
              buttons={
                <Button icon="sync" onClick={() => act('scan')}>
                  Scan Area
                </Button>
              }
            >
              {Boolean(zone) && (
                <Box color="label" italic>
                  {zone}
                </Box>
              )}
              {Boolean(status) && (
                <NoticeBox danger mt={0.75} mb={0}>
                  {status}
                </NoticeBox>
              )}
            </Section>
          </Stack.Item>

          <Stack.Item grow basis={0} minHeight={0}>
            <Section
              fill
              scrollable
              title={`Connected Scrubbers (${scrubbers.length})`}
            >
              {scrubbers.length === 0 ? (
                <Box color="label" italic>
                  No scrubbers connected. Press Scan Area to search.
                </Box>
              ) : (
                <Table>
                  <Table.Row header>
                    <Table.Cell>Scrubber</Table.Cell>
                    <Table.Cell textAlign="right">Pressure</Table.Cell>
                    <Table.Cell textAlign="right">Flow</Table.Cell>
                    <Table.Cell textAlign="right">Load</Table.Cell>
                    <Table.Cell collapsing textAlign="right">
                      Power
                    </Table.Cell>
                  </Table.Row>
                  {scrubbers.map((scrubber) => (
                    <Table.Row key={scrubber.ref} className="candystripe">
                      <Table.Cell>{scrubber.name}</Table.Cell>
                      <Table.Cell textAlign="right">
                        {scrubber.pressure} kPa
                      </Table.Cell>
                      <Table.Cell textAlign="right">
                        {scrubber.flow_rate} L/s
                      </Table.Cell>
                      <Table.Cell textAlign="right">
                        {scrubber.load} W
                      </Table.Cell>
                      <Table.Cell collapsing textAlign="right">
                        <Button
                          icon={scrubber.on ? 'power-off' : 'times'}
                          color={scrubber.on ? 'good' : undefined}
                          selected={Boolean(scrubber.on)}
                          onClick={() =>
                            act('toggle', {
                              ref: scrubber.ref,
                              on: scrubber.on ? 0 : 1,
                            })
                          }
                        >
                          {scrubber.on ? 'On' : 'Off'}
                        </Button>
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table>
              )}
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
