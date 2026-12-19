import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Divider,
  Icon,
  Input,
  NoticeBox,
  Section,
  Stack,
  Table,
  TextArea,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { sanitizePencodeHtml } from '../sanitize';

type WordFileEntry = {
  name: string;
  size: number;
  read_only?: BooleanLike;
};

export type NtosWordProcessorData = NTOSData & {
  error?: string | null;
  has_hdd?: BooleanLike;
  has_printer?: BooleanLike;
  browsing?: BooleanLike;
  open_file?: string | null;
  is_edited?: BooleanLike;
  filename?: string | null;
  max_length?: number;
  raw_data?: string | null;
  filedata?: string | null;
  files?: WordFileEntry[];
  usbconnected?: BooleanLike;
  usbfiles?: WordFileEntry[];
};

type ViewMode = 'edit' | 'split' | 'preview';

const FILE_ALLOWED_TAGS = [
  'b',
  'br',
  'center',
  'code',
  'div',
  'em',
  'font',
  'h1',
  'h2',
  'h3',
  'h4',
  'hr',
  'i',
  'li',
  'menu',
  'ol',
  'p',
  'pre',
  'small',
  'span',
  'strong',
  'table',
  'td',
  'th',
  'tr',
  'u',
  'ul',
];

const FORMAT_SNIPPETS: Array<{ label: string; tag: string; tooltip: string }> =
  [
    { label: 'B', tag: '[b][/b]', tooltip: 'Bold' },
    { label: 'I', tag: '[i][/i]', tooltip: 'Italic' },
    { label: 'U', tag: '[u][/u]', tooltip: 'Underline' },
    { label: 'H1', tag: '[h1][/h1]', tooltip: 'Heading 1' },
    { label: 'H2', tag: '[h2][/h2]', tooltip: 'Heading 2' },
    { label: 'Center', tag: '[center][/center]', tooltip: 'Center align' },
    { label: 'HR', tag: '[hr]', tooltip: 'Horizontal rule' },
    { label: 'List', tag: '[list][*][/list]', tooltip: 'Bulleted list' },
  ];

