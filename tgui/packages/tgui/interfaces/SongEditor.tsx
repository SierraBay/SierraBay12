import { useState } from 'react';
import {
  Box,
  Button,
  Input,
  Modal,
  NoticeBox,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type SongLineEntry = {
  num: number;
  text: string;
};

type SongEditorData = {
  max_lines?: number;
  max_line_length?: number;
  lines_per_page?: number;
  tick_lag?: number;
  lines?: SongLineEntry[];
  total_lines?: number;
  active_line?: number;
  playing?: boolean;
  show_help?: boolean;
  page_num?: number;
  total_pages?: number;
  page_offset?: number;
};

type PaginationControlsProps = {
  pageNum: number;
  totalPages: number;
  onAction: (action: string) => void;
};

const PaginationControls = ({
  pageNum,
  totalPages,
  onAction,
}: PaginationControlsProps) => (
  <Stack align="center" g={0.4}>
    <Stack.Item>
      <Button
        icon="angle-double-left"
        disabled={pageNum <= 1}
        tooltip="First page"
        onClick={() => onAction('first_page')}
      />
    </Stack.Item>
    <Stack.Item>
      <Button
        icon="angle-left"
        disabled={pageNum <= 1}
        tooltip="Previous page"
        onClick={() => onAction('prev_page')}
      />
    </Stack.Item>
    <Stack.Item>
      <Box px={0.6} fontSize="11px">
        Page {pageNum} / {totalPages}
      </Box>
    </Stack.Item>
    <Stack.Item>
      <Button
        icon="angle-right"
        disabled={pageNum >= totalPages}
        tooltip="Next page"
        onClick={() => onAction('next_page')}
      />
    </Stack.Item>
    <Stack.Item>
      <Button
        icon="angle-double-right"
        disabled={pageNum >= totalPages}
        tooltip="Last page"
        onClick={() => onAction('last_page')}
      />
    </Stack.Item>
  </Stack>
);

export const SongEditor = () => {
  const { act, data } = useBackend<SongEditorData>();
  const [newLineText, setNewLineText] = useState('');
  const [editingLine, setEditingLine] = useState<SongLineEntry | null>(null);
  const [editingText, setEditingText] = useState('');

  const maxLines = data.max_lines ?? 1000;
  const maxLineLength = data.max_line_length ?? 50;
  const tickLag = data.tick_lag ?? 0.5;
  const lines = Array.isArray(data.lines) ? data.lines : [];
  const totalLines = data.total_lines ?? 0;
  const activeLine = data.active_line ?? 0;
  const playing = Boolean(data.playing);
  const showHelp = Boolean(data.show_help);
  const pageNum = data.page_num ?? 1;
  const totalPages = Math.max(1, data.total_pages ?? 1);

  const canAddLine = totalLines < maxLines;

  const submitNewLine = () => {
    const trimmed = newLineText.trim();
    if (!trimmed || !canAddLine) {
      return;
    }
    act('newline', { text: trimmed.slice(0, maxLineLength) });
    setNewLineText('');
  };

  const submitEditLine = () => {
    if (!editingLine) {
      return;
    }
    const trimmed = editingText.trim();
    if (!trimmed) {
      return;
    }
    act('modifyline', {
      line: editingLine.num,
      text: trimmed.slice(0, maxLineLength),
    });
    setEditingLine(null);
    setEditingText('');
  };

  return (
    <Window width={580} height={640}>
      <Window.Content>
        {editingLine !== null && (
          <Modal width="480px" style={{ padding: '12px' }}>
            <Section
              title={`Edit Line ${editingLine.num}`}
              buttons={
                <Button
                  icon="times"
                  content="Cancel"
                  onClick={() => {
                    setEditingLine(null);
                    setEditingText('');
                  }}
                />
              }
            >
              <Stack vertical g={0.8}>
                <Stack.Item>
                  <Input
                    fluid
                    autoFocus
                    maxLength={maxLineLength}
                    value={editingText}
                    onInput={(_, val) => setEditingText(val)}
                    onChange={(_, val) => setEditingText(val)}
                    onEnter={submitEditLine}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Stack justify="space-between" align="center">
                    <Stack.Item>
                      <Box color="label" fontSize="11px">
                        {editingText.length} / {maxLineLength} chars
                      </Box>
                    </Stack.Item>
                    <Stack.Item>
                      <Stack g={0.5}>
                        <Stack.Item>
                          <Button
                            content="Cancel"
                            onClick={() => {
                              setEditingLine(null);
                              setEditingText('');
                            }}
                          />
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            icon="save"
                            color="good"
                            content="Save"
                            disabled={editingText.trim().length === 0}
                            onClick={submitEditLine}
                          />
                        </Stack.Item>
                      </Stack>
                    </Stack.Item>
                  </Stack>
                </Stack.Item>
              </Stack>
            </Section>
          </Modal>
        )}

        <Stack vertical fill>
          <Stack.Item>
            <Section
              title="Song Editor"
              buttons={
                <Stack align="center" g={0.5}>
                  <Stack.Item>
                    <Box color="label" fontSize="11px">
                      tick-lag: {tickLag}
                    </Box>
                  </Stack.Item>
                  <Stack.Item>
                    <Button
                      icon="question-circle"
                      selected={showHelp}
                      content={showHelp ? 'Hide Help' : 'Show Help'}
                      onClick={() => act('help', { value: showHelp ? 0 : 1 })}
                    />
                  </Stack.Item>
                </Stack>
              }
            >
              <Stack vertical g={0.6}>
                {showHelp && (
                  <Stack.Item>
                    <NoticeBox info fontSize="11px">
                      <Box mb={0.5}>
                        Lines are chords separated by commas (<code>,</code>),
                        with notes separated by hyphens (<code>-</code>).
                      </Box>
                      <Box mb={0.5}>
                        Default octave is 3 and accidental is natural. Changes
                        are remembered per note letter: <i>C,C4,C,C3</i> plays
                        C3,C4,C4,C3.
                      </Box>
                      <Box mb={0.5}>
                        Chords: <i>A-C#,Cn-E,E-G#,Gn-B</i> | Pause: empty chord{' '}
                        <i>C,E,,C,G</i>
                      </Box>
                      <Box mb={0.5}>
                        Duration divider: <i>E-E4/4,F#/2,G#/8,B/8,E3-E4/4</i>
                      </Box>
                      <Box color="label">
                        Limits: {maxLineLength} chars/line, {maxLines} lines
                        max.
                      </Box>
                    </NoticeBox>
                  </Stack.Item>
                )}

                <Stack.Item>
                  <Stack align="center" g={0.5}>
                    <Stack.Item grow>
                      <Input
                        fluid
                        placeholder="Add new line (e.g. C,D,E,F,G/2)..."
                        maxLength={maxLineLength}
                        disabled={!canAddLine}
                        value={newLineText}
                        onInput={(_, val) => setNewLineText(val)}
                        onChange={(_, val) => setNewLineText(val)}
                        onEnter={submitNewLine}
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="plus"
                        color="good"
                        content="Add Line"
                        disabled={
                          !canAddLine || newLineText.trim().length === 0
                        }
                        onClick={submitNewLine}
                      />
                    </Stack.Item>
                  </Stack>
                </Stack.Item>

                <Stack.Item>
                  <Stack justify="space-between" align="center">
                    <Stack.Item>
                      <Box color="label" fontSize="11px">
                        Lines: {totalLines} / {maxLines}
                      </Box>
                    </Stack.Item>
                    <Stack.Item>
                      <PaginationControls
                        pageNum={pageNum}
                        totalPages={totalPages}
                        onAction={(action) => act(action)}
                      />
                    </Stack.Item>
                  </Stack>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          <Stack.Item grow minHeight={0}>
            <Section fill scrollable title="Lines">
              {lines.length === 0 ? (
                <Box color="label">
                  No lines yet. Enter a chord line above to start composing.
                </Box>
              ) : (
                <Table>
                  {lines.map((entry) => {
                    const isActive = playing && activeLine === entry.num;
                    return (
                      <Table.Row
                        key={entry.num}
                        className="candystripe"
                        backgroundColor={
                          isActive ? 'rgba(60, 140, 220, 0.28)' : undefined
                        }
                      >
                        <Table.Cell collapsing>
                          <Button.Confirm
                            icon="trash"
                            compact
                            color="bad"
                            tooltip={`Delete line ${entry.num}`}
                            onClick={() =>
                              act('deleteline', { line: entry.num })
                            }
                          />
                        </Table.Cell>
                        <Table.Cell collapsing>
                          <Box
                            color={isActive ? 'good' : 'label'}
                            bold={isActive}
                            width="36px"
                            textAlign="right"
                          >
                            {entry.num}
                          </Box>
                        </Table.Cell>
                        <Table.Cell>
                          <Button
                            fluid
                            textAlign="left"
                            color="transparent"
                            style={{
                              fontFamily: 'Consolas, monospace',
                              overflowWrap: 'anywhere',
                            }}
                            onClick={() => {
                              setEditingLine(entry);
                              setEditingText(entry.text);
                            }}
                          >
                            {entry.text || ' '}
                          </Button>
                        </Table.Cell>
                      </Table.Row>
                    );
                  })}
                </Table>
              )}
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
