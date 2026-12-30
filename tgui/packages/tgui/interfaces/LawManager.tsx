import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
  Table,
  Tabs,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type LawEntry = {
  law: string;
  index: number | string;
  state: BooleanLike;
  ref: string;
};

type PackagedLaws = {
  zeroth_laws?: LawEntry[];
  has_zeroth_laws?: number;
  ion_laws?: LawEntry[];
  has_ion_laws?: number;
  inherent_laws?: LawEntry[];
  has_inherent_laws?: number;
  supplied_laws?: LawEntry[];
  has_supplied_laws?: number;
};

type LawSet = {
  name: string;
  header: string;
  ref: string;
  laws: PackagedLaws;
};

type ChannelEntry = {
  channel: string;
};

type Data = PackagedLaws & {
  ion_law_nr: string;
  ion_law: string;
  zeroth_law: string;
  inherent_law: string;
  supplied_law: string;
  supplied_law_position: number;
  isAI: BooleanLike;
  isMalf: BooleanLike;
  isSlaved: string | null;
  isAdmin: BooleanLike;
  view: number;
  channel: string;
  channels: ChannelEntry[];
  law_sets: LawSet[];
};

const LawTable = (props: {
  title: string;
  laws: LawEntry[];
  isMalf: boolean;
  isAdmin: boolean;
  isZeroth?: boolean;
  onState: (ref: string, state: number) => void;
  onEdit: (ref: string) => void;
  onDelete: (ref: string) => void;
}) => {
  const {
    title,
    laws,
    isMalf,
    isAdmin,
    isZeroth = false,
    onState,
    onEdit,
    onDelete,
  } = props;

  if (!laws.length) {
    return null;
  }

  return (
    <Section title={title}>
      <Table>
        <Table.Row header>
          <Table.Cell collapsing>Index</Table.Cell>
          <Table.Cell>Law</Table.Cell>
          <Table.Cell collapsing textAlign="center">
            State
          </Table.Cell>
          {isMalf && (
            <>
              <Table.Cell collapsing textAlign="center">
                Edit
              </Table.Cell>
              <Table.Cell collapsing textAlign="center">
                Delete
              </Table.Cell>
            </>
          )}
        </Table.Row>
        {laws.map((entry) => {
          const canModifyZeroth = !isZeroth || isAdmin;
          const isStated = Boolean(entry.state);
          return (
            <Table.Row key={entry.ref} className="candystripe">
              <Table.Cell collapsing bold>
                {entry.index}.
              </Table.Cell>
              <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                <Box color={isZeroth ? 'bad' : undefined}>{entry.law}</Box>
              </Table.Cell>
              <Table.Cell collapsing textAlign="center">
                <Button
                  selected={isStated}
                  onClick={() => onState(entry.ref, 1)}
                >
                  Yes
                </Button>
                <Button
                  selected={!isStated}
                  onClick={() => onState(entry.ref, 0)}
                >
                  No
                </Button>
              </Table.Cell>
              {isMalf && (
                <>
                  <Table.Cell collapsing textAlign="center">
                    <Button
                      icon="pen"
                      disabled={!canModifyZeroth}
                      onClick={() => onEdit(entry.ref)}
                    >
                      Edit
                    </Button>
                  </Table.Cell>
                  <Table.Cell collapsing textAlign="center">
                    <Button.Confirm
                      icon="trash"
                      color="bad"
                      disabled={!canModifyZeroth}
                      onClick={() => onDelete(entry.ref)}
                    >
                      Delete
                    </Button.Confirm>
                  </Table.Cell>
                </>
              )}
            </Table.Row>
          );
        })}
      </Table>
    </Section>
  );
};

