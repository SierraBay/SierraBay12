import { useState } from 'react';
import {
  Box,
  Button,
  Icon,
  Input,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
  Tabs,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';
import { createSearch } from 'tgui-core/string';

import { useBackend } from '../backend';
import { NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { mapNtosProgramIcon } from './common/ntos';

export type DownloadableProgram = {
  filename: string;
  filedesc: string;
  fileinfo: string | null;
  size: number;
  icon: string | null;
  installed?: BooleanLike;
};

export type ProgramCategory = {
  category: string;
  programs: DownloadableProgram[];
};

export type NtosNetDownloaderData = NTOSData & {
  error?: string | null;
  downloadname?: string | null;
  downloaddesc?: string | null;
  downloadsize?: number;
  downloadspeed?: number;
  downloadcompletion?: number;
  disk_size?: number;
  disk_used?: number;
  hackedavailable?: BooleanLike;
  hacked_programs?: DownloadableProgram[];
  downloadable_programs?: ProgramCategory[];
  downloads_queue?: string[];
};

const rowDivider =
  '1px solid color-mix(in srgb, currentColor 10%, transparent)';
const sizeTextStyle = {
  fontVariantNumeric: 'tabular-nums',
  whiteSpace: 'nowrap',
} as const;

type ProgramRowProps = {
  program: DownloadableProgram;
  index: number;
  downloadName: string | null | undefined;
  queue: string[];
  hasError: boolean;
  onDownload: (filename: string) => void;
};

const SoftwareEntryRow = (props: ProgramRowProps) => {
  const { program, index, downloadName, queue, hasError, onDownload } = props;
  const isInstalled = Boolean(program.installed);
  const isDownloading = Boolean(
    downloadName && downloadName === program.filename,
  );
  const isQueued = queue.includes(program.filename);
  const isDisabled = isInstalled || isDownloading || isQueued || hasError;

  let buttonLabel = downloadName ? 'Queue' : 'Download';
  if (isInstalled) {
    buttonLabel = 'Installed';
  } else if (isDownloading) {
    buttonLabel = 'Downloading';
  } else if (isQueued) {
    buttonLabel = 'Queued';
  }

  return (
    <Stack
      align="center"
      g={1}
      py={0.5}
      style={{ borderTop: index ? rowDivider : undefined }}
    >
      <Stack.Item>
        <Icon
          name={mapNtosProgramIcon(program.icon)}
          size={1.25}
          color="label"
        />
      </Stack.Item>
      <Stack.Item grow minWidth={0}>
        <Box bold>{program.filedesc || program.filename}</Box>
        {Boolean(program.fileinfo && program.fileinfo !== 'N/A') && (
          <Box color="label" fontSize={0.9}>
            {program.fileinfo}
          </Box>
        )}
      </Stack.Item>
      <Stack.Item color="label" style={sizeTextStyle}>
        {program.size} GQ
      </Stack.Item>
      <Stack.Item>
        <Button
          disabled={isDisabled}
          selected={isDownloading}
          tooltip={
            isInstalled
              ? `${program.filedesc || program.filename} is already installed`
              : `${program.filename}.PRG (${program.size} GQ)`
          }
          onClick={() => onDownload(program.filename)}
        >
          {buttonLabel}
        </Button>
      </Stack.Item>
    </Stack>
  );
};

export const NtosNetDownloader = () => {
  const { act, data } = useBackend<NtosNetDownloaderData>();
  const {
    error,
    downloadname,
    downloaddesc,
    downloadsize = 0,
    downloadspeed = 0,
    downloadcompletion = 0,
    disk_size = 0,
    disk_used = 0,
    hackedavailable,
    hacked_programs = [],
    downloadable_programs = [],
    downloads_queue = [],
  } = data;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  const programLookup = new Map<string, DownloadableProgram>();
  for (const cat of downloadable_programs) {
    for (const prog of cat.programs) {
      programLookup.set(prog.filename, prog);
    }
  }
  for (const prog of hacked_programs) {
    programLookup.set(prog.filename, prog);
  }

  const matchesSearch = createSearch(
    searchQuery,
    (prog: DownloadableProgram) =>
      `${prog.filedesc || ''} ${prog.filename || ''} ${prog.fileinfo || ''}`,
  );
  const filterPrograms = (programs: DownloadableProgram[]) =>
    searchQuery.trim() ? programs.filter(matchesSearch) : programs;

  const visibleCategories = downloadable_programs
    .filter(
      (cat) => selectedCategory === 'ALL' || cat.category === selectedCategory,
    )
    .map((cat) => ({
      category: cat.category,
      programs: filterPrograms(cat.programs),
    }))
    .filter((cat) => cat.programs.length > 0);

  const visibleHackedPrograms = hackedavailable
    ? filterPrograms(hacked_programs)
    : [];

  const handleDownload = (filename: string) =>
    act('PRG_downloadfile', { filename });

  return (
    <NtosWindow width={575} height={700} title="NTNet Download Program">
      <NtosWindow.Content>
        <Stack fill vertical g={1}>
          <Stack.Item>
            <Section>
              <Stack align="center" justify="space-between" g={1.5}>
                <Stack.Item grow>
                  <Box bold>NTNet Software Repository</Box>
                  <Box italic color="label" fontSize={0.9}>
                    Select which software you wish to download.
                  </Box>
                </Stack.Item>
                <Stack.Item width="190px">
                  <Stack justify="space-between" mb={0.5} fontSize={0.9}>
                    <Stack.Item color="label">Hard Drive</Stack.Item>
                    <Stack.Item style={sizeTextStyle}>
                      {disk_used} / {disk_size} GQ
                    </Stack.Item>
                  </Stack>
                  {disk_size > 0 ? (
                    <ProgressBar
                      value={disk_used}
                      minValue={0}
                      maxValue={disk_size}
                      color="good"
                    />
                  ) : (
                    <Box color="bad" fontSize={0.85}>
                      No storage available
                    </Box>
                  )}
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          {Boolean(error) && (
            <Stack.Item>
              <NoticeBox danger>
                <Stack align="center" g={1}>
                  <Stack.Item grow>{error}</Stack.Item>
                  <Stack.Item>
                    <Button onClick={() => act('PRG_reseterror')}>RESET</Button>
                  </Stack.Item>
                </Stack>
              </NoticeBox>
            </Stack.Item>
          )}

          <Stack.Item>
            <Section
              title={
                downloadname ? 'Download Running' : 'No Downloads In Progress'
              }
              buttons={
                downloadname ? (
                  <Button
                    icon="ban"
                    color="bad"
                    onClick={() => act('PRG_abortdownload')}
                  >
                    Abort
                  </Button>
                ) : null
              }
            >
              {downloadname ? (
                <Stack vertical g={0.5}>
                  <Stack.Item>
                    <Stack justify="space-between" g={1}>
                      <Stack.Item grow minWidth={0}>
                        <Box bold>{downloaddesc || downloadname}</Box>
                        <Box color="label" fontSize={0.9}>
                          {downloadname}.PRG
                        </Box>
                      </Stack.Item>
                      <Stack.Item color="label" style={sizeTextStyle}>
                        {downloadspeed} GQ/s
                      </Stack.Item>
                    </Stack>
                  </Stack.Item>
                  <Stack.Item>
                    <ProgressBar
                      value={downloadcompletion}
                      minValue={0}
                      maxValue={Math.max(1, downloadsize)}
                      color="good"
                    >
                      {downloadcompletion} GQ / {downloadsize} GQ
                    </ProgressBar>
                  </Stack.Item>
                </Stack>
              ) : (
                <Box italic color="label">
                  Standing by...
                </Box>
              )}
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title={`Downloads Queue (${downloads_queue.length})`}>
              {downloads_queue.length === 0 ? (
                <Box italic color="label">
                  The queue is currently empty.
                </Box>
              ) : (
                <Box maxHeight="90px" style={{ overflowY: 'auto' }}>
                  {downloads_queue.map((filename, index) => {
                    const info = programLookup.get(filename);
                    const label = info?.filedesc
                      ? `${info.filedesc} (${filename})`
                      : filename;
                    return (
                      <Stack
                        key={filename}
                        align="center"
                        g={1}
                        py={0.25}
                        style={{ borderTop: index ? rowDivider : undefined }}
                      >
                        <Stack.Item color="label" style={sizeTextStyle}>
                          {index + 1}.
                        </Stack.Item>
                        <Stack.Item grow minWidth={0}>
                          {label}
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            icon="times"
                            color="transparent"
                            tooltip={`Remove ${filename} from queue`}
                            onClick={() =>
                              act('PRG_removequeued', { filename })
                            }
                          />
                        </Stack.Item>
                      </Stack>
                    );
                  })}
                </Box>
              )}
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Stack align="center" g={0.75}>
              <Stack.Item grow>
                <Input
                  fluid
                  placeholder="Filter repository..."
                  value={searchQuery}
                  onInput={(_e, value) => setSearchQuery(value)}
                  onChange={(_e, value) => setSearchQuery(value)}
                />
              </Stack.Item>
              {Boolean(searchQuery) && (
                <Stack.Item>
                  <Button
                    icon="times"
                    tooltip="Clear filter"
                    onClick={() => setSearchQuery('')}
                  />
                </Stack.Item>
              )}
            </Stack>
          </Stack.Item>

          {downloadable_programs.length > 0 && (
            <Stack.Item>
              <Tabs style={{ flexWrap: 'wrap' }}>
                <Tabs.Tab
                  selected={selectedCategory === 'ALL'}
                  onClick={() => setSelectedCategory('ALL')}
                >
                  All
                </Tabs.Tab>
                {downloadable_programs.map((cat) => (
                  <Tabs.Tab
                    key={cat.category}
                    selected={selectedCategory === cat.category}
                    onClick={() => setSelectedCategory(cat.category)}
                  >
                    {cat.category}
                  </Tabs.Tab>
                ))}
                {Boolean(hackedavailable) && (
                  <Tabs.Tab
                    selected={selectedCategory === 'UNKNOWN'}
                    onClick={() => setSelectedCategory('UNKNOWN')}
                  >
                    *UNKNOWN*
                  </Tabs.Tab>
                )}
              </Tabs>
            </Stack.Item>
          )}

          <Stack.Item grow minHeight={0}>
            <Section fill scrollable>
              {visibleCategories.length === 0 &&
              visibleHackedPrograms.length === 0 ? (
                <NoticeBox info>
                  {searchQuery.trim()
                    ? `No software matches "${searchQuery}".`
                    : 'No compatible software available in NTNet repository.'}
                </NoticeBox>
              ) : (
                <Stack vertical g={1}>
                  {visibleCategories.map((cat) => (
                    <Stack.Item key={cat.category}>
                      <Section title={cat.category}>
                        {cat.programs.map((program, index) => (
                          <SoftwareEntryRow
                            key={program.filename}
                            program={program}
                            index={index}
                            downloadName={downloadname}
                            queue={downloads_queue}
                            hasError={Boolean(error)}
                            onDownload={handleDownload}
                          />
                        ))}
                      </Section>
                    </Stack.Item>
                  ))}
                  {Boolean(hackedavailable) &&
                    (selectedCategory === 'ALL' ||
                      selectedCategory === 'UNKNOWN') &&
                    visibleHackedPrograms.length > 0 && (
                      <Stack.Item>
                        <Section title="*UNKNOWN* software repository">
                          <NoticeBox warning>
                            Please note that NanoTrasen does not recommend
                            download of software from non-official servers.
                          </NoticeBox>
                          {visibleHackedPrograms.map((program, index) => (
                            <SoftwareEntryRow
                              key={program.filename}
                              program={program}
                              index={index}
                              downloadName={downloadname}
                              queue={downloads_queue}
                              hasError={Boolean(error)}
                              onDownload={handleDownload}
                            />
                          ))}
                        </Section>
                      </Stack.Item>
                    )}
                </Stack>
              )}
            </Section>
          </Stack.Item>
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
