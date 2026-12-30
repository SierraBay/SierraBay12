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
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';
import { createSearch } from 'tgui-core/string';

import { useBackend } from '../backend';
import { NTOSData, NTOSProgram, NtosWindow } from '../layouts/NtosWindow';
import { mapNtosProgramIcon } from './common/ntos';

type NtosMainData = NTOSData & {
  allow_multiple_windows?: BooleanLike;
  cpu_max?: number;
  cpu_used?: number;
  disk_size?: number;
  disk_used?: number;
  has_hdd?: BooleanLike;
  programs?: NTOSProgram[];
  update_progress?: number;
  updates?: number;
  updating?: BooleanLike;
};

const rowDivider =
  '1px solid color-mix(in srgb, currentColor 10%, transparent)';

export const NtosMain = () => {
  const { act, data } = useBackend<NtosMainData>();
  const {
    allow_multiple_windows,
    cpu_max = 0,
    cpu_used = 0,
    disk_size = 0,
    disk_used = 0,
    has_hdd = true,
    programs = [],
    update_progress = 0,
    updates = 0,
    updating,
  } = data;

  const [searchQuery, setSearchQuery] = useState('');

  if (updating) {
    const safeUpdates = Math.max(1, updates || 0);
    const safeProgress = Math.min(safeUpdates, Math.max(0, update_progress));
    return (
      <NtosWindow width={460} height={540}>
        <NtosWindow.Content>
          <Section fill>
            <Stack fill vertical align="center" justify="center" g={1.5}>
              <Stack.Item>
                <Icon name="sync" spin size={3} color="label" />
              </Stack.Item>
              <Stack.Item>
                <Box bold fontSize={1.2} textAlign="center">
                  Installing System Update
                </Box>
              </Stack.Item>
              <Stack.Item>
                <Box color="label" textAlign="center">
                  Please do not power off or unplug your machine.
                </Box>
              </Stack.Item>
              <Stack.Item width="80%">
                <ProgressBar
                  value={safeProgress}
                  minValue={0}
                  maxValue={safeUpdates}
                >
                  Installing update {update_progress} / {updates}
                </ProgressBar>
              </Stack.Item>
            </Stack>
          </Section>
        </NtosWindow.Content>
      </NtosWindow>
    );
  }

  const matchesSearch = createSearch(
    searchQuery,
    (program: NTOSProgram) =>
      `${program.desc || ''} ${program.name || ''} ${program.category || ''}`,
  );
  const filteredPrograms = searchQuery.trim()
    ? programs.filter(matchesSearch)
    : programs;

  return (
    <NtosWindow width={480} height={560}>
      <NtosWindow.Content>
        <Stack fill vertical>
          {!has_hdd && (
            <Stack.Item>
              <NoticeBox danger>
                DISK ERROR: No hard drive detected. Install a hard drive to run
                programs.
              </NoticeBox>
            </Stack.Item>
          )}

          <Stack.Item>
            <Section>
              <Stack align="center" justify="space-between" g={1}>
                <Stack.Item grow>
                  <Box italic color="label">
                    No program loaded. Please select a program below.
                  </Box>
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="terminal"
                    tooltip="Open Terminal"
                    onClick={() => act('PC_terminal')}
                  />
                </Stack.Item>
              </Stack>
              <Stack align="center" justify="space-between" g={1} mt={1}>
                <Stack.Item grow>
                  <Input
                    fluid
                    placeholder="Filter programs..."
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
                <Stack.Item>
                  <Box color="label" fontSize={0.9}>
                    CPU {cpu_used}/{cpu_max} | HDD {disk_used}/{disk_size} GQ
                  </Box>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          <Stack.Item grow minHeight={0}>
            <Section fill scrollable title={`Programs (${programs.length})`}>
              {programs.length === 0 ? (
                <NoticeBox info>No programs installed on hard drive.</NoticeBox>
              ) : filteredPrograms.length === 0 ? (
                <Box p={1} color="label">
                  No programs match &ldquo;{searchQuery}&rdquo;.
                </Box>
              ) : (
                filteredPrograms.map((program, index) => {
                  const isRunning = Boolean(program.running);
                  const isExtraWindow = Boolean(program.extra_window);
                  const isAutorun = Boolean(program.autorun);
                  const label = program.desc || program.name;
                  const tooltip =
                    program.extended_desc && program.extended_desc !== 'N/A'
                      ? `${program.name}.PRG - ${program.extended_desc}`
                      : `${program.name}.PRG`;

                  return (
                    <Stack
                      key={program.name}
                      align="center"
                      g={0.5}
                      py={0.5}
                      style={{ borderTop: index ? rowDivider : undefined }}
                    >
                      <Stack.Item grow minWidth={0}>
                        <Button
                          fluid
                          ellipsis
                          icon={mapNtosProgramIcon(program.icon)}
                          tooltip={tooltip}
                          selected={isRunning}
                          onClick={() =>
                            act('PC_runprogram', { name: program.name })
                          }
                        >
                          {label}
                        </Button>
                      </Stack.Item>
                      <Stack.Item>
                        <Button
                          icon="times"
                          color={isRunning ? 'bad' : undefined}
                          disabled={!isRunning}
                          tooltip={
                            isRunning
                              ? `Kill ${label}`
                              : `${label} is not running`
                          }
                          onClick={() =>
                            act('PC_killprogram', { name: program.name })
                          }
                        />
                      </Stack.Item>
                      {Boolean(allow_multiple_windows) && (
                        <Stack.Item>
                          <Button
                            icon="external-link-alt"
                            selected={isExtraWindow}
                            tooltip={
                              isExtraWindow
                                ? `Minimize extra window (${label})`
                                : `Open ${label} in new window`
                            }
                            onClick={() =>
                              act('PC_runprogram_newwindow', {
                                name: program.name,
                              })
                            }
                          />
                        </Stack.Item>
                      )}
                      <Stack.Item>
                        <Button
                          content="AR"
                          selected={isAutorun}
                          color={isAutorun ? 'average' : undefined}
                          tooltip={
                            isAutorun
                              ? `Disable autorun for ${label}`
                              : `Set ${label} as autorun on boot`
                          }
                          onClick={() =>
                            act('PC_setautorun', { name: program.name })
                          }
                        />
                      </Stack.Item>
                    </Stack>
                  );
                })
              )}
            </Section>
          </Stack.Item>
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
