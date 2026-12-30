import { Box, Button, Section, Stack, Table } from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type CardEntry = {
  name: string;
  value: string;
};

type Data = {
  electronic_warfare: BooleanLike;
  entries: CardEntry[];
};

export const AgentIdCard = () => {
  const { act, data } = useBackend<Data>();
  const { electronic_warfare, entries = [] } = data;
  const ewarActive = Boolean(electronic_warfare);

  return (
    <Window width={460} height={490} theme="syndicate">
      <Window.Content>
        <Stack vertical fill>
          <Stack.Item grow minHeight={0}>
            <Section title="Available Entries" fill scrollable>
              <Table>
                {entries.map((entry) => (
                  <Table.Row key={entry.name} className="candystripe">
                    <Table.Cell collapsing>
                      <Button
                        icon="cog"
                        color={
                          entry.name === 'Factory Reset' ? 'bad' : undefined
                        }
                        tooltip={`Edit ${entry.name}`}
                        onClick={() => act('set', { entry: entry.name })}
                      />
                    </Table.Cell>
                    <Table.Cell collapsing bold>
                      {entry.name}
                    </Table.Cell>
                    <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                      {entry.value || <Box color="label">Empty</Box>}
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section
              title="Electronic Warfare"
              buttons={
                <Box color={ewarActive ? 'good' : 'label'} bold>
                  {ewarActive ? 'Enabled' : 'Disabled'}
                </Box>
              }
            >
              <Stack>
                <Stack.Item grow>
                  <Button
                    fluid
                    textAlign="center"
                    icon="eye-slash"
                    selected={ewarActive}
                    onClick={() => act('electronic_warfare', { value: 1 })}
                  >
                    Enabled
                  </Button>
                </Stack.Item>
                <Stack.Item grow>
                  <Button
                    fluid
                    textAlign="center"
                    icon="eye"
                    selected={!ewarActive}
                    onClick={() => act('electronic_warfare', { value: 0 })}
                  >
                    Disabled
                  </Button>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
