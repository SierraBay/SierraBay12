import { useState } from 'react';
import {
  Box,
  Button,
  Input,
  NoticeBox,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type XenoEntry = {
  ckey: string;
  YES?: string[];
  NO?: string[];
  GRANT?: string[];
  REVOKE?: string[];
};

type XenoSqlMeta = {
  ackey?: string | null;
  date?: string | null;
  date_remove?: string | null;
};

type PendingCount = {
  grants: number;
  revokes: number;
};

type XenoWhitelistData = {
  lowerallxenos: string[];
  sql_whitelist_mode: BooleanLike;
  disabled: BooleanLike;
  debug: BooleanLike;
  sorting: string;
  ui_layout: 'compact' | 'classic';
  ckey_list: string[];
  selected_ckey: string;
  selected_entry?: XenoEntry | null;
  currentlist: XenoEntry[];
  selected_meta?: Record<string, XenoSqlMeta> | null;
  pending_grants: number;
  pending_revokes: number;
  pending_by_ckey: Record<string, PendingCount>;
};

type RaceState = 'YES' | 'NO' | 'GRANT' | 'REVOKE';

function getRaceState(entry: XenoEntry, race: string): RaceState {
  if (entry.YES?.includes(race)) return 'YES';
  if (entry.GRANT?.includes(race)) return 'GRANT';
  if (entry.REVOKE?.includes(race)) return 'REVOKE';
  return 'NO';
}

function getRaceButtonProps(state: RaceState): {
  label: string;
  icon: string;
  color?: string;
  selected?: boolean;
} {
  switch (state) {
    case 'YES':
      return {
        label: 'ACTIVE',
        icon: 'check',
        color: 'good',
        selected: true,
      };
    case 'GRANT':
      return {
        label: 'GRANT',
        icon: 'plus',
        color: 'caution',
      };
    case 'REVOKE':
      return {
        label: 'REVOKE',
        icon: 'ban',
        color: 'bad',
      };
    default:
      return {
        label: 'NO',
        icon: 'times',
      };
  }
}

export const XenoWhitelistPanel = () => {
  const { act, data } = useBackend<XenoWhitelistData>();
  const {
    lowerallxenos = [],
    sql_whitelist_mode,
    disabled,
    sorting = 'ckey',
    ui_layout = 'compact',
    ckey_list = [],
    selected_ckey = '',
    selected_entry,
    currentlist = [],
    selected_meta,
    pending_grants = 0,
    pending_revokes = 0,
    pending_by_ckey = {},
  } = data;

  const [searchQuery, setSearchQuery] = useState('');
  const isSqlMode = Boolean(sql_whitelist_mode);
  const isDisabled = Boolean(disabled);
  const isCompact = ui_layout !== 'classic';
  const totalPending = pending_grants + pending_revokes;

  const submitSearch = () => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    act('search_ckey', { input: trimmed });
  };

  return (
    <Window width={980} height={660} title="Xeno Whitelist Panel">
      <Window.Content>
        <Stack vertical fill g={0.75}>
          {isDisabled && (
            <Stack.Item>
              <NoticeBox danger mb={0}>
                Вайтлист на ксеносов отключен в конфигурации сервера.
              </NoticeBox>
            </Stack.Item>
          )}

          <Stack.Item>
            <Section>
              <Stack align="center" justify="space-between" g={1} wrap>
                <Stack.Item minWidth={0}>
                  <Box bold>
                    Режим:{' '}
                    {isSqlMode
                      ? 'SQL (таблица whitelist)'
                      : 'config/alienwhitelist.txt'}
                  </Box>
                  <Box color="label" fontSize={0.9}>
                    {totalPending > 0 ? (
                      <>
                        Несохранённые правки:{' '}
                        <Box as="span" color="average" bold>
                          +{pending_grants}
                        </Box>{' '}
                        /{' '}
                        <Box as="span" color="bad" bold>
                          -{pending_revokes}
                        </Box>
                      </>
                    ) : (
                      'Несохранённых правок нет'
                    )}
                  </Box>
                </Stack.Item>

                <Stack.Item>
                  <Stack g={0.5} wrap>
                    <Stack.Item>
                      <Button
                        icon={isCompact ? 'table' : 'columns'}
                        color="average"
                        onClick={() => act('toggle_layout')}
                      >
                        {isCompact
                          ? 'Вид: компакт → таблица'
                          : 'Вид: таблица → компакт'}
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button icon="sync" onClick={() => act('refresh')}>
                        Обновить
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button.Confirm
                        icon="save"
                        color={totalPending > 0 ? 'good' : undefined}
                        confirmContent="Сохранить изменения?"
                        onClick={() => act('send')}
                      >
                        Применить ({totalPending})
                      </Button.Confirm>
                    </Stack.Item>
                  </Stack>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section>
              <Stack g={0.5} align="center">
                <Stack.Item color="label">Поиск / новый ckey:</Stack.Item>
                <Stack.Item grow>
                  <Input
                    fluid
                    placeholder="Введите ckey..."
                    value={searchQuery}
                    onInput={(_, val) => setSearchQuery(val)}
                    onEnter={() => submitSearch()}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="search"
                    disabled={!searchQuery.trim()}
                    onClick={submitSearch}
                  >
                    Найти / добавить
                  </Button>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          {isCompact ? (
            <Stack.Item grow minHeight={0}>
              <Stack fill g={0.75}>
                <Stack.Item width="250px">
                  <Section
                    fill
                    scrollable
                    title={`Ckeys (${ckey_list.length})`}
                  >
                    {ckey_list.length === 0 ? (
                      <Box color="label">Список пуст</Box>
                    ) : (
                      <Stack vertical g={0.25}>
                        {ckey_list.map((ckey) => {
                          const pending = pending_by_ckey[ckey];
                          const isSelected = selected_ckey === ckey;
                          return (
                            <Stack.Item key={ckey}>
                              <Button
                                fluid
                                textAlign="left"
                                selected={isSelected}
                                onClick={() => act('pick_ckey', { ckey })}
                              >
                                <Stack justify="space-between" align="center">
                                  <Stack.Item
                                    minWidth={0}
                                    style={{
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                    }}
                                  >
                                    {ckey}
                                  </Stack.Item>
                                  {Boolean(pending) && (
                                    <Stack.Item>
                                      <Box
                                        as="span"
                                        fontSize={0.85}
                                        bold
                                        color={
                                          pending.revokes > 0
                                            ? 'bad'
                                            : 'average'
                                        }
                                      >
                                        {pending.grants > 0
                                          ? `+${pending.grants}`
                                          : ''}
                                        {pending.revokes > 0
                                          ? `-${pending.revokes}`
                                          : ''}
                                      </Box>
                                    </Stack.Item>
                                  )}
                                </Stack>
                              </Button>
                            </Stack.Item>
                          );
                        })}
                      </Stack>
                    )}
                  </Section>
                </Stack.Item>

                <Stack.Item grow minWidth={0}>
                  <Section
                    fill
                    scrollable
                    title={
                      selected_ckey
                        ? `Выбран: ${selected_ckey}`
                        : 'Карточка ckey'
                    }
                  >
                    {!selected_entry || !selected_entry.ckey ? (
                      <Box color="label">Выберите ckey слева.</Box>
                    ) : (
                      <Table>
                        <Table.Row header>
                          <Table.Cell>Race</Table.Cell>
                          <Table.Cell width="120px">State</Table.Cell>
                          {isSqlMode && (
                            <>
                              <Table.Cell>Admin</Table.Cell>
                              <Table.Cell>Date grant</Table.Cell>
                              <Table.Cell>Date remove</Table.Cell>
                            </>
                          )}
                        </Table.Row>
                        {lowerallxenos.map((race) => {
                          const state = getRaceState(selected_entry, race);
                          const btn = getRaceButtonProps(state);
                          const meta = selected_meta?.[race];
                          return (
                            <Table.Row key={race} className="candystripe">
                              <Table.Cell bold>{race}</Table.Cell>
                              <Table.Cell>
                                <Button
                                  fluid
                                  icon={btn.icon}
                                  color={btn.color}
                                  selected={btn.selected}
                                  onClick={() =>
                                    act('toggle_race', {
                                      ckey: selected_entry.ckey,
                                      race,
                                    })
                                  }
                                >
                                  {btn.label}
                                </Button>
                              </Table.Cell>
                              {isSqlMode && (
                                <>
                                  <Table.Cell color="label">
                                    {meta?.ackey || ''}
                                  </Table.Cell>
                                  <Table.Cell color="label">
                                    {meta?.date || ''}
                                  </Table.Cell>
                                  <Table.Cell color="label">
                                    {meta?.date_remove || ''}
                                  </Table.Cell>
                                </>
                              )}
                            </Table.Row>
                          );
                        })}
                      </Table>
                    )}
                  </Section>
                </Stack.Item>
              </Stack>
            </Stack.Item>
          ) : (
            <Stack.Item grow minHeight={0}>
              <Section
                fill
                scrollable
                title={`Матрица (${currentlist.length})`}
              >
                {currentlist.length === 0 ? (
                  <Box color="label">Список пуст. Внесите новый ckey.</Box>
                ) : (
                  <Box style={{ overflowX: 'auto' }}>
                    <Table>
                      <Table.Row header>
                        <Table.Cell collapsing>
                          <Button
                            icon="sort"
                            selected={sorting === 'ckey'}
                            onClick={() => act('sorting', { sorting: 'ckey' })}
                          >
                            Ckey
                          </Button>
                        </Table.Cell>
                        {lowerallxenos.map((race) => (
                          <Table.Cell key={race} collapsing textAlign="center">
                            <Button
                              icon="sort"
                              selected={sorting === race}
                              onClick={() => act('sorting', { sorting: race })}
                            >
                              {race}
                            </Button>
                          </Table.Cell>
                        ))}
                      </Table.Row>
                      {currentlist.map((entry) => (
                        <Table.Row key={entry.ckey} className="candystripe">
                          <Table.Cell
                            collapsing
                            bold
                            style={{ whiteSpace: 'nowrap' }}
                          >
                            {entry.ckey}
                          </Table.Cell>
                          {lowerallxenos.map((race) => {
                            const state = getRaceState(entry, race);
                            const btn = getRaceButtonProps(state);
                            return (
                              <Table.Cell
                                key={race}
                                collapsing
                                textAlign="center"
                              >
                                <Button
                                  icon={btn.icon}
                                  color={btn.color}
                                  selected={btn.selected}
                                  tooltip={`${entry.ckey} — ${race}: ${btn.label}`}
                                  onClick={() =>
                                    act('toggle_race', {
                                      ckey: entry.ckey,
                                      race,
                                    })
                                  }
                                >
                                  {btn.label}
                                </Button>
                              </Table.Cell>
                            );
                          })}
                        </Table.Row>
                      ))}
                    </Table>
                  </Box>
                )}
              </Section>
            </Stack.Item>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};
