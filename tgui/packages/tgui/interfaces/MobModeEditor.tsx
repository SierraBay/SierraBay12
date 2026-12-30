import { useState } from 'react';
import {
  Box,
  Button,
  Dropdown,
  Input,
  LabeledList,
  NumberInput,
  Section,
  Stack,
  Table,
  Tabs,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type Data = {
  area_name: string;
  mobs: string[];
  messages: string[];
  message_class: string;
  span_classes: string[];
  interval: number;
  variation: number;
  radius: number;
  atmos_immune: BooleanLike;
  faction: string;
  spawn_count: number;
  paused: BooleanLike;
  search_query: string;
  search_results: string[];
};

export const MobModeEditor = () => {
  const { act, data } = useBackend<Data>();
  const {
    area_name = 'Unknown',
    message_class = 'none',
    interval = 0,
    variation = 0,
    radius = 0,
    atmos_immune,
    faction = '',
    spawn_count = 0,
    paused,
  } = data;

  const mobs = Array.isArray(data.mobs) ? data.mobs : [];
  const messages = Array.isArray(data.messages) ? data.messages : [];
  const spanClasses = Array.isArray(data.span_classes) ? data.span_classes : [];
  const searchResults = Array.isArray(data.search_results)
    ? data.search_results
    : [];

  const [tab, setTab] = useState<'settings' | 'mobs' | 'messages'>('settings');
  const [factionDraft, setFactionDraft] = useState<string>(faction);
  const [searchDraft, setSearchDraft] = useState<string>(
    data.search_query || '',
  );
  const [messageDraft, setMessageDraft] = useState<string>('');

  const isPaused = Boolean(paused);
  const isAtmosImmune = Boolean(atmos_immune);

  return (
    <Window width={500} height={600}>
      <Window.Content>
        <Stack vertical fill>
          <Stack.Item>
            <Section
              title="Mob Spawner"
              buttons={
                <Stack g={0.5}>
                  <Stack.Item>
                    <Button
                      icon={isPaused ? 'play' : 'pause'}
                      color={isPaused ? 'good' : 'average'}
                      onClick={() => act('pause')}
                    >
                      {isPaused ? 'START' : 'STOP'}
                    </Button>
                  </Stack.Item>
                  <Stack.Item>
                    <Button.Confirm
                      icon="trash"
                      color="bad"
                      confirmContent="Confirm?"
                      onClick={() => act('delete')}
                    >
                      Delete
                    </Button.Confirm>
                  </Stack.Item>
                </Stack>
              }
            >
              <Stack align="center" g={1}>
                <Stack.Item grow minWidth={0} style={{ overflowWrap: 'anywhere' }}>
                  <Box bold>{area_name}</Box>
                </Stack.Item>
                <Stack.Item>
                  <Box color={isPaused ? 'average' : 'good'} bold>
                    {isPaused ? 'PAUSED' : 'ACTIVE'}
                  </Box>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Tabs>
              <Tabs.Tab
                icon="sliders-h"
                selected={tab === 'settings'}
                onClick={() => setTab('settings')}
              >
                Settings
              </Tabs.Tab>
              <Tabs.Tab
                icon="paw"
                selected={tab === 'mobs'}
                onClick={() => setTab('mobs')}
              >
                Mobs ({mobs.length})
              </Tabs.Tab>
              <Tabs.Tab
                icon="comment"
                selected={tab === 'messages'}
                onClick={() => setTab('messages')}
              >
                Messages ({messages.length})
              </Tabs.Tab>
            </Tabs>
          </Stack.Item>

          {tab === 'settings' && (
            <Stack.Item grow>
              <Section fill title="Parameters">
                <LabeledList>
                  <LabeledList.Item label="Left to spawn">
                    <Stack align="center" g={0.5}>
                      <Stack.Item>
                        <NumberInput
                          value={spawn_count}
                          minValue={0}
                          maxValue={10000}
                          step={1}
                          width="100px"
                          onChange={(value) =>
                            act('set_spawn_count', { count: value })
                          }
                        />
                      </Stack.Item>
                      <Stack.Item>
                        <Box color="label">(0 = infinite)</Box>
                      </Stack.Item>
                    </Stack>
                  </LabeledList.Item>

                  <LabeledList.Item label="Spawn Interval">
                    <NumberInput
                      value={interval}
                      minValue={0}
                      maxValue={36000}
                      step={1}
                      unit="s"
                      width="100px"
                      onChange={(value) =>
                        act('set_spawn_interval', { interval: value })
                      }
                    />
                  </LabeledList.Item>

                  <LabeledList.Item label="Variation">
                    <NumberInput
                      value={variation}
                      minValue={0}
                      maxValue={36000}
                      step={1}
                      unit="s"
                      width="100px"
                      onChange={(value) =>
                        act('set_spawn_time_variation', { variation: value })
                      }
                    />
                  </LabeledList.Item>

                  <LabeledList.Item label="Radius">
                    <Stack align="center" g={0.5}>
                      <Stack.Item>
                        <NumberInput
                          value={radius}
                          minValue={-1}
                          maxValue={50}
                          step={1}
                          width="100px"
                          onChange={(value) =>
                            act('set_radius', { radius: value })
                          }
                        />
                      </Stack.Item>
                      <Stack.Item>
                        <Box color="label">(-1 = anywhere in area)</Box>
                      </Stack.Item>
                    </Stack>
                  </LabeledList.Item>

                  <LabeledList.Item label="Atmos Immunity">
                    <Button
                      selected={isAtmosImmune}
                      icon={isAtmosImmune ? 'shield-alt' : 'times'}
                      onClick={() => act('atmos_immune')}
                    >
                      {isAtmosImmune ? 'ON' : 'OFF'}
                    </Button>
                  </LabeledList.Item>

                  <LabeledList.Item label="Faction">
                    <Stack vertical g={0.5}>
                      <Stack.Item>
                        <Box color={faction ? 'default' : 'label'}>
                          Current: {faction || 'Default'}
                        </Box>
                      </Stack.Item>
                      <Stack.Item>
                        <Stack g={0.5}>
                          <Stack.Item grow>
                            <Input
                              fluid
                              value={factionDraft}
                              placeholder="Enter faction name..."
                              onInput={(_, value) => setFactionDraft(value)}
                              onChange={(_, value) => setFactionDraft(value)}
                              onEnter={() =>
                                act('set_faction', { faction: factionDraft })
                              }
                            />
                          </Stack.Item>
                          <Stack.Item>
                            <Button
                              icon="check"
                              onClick={() =>
                                act('set_faction', { faction: factionDraft })
                              }
                            >
                              Set
                            </Button>
                          </Stack.Item>
                          <Stack.Item>
                            <Button
                              icon="times"
                              tooltip="Reset faction to default"
                              onClick={() => {
                                setFactionDraft('');
                                act('set_faction', { reset: 1 });
                              }}
                            >
                              Reset
                            </Button>
                          </Stack.Item>
                        </Stack>
                      </Stack.Item>
                    </Stack>
                  </LabeledList.Item>
                </LabeledList>
              </Section>
            </Stack.Item>
          )}

          {tab === 'mobs' && (
            <>
              <Stack.Item>
                <Section title="Find Mob">
                  <Stack g={0.5}>
                    <Stack.Item grow>
                      <Input
                        fluid
                        value={searchDraft}
                        placeholder="Search /mob/living/simple_animal/..."
                        onInput={(_, value) => setSearchDraft(value)}
                        onChange={(_, value) => setSearchDraft(value)}
                        onEnter={() =>
                          act('search_mobs', { query: searchDraft })
                        }
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="search"
                        onClick={() =>
                          act('search_mobs', { query: searchDraft })
                        }
                      >
                        Search
                      </Button>
                    </Stack.Item>
                  </Stack>
                </Section>
              </Stack.Item>

              {searchResults.length > 0 && (
                <Stack.Item grow minHeight={0}>
                  <Section
                    fill
                    scrollable
                    title={`Search Results (${searchResults.length})`}
                  >
                    <Table>
                      {searchResults.map((mobPath) => {
                        const added = mobs.includes(mobPath);
                        return (
                          <Table.Row key={mobPath} className="candystripe">
                            <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                              {mobPath}
                            </Table.Cell>
                            <Table.Cell collapsing>
                              <Button
                                icon={added ? 'check' : 'plus'}
                                color={added ? 'good' : undefined}
                                disabled={added}
                                onClick={() => act('add_mob', { mob: mobPath })}
                              >
                                {added ? 'Added' : 'Add'}
                              </Button>
                            </Table.Cell>
                          </Table.Row>
                        );
                      })}
                    </Table>
                  </Section>
                </Stack.Item>
              )}

              <Stack.Item grow minHeight={0}>
                <Section fill scrollable title={`Selected Mobs (${mobs.length})`}>
                  {mobs.length === 0 ? (
                    <Box color="label">
                      No mobs selected. Search above to add simple animals.
                    </Box>
                  ) : (
                    <Table>
                      {mobs.map((mobPath) => (
                        <Table.Row key={mobPath} className="candystripe">
                          <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                            {mobPath}
                          </Table.Cell>
                          <Table.Cell collapsing>
                            <Button
                              icon="trash"
                              color="bad"
                              onClick={() =>
                                act('remove_mob', { mob: mobPath })
                              }
                            />
                          </Table.Cell>
                        </Table.Row>
                      ))}
                    </Table>
                  )}
                </Section>
              </Stack.Item>
            </>
          )}

          {tab === 'messages' && (
            <>
              <Stack.Item>
                <Section title="Add Spawn Message">
                  <Stack vertical g={0.5}>
                    <Stack.Item>
                      <LabeledList>
                        <LabeledList.Item label="Span Class">
                          <Dropdown
                            width="160px"
                            selected={message_class}
                            options={spanClasses}
                            onSelected={(val) =>
                              act('set_span_class', { span_class: val })
                            }
                          />
                        </LabeledList.Item>
                      </LabeledList>
                    </Stack.Item>
                    <Stack.Item>
                      <Stack g={0.5}>
                        <Stack.Item grow>
                          <Input
                            fluid
                            value={messageDraft}
                            placeholder="Visible message on spawn..."
                            onInput={(_, value) => setMessageDraft(value)}
                            onChange={(_, value) => setMessageDraft(value)}
                            onEnter={() => {
                              if (messageDraft.trim()) {
                                act('add_message', { message: messageDraft });
                                setMessageDraft('');
                              }
                            }}
                          />
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            icon="plus"
                            color="good"
                            disabled={!messageDraft.trim()}
                            onClick={() => {
                              act('add_message', { message: messageDraft });
                              setMessageDraft('');
                            }}
                          >
                            Add
                          </Button>
                        </Stack.Item>
                      </Stack>
                    </Stack.Item>
                  </Stack>
                </Section>
              </Stack.Item>

              <Stack.Item grow minHeight={0}>
                <Section fill scrollable title={`Messages (${messages.length})`}>
                  {messages.length === 0 ? (
                    <Box color="label">No spawn messages configured.</Box>
                  ) : (
                    <Table>
                      {messages.map((msg, idx) => (
                        <Table.Row key={`${idx}-${msg}`} className="candystripe">
                          <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                            &quot;{msg}&quot;
                          </Table.Cell>
                          <Table.Cell collapsing>
                            <Button
                              icon="trash"
                              color="bad"
                              onClick={() =>
                                act('remove_message', { index: idx + 1 })
                              }
                            />
                          </Table.Cell>
                        </Table.Row>
                      ))}
                    </Table>
                  )}
                </Section>
              </Stack.Item>
            </>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};
