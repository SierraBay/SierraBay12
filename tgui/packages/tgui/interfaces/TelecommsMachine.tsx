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

type TelecommsLink = {
  name: string;
  id: string;
  index: number;
  ref: string;
};

type TelecommsTagRule = {
  name: string;
  color: string;
};

type TelecommsFrequency = {
  freq: number;
  freq_format: string;
  tag_rule?: TelecommsTagRule | null;
};

type TelecommsBuffer = {
  device: string;
  id: string;
};

type TelecommsData = {
  toggled: BooleanLike;
  id: string;
  network: string;
  prefabrication: BooleanLike;
  bus: BooleanLike;
  changeFrequency?: number;
  temp?: string;
  overloaded: number;
  links: TelecommsLink[];
  frequencies: TelecommsFrequency[];
  has_multitool: BooleanLike;
  buffer?: TelecommsBuffer | null;
};

export const TelecommsMachine = () => {
  const { act, data } = useBackend<TelecommsData>();
  const {
    toggled,
    id,
    network,
    prefabrication,
    bus,
    changeFrequency = 0,
    temp = '',
    overloaded = 0,
    links = [],
    frequencies = [],
    has_multitool,
    buffer,
  } = data;

  const isPowered = Boolean(toggled);
  const isPrefab = Boolean(prefabrication);
  const isBus = Boolean(bus);
  const hasMultitool = Boolean(has_multitool);
  const hasBuffer = Boolean(buffer);

  return (
    <Window width={460} height={600}>
      <Window.Content scrollable>
        <Stack vertical g={0.75}>
          {Boolean(temp) && (
            <Stack.Item>
              <NoticeBox info mb={0}>
                {temp}
              </NoticeBox>
            </Stack.Item>
          )}

          {overloaded > 0 && (
            <Stack.Item>
              <NoticeBox danger mb={0}>
                <Stack align="center" justify="space-between" g={1}>
                  <Stack.Item grow minWidth={0}>
                    WARNING: Ion interference detected. Auto-recovery in{' '}
                    <b>{overloaded}s</b>.
                  </Stack.Item>
                  <Stack.Item>
                    <Button
                      color="bad"
                      icon="undo"
                      onClick={() => act('resetoverload')}
                    >
                      Reset
                    </Button>
                  </Stack.Item>
                </Stack>
              </NoticeBox>
            </Stack.Item>
          )}

          <Stack.Item>
            <Section title="Settings">
              <LabeledList>
                <LabeledList.Item label="Power">
                  <Button
                    icon="power-off"
                    selected={isPowered}
                    color={isPowered ? 'good' : 'bad'}
                    onClick={() => act('toggle')}
                  >
                    {isPowered ? 'On' : 'Off'}
                  </Button>
                </LabeledList.Item>
                <LabeledList.Item label="Identification String">
                  <Button icon="pen" onClick={() => act('id')}>
                    {id || 'NULL'}
                  </Button>
                </LabeledList.Item>
                <LabeledList.Item label="Network">
                  <Button icon="network-wired" onClick={() => act('network')}>
                    {network || 'NULL'}
                  </Button>
                </LabeledList.Item>
                <LabeledList.Item label="Prefabrication">
                  <Button icon="check" disabled>
                    {isPrefab ? 'On' : 'Off'}
                  </Button>
                </LabeledList.Item>
                {isBus && (
                  <LabeledList.Item label="Change Frequency">
                    <Button
                      icon="exchange-alt"
                      selected={changeFrequency > 0}
                      onClick={() => act('change_freq')}
                    >
                      {changeFrequency > 0 ? `On (${changeFrequency})` : 'Off'}
                    </Button>
                  </LabeledList.Item>
                )}
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title={`Linked Network Entities (${links.length})`}>
              {links.length === 0 ? (
                <Box color="label">None</Box>
              ) : (
                <Table>
                  {links.map((link) => (
                    <Table.Row key={link.ref} className="candystripe">
                      <Table.Cell collapsing color="label">
                        {link.index}.
                      </Table.Cell>
                      <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                        {link.name}{' '}
                        <Box as="span" color="label">
                          ({link.id})
                        </Box>
                      </Table.Cell>
                      <Table.Cell collapsing textAlign="right">
                        <Button
                          icon="times"
                          color="bad"
                          tooltip="Unlink entity"
                          onClick={() => act('unlink', { ref: link.ref })}
                        />
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table>
              )}
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section
              title={`Filtered Frequencies (${frequencies.length})`}
              buttons={
                <Stack g={0.5}>
                  <Stack.Item>
                    <Button icon="plus" onClick={() => act('add_freq')}>
                      Frequency
                    </Button>
                  </Stack.Item>
                  <Stack.Item>
                    <Button icon="tag" onClick={() => act('tagrule')}>
                      Tag
                    </Button>
                  </Stack.Item>
                </Stack>
              }
            >
              {frequencies.length === 0 ? (
                <Box color="label">None</Box>
              ) : (
                <Table>
                  {frequencies.map((entry) => (
                    <Table.Row key={entry.freq} className="candystripe">
                      <Table.Cell
                        collapsing
                        bold
                        style={{ fontVariantNumeric: 'tabular-nums' }}
                      >
                        {entry.freq_format} GHz
                      </Table.Cell>
                      <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                        {entry.tag_rule ? (
                          <Box
                            as="span"
                            bold
                            style={{ color: entry.tag_rule.color }}
                          >
                            [{entry.tag_rule.name}]
                          </Box>
                        ) : (
                          <Box as="span" color="label">
                            No tag
                          </Box>
                        )}
                      </Table.Cell>
                      <Table.Cell collapsing textAlign="right">
                        <Button
                          icon="times"
                          color="bad"
                          tooltip="Remove frequency filter"
                          onClick={() => act('delete', { freq: entry.freq })}
                        />
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table>
              )}
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title={buffer ? `Multitool (${buffer.id})` : 'Multitool'}>
              {!hasMultitool && (
                <Box color="label" mb={0.5}>
                  Multitool required for buffer linking.
                </Box>
              )}
              {Boolean(buffer) && (
                <Box color="label" mb={0.5}>
                  Buffered: <Box as="b">{buffer!.device}</Box> ({buffer!.id})
                </Box>
              )}
              <Stack g={0.5}>
                <Stack.Item grow>
                  <Button
                    fluid
                    icon="plus"
                    textAlign="center"
                    disabled={!hasMultitool || hasBuffer}
                    onClick={() => act('buffer')}
                  >
                    Add Machine
                  </Button>
                </Stack.Item>
                <Stack.Item grow>
                  <Button
                    fluid
                    icon="link"
                    textAlign="center"
                    disabled={!hasMultitool || !hasBuffer}
                    onClick={() => act('link')}
                  >
                    Link
                  </Button>
                </Stack.Item>
                <Stack.Item grow>
                  <Button
                    fluid
                    icon="times"
                    color="bad"
                    textAlign="center"
                    disabled={!hasMultitool || !hasBuffer}
                    onClick={() => act('flush_buffer')}
                  >
                    Flush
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