export const LawManager = () => {
  const { act, data } = useBackend<Data>();
  const {
    ion_law_nr,
    ion_law,
    zeroth_law,
    inherent_law,
    supplied_law,
    supplied_law_position,
    zeroth_laws = [],
    ion_laws = [],
    inherent_laws = [],
    supplied_laws = [],
    isAI,
    isMalf,
    isSlaved,
    isAdmin,
    view = 0,
    channel,
    channels = [],
    law_sets = [],
  } = data;

  const malf = Boolean(isMalf);
  const admin = Boolean(isAdmin);

  return (
    <Window width={800} height={malf ? 640 : 480}>
      <Window.Content scrollable>
        <Stack vertical g={0.75}>
          {Boolean(isSlaved) && (
            <Stack.Item>
              <NoticeBox mb={0}>Law synced to {isSlaved}.</NoticeBox>
            </Stack.Item>
          )}

          <Stack.Item>
            <Tabs>
              <Tabs.Tab
                icon="list"
                selected={view === 0}
                onClick={() => act('set_view', { view: 0 })}
              >
                Law Management
              </Tabs.Tab>
              <Tabs.Tab
                icon="book"
                selected={view === 1}
                onClick={() => act('set_view', { view: 1 })}
              >
                Law Sets
              </Tabs.Tab>
            </Tabs>
          </Stack.Item>

          {view === 0 && (
            <>
              {ion_laws.length > 0 && (
                <Stack.Item>
                  <LawTable
                    title={`${ion_law_nr} Laws`}
                    laws={ion_laws}
                    isMalf={malf}
                    isAdmin={admin}
                    onState={(ref, state) => act('state_law', { ref, state })}
                    onEdit={(ref) => act('edit_law', { ref })}
                    onDelete={(ref) => act('delete_law', { ref })}
                  />
                </Stack.Item>
              )}

              {zeroth_laws.length > 0 && (
                <Stack.Item>
                  <LawTable
                    title="Zeroth Law"
                    laws={zeroth_laws}
                    isMalf={malf}
                    isAdmin={admin}
                    isZeroth
                    onState={(ref, state) => act('state_law', { ref, state })}
                    onEdit={(ref) => act('edit_law', { ref })}
                    onDelete={(ref) => act('delete_law', { ref })}
                  />
                </Stack.Item>
              )}

              {inherent_laws.length > 0 && (
                <Stack.Item>
                  <LawTable
                    title="Inherent Laws"
                    laws={inherent_laws}
                    isMalf={malf}
                    isAdmin={admin}
                    onState={(ref, state) => act('state_law', { ref, state })}
                    onEdit={(ref) => act('edit_law', { ref })}
                    onDelete={(ref) => act('delete_law', { ref })}
                  />
                </Stack.Item>
              )}

              {supplied_laws.length > 0 && (
                <Stack.Item>
                  <LawTable
                    title="Supplied Laws"
                    laws={supplied_laws}
                    isMalf={malf}
                    isAdmin={admin}
                    onState={(ref, state) => act('state_law', { ref, state })}
                    onEdit={(ref) => act('edit_law', { ref })}
                    onDelete={(ref) => act('delete_law', { ref })}
                  />
                </Stack.Item>
              )}

              <Stack.Item>
                <Section title="Statement Controls">
                  <LabeledList>
                    <LabeledList.Item label="Statement Channel">
                      <Stack wrap g={0.5}>
                        {channels.map((ch) => (
                          <Stack.Item key={ch.channel}>
                            <Button
                              selected={ch.channel === channel}
                              onClick={() =>
                                act('law_channel', { channel: ch.channel })
                              }
                            >
                              {ch.channel}
                            </Button>
                          </Stack.Item>
                        ))}
                      </Stack>
                    </LabeledList.Item>
                    <LabeledList.Item label="Actions">
                      <Stack g={0.5}>
                        <Stack.Item>
                          <Button
                            icon="bullhorn"
                            onClick={() => act('state_laws')}
                          >
                            State Laws
                          </Button>
                        </Stack.Item>
                        {Boolean(isAI) && (
                          <Stack.Item>
                            <Button
                              icon="bell"
                              onClick={() => act('notify_laws')}
                            >
                              Notify
                            </Button>
                          </Stack.Item>
                        )}
                      </Stack>
                    </LabeledList.Item>
                  </LabeledList>
                </Section>
              </Stack.Item>

              {malf && (
                <Stack.Item>
                  <Section title="Add Laws">
                    <Table>
                      <Table.Row header>
                        <Table.Cell collapsing>Type</Table.Cell>
                        <Table.Cell>Law</Table.Cell>
                        <Table.Cell collapsing textAlign="center">
                          Index
                        </Table.Cell>
                        <Table.Cell collapsing textAlign="center">
                          Edit
                        </Table.Cell>
                        <Table.Cell collapsing textAlign="center">
                          Add
                        </Table.Cell>
                      </Table.Row>
                      {admin && zeroth_laws.length === 0 && (
                        <Table.Row>
                          <Table.Cell collapsing bold>
                            Zero
                          </Table.Cell>
                          <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                            {zeroth_law}
                          </Table.Cell>
                          <Table.Cell collapsing textAlign="center">
                            N/A
                          </Table.Cell>
                          <Table.Cell collapsing textAlign="center">
                            <Button
                              icon="pen"
                              onClick={() => act('change_zeroth_law')}
                            >
                              Edit
                            </Button>
                          </Table.Cell>
                          <Table.Cell collapsing textAlign="center">
                            <Button
                              icon="plus"
                              onClick={() => act('add_zeroth_law')}
                            >
                              Add
                            </Button>
                          </Table.Cell>
                        </Table.Row>
                      )}
                      <Table.Row>
                        <Table.Cell collapsing bold>
                          Ion
                        </Table.Cell>
                        <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                          {ion_law}
                        </Table.Cell>
                        <Table.Cell collapsing textAlign="center">
                          N/A
                        </Table.Cell>
                        <Table.Cell collapsing textAlign="center">
                          <Button
                            icon="pen"
                            onClick={() => act('change_ion_law')}
                          >
                            Edit
                          </Button>
                        </Table.Cell>
                        <Table.Cell collapsing textAlign="center">
                          <Button
                            icon="plus"
                            onClick={() => act('add_ion_law')}
                          >
                            Add
                          </Button>
                        </Table.Cell>
                      </Table.Row>
                      <Table.Row>
                        <Table.Cell collapsing bold>
                          Inherent
                        </Table.Cell>
                        <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                          {inherent_law}
                        </Table.Cell>
                        <Table.Cell collapsing textAlign="center">
                          N/A
                        </Table.Cell>
                        <Table.Cell collapsing textAlign="center">
                          <Button
                            icon="pen"
                            onClick={() => act('change_inherent_law')}
                          >
                            Edit
                          </Button>
                        </Table.Cell>
                        <Table.Cell collapsing textAlign="center">
                          <Button
                            icon="plus"
                            onClick={() => act('add_inherent_law')}
                          >
                            Add
                          </Button>
                        </Table.Cell>
                      </Table.Row>
                      <Table.Row>
                        <Table.Cell collapsing bold>
                          Supplied
                        </Table.Cell>
                        <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                          {supplied_law}
                        </Table.Cell>
                        <Table.Cell collapsing textAlign="center">
                          <Button
                            onClick={() => act('change_supplied_law_position')}
                          >
                            {supplied_law_position}
                          </Button>
                        </Table.Cell>
                        <Table.Cell collapsing textAlign="center">
                          <Button
                            icon="pen"
                            onClick={() => act('change_supplied_law')}
                          >
                            Edit
                          </Button>
                        </Table.Cell>
                        <Table.Cell collapsing textAlign="center">
                          <Button
                            icon="plus"
                            onClick={() => act('add_supplied_law')}
                          >
                            Add
                          </Button>
                        </Table.Cell>
                      </Table.Row>
                    </Table>
                  </Section>
                </Stack.Item>
              )}
            </>
          )}

          {view === 1 && (
            <>
              <Stack.Item>
                <NoticeBox mb={0}>
                  Remember: Stating laws other than those currently loaded may
                  be grounds for decommissioning - NanoTrasen
                </NoticeBox>
              </Stack.Item>
              {law_sets.map((lawSet) => {
                const setZeroth = lawSet.laws?.zeroth_laws || [];
                const setIon = lawSet.laws?.ion_laws || [];
                const setInherent = lawSet.laws?.inherent_laws || [];
                const setSupplied = lawSet.laws?.supplied_laws || [];
                return (
                  <Stack.Item key={lawSet.ref}>
                    <Section
                      title={lawSet.name}
                      buttons={
                        <Stack g={0.5}>
                          <Stack.Item>
                            <Button
                              icon="download"
                              disabled={!malf}
                              onClick={() =>
                                act('transfer_laws', { ref: lawSet.ref })
                              }
                            >
                              Load Laws
                            </Button>
                          </Stack.Item>
                          <Stack.Item>
                            <Button
                              icon="bullhorn"
                              onClick={() =>
                                act('state_law_set', { ref: lawSet.ref })
                              }
                            >
                              State Laws
                            </Button>
                          </Stack.Item>
                        </Stack>
                      }
                    >
                      {Boolean(lawSet.header) && (
                        <Box color="label" mb={0.5}>
                          {lawSet.header}
                        </Box>
                      )}
                      <Table>
                        {setIon.map((law) => (
                          <Table.Row key={law.ref} className="candystripe">
                            <Table.Cell collapsing bold>
                              {law.index}.
                            </Table.Cell>
                            <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                              {law.law}
                            </Table.Cell>
                          </Table.Row>
                        ))}
                        {setZeroth.map((law) => (
                          <Table.Row key={law.ref} className="candystripe">
                            <Table.Cell collapsing bold>
                              {law.index}.
                            </Table.Cell>
                            <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                              <Box color="bad">{law.law}</Box>
                            </Table.Cell>
                          </Table.Row>
                        ))}
                        {setInherent.map((law) => (
                          <Table.Row key={law.ref} className="candystripe">
                            <Table.Cell collapsing bold>
                              {law.index}.
                            </Table.Cell>
                            <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                              {law.law}
                            </Table.Cell>
                          </Table.Row>
                        ))}
                        {setSupplied.map((law) => (
                          <Table.Row key={law.ref} className="candystripe">
                            <Table.Cell collapsing bold>
                              {law.index}.
                            </Table.Cell>
                            <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                              {law.law}
                            </Table.Cell>
                          </Table.Row>
                        ))}
                      </Table>
                    </Section>
                  </Stack.Item>
                );
              })}
            </>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};
