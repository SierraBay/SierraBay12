import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type LibraryScannerData = {
  has_book: boolean;
  book_title?: string | null;
  has_cache: boolean;
  cache_title?: string | null;
  cache_author?: string | null;
};

export const LibraryScanner = () => {
  const { act, data } = useBackend<LibraryScannerData>();
  const { has_book, book_title, has_cache, cache_title, cache_author } = data;

  return (
    <Window width={380} height={225}>
      <Window.Content>
        <Stack fill vertical>
          <Stack.Item grow>
            <Section
              fill
              title="Scanner Memory"
              buttons={
                <Button
                  icon="trash"
                  color="bad"
                  disabled={!has_cache}
                  content="Clear Memory"
                  onClick={() => act('clear')}
                />
              }
            >
              {has_cache ? (
                <LabeledList>
                  <LabeledList.Item label="Status">
                    <Box bold color="good">
                      Data stored in memory
                    </Box>
                  </LabeledList.Item>
                  {Boolean(cache_title) && (
                    <LabeledList.Item label="Title">
                      {cache_title}
                    </LabeledList.Item>
                  )}
                  {Boolean(cache_author) && (
                    <LabeledList.Item label="Author">
                      {cache_author}
                    </LabeledList.Item>
                  )}
                </LabeledList>
              ) : (
                <NoticeBox>No data stored in memory.</NoticeBox>
              )}
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section
              title="Book Slot"
              buttons={
                <>
                  <Button
                    icon="search"
                    color="good"
                    disabled={!has_book}
                    content="Scan"
                    onClick={() => act('scan')}
                  />
                  <Button
                    icon="eject"
                    disabled={!has_book}
                    content="Remove Book"
                    onClick={() => act('eject')}
                  />
                </>
              }
            >
              <Box color={has_book ? undefined : 'label'}>
                {has_book ? book_title || 'Book inserted' : 'No book inserted.'}
              </Box>
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
