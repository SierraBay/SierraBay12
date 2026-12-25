import { Button, NoticeBox, Section, Stack } from 'tgui-core/components';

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

  const displayTitle = book_title || cache_title;

  return (
    <Window title="Library Scanner" width={350} height={155}>
      <Window.Content>
        {!has_book && !has_cache ? (
          <NoticeBox>Insert a book to scan</NoticeBox>
        ) : (
          <Stack vertical fill justify="flex-end">
            <Stack.Item grow>
              <Section
                fill
                textAlign="center"
                title={cache_author || (has_book ? 'Loaded Book' : 'In Memory')}
              >
                {displayTitle || 'Book stored in memory'}
              </Section>
            </Stack.Item>
            <Stack.Item>
              <Stack>
                <Stack.Item grow>
                  <Button
                    fluid
                    textAlign="center"
                    icon="eject"
                    disabled={!has_book}
                    onClick={() => act('eject')}
                  >
                    Eject Book
                  </Button>
                </Stack.Item>
                <Stack.Item grow>
                  <Button
                    fluid
                    textAlign="center"
                    color="good"
                    icon="qrcode"
                    disabled={!has_book}
                    onClick={() => act('scan')}
                  >
                    Scan Book
                  </Button>
                </Stack.Item>
                <Stack.Item grow>
                  <Button
                    fluid
                    textAlign="center"
                    icon="fire"
                    color="bad"
                    disabled={!has_cache}
                    onClick={() => act('clear')}
                  >
                    Clear Cache
                  </Button>
                </Stack.Item>
              </Stack>
            </Stack.Item>
          </Stack>
        )}
      </Window.Content>
    </Window>
  );
};
