import { useState } from 'react';
import {
  Box,
  Button,
  Input,
  NoticeBox,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { type NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { sanitizeText } from '../sanitize';

export type DockingPortInfo = {
  tag: string;
  location: string;
  status: string;
  status_key?: string;
  docking_attempt: BooleanLike;
  docked: BooleanLike;
  codes?: string | null;
};

export type NtosDockingControlData = NTOSData & {
  docks: DockingPortInfo[];
  message?: string | null;
};

function getDockStatusColor(dock: DockingPortInfo): string {
  const key = (dock.status_key || dock.status || '').toLowerCase();
  if (key === 'docked') {
    return 'good';
  }
  if (key === 'docking' || key === 'undocking') {
    return 'average';
  }
  if (dock.docking_attempt) {
    return 'average';
  }
  return 'label';
}

export const NtosDockingControl = () => {
  const { act, data } = useBackend<NtosDockingControlData>();
  const { docks = [], message } = data;

  const [editingTag, setEditingTag] = useState<string | null>(null);
  const [codeDraft, setCodeDraft] = useState('');

  const dockedCount = docks.filter((d) => Boolean(d.docked)).length;
  const pendingCount = docks.filter((d) => Boolean(d.docking_attempt)).length;

  const startEditing = (dock: DockingPortInfo) => {
    setEditingTag(dock.tag);
    setCodeDraft(dock.codes ? dock.codes : '');
  };

  const cancelEditing = () => {
    setEditingTag(null);
    setCodeDraft('');
  };

  const saveCode = (tag: string) => {
    const trimmed = sanitizeText(codeDraft).trim();
    if (trimmed.length > 0) {
      act('edit_code', { tag, code: trimmed });
    }
    setEditingTag(null);
    setCodeDraft('');
  };

  const clearCode = (tag: string) => {
    act('edit_code', { tag, clear: 1 });
    setEditingTag(null);
    setCodeDraft('');
  };

  return (
    <NtosWindow width={620} height={480}>
      <NtosWindow.Content scrollable>
        <Stack vertical fill>
          {Boolean(message) && (
            <Stack.Item>
              <NoticeBox info>
                <Stack align="center" justify="space-between">
                  <Stack.Item grow>{sanitizeText(message || '')}</Stack.Item>
                  <Stack.Item>
                    <Button
                      icon="times"
                      color="transparent"
                      tooltip="Dismiss"
                      onClick={() => act('clear_message')}
                    />
                  </Stack.Item>
                </Stack>
              </NoticeBox>
            </Stack.Item>
          )}

          <Stack.Item grow>
            <Section
              fill
              title="Docking Ports"
              buttons={
                <Stack align="center" g={1}>
                  <Stack.Item color="label" fontSize={0.9}>
                    {docks.length} port{docks.length === 1 ? '' : 's'}
                    {dockedCount > 0 && ` · ${dockedCount} docked`}
                    {pendingCount > 0 && ` · ${pendingCount} pending`}
                  </Stack.Item>
                  <Stack.Item>
                    <Button
                      icon="sync"
                      tooltip="Rescan docking ports on connected z-levels"
                      onClick={() => act('refresh')}
                    >
                      Refresh
                    </Button>
                  </Stack.Item>
                </Stack>
              }
            >
              {docks.length === 0 ? (
                <NoticeBox info>
                  No controllable docking ports detected on connected sectors.
                </NoticeBox>
              ) : (
                <Table>
                  <Table.Row header>
                    <Table.Cell width="38%">Location</Table.Cell>
                    <Table.Cell width="16%">Status</Table.Cell>
                    <Table.Cell width="28%">Docking Code</Table.Cell>
                    <Table.Cell width="18%" textAlign="right">
                      Control
                    </Table.Cell>
                  </Table.Row>
                  {docks.map((dock) => {
                    const isEditing = editingTag === dock.tag;
                    const hasCode =
                      typeof dock.codes === 'string' &&
                      dock.codes.trim().length > 0 &&
                      dock.codes !== 'Unset';
                    const safeLocation = sanitizeText(
                      dock.location || dock.tag || 'Unknown Port',
                    );
                    const safeStatus = sanitizeText(dock.status || 'Unknown');
                    const safeCode = hasCode
                      ? sanitizeText(dock.codes!.trim())
                      : 'Unset';

                    return (
                      <Table.Row key={dock.tag}>
                        <Table.Cell bold>{safeLocation}</Table.Cell>
                        <Table.Cell color={getDockStatusColor(dock)} bold>
                          {safeStatus}
                        </Table.Cell>
                        <Table.Cell>
                          {isEditing ? (
                            <Stack align="center" g={0.5}>
                              <Stack.Item grow>
                                <Input
                                  autoFocus
                                  fluid
                                  maxLength={40}
                                  placeholder="Enter code..."
                                  value={codeDraft}
                                  onInput={(_e, value) => setCodeDraft(value)}
                                  onChange={(_e, value) => setCodeDraft(value)}
                                  onEnter={() => saveCode(dock.tag)}
                                />
                              </Stack.Item>
                              <Stack.Item>
                                <Button
                                  icon="check"
                                  color="good"
                                  tooltip="Save code"
                                  onClick={() => saveCode(dock.tag)}
                                />
                              </Stack.Item>
                              {hasCode && (
                                <Stack.Item>
                                  <Button
                                    icon="eraser"
                                    color="bad"
                                    tooltip="Clear code"
                                    onClick={() => clearCode(dock.tag)}
                                  />
                                </Stack.Item>
                              )}
                              <Stack.Item>
                                <Button
                                  icon="times"
                                  tooltip="Cancel"
                                  onClick={cancelEditing}
                                />
                              </Stack.Item>
                            </Stack>
                          ) : (
                            <Stack align="center" g={0.5}>
                              <Stack.Item
                                color={hasCode ? undefined : 'label'}
                                italic={!hasCode}
                              >
                                {safeCode}
                              </Stack.Item>
                              <Stack.Item>
                                <Button
                                  icon="edit"
                                  color="transparent"
                                  tooltip="Edit docking code"
                                  onClick={() => startEditing(dock)}
                                />
                              </Stack.Item>
                            </Stack>
                          )}
                        </Table.Cell>
                        <Table.Cell textAlign="right">
                          {dock.docking_attempt ? (
                            <Button
                              icon="link"
                              color="good"
                              onClick={() => act('dock', { tag: dock.tag })}
                            >
                              Grant Dock
                            </Button>
                          ) : dock.docked ? (
                            <Button
                              icon="unlink"
                              color="bad"
                              onClick={() => act('undock', { tag: dock.tag })}
                            >
                              Undock
                            </Button>
                          ) : (
                            <Box color="label">—</Box>
                          )}
                        </Table.Cell>
                      </Table.Row>
                    );
                  })}
                </Table>
              )}
            </Section>
          </Stack.Item>
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
