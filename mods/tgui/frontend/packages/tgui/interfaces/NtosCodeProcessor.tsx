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
import { type NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { sanitizeText } from '../sanitize';

type CodeFileEntry = {
  name: string;
  size: number;
  type: string;
  read_only?: BooleanLike;
};

export type NtosCodeProcessorData = NTOSData & {
  error?: string | null;
  has_hdd?: BooleanLike;
  has_printer?: BooleanLike;
  browsing?: BooleanLike;
  open_file?: string | null;
  is_edited?: BooleanLike;
  filename?: string | null;
  filetype?: string | null;
  code_lang?: string | null;
  code_lang_desc?: string | null;
  allowed_filetypes?: string[];
  max_length?: number;
  raw_data?: string | null;
  filedata?: string | null;
  files?: CodeFileEntry[];
  usbconnected?: BooleanLike;
  usbfiles?: CodeFileEntry[];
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

const FORMAT_SNIPPETS: ReadonlyArray<{
  label: string;
  tag: string;
  tooltip: string;
}> = [
  { label: 'B', tag: '[b][/b]', tooltip: 'Bold ([b]...[/b])' },
  { label: 'I', tag: '[i][/i]', tooltip: 'Italic ([i]...[/i])' },
  { label: 'U', tag: '[u][/u]', tooltip: 'Underline ([u]...[/u])' },
  { label: 'H1', tag: '[h1][/h1]', tooltip: 'Heading 1' },
  { label: 'H2', tag: '[h2][/h2]', tooltip: 'Heading 2' },
  { label: 'Center', tag: '[center][/center]', tooltip: 'Centered text' },
  { label: 'List', tag: '[list]\n[*]\n[/list]', tooltip: 'Bulleted list' },
  { label: 'HR', tag: '[hr]', tooltip: 'Horizontal rule' },
  { label: 'Field', tag: '[field]', tooltip: 'Editable form field' },
  { label: 'Date', tag: '[date]', tooltip: 'Current station date' },
  { label: 'Time', tag: '[time]', tooltip: 'Current station time' },
];

const TYPE_ICONS: Record<string, string> = {
  BAT: 'file-code',
  CFG: 'sliders-h',
  DAT: 'database',
  TXT: 'file-alt',
};

const ErrorView = (props: { error: string }) => {
  const { act } = useBackend<NtosCodeProcessorData>();
  return (
    <Stack.Item>
      <NoticeBox danger>
        <Stack vertical g={1}>
          <Stack.Item>
            <Box bold fontSize={1.1}>
              An error has occurred
            </Box>
            <Box mt={0.5}>{props.error}</Box>
            <Box color="label" mt={0.5} italic>
              Please try again. If the problem persists, contact your system
              administrator for assistance.
            </Box>
          </Stack.Item>
          <Stack.Item>
            <Button icon="arrow-left" onClick={() => act('PRG_backtomenu')}>
              Back to Editor
            </Button>
          </Stack.Item>
        </Stack>
      </NoticeBox>
    </Stack.Item>
  );
};

const FileTable = (props: {
  files: CodeFileEntry[];
  isUsb?: boolean;
  emptyText: string;
}) => {
  const { act } = useBackend<NtosCodeProcessorData>();
  const { files, isUsb, emptyText } = props;

  if (files.length === 0) {
    return <Box color="label">{emptyText}</Box>;
  }

  return (
    <Table>
      <Table.Row header>
        <Table.Cell>Name</Table.Cell>
        <Table.Cell textAlign="center">Type</Table.Cell>
        <Table.Cell textAlign="right">Size</Table.Cell>
        <Table.Cell collapsing textAlign="right">
          Action
        </Table.Cell>
      </Table.Row>
      {files.map((file) => (
        <Table.Row key={`${isUsb ? 'usb' : 'local'}-${file.name}-${file.type}`}>
          <Table.Cell>
            <Icon
              name={isUsb ? 'usb' : TYPE_ICONS[file.type] || 'file-alt'}
              mr={0.75}
            />
            {file.name}.{file.type}
            {Boolean(file.read_only) && (
              <Box inline ml={0.75} color="label" fontSize="0.85em">
                [RO]
              </Box>
            )}
          </Table.Cell>
          <Table.Cell textAlign="center" color="label">
            {file.type}
          </Table.Cell>
          <Table.Cell textAlign="right">{file.size} GQ</Table.Cell>
          <Table.Cell collapsing textAlign="right">
            <Button
              icon="folder-open"
              onClick={() =>
                act('PRG_openfile', {
                  name: file.name,
                  usb: isUsb ? 1 : undefined,
                })
              }
            >
              Open
            </Button>
          </Table.Cell>
        </Table.Row>
      ))}
    </Table>
  );
};

const FileBrowser = (props: {
  files: CodeFileEntry[];
  usbfiles: CodeFileEntry[];
  usbconnected: BooleanLike;
}) => {
  const { act } = useBackend<NtosCodeProcessorData>();
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');

  const filterList = (list: CodeFileEntry[]) => {
    const query = searchQuery.trim().toLowerCase();
    return list.filter((file) => {
      if (typeFilter !== 'ALL' && file.type !== typeFilter) {
        return false;
      }
      if (query && !file.name.toLowerCase().includes(query)) {
        return false;
      }
      return true;
    });
  };

  const localFiles = filterList(props.files);
  const portableFiles = filterList(props.usbfiles);

  return (
    <>
      <Stack.Item>
        <Section>
          <Stack vertical g={0.5}>
            <Stack.Item>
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
                  <Button icon="file" onClick={() => act('PRG_newfile')}>
                    New File
                  </Button>
                </Stack.Item>
                <Stack.Item grow>
                  <Input
                    fluid
                    placeholder="Filter files..."
                    value={searchQuery}
                    onInput={(_, val) => setSearchQuery(val)}
                  />
                </Stack.Item>
              </Stack>
            </Stack.Item>
            <Stack.Item>
              <Stack g={0.5} align="center">
                <Stack.Item>
                  <Box color="label" fontSize="0.85em">
                    Filter type:
                  </Box>
                </Stack.Item>
                {['ALL', 'TXT', 'BAT', 'CFG', 'DAT'].map((type) => (
                  <Stack.Item key={type}>
                    <Button
                      compact
                      selected={typeFilter === type}
                      onClick={() => setTypeFilter(type)}
                    >
                      {type}
                    </Button>
                  </Stack.Item>
                ))}
              </Stack>
            </Stack.Item>
          </Stack>
        </Section>
      </Stack.Item>

      <Stack.Item grow>
        <Section fill scrollable title={`Local Drive (${localFiles.length})`}>
          <FileTable
            files={localFiles}
            emptyText="No compatible documents or code files found on local drive."
          />
        </Section>
      </Stack.Item>

      {Boolean(props.usbconnected) && (
        <Stack.Item grow>
          <Section
            fill
            scrollable
            title={`Portable Drive (${portableFiles.length})`}
          >
            <FileTable
              files={portableFiles}
              isUsb
              emptyText="No compatible files found on portable drive."
            />
          </Section>
        </Stack.Item>
      )}
    </>
  );
};

export const NtosCodeProcessor = () => {
  const { act, data } = useBackend<NtosCodeProcessorData>();
  const {
    error,
    has_printer,
    browsing,
    open_file,
    is_edited,
    filename,
    filetype = 'TXT',
    code_lang,
    code_lang_desc,
    max_length = 4096,
    raw_data = '',
    filedata = '',
    files = [],
    usbconnected,
    usbfiles = [],
  } = data;

  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [draftText, setDraftText] = useState(raw_data ?? '');
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    setDraftText(raw_data ?? '');
    setIsDirty(false);
  }, [raw_data, open_file, filetype]);

  const syncBufferIfDirty = () => {
    if (isDirty) {
      setIsDirty(false);
      act('PRG_updatecontent', { content: draftText });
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

  const showUnsaved = isDirty || Boolean(is_edited);
  const activeType = filetype || 'TXT';

  return (
    <NtosWindow width={720} height={720}>
      <NtosWindow.Content>
        <Stack vertical fill>
          {error ? (
            <ErrorView error={error} />
          ) : browsing ? (
            <FileBrowser
              files={files}
              usbfiles={usbfiles}
              usbconnected={usbconnected}
            />
          ) : (
            <>
              <Stack.Item>
                <Section
                  title={
                    <Stack align="center" g={0.75}>
                      <Stack.Item>
                        <Icon name={TYPE_ICONS[activeType] || 'file-code'} />
                      </Stack.Item>
                      <Stack.Item>
                        <Box bold>
                          File: {filename || 'UNNAMED'} [{activeType}]
                        </Box>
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
                    {activeType === 'BAT' && Boolean(code_lang) && (
                      <Stack.Item>
                        <NoticeBox info>
                          <Box bold>Language: {code_lang}</Box>
                          {Boolean(code_lang_desc) && (
                            <Box mt={0.25}>{code_lang_desc}</Box>
                          )}
                        </NoticeBox>
                      </Stack.Item>
                    )}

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
                                ? 'Print file'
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
                            tooltip="Show paper formatting tags in chat"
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
                                onClick={() =>
                                  handleInsertSnippet(snippet.tag)
                                }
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
                          placeholder="Start typing code or formatted text..."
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
                            dangerouslySetInnerHTML={{
                              __html: sanitizeText(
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
