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
import { type NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { sanitizePencodeHtml } from '../sanitize';
import { mapNtosProgramIcon } from './common/ntos';

export type LibraryBookEntry = {
  id: string | number;
  author: string;
  title: string;
  category: string;
};

export type LibraryBookDetail = LibraryBookEntry & {
  content: string;
};

export type LibrarySortField = 'title' | 'author' | 'category' | 'id';

export type NtosLibraryData = NTOSData & {
  error?: string | null;
  current_book?: LibraryBookDetail | null;
  book_list?: LibraryBookEntry[];
  scanner?: BooleanLike;
  sort_by?: LibrarySortField | string;
};

const SORT_OPTIONS: { key: LibrarySortField; label: string }[] = [
  { key: 'title', label: 'Title' },
  { key: 'author', label: 'Author' },
  { key: 'category', label: 'Category' },
  { key: 'id', label: 'USBN' },
];

export const NtosLibrary = () => {
  const { act, data } = useBackend<NtosLibraryData>();
  const {
    error,
    current_book,
    book_list = [],
    scanner,
    sort_by = 'id',
  } = data;

  const bookIcon = mapNtosProgramIcon('note');
  const scannerConnected = Boolean(scanner);

  return (
    <NtosWindow title="Library" width={640} height={680}>
      <NtosWindow.Content scrollable>
        {error ? (
          <Section title="Error">
            <Stack vertical>
              <Stack.Item>
                <NoticeBox danger>{error}</NoticeBox>
              </Stack.Item>
              <Stack.Item>
                <Button icon="redo" onClick={() => act('reseterror')}>
                  Reset
                </Button>
              </Stack.Item>
            </Stack>
          </Section>
        ) : current_book ? (
          <Stack vertical fill>
            <Stack.Item>
              <Section
                title={current_book.title || 'Untitled'}
                buttons={
                  <>
                    <Button
                      icon="arrow-left"
                      onClick={() => act('closebook')}
                    >
                      Close
                    </Button>
                    <Button icon="print" onClick={() => act('printbook')}>
                      Print
                    </Button>
                  </>
                }
              >
                <LabeledList>
                  <LabeledList.Item label="Author">
                    {current_book.author || 'Anonymous'}
                  </LabeledList.Item>
                  <LabeledList.Item label="Category">
                    {current_book.category || 'Uncategorized'}
                  </LabeledList.Item>
                  <LabeledList.Item label="USBN">
                    {current_book.id}
                  </LabeledList.Item>
                </LabeledList>
              </Section>
            </Stack.Item>
            <Stack.Item grow>
              <Section title="Content" fill>
                <Box
                  preserveWhitespace
                  className="PencodeContent"
                  // biome-ignore lint/security/noDangerouslySetInnerHtml: sanitized via DOMPurify
                  dangerouslySetInnerHTML={{
                    __html: sanitizePencodeHtml(current_book.content || ''),
                  }}
                />
              </Section>
            </Stack.Item>
          </Stack>
        ) : (
          <Stack vertical fill>
            <Stack.Item>
              <Section title="External Archives">
                <LabeledList>
                  <LabeledList.Item label="Scanner">
                    <Box
                      inline
                      bold
                      color={scannerConnected ? 'good' : 'average'}
                    >
                      {scannerConnected ? 'Connected' : 'Not Connected'}
                    </Box>
                  </LabeledList.Item>
                  <LabeledList.Item label="Commands">
                    <Button icon="search" onClick={() => act('viewid')}>
                      View by USBN
                    </Button>
                    <Button icon="upload" onClick={() => act('uploadbook')}>
                      Upload from Scanner
                    </Button>
                    <Button
                      icon="plug"
                      selected={scannerConnected}
                      onClick={() => act('connectscanner')}
                    >
                      Connect to Scanner
                    </Button>
                  </LabeledList.Item>
                  <LabeledList.Item label="Sort by">
                    {SORT_OPTIONS.map((option) => (
                      <Button
                        key={option.key}
                        selected={sort_by === option.key}
                        onClick={() => act('sortby', { sort: option.key })}
                      >
                        {option.label}
                      </Button>
                    ))}
                  </LabeledList.Item>
                </LabeledList>
              </Section>
            </Stack.Item>
            <Stack.Item grow>
              <Section title="Catalog" fill>
                {book_list.length === 0 ? (
                  <NoticeBox info>
                    No books available in the External Archive.
                  </NoticeBox>
                ) : (
                  <Table>
                    <Table.Row header>
                      <Table.Cell width="80px">Action</Table.Cell>
                      <Table.Cell>Title</Table.Cell>
                      <Table.Cell width="140px">Author</Table.Cell>
                      <Table.Cell width="100px">Category</Table.Cell>
                      <Table.Cell width="60px" textAlign="right">
                        USBN
                      </Table.Cell>
                    </Table.Row>
                    {book_list.map((book) => (
                      <Table.Row key={book.id}>
                        <Table.Cell>
                          <Button
                            compact
                            icon={bookIcon}
                            onClick={() => act('viewbook', { id: book.id })}
                          >
                            View
                          </Button>
                        </Table.Cell>
                        <Table.Cell bold>
                          {book.title || 'Untitled'}
                        </Table.Cell>
                        <Table.Cell>{book.author || 'Anonymous'}</Table.Cell>
                        <Table.Cell color="label">
                          {book.category || '—'}
                        </Table.Cell>
                        <Table.Cell textAlign="right">{book.id}</Table.Cell>
                      </Table.Row>
                    ))}
                  </Table>
                )}
              </Section>
            </Stack.Item>
          </Stack>
        )}
      </NtosWindow.Content>
    </NtosWindow>
  );
};