export const NtosWordProcessor = () => {
  const { act, data } = useBackend<NtosWordProcessorData>();
  const {
    error,
    has_printer,
    browsing,
    open_file,
    is_edited,
    filename = 'UNNAMED',
    max_length = 4096,
    raw_data = '',
    filedata = '',
    files = [],
    usbconnected,
    usbfiles = [],
  } = data;

  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [searchQuery, setSearchQuery] = useState('');
  const [draftText, setDraftText] = useState(raw_data || '');
  const [isDirty, setIsDirty] = useState(false);

  const serverText = raw_data || '';

  useEffect(() => {
    setDraftText(serverText);
    setIsDirty(false);
  }, [open_file, serverText]);

  const syncBufferIfDirty = () => {
    if (isDirty) {
      act('PRG_updatecontent', { content: draftText });
      setIsDirty(false);
    }
  };

  const handleViewModeChange = (mode: ViewMode) => {
    if (mode !== 'edit') {
      syncBufferIfDirty();
    }
    setViewMode(mode);
  };

  const handleInsertSnippet = (tag: string) => {
    const next = draftText + tag;
    if (next.length <= max_length) {
      setDraftText(next);
      setIsDirty(true);
    }
  };

  const query = searchQuery.trim().toLowerCase();
  const filteredLocalFiles = query
    ? files.filter((f) => f.name?.toLowerCase().includes(query))
    : files;
  const filteredUsbFiles = query
    ? usbfiles.filter((f) => f.name?.toLowerCase().includes(query))
    : usbfiles;

  const showUnsaved = isDirty || Boolean(is_edited);

  return (
    <NtosWindow width={680} height={700}>
      <NtosWindow.Content>
        <Stack vertical fill>
          {error ? (
            <Stack.Item>
              <NoticeBox danger>
                <Stack vertical g={1}>
                  <Stack.Item>
                    <Box bold fontSize={1.1}>
                      An error has occurred
                    </Box>
                    <Box mt={0.5}>{error}</Box>
                    <Box color="label" mt={0.5} italic>
                      Please try again. If the problem persists, contact your
                      system administrator for assistance.
                    </Box>
                  </Stack.Item>
                  <Stack.Item>
                    <Button
                      icon="arrow-left"
                      onClick={() => act('PRG_backtomenu')}
                    >
                      Back to Editor
                    </Button>
                  </Stack.Item>
                </Stack>
              </NoticeBox>
            </Stack.Item>
          ) : browsing ? (
            <>
              <Stack.Item>
                <Section>
                  <Stack align="center" g={0.75}>
                    <Stack.Item>
                      <Button
                        icon="arrow-left"
                        onClick={() => act('PRG_closebrowser')}
                      >
                        Back to Editor
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="file"
                        onClick={() => act('PRG_newfile')}
                      >
                        New Document
                      </Button>
                    </Stack.Item>
                    <Stack.Item grow>
                      <Input
                        fluid
                        placeholder="Filter documents..."
                        value={searchQuery}
                        onInput={(_, val) => setSearchQuery(val)}
                      />
                    </Stack.Item>
                  </Stack>
                </Section>
              </Stack.Item>

              <Stack.Item grow>
                <Section
                  fill
                  scrollable
                  title={`Local Drive Documents (${filteredLocalFiles.length})`}
                >
                  {filteredLocalFiles.length === 0 ? (
                    <Box color="label">No text documents found on drive.</Box>
                  ) : (
                    <Table>
                      <Table.Row header>
                        <Table.Cell>Name</Table.Cell>
                        <Table.Cell textAlign="right">Size</Table.Cell>
                        <Table.Cell collapsing textAlign="right">
                          Action
                        </Table.Cell>
                      </Table.Row>
                      {filteredLocalFiles.map((file) => (
                        <Table.Row key={`local-${file.name}`}>
                          <Table.Cell>
                            <Icon name="file-alt" mr={0.75} />
                            {file.name}.TXT
                            {Boolean(file.read_only) && (
                              <Box
                                inline
                                ml={0.75}
                                color="label"
                                fontSize="0.85em"
                              >
                                [RO]
                              </Box>
                            )}
                          </Table.Cell>
                          <Table.Cell textAlign="right">
                            {file.size} GQ
                          </Table.Cell>
                          <Table.Cell collapsing textAlign="right">
                            <Button
                              icon="folder-open"
                              onClick={() =>
                                act('PRG_openfile', { name: file.name })
                              }
                            >
                              Open
                            </Button>
                          </Table.Cell>
                        </Table.Row>
                      ))}
                    </Table>
                  )}
                </Section>
              </Stack.Item>

              {Boolean(usbconnected) && (
                <Stack.Item grow>
                  <Section
                    fill
                    scrollable
                    title={`Portable Drive Documents (${filteredUsbFiles.length})`}
                  >
                    {filteredUsbFiles.length === 0 ? (
                      <Box color="label">
                        No text documents found on portable drive.
                      </Box>
                    ) : (
                      <Table>
                        <Table.Row header>
                          <Table.Cell>Name</Table.Cell>
                          <Table.Cell textAlign="right">Size</Table.Cell>
                          <Table.Cell collapsing textAlign="right">
                            Action
                          </Table.Cell>
                        </Table.Row>
                        {filteredUsbFiles.map((file) => (
                          <Table.Row key={`usb-${file.name}`}>
                            <Table.Cell>
                              <Icon name="usb" mr={0.75} />
                              {file.name}.TXT
                            </Table.Cell>
                            <Table.Cell textAlign="right">
                              {file.size} GQ
                            </Table.Cell>
                            <Table.Cell collapsing textAlign="right">
                              <Button
                                icon="folder-open"
                                onClick={() =>
                                  act('PRG_openfile', {
                                    name: file.name,
                                    usb: 1,
                                  })
                                }
                              >
                                Open
                              </Button>
                            </Table.Cell>
                          </Table.Row>
                        ))}
                      </Table>
                    )}
                  </Section>
                </Stack.Item>
              )}
            </>
          ) : (
            <>
              <Stack.Item>
                <Section
                  title={
                    <Stack align="center" g={0.75}>
                      <Stack.Item>
                        <Icon name="file-word" />
                      </Stack.Item>
                      <Stack.Item>
                        <Box bold>Document: {filename || 'UNNAMED'}</Box>
                      </Stack.Item>
                      {showUnsaved && (
                        <Stack.Item>
                          <Box color="average" fontSize="0.85em">
                            (Unsaved)
                          </Box>
                        </Stack.Item>
                      )}
                    </Stack>
                  }
                >
                  <Stack vertical g={0.75}>
                    <Stack.Item>
                      <Stack wrap g={0.5} align="center">
                        <Stack.Item>
                          <Button
                            icon="file"
                            onClick={() => act('PRG_newfile')}
                          >
                            New
                          </Button>
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            icon="folder-open"
                            onClick={() => act('PRG_loadmenu')}
                          >
                            Load
                          </Button>
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            icon="save"
                            color={showUnsaved ? 'good' : undefined}
                            onClick={() => {
                              setIsDirty(false);
                              act('PRG_savefile', { content: draftText });
                            }}
                          >
                            Save
                          </Button>
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            icon="file-export"
                            onClick={() => {
                              setIsDirty(false);
                              act('PRG_saveasfile', { content: draftText });
                            }}
                          >
                            Save As
                          </Button>
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            icon="print"
                            disabled={!has_printer || !draftText}
                            tooltip={
                              has_printer
                                ? 'Print document'
                                : 'No printer installed'
                            }
                            onClick={() => {
                              setIsDirty(false);
                              act('PRG_printfile', { content: draftText });
                            }}
                          >
                            Print
                          </Button>
                        </Stack.Item>
                      </Stack>
                    </Stack.Item>

                    <Stack.Item>
                      <Stack wrap g={0.5} align="center">
                        <Stack.Item>
                          <Button
                            icon="edit"
                            selected={viewMode === 'edit'}
                            onClick={() => handleViewModeChange('edit')}
                          >
                            Edit
                          </Button>
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            icon="columns"
                            selected={viewMode === 'split'}
                            onClick={() => handleViewModeChange('split')}
                          >
                            Split
                          </Button>
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            icon="eye"
                            selected={viewMode === 'preview'}
                            onClick={() => handleViewModeChange('preview')}
                          >
                            Preview
                          </Button>
                        </Stack.Item>
                        <Stack.Item grow />
                        <Stack.Item>
                          <Button
                            icon="external-link-alt"
                            tooltip="Open in external text input dialog"
                            onClick={() => act('PRG_editfile')}
                          >
                            Popout Edit
                          </Button>
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            icon="window-restore"
                            disabled={!draftText}
                            tooltip="Open rendered preview in separate window"
                            onClick={() => {
                              setIsDirty(false);
                              act('PRG_txtrpeview', { content: draftText });
                            }}
                          >
                            Popout Preview
                          </Button>
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            icon="question-circle"
                            tooltip="Open paper formatting reference"
                            onClick={() => act('PRG_taghelp')}
                          >
                            Formatting Help
                          </Button>
                        </Stack.Item>
                      </Stack>
                    </Stack.Item>

                    {viewMode !== 'preview' && (
                      <Stack.Item>
                        <Divider />
                        <Stack wrap g={0.35} align="center">
                          <Stack.Item>
                            <Box color="label" fontSize="0.85em" mr={0.5}>
                              Tags:
                            </Box>
                          </Stack.Item>
                          {FORMAT_SNIPPETS.map((snippet) => (
                            <Stack.Item key={snippet.label}>
                              <Button
                                compact
                                tooltip={snippet.tooltip}
                                onClick={() => handleInsertSnippet(snippet.tag)}
                              >
                                {snippet.label}
                              </Button>
                            </Stack.Item>
                          ))}
                          <Stack.Item grow />
                          <Stack.Item>
                            <Box color="label" fontSize="0.85em">
                              {draftText.length} / {max_length}
                            </Box>
                          </Stack.Item>
                        </Stack>
                      </Stack.Item>
                    )}
                  </Stack>
                </Section>
              </Stack.Item>

              <Stack.Item grow>
                <Stack fill g={0.75}>
                  {viewMode !== 'preview' && (
                    <Stack.Item grow basis={0}>
                      <Section fill title="Editor">
                        <TextArea
                          fluid
                          height="100%"
                          maxLength={max_length}
                          scrollbar
                          placeholder="Start typing your document... Paper formatting tags like [b], [h1], [center] are supported."
                          value={draftText}
                          onInput={(_, value) => {
                            setDraftText(value);
                            setIsDirty(true);
                          }}
                          onChange={(_, value) => {
                            setDraftText(value);
                            setIsDirty(false);
                            act('PRG_updatecontent', { content: value });
                          }}
                        />
                      </Section>
                    </Stack.Item>
                  )}

                  {viewMode !== 'edit' && (
                    <Stack.Item grow basis={0}>
                      <Section fill scrollable title="Preview">
                        {filedata ? (
                          <Box
                            className="PencodeContent"
                            dangerouslySetInnerHTML={{
                              __html: sanitizePencodeHtml(
                                filedata,
                                FILE_ALLOWED_TAGS,
                                [],
                              ),
                            }}
                          />
                        ) : (
                          <Box color="label" italic>
                            Document is empty.
                          </Box>
                        )}
                      </Section>
                    </Stack.Item>
                  )}
                </Stack>
              </Stack.Item>
            </>
          )}
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
