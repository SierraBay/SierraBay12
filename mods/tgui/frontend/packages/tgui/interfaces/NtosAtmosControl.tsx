import { useMemo, useState } from 'react';
import {
  Button,
  Collapsible,
  Input,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { type NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { sanitizeText } from '../sanitize';
import { mapNtosProgramIcon } from './common/ntos';

export type AtmosAlarmEntry = {
  name: string;
  ref: string;
  danger: number;
};

export type NtosAtmosControlData = NTOSData & {
  alarms: AtmosAlarmEntry[];
  alarmsAlert: AtmosAlarmEntry[];
  alarmsDanger: AtmosAlarmEntry[];
};

type SeverityFilter = 'all' | 'critical' | 'warning' | 'nominal';
type SortOrder = 'asc' | 'desc';

const DECK_ORDER = [
  'Bridge',
  'First Deck',
  'Second Deck',
  'Third Deck',
  'Fourth Deck',
  'Fifth Deck',
];

function getDeckName(name: string): string {
  const idx = name.indexOf(' - ');
  if (idx > 0) {
    return name.slice(0, idx).trim();
  }
  return 'Other';
}

function getShortAlarmName(name: string, deck: string): string {
  let label = name;
  if (deck !== 'Other' && label.startsWith(`${deck} - `)) {
    label = label.slice(deck.length + 3);
  }
  return label.replace(/\s+Air Alarm$/i, '').trim() || name;
}

function compareDecks(a: string, b: string): number {
  const ia = DECK_ORDER.indexOf(a);
  const ib = DECK_ORDER.indexOf(b);
  if (ia !== -1 && ib !== -1) {
    return ia - ib;
  }
  if (ia !== -1) {
    return -1;
  }
  if (ib !== -1) {
    return 1;
  }
  if (a === 'Other') {
    return 1;
  }
  if (b === 'Other') {
    return -1;
  }
  return a.localeCompare(b);
}

function sortEntries(
  entries: AtmosAlarmEntry[],
  order: SortOrder,
): AtmosAlarmEntry[] {
  const dir = order === 'asc' ? 1 : -1;
  return [...entries].sort((a, b) => a.name.localeCompare(b.name) * dir);
}

function groupByDeck(
  entries: AtmosAlarmEntry[],
  sortOrder: SortOrder,
): { deck: string; items: AtmosAlarmEntry[] }[] {
  const map = new Map<string, AtmosAlarmEntry[]>();
  for (const entry of entries) {
    const deck = getDeckName(entry.name);
    const list = map.get(deck);
    if (list) {
      list.push(entry);
    } else {
      map.set(deck, [entry]);
    }
  }
  const decks = Array.from(map.keys()).sort(compareDecks);
  return decks.map((deck) => ({
    deck,
    items: sortEntries(map.get(deck)!, sortOrder),
  }));
}

type AlarmButtonListProps = {
  entries: AtmosAlarmEntry[];
  deck: string;
  color?: string;
  icon: string;
  onSelect: (ref: string) => void;
};

const AlarmButtonList = ({
  entries,
  deck,
  color,
  icon,
  onSelect,
}: AlarmButtonListProps) => (
  <Stack vertical g={0.25}>
    {entries.map((entry) => (
      <Stack.Item key={entry.ref}>
        <Button
          fluid
          textAlign="left"
          icon={icon}
          color={color}
          onClick={() => onSelect(entry.ref)}
        >
          {sanitizeText(getShortAlarmName(entry.name, deck))}
        </Button>
      </Stack.Item>
    ))}
  </Stack>
);

export const NtosAtmosControl = () => {
  const { act, data } = useBackend<NtosAtmosControlData>();
  const { alarms = [], alarmsAlert = [], alarmsDanger = [] } = data;

  const [query, setQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('all');
  const [deckFilter, setDeckFilter] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');

  const normalizedQuery = query.trim().toLowerCase();
  const nominalIcon = mapNtosProgramIcon('shuffle');

  const allDecks = useMemo(() => {
    const deckSet = new Set<string>();
    for (const a of alarmsAlert) {
      deckSet.add(getDeckName(a.name));
    }
    for (const a of alarmsDanger) {
      deckSet.add(getDeckName(a.name));
    }
    for (const a of alarms) {
      deckSet.add(getDeckName(a.name));
    }
    return Array.from(deckSet).sort(compareDecks);
  }, [alarms, alarmsAlert, alarmsDanger]);

  const filterList = (list: AtmosAlarmEntry[], target: SeverityFilter) => {
    if (severityFilter !== 'all' && severityFilter !== target) {
      return [];
    }
    return list.filter((entry) => {
      if (deckFilter !== 'all' && getDeckName(entry.name) !== deckFilter) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      return entry.name.toLowerCase().includes(normalizedQuery);
    });
  };

  const filteredAlert = sortEntries(
    filterList(alarmsAlert, 'critical'),
    sortOrder,
  );
  const filteredDanger = sortEntries(
    filterList(alarmsDanger, 'warning'),
    sortOrder,
  );
  const filteredNominal = filterList(alarms, 'nominal');
  const nominalGroups = useMemo(
    () => groupByDeck(filteredNominal, sortOrder),
    [filteredNominal, sortOrder],
  );

  const totalCount =
    alarmsAlert.length + alarmsDanger.length + alarms.length;
  const filteredCount =
    filteredAlert.length + filteredDanger.length + filteredNominal.length;
  const shouldAutoExpand =
    normalizedQuery.length > 0 ||
    deckFilter !== 'all' ||
    nominalGroups.length === 1;

  const handleSelectAlarm = (ref: string) => {
    act('alarm', { alarm: ref });
  };

  return (
    <NtosWindow width={625} height={660}>
      <NtosWindow.Content scrollable>
        <Stack vertical fill>
          <Stack.Item>
            <Section
              title="Atmospherics Control"
              buttons={
                <Button
                  icon={
                    sortOrder === 'asc'
                      ? 'sort-alpha-down'
                      : 'sort-alpha-up'
                  }
                  tooltip="Toggle alphabetical sort order"
                  onClick={() =>
                    setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))
                  }
                >
                  {sortOrder === 'asc' ? 'A–Z' : 'Z–A'}
                </Button>
              }
            >
              <Stack vertical g={0.75}>
                <Stack.Item>
                  <Stack align="center" g={0.5}>
                    <Stack.Item grow>
                      <Input
                        fluid
                        placeholder="Filter air alarms by name..."
                        value={query}
                        onChange={(_e, value) => setQuery(value)}
                      />
                    </Stack.Item>
                    {query.length > 0 && (
                      <Stack.Item>
                        <Button
                          icon="times"
                          tooltip="Clear filter"
                          onClick={() => setQuery('')}
                        />
                      </Stack.Item>
                    )}
                  </Stack>
                </Stack.Item>

                <Stack.Item>
                  <Stack wrap g={0.5}>
                    <Stack.Item>
                      <Button
                        selected={severityFilter === 'all'}
                        onClick={() => setSeverityFilter('all')}
                      >
                        All: {totalCount}
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="exclamation-triangle"
                        color="bad"
                        selected={severityFilter === 'critical'}
                        onClick={() =>
                          setSeverityFilter((prev) =>
                            prev === 'critical' ? 'all' : 'critical',
                          )
                        }
                      >
                        Critical: {alarmsAlert.length}
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="exclamation-circle"
                        color="average"
                        selected={severityFilter === 'warning'}
                        onClick={() =>
                          setSeverityFilter((prev) =>
                            prev === 'warning' ? 'all' : 'warning',
                          )
                        }
                      >
                        Warning: {alarmsDanger.length}
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="check-circle"
                        color="good"
                        selected={severityFilter === 'nominal'}
                        onClick={() =>
                          setSeverityFilter((prev) =>
                            prev === 'nominal' ? 'all' : 'nominal',
                          )
                        }
                      >
                        Nominal: {alarms.length}
                      </Button>
                    </Stack.Item>
                  </Stack>
                </Stack.Item>

                {allDecks.length > 1 && (
                  <Stack.Item>
                    <Stack wrap g={0.5}>
                      <Stack.Item>
                        <Button
                          selected={deckFilter === 'all'}
                          onClick={() => setDeckFilter('all')}
                        >
                          All Decks
                        </Button>
                      </Stack.Item>
                      {allDecks.map((deck) => (
                        <Stack.Item key={deck}>
                          <Button
                            selected={deckFilter === deck}
                            onClick={() =>
                              setDeckFilter((prev) =>
                                prev === deck ? 'all' : deck,
                              )
                            }
                          >
                            {sanitizeText(deck)}
                          </Button>
                        </Stack.Item>
                      ))}
                    </Stack>
                  </Stack.Item>
                )}
              </Stack>
            </Section>
          </Stack.Item>

          {totalCount === 0 ? (
            <Stack.Item>
              <NoticeBox info>
                No air alarms detected within connected Z-levels.
              </NoticeBox>
            </Stack.Item>
          ) : filteredCount === 0 ? (
            <Stack.Item>
              <NoticeBox>No air alarms match your filter.</NoticeBox>
            </Stack.Item>
          ) : (
            <>
              {filteredAlert.length > 0 && (
                <Stack.Item>
                  <Section title={`Critical Alerts (${filteredAlert.length})`}>
                    <AlarmButtonList
                      entries={filteredAlert}
                      deck="Other"
                      color="bad"
                      icon="exclamation-triangle"
                      onSelect={handleSelectAlarm}
                    />
                  </Section>
                </Stack.Item>
              )}

              {filteredDanger.length > 0 && (
                <Stack.Item>
                  <Section title={`Warnings (${filteredDanger.length})`}>
                    <AlarmButtonList
                      entries={filteredDanger}
                      deck="Other"
                      color="average"
                      icon="exclamation-circle"
                      onSelect={handleSelectAlarm}
                    />
                  </Section>
                </Stack.Item>
              )}

              {nominalGroups.length > 0 && (
                <Stack.Item>
                  <Section title={`Nominal (${filteredNominal.length})`}>
                    <Stack vertical g={0.5}>
                      {nominalGroups.map(({ deck, items }) => (
                        <Stack.Item key={`${deck}-${shouldAutoExpand}`}>
                          <Collapsible
                            title={`${sanitizeText(deck)} (${items.length})`}
                            open={shouldAutoExpand}
                          >
                            <AlarmButtonList
                              entries={items}
                              deck={deck}
                              icon={nominalIcon}
                              onSelect={handleSelectAlarm}
                            />
                          </Collapsible>
                        </Stack.Item>
                      ))}
                    </Stack>
                  </Section>
                </Stack.Item>
              )}
            </>
          )}
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
