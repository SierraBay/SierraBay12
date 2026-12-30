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
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { type NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { sanitizeText } from '../sanitize';
import { mapNtosProgramIcon } from './common/ntos';

export type AlarmCameraEntry = {
  name: string;
  deact: BooleanLike;
  camera: string;
};

export type AlarmEntry = {
  name: string;
  origin_lost: BooleanLike;
  has_cameras: BooleanLike;
  cameras: AlarmCameraEntry[];
  lost_sources: string;
};

export type AlarmCategory = {
  category: string;
  alarms: AlarmEntry[];
};

export type NtosAlarmMonitorData = NTOSData & {
  categories: AlarmCategory[];
};

export const NtosAlarmMonitor = () => {
  const { act, data } = useBackend<NtosAlarmMonitorData>();
  const { categories = [] } = data;
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const normalizedQuery = query.trim().toLowerCase();
  const alertIcon = mapNtosProgramIcon('alert');

  const totalAlarms = categories.reduce(
    (sum, cat) => sum + cat.alarms.length,
    0,
  );

  const visibleCategories = categories.filter(
    (cat) => selectedCategory === 'all' || cat.category === selectedCategory,
  );

  return (
    <NtosWindow width={680} height={620}>
      <NtosWindow.Content scrollable>
        <Stack vertical fill>
          <Stack.Item>
            <Section
              title="Alarm Monitoring"
              buttons={
                <Box bold color={totalAlarms > 0 ? 'bad' : 'good'}>
                  {totalAlarms > 0
                    ? `${totalAlarms} Active`
                    : 'All Systems Nominal'}
                </Box>
              }
            >
              <Stack vertical g={0.75}>
                <Stack.Item>
                  <Stack align="center" g={0.5}>
                    <Stack.Item grow>
                      <Input
                        fluid
                        placeholder="Filter alarms by name..."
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

                {categories.length > 1 && (
                  <Stack.Item>
                    <Stack wrap g={0.5}>
                      <Stack.Item>
                        <Button
                          selected={selectedCategory === 'all'}
                          onClick={() => setSelectedCategory('all')}
                        >
                          All ({totalAlarms})
                        </Button>
                      </Stack.Item>
                      {categories.map((cat) => {
                        const count = cat.alarms.length;
                        return (
                          <Stack.Item key={cat.category}>
                            <Button
                              icon={count > 0 ? alertIcon : 'check-circle'}
                              color={count > 0 ? 'bad' : undefined}
                              selected={selectedCategory === cat.category}
                              onClick={() =>
                                setSelectedCategory((prev) =>
                                  prev === cat.category ? 'all' : cat.category,
                                )
                              }
                            >
                              {sanitizeText(cat.category)} ({count})
                            </Button>
                          </Stack.Item>
                        );
                      })}
                    </Stack>
                  </Stack.Item>
                )}
              </Stack>
            </Section>
          </Stack.Item>

          {visibleCategories.length === 0 ? (
            <Stack.Item>
              <NoticeBox info>No alarm categories configured.</NoticeBox>
            </Stack.Item>
          ) : (
            visibleCategories.map((cat) => {
              const filteredAlarms = normalizedQuery
                ? cat.alarms.filter((alarm) =>
                    alarm.name.toLowerCase().includes(normalizedQuery),
                  )
                : cat.alarms;

              return (
                <Stack.Item key={cat.category}>
                  <Section
                    title={`${sanitizeText(cat.category)} (${filteredAlarms.length})`}
                  >
                    {filteredAlarms.length === 0 ? (
                      <Box color="good">
                        {cat.alarms.length === 0
                          ? '-- All Systems Nominal'
                          : 'No alarms match your filter.'}
                      </Box>
                    ) : (
                      <Stack vertical g={0.75}>
                        {filteredAlarms.map((alarm, index) => (
                          <Stack.Item key={`${alarm.name}-${index}`}>
                            <NoticeBox danger>
                              <Stack vertical g={0.5}>
                                <Stack.Item>
                                  <Stack align="center" g={0.75} wrap>
                                    <Stack.Item bold color="bad">
                                      <Icon name={alertIcon} mr={0.5} />
                                      {sanitizeText(alarm.name)}
                                    </Stack.Item>
                                    {Boolean(alarm.origin_lost) && (
                                      <Stack.Item color="average" italic>
                                        Alarm Origin Lost
                                      </Stack.Item>
                                    )}
                                  </Stack>
                                </Stack.Item>

                                {alarm.lost_sources && (
                                  <Stack.Item color="average" italic>
                                    Lost Alarm Sources:{' '}
                                    {sanitizeText(alarm.lost_sources)}
                                  </Stack.Item>
                                )}

                                {Boolean(alarm.has_cameras) &&
                                  alarm.cameras.length > 0 && (
                                    <Stack.Item>
                                      <Stack wrap g={0.5}>
                                        {alarm.cameras.map((cam) => {
                                          const deactivated = Boolean(
                                            cam.deact,
                                          );
                                          return (
                                            <Stack.Item key={cam.camera}>
                                              <Button
                                                icon="video"
                                                disabled={deactivated}
                                                onClick={() =>
                                                  act('switchTo', {
                                                    ref: cam.camera,
                                                  })
                                                }
                                              >
                                                {sanitizeText(cam.name)}
                                                {deactivated
                                                  ? ' (deactivated)'
                                                  : ''}
                                              </Button>
                                            </Stack.Item>
                                          );
                                        })}
                                      </Stack>
                                    </Stack.Item>
                                  )}
                              </Stack>
                            </NoticeBox>
                          </Stack.Item>
                        ))}
                      </Stack>
                    )}
                  </Section>
                </Stack.Item>
              );
            })
          )}
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
