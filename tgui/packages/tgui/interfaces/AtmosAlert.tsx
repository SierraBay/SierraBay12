import { useState } from 'react';
import {
  Box,
  Button,
  Icon,
  Input,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts/Window';
import { sanitizeText } from '../sanitize';

export type AtmosAlertEntry = {
  name: string;
  ref: string;
};

export type AtmosAlertData = {
  priority_alarms: AtmosAlertEntry[];
  minor_alarms: AtmosAlertEntry[];
};

export const AtmosAlert = () => {
  const { act, data } = useBackend<AtmosAlertData>();
  const { priority_alarms = [], minor_alarms = [] } = data;
  const [query, setQuery] = useState('');

  const normalizedQuery = query.trim().toLowerCase();
  const totalAlarms = priority_alarms.length + minor_alarms.length;

  const filterEntries = (entries: AtmosAlertEntry[]) => {
    if (!normalizedQuery) {
      return entries;
    }
    return entries.filter((entry) =>
      entry.name.toLowerCase().includes(normalizedQuery),
    );
  };

  const filteredPriority = filterEntries(priority_alarms);
  const filteredMinor = filterEntries(minor_alarms);

  return (
    <Window width={520} height={520}>
      <Window.Content scrollable>
        <Stack vertical fill>
          <Stack.Item>
            <Section
              title="Atmospheric Alerts"
              buttons={
                <Box
                  bold
                  color={
                    priority_alarms.length > 0
                      ? 'bad'
                      : minor_alarms.length > 0
                        ? 'average'
                        : 'good'
                  }
                >
                  {totalAlarms > 0
                    ? `${totalAlarms} Active`
                    : 'All Systems Nominal'}
                </Box>
              }
            >
              <Stack align="center" g={0.5}>
                <Stack.Item grow>
                  <Input
                    fluid
                    placeholder="Filter alerts by area..."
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
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title={`Priority Alerts (${filteredPriority.length})`}>
              {filteredPriority.length === 0 ? (
                <Box color={priority_alarms.length === 0 ? 'good' : undefined}>
                  {priority_alarms.length === 0
                    ? 'No priority alerts detected.'
                    : 'No priority alerts match your filter.'}
                </Box>
              ) : (
                <Stack vertical g={0.5}>
                  {filteredPriority.map((alarm) => (
                    <Stack.Item key={alarm.ref}>
                      <NoticeBox danger>
                        <Stack align="center" g={0.75}>
                          <Stack.Item grow bold color="bad">
                            <Icon name="exclamation-triangle" mr={0.5} />
                            {sanitizeText(alarm.name)}
                          </Stack.Item>
                          <Stack.Item>
                            <Button
                              icon="undo"
                              onClick={() =>
                                act('clear_alarm', { ref: alarm.ref })
                              }
                            >
                              Reset
                            </Button>
                          </Stack.Item>
                        </Stack>
                      </NoticeBox>
                    </Stack.Item>
                  ))}
                </Stack>
              )}
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title={`Minor Alerts (${filteredMinor.length})`}>
              {filteredMinor.length === 0 ? (
                <Box color={minor_alarms.length === 0 ? 'good' : undefined}>
                  {minor_alarms.length === 0
                    ? 'No minor alerts detected.'
                    : 'No minor alerts match your filter.'}
                </Box>
              ) : (
                <Stack vertical g={0.5}>
                  {filteredMinor.map((alarm) => (
                    <Stack.Item key={alarm.ref}>
                      <NoticeBox>
                        <Stack align="center" g={0.75}>
                          <Stack.Item grow bold color="average">
                            <Icon name="exclamation-circle" mr={0.5} />
                            {sanitizeText(alarm.name)}
                          </Stack.Item>
                          <Stack.Item>
                            <Button
                              icon="undo"
                              onClick={() =>
                                act('clear_alarm', { ref: alarm.ref })
                              }
                            >
                              Reset
                            </Button>
                          </Stack.Item>
                        </Stack>
                      </NoticeBox>
                    </Stack.Item>
                  ))}
                </Stack>
              )}
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
