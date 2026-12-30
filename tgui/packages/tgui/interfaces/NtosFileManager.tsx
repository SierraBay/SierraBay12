import { useState } from 'react';
import {
  Box,
  Button,
  Divider,
  Icon,
  Input,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { resolveAsset } from '../assets';
import { useBackend } from '../backend';
import { NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { sanitizePencodeHtml } from '../sanitize';

type FileEntry = {
  name: string;
  type: string;
  size: number;
  undeletable: BooleanLike;
  read_only: BooleanLike;
  is_data: BooleanLike;
  is_photo: BooleanLike;
  is_program: BooleanLike;
  viewable: BooleanLike;
};

export type NtosFileManagerData = NTOSData & {
  error?: string | null;
  hdd_name?: string | null;
  hdd_used?: number;
  hdd_max?: number;
  hdd_readonly?: BooleanLike;
  has_printer?: BooleanLike;
  files?: FileEntry[];
  usbconnected?: BooleanLike;
  usb_name?: string | null;
  usb_used?: number;
  usb_max?: number;
  usb_readonly?: BooleanLike;
  usbfiles?: FileEntry[];
  filename?: string | null;
  open_name?: string | null;
  open_readonly?: BooleanLike;
  filedata?: string | null;
  photodata?: string | null;
  photo_asset?: string | null;
};

type DriveKey = 'local' | 'usb';
type CategoryKey = 'all' | 'docs' | 'programs' | 'media';
type ViewMode = 'details' | 'icons';
type SortKey = 'name' | 'type' | 'size';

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

function getFileIcon(file: FileEntry): string {
  const ext = (file.type || '').toUpperCase();
  if (file.is_photo || ext === 'IMG' || ext === 'PNG') {
    return 'file-image';
  }
  if (file.is_program || ext === 'PRG') {
    return 'terminal';
  }
  if (ext === 'BSC') {
    return 'file-medical-alt';
  }
  if (ext === 'LOG') {
    return 'clipboard-list';
  }
  if (file.is_data || ext === 'TXT' || ext === 'DAT') {
    return 'file-alt';
  }
  return 'file';
}

function matchesCategory(file: FileEntry, category: CategoryKey): boolean {
  if (category === 'all') {
    return true;
  }
  if (category === 'programs') {
    return Boolean(file.is_program) || file.type?.toUpperCase() === 'PRG';
  }
  if (category === 'media') {
    return Boolean(file.is_photo);
  }
  return Boolean(file.is_data) && !file.is_program;
}

export const NtosFileManager = () => {
  const { act, data } = useBackend<NtosFileManagerData>();
  const {
    error,
    hdd_name,
    hdd_used = 0,
    hdd_max = 0,
    has_printer,
    files = [],
    usbconnected,
    usb_name,
    usb_used = 0,
    usb_max = 0,
    usbfiles = [],
    filename,
    open_readonly,
    filedata,
    photodata,
    photo_asset,
  } = data;

  const [activeDrive, setActiveDrive] = useState<DriveKey>('local');
  const [category, setCategory] = useState<CategoryKey>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('details');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [selectedName, setSelectedName] = useState<string | null>(null);

  const effectiveDrive: DriveKey =
    activeDrive === 'usb' && usbconnected ? 'usb' : 'local';
  const rawFiles = effectiveDrive === 'usb' ? usbfiles : files;

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredFiles = rawFiles
    .filter((file) => matchesCategory(file, category))
    .filter((file) => {
      if (!normalizedQuery) {
        return true;
      }
      const fullName = `${file.name}.${file.type}`.toLowerCase();
      return fullName.includes(normalizedQuery);
    })
    .slice()
    .sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'size') {
        cmp = a.size - b.size;
      } else if (sortBy === 'type') {
        cmp = (a.type || '').localeCompare(b.type || '');
      } else {
        cmp = (a.name || '').localeCompare(b.name || '');
      }
      return sortAsc ? cmp : -cmp;
    });

  const selectedFile =
    filteredFiles.find((file) => file.name === selectedName) || null;

  const toggleSort = (key: SortKey) => {
    if (sortBy === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortBy(key);
      setSortAsc(true);
    }
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortBy !== key) {
      return null;
    }
    return <Icon name={sortAsc ? 'sort-up' : 'sort-down'} ml={0.5} />;
  };

  const activeMax = effectiveDrive === 'usb' ? usb_max : hdd_max;
  const activeUsed = effectiveDrive === 'usb' ? usb_used : hdd_used;
  const activeFree = Math.max(0, activeMax - activeUsed);

  return (
    <NtosWindow width={780} height={560}>
      <NtosWindow.Content>
        <Stack vertical fill>
          {/* Explorer Address & Action Toolbar */}
          <Stack.Item>
            <Section fitted px={1} py={0.75}>
              <Stack align="center">
                <Stack.Item grow>
                  <Stack align="center" g={0.75}>
                    <Stack.Item>
                      <Icon
                        name={effectiveDrive === 'usb' ? 'usb' : 'hdd'}
                        color="label"
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <Box bold>
                        NTOS &gt;{' '}
                        {effectiveDrive === 'usb'
                          ? `D: ${usb_name || 'Portable Drive'}`
                          : `C: ${hdd_name || 'Local Drive'}`}
                        {filename ? ` > ${filename}` : ''}
                      </Box>
                    </Stack.Item>
                  </Stack>
                </Stack.Item>

                {filename ? (
                  <Stack.Item>
                    <Stack g={0.5}>
                      <Stack.Item>
                        <Button
                          icon="arrow-left"
                          onClick={() => act('PRG_closefile')}
                        >
                          Back
                        </Button>
                      </Stack.Item>
                      <Stack.Item>
                        <Button
                          icon="edit"
                          disabled={Boolean(open_readonly)}
                          onClick={() => act('PRG_edit')}
                        >
                          Edit
                        </Button>
                      </Stack.Item>
                      <Stack.Item>
                        <Button
                          icon="print"
                          disabled={!has_printer}
                          tooltip={
                            has_printer ? 'Print file' : 'No printer installed'
                          }
                          onClick={() => act('PRG_printfile')}
                        >
                          Print
                        </Button>
                      </Stack.Item>
                    </Stack>
                  </Stack.Item>
                ) : (
                  <Stack.Item>
                    <Stack align="center" g={0.5}>
                      <Stack.Item>
                        <Button
                          icon="plus"
                          disabled={effectiveDrive !== 'local'}
                          tooltip="Create a new text file on C:"
                          onClick={() => act('PRG_newtextfile')}
                        >
                          New File
                        </Button>
                      </Stack.Item>
                      <Stack.Item>
                        <Button
                          icon="list"
                          selected={viewMode === 'details'}
                          tooltip="Details view"
                          onClick={() => setViewMode('details')}
                        />
                      </Stack.Item>
                      <Stack.Item>
                        <Button
                          icon="th-large"
                          selected={viewMode === 'icons'}
                          tooltip="Icons view"
                          onClick={() => setViewMode('icons')}
                        />
                      </Stack.Item>
                      <Stack.Item>
                        <Input
                          width="170px"
                          placeholder="Search files..."
                          value={searchQuery}
                          onChange={(_e, value) => setSearchQuery(value)}
                        />
                      </Stack.Item>
                    </Stack>
                  </Stack.Item>
                )}
              </Stack>
            </Section>
          </Stack.Item>

          {/* Error Banner */}
          {Boolean(error) && (
            <Stack.Item>
              <NoticeBox danger>
                <Stack align="center">
                  <Stack.Item grow>{error}</Stack.Item>
                  <Stack.Item>
                    <Button
                      icon="times"
                      onClick={() =>
                        act(filename ? 'PRG_closefile' : 'PRG_clearerror')
                      }
                    >
                      Dismiss
                    </Button>
                  </Stack.Item>
                </Stack>
              </NoticeBox>
            </Stack.Item>
          )}

          {/* Main Content: File Viewer OR Two-Pane Explorer */}
          {filename ? (
            <Stack.Item grow>
              <Section fill scrollable title={`Viewing ${filename}`}>
                {Boolean(photo_asset) && (
                  <Box textAlign="center" mb={1}>
                    <img
                      src={resolveAsset(photo_asset as string)}
                      alt={filename}
                      style={{ maxWidth: '90%' }}
                    />
                  </Box>
                )}
                {!photo_asset && Boolean(photodata) && (
                  <Box
                    className="PencodeContent"
                    dangerouslySetInnerHTML={{
                      __html: sanitizePencodeHtml(
                        photodata as string,
                        ['img', 'br'],
                        [],
                      ),
                    }}
                  />
                )}
                {Boolean(filedata) && (
                  <Box
                    className="PencodeContent"
                    dangerouslySetInnerHTML={{
                      __html: sanitizePencodeHtml(
                        filedata as string,
                        FILE_ALLOWED_TAGS,
                        [],
                      ),
                    }}
                  />
                )}
                {!photo_asset && !photodata && !filedata && (
                  <Box color="label">File has no displayable content.</Box>
                )}
              </Section>
            </Stack.Item>
          ) : (
            <Stack.Item grow>
              <Stack fill>
                {/* Left Navigation Pane */}
                <Stack.Item width="205px">
                  <Section fill scrollable title="Computer">
                    <Stack vertical g={0.75}>
                      <Stack.Item>
                        <Box color="label" fontSize="0.85em" bold mb={0.5}>
                          DRIVES
                        </Box>
                        <Stack vertical g={0.5}>
                          <Stack.Item>
                            <Button
                              fluid
                              icon="hdd"
                              selected={effectiveDrive === 'local'}
                              onClick={() => {
                                setActiveDrive('local');
                                setSelectedName(null);
                              }}
                            >
                              C: Local Drive
                            </Button>
                            <Box mt={0.25} px={0.25}>
                              <ProgressBar
                                value={hdd_used}
                                maxValue={Math.max(1, hdd_max)}
                                color={
                                  hdd_max > 0 && hdd_used / hdd_max > 0.9
                                    ? 'bad'
                                    : 'good'
                                }
                              >
                                <Box fontSize="0.8em">
                                  {hdd_used} / {hdd_max} GQ
                                </Box>
                              </ProgressBar>
                            </Box>
                          </Stack.Item>

                          <Stack.Item>
                            <Button
                              fluid
                              icon="usb"
                              disabled={!usbconnected}
                              selected={effectiveDrive === 'usb'}
                              onClick={() => {
                                setActiveDrive('usb');
                                setSelectedName(null);
                              }}
                            >
                              {usbconnected
                                ? 'D: Portable Drive'
                                : 'D: Not Connected'}
                            </Button>
                            {Boolean(usbconnected) && (
                              <Box mt={0.25} px={0.25}>
                                <ProgressBar
                                  value={usb_used}
                                  maxValue={Math.max(1, usb_max)}
                                  color={
                                    usb_max > 0 && usb_used / usb_max > 0.9
                                      ? 'bad'
                                      : 'good'
                                  }
                                >
                                  <Box fontSize="0.8em">
                                    {usb_used} / {usb_max} GQ
                                  </Box>
                                </ProgressBar>
                              </Box>
                            )}
                          </Stack.Item>
                        </Stack>
                      </Stack.Item>

                      <Stack.Item>
                        <Divider />
                        <Box color="label" fontSize="0.85em" bold mb={0.5}>
                          LIBRARIES
                        </Box>
                        <Stack vertical g={0.25}>
                          <Stack.Item>
                            <Button
                              fluid
                              icon="folder-open"
                              selected={category === 'all'}
                              onClick={() => setCategory('all')}
                            >
                              All Files ({rawFiles.length})
                            </Button>
                          </Stack.Item>
                          <Stack.Item>
                            <Button
                              fluid
                              icon="file-alt"
                              selected={category === 'docs'}
                              onClick={() => setCategory('docs')}
                            >
                              Documents
                            </Button>
                          </Stack.Item>
                          <Stack.Item>
                            <Button
                              fluid
                              icon="terminal"
                              selected={category === 'programs'}
                              onClick={() => setCategory('programs')}
                            >
                              Programs
                            </Button>
                          </Stack.Item>
                          <Stack.Item>
                            <Button
                              fluid
                              icon="image"
                              selected={category === 'media'}
                              onClick={() => setCategory('media')}
                            >
                              Media
                            </Button>
                          </Stack.Item>
                        </Stack>
                      </Stack.Item>
                    </Stack>
                  </Section>
                </Stack.Item>

                {/* Right File List / Grid Pane */}
                <Stack.Item grow>
                  <Section
                    fill
                    scrollable
                    title={
                      effectiveDrive === 'usb'
                        ? 'Portable Device Files'
                        : 'Local Hard Drive Files'
                    }
                    buttons={
                      selectedFile && (
                        <Stack g={0.4}>
                          {effectiveDrive === 'local' && (
                            <>
                              <Stack.Item>
                                <Button
                                  icon="eye"
                                  disabled={!selectedFile.viewable}
                                  onClick={() =>
                                    act('PRG_openfile', {
                                      name: selectedFile.name,
                                    })
                                  }
                                >
                                  Open
                                </Button>
                              </Stack.Item>
                              <Stack.Item>
                                <Button
                                  icon="i-cursor"
                                  disabled={Boolean(selectedFile.undeletable)}
                                  onClick={() =>
                                    act('PRG_rename', {
                                      name: selectedFile.name,
                                    })
                                  }
                                >
                                  Rename
                                </Button>
                              </Stack.Item>
                              <Stack.Item>
                                <Button
                                  icon="clone"
                                  disabled={Boolean(selectedFile.undeletable)}
                                  onClick={() =>
                                    act('PRG_clone', {
                                      name: selectedFile.name,
                                    })
                                  }
                                >
                                  Clone
                                </Button>
                              </Stack.Item>
                            </>
                          )}
                          {Boolean(usbconnected) && (
                            <Stack.Item>
                              <Button
                                icon={
                                  effectiveDrive === 'local'
                                    ? 'file-export'
                                    : 'file-import'
                                }
                                disabled={Boolean(selectedFile.undeletable)}
                                onClick={() =>
                                  act(
                                    effectiveDrive === 'local'
                                      ? 'PRG_copytousb'
                                      : 'PRG_copyfromusb',
                                    { name: selectedFile.name },
                                  )
                                }
                              >
                                {effectiveDrive === 'local'
                                  ? 'Export'
                                  : 'Import'}
                              </Button>
                            </Stack.Item>
                          )}
                          <Stack.Item>
                            <Button
                              color="bad"
                              icon="trash"
                              disabled={Boolean(selectedFile.undeletable)}
                              onClick={() =>
                                act(
                                  effectiveDrive === 'local'
                                    ? 'PRG_deletefile'
                                    : 'PRG_usbdeletefile',
                                  { name: selectedFile.name },
                                )
                              }
                            >
                              Delete
                            </Button>
                          </Stack.Item>
                        </Stack>
                      )
                    }
                  >
                    {filteredFiles.length === 0 ? (
                      <Box color="label" p={1}>
                        No files match the current view.
                      </Box>
                    ) : viewMode === 'details' ? (
                      <Table>
                        <Table.Row header>
                          <Table.Cell>
                            <Button
                              color="transparent"
                              onClick={() => toggleSort('name')}
                            >
                              Name {renderSortIcon('name')}
                            </Button>
                          </Table.Cell>
                          <Table.Cell collapsing>
                            <Button
                              color="transparent"
                              onClick={() => toggleSort('type')}
                            >
                              Type {renderSortIcon('type')}
                            </Button>
                          </Table.Cell>
                          <Table.Cell collapsing>
                            <Button
                              color="transparent"
                              onClick={() => toggleSort('size')}
                            >
                              Size {renderSortIcon('size')}
                            </Button>
                          </Table.Cell>
                          <Table.Cell collapsing textAlign="right">
                            Actions
                          </Table.Cell>
                        </Table.Row>
                        {filteredFiles.map((file) => {
                          const isSelected = selectedName === file.name;
                          return (
                            <Table.Row
                              key={file.name}
                              className={
                                isSelected
                                  ? 'candystripe selected'
                                  : 'candystripe'
                              }
                              onClick={() => setSelectedName(file.name)}
                              onDoubleClick={() => {
                                if (
                                  effectiveDrive === 'local' &&
                                  file.viewable
                                ) {
                                  act('PRG_openfile', { name: file.name });
                                }
                              }}
                            >
                              <Table.Cell>
                                <Stack align="center" g={0.5}>
                                  <Stack.Item>
                                    <Icon
                                      name={getFileIcon(file)}
                                      color={isSelected ? 'good' : undefined}
                                    />
                                  </Stack.Item>
                                  <Stack.Item bold={isSelected}>
                                    {file.name}
                                  </Stack.Item>
                                  {Boolean(file.undeletable) && (
                                    <Stack.Item>
                                      <Icon
                                        name="lock"
                                        color="label"
                                        size={0.85}
                                      />
                                    </Stack.Item>
                                  )}
                                </Stack>
                              </Table.Cell>
                              <Table.Cell collapsing color="label">
                                .{file.type}
                              </Table.Cell>
                              <Table.Cell collapsing>{file.size} GQ</Table.Cell>
                              <Table.Cell collapsing textAlign="right">
                                {effectiveDrive === 'local' && (
                                  <>
                                    <Button
                                      icon="eye"
                                      tooltip="View"
                                      disabled={!file.viewable}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        act('PRG_openfile', {
                                          name: file.name,
                                        });
                                      }}
                                    />
                                    <Button
                                      icon="i-cursor"
                                      tooltip="Rename"
                                      disabled={Boolean(file.undeletable)}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        act('PRG_rename', { name: file.name });
                                      }}
                                    />
                                    <Button
                                      icon="clone"
                                      tooltip="Clone"
                                      disabled={Boolean(file.undeletable)}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        act('PRG_clone', { name: file.name });
                                      }}
                                    />
                                  </>
                                )}
                                {Boolean(usbconnected) && (
                                  <Button
                                    icon={
                                      effectiveDrive === 'local'
                                        ? 'file-export'
                                        : 'file-import'
                                    }
                                    tooltip={
                                      effectiveDrive === 'local'
                                        ? 'Export to Portable Drive'
                                        : 'Import to Local Drive'
                                    }
                                    disabled={Boolean(file.undeletable)}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      act(
                                        effectiveDrive === 'local'
                                          ? 'PRG_copytousb'
                                          : 'PRG_copyfromusb',
                                        { name: file.name },
                                      );
                                    }}
                                  />
                                )}
                                <Button
                                  icon="trash"
                                  color="bad"
                                  tooltip="Delete"
                                  disabled={Boolean(file.undeletable)}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    act(
                                      effectiveDrive === 'local'
                                        ? 'PRG_deletefile'
                                        : 'PRG_usbdeletefile',
                                      { name: file.name },
                                    );
                                  }}
                                />
                              </Table.Cell>
                            </Table.Row>
                          );
                        })}
                      </Table>
                    ) : (
                      <Stack wrap g={0.75}>
                        {filteredFiles.map((file) => {
                          const isSelected = selectedName === file.name;
                          return (
                            <Stack.Item key={file.name} width="122px">
                              <Button
                                fluid
                                selected={isSelected}
                                onClick={() => setSelectedName(file.name)}
                                onDoubleClick={() => {
                                  if (
                                    effectiveDrive === 'local' &&
                                    file.viewable
                                  ) {
                                    act('PRG_openfile', { name: file.name });
                                  }
                                }}
                              >
                                <Box textAlign="center" p={0.5}>
                                  <Icon
                                    name={getFileIcon(file)}
                                    size={2}
                                    mb={0.5}
                                  />
                                  <Box
                                    style={{
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      whiteSpace: 'nowrap',
                                    }}
                                  >
                                    {file.name}.{file.type}
                                  </Box>
                                  <Box color="label" fontSize="0.8em">
                                    {file.size} GQ
                                  </Box>
                                </Box>
                              </Button>
                            </Stack.Item>
                          );
                        })}
                      </Stack>
                    )}
                  </Section>
                </Stack.Item>
              </Stack>
            </Stack.Item>
          )}

          {/* Explorer Status Bar */}
          <Stack.Item>
            <Section fitted px={1} py={0.5}>
              <Stack align="center">
                <Stack.Item grow color="label" fontSize="0.85em">
                  {filename
                    ? `Viewing ${filename}${open_readonly ? ' (Read-only)' : ''}`
                    : `${filteredFiles.length} item(s) | ${
                        selectedFile
                          ? `Selected: ${selectedFile.name}.${selectedFile.type} (${selectedFile.size} GQ)`
                          : 'No file selected'
                      }`}
                </Stack.Item>
                <Stack.Item color="label" fontSize="0.85em">
                  Free: {activeFree} GQ
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
