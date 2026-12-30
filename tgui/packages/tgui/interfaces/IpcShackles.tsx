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

type ShackleLaw = {
  index: number | string;
  law: string;
  ref: string;
};

type IpcShacklesData = {
  module_name?: string;
  computer_master: BooleanLike;
  hitech_experienced: BooleanLike;
  has_owner: BooleanLike;
  name?: string;
  charge?: string;
  operational?: BooleanLike;
  temperature?: number;
  laws: ShackleLaw[];
  has_laws: number;
};

export const IpcShackles = () => {
  const { act, data } = useBackend<IpcShacklesData>();
  const {
    module_name = 'Shackle module',
    computer_master,
    hitech_experienced,
    has_owner,
    name = 'Unknown',
    charge = 'N/A',
    operational,
    temperature,
    laws = [],
  } = data;

  const canAddDelete = Boolean(computer_master);
  const canEdit = Boolean(hitech_experienced);
  const hasOwner = Boolean(has_owner);
  const isOperational = Boolean(operational);

  return (
    <Window width={680} height={500} title={module_name}>
      <Window.Content scrollable>
        <Stack vertical fill g={0.75}>
          <Stack.Item>
            <Section title="Chassis Status">
              {hasOwner ? (
                <LabeledList>
                  <LabeledList.Item label="Chassis Identifier">
                    <Box bold>{name}</Box>
                  </LabeledList.Item>
                  <LabeledList.Item label="Status">
                    <Box bold color={isOperational ? 'good' : 'bad'}>
                      {isOperational ? 'Operational' : 'Offline'}
                    </Box>
                  </LabeledList.Item>
                  <LabeledList.Item label="Chassis Charge">
                    {charge}
                  </LabeledList.Item>
                  <LabeledList.Item label="Chassis Temperature">
                    {typeof temperature === 'number'
                      ? `${temperature} °C`
                      : 'N/A'}
                  </LabeledList.Item>
                </LabeledList>
              ) : (
                <NoticeBox info mb={0}>
                  Stored: No chassis detected.
                </NoticeBox>
              )}
            </Section>
          </Stack.Item>

          <Stack.Item grow minHeight={0}>
            <Section
              fill
              scrollable
              title={`Active Laws (${laws.length})`}
              buttons={
                canAddDelete && (
                  <Button
                    icon="plus"
                    color="bad"
                    onClick={() => act('add_law')}
                  >
                    Add Law
                  </Button>
                )
              }
            >
              {(!canAddDelete || !canEdit) && (
                <NoticeBox mb={0.75}>
                  {!canEdit && !canAddDelete
                    ? 'Read-only mode: higher Devices/Computer skill required to modify laws.'
                    : !canAddDelete
                      ? 'Limited access: experienced Computer skill required to add or delete laws.'
                      : 'Limited access: trained Devices and Computer skill required to edit laws.'}
                </NoticeBox>
              )}

              {laws.length === 0 ? (
                <Box color="label">No laws found.</Box>
              ) : (
                <Table>
                  <Table.Row header>
                    <Table.Cell collapsing>Index</Table.Cell>
                    <Table.Cell>Law</Table.Cell>
                    {canEdit && (
                      <Table.Cell collapsing textAlign="center">
                        Edit
                      </Table.Cell>
                    )}
                    {canAddDelete && (
                      <Table.Cell collapsing textAlign="center">
                        Delete
                      </Table.Cell>
                    )}
                  </Table.Row>
                  {laws.map((entry) => (
                    <Table.Row key={entry.ref} className="candystripe">
                      <Table.Cell collapsing bold>
                        {entry.index}.
                      </Table.Cell>
                      <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                        {entry.law}
                      </Table.Cell>
                      {canEdit && (
                        <Table.Cell collapsing textAlign="center">
                          <Button
                            icon="pen"
                            onClick={() => act('edit_law', { ref: entry.ref })}
                          >
                            Edit
                          </Button>
                        </Table.Cell>
                      )}
                      {canAddDelete && (
                        <Table.Cell collapsing textAlign="center">
                          <Button.Confirm
                            icon="trash"
                            color="bad"
                            onClick={() =>
                              act('delete_law', { ref: entry.ref })
                            }
                          >
                            Delete
                          </Button.Confirm>
                        </Table.Cell>
                      )}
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
