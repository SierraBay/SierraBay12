import { useState } from 'react';
import {
  Box,
  Button,
  Input,
  LabeledList,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type ModEntry = {
  name: string;
  description: string;
  author: string;
};

type Data = {
  mods: ModEntry[];
};

export const ModlistPanel = () => {
  const { data } = useBackend<Data>();
  const mods = Array.isArray(data.mods) ? data.mods : [];
  const [query, setQuery] = useState<string>('');

  const normalizedQuery = query.trim().toLowerCase();
  const filteredMods = normalizedQuery
    ? mods.filter(
        (mod) =>
          mod.name.toLowerCase().includes(normalizedQuery) ||
          mod.description.toLowerCase().includes(normalizedQuery) ||
          mod.author.toLowerCase().includes(normalizedQuery),
      )
    : mods;

  return (
    <Window width={420} height={540}>
      <Window.Content>
        <Stack vertical fill>
          <Stack.Item>
            <Section>
              <Stack align="center" g={0.5}>
                <Stack.Item grow minWidth={0}>
                  <Input
                    fluid
                    value={query}
                    placeholder="Поиск по названию, описанию или автору..."
                    onInput={(_, value) => setQuery(value)}
                    onChange={(_, value) => setQuery(value)}
                  />
                </Stack.Item>
                {Boolean(query) && (
                  <Stack.Item>
                    <Button
                      icon="times"
                      tooltip="Сбросить поиск"
                      onClick={() => setQuery('')}
                    />
                  </Stack.Item>
                )}
                <Stack.Item>
                  <Box color="label" nowrap>
                    {filteredMods.length} / {mods.length}
                  </Box>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          <Stack.Item grow minHeight={0}>
            <Section fill scrollable>
              {filteredMods.length === 0 ? (
                <Stack vertical align="center" g={1} p={2}>
                  <Stack.Item>
                    <Box color="label">
                      {mods.length === 0
                        ? 'Этот сервер не использует какие-либо модификации.'
                        : 'Модификации по заданному запросу не найдены.'}
                    </Box>
                  </Stack.Item>
                  {Boolean(query) && (
                    <Stack.Item>
                      <Button icon="undo" onClick={() => setQuery('')}>
                        Сбросить поиск
                      </Button>
                    </Stack.Item>
                  )}
                </Stack>
              ) : (
                <Stack vertical g={1}>
                  {filteredMods.map((mod, index) => (
                    <Stack.Item key={`${mod.name}-${index}`}>
                      <Section title={mod.name}>
                        <LabeledList>
                          <LabeledList.Item label="Описание">
                            <Box style={{ overflowWrap: 'anywhere' }}>
                              {mod.description}
                            </Box>
                          </LabeledList.Item>
                          <LabeledList.Item label="Автор">
                            <Box style={{ overflowWrap: 'anywhere' }}>
                              {mod.author}
                            </Box>
                          </LabeledList.Item>
                        </LabeledList>
                      </Section>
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
