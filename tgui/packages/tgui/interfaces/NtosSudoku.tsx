import { KeyboardEvent, useCallback, useMemo, useState } from 'react';
import {
  Box,
  Button,
  Divider,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NTOSData, NtosWindow } from '../layouts/NtosWindow';

export type SudokuDifficulty = 'Easy' | 'Medium' | 'Hard' | 'Robust';

export type SudokuCell = {
  index: number;
  row: number;
  column: number;
  value: string;
  static: BooleanLike;
  highlight: BooleanLike;
};

export type NtosSudokuData = NTOSData & {
  grid?: SudokuCell[];
  collapse?: BooleanLike;
  message?: string;
  difficulty?: string;
  hints_used?: number;
  won?: BooleanLike;
};

const DIFFICULTIES: SudokuDifficulty[] = ['Easy', 'Medium', 'Hard', 'Robust'];
const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

const THIN_BORDER =
  '1px solid color-mix(in srgb, currentColor 22%, transparent)';
const THICK_BORDER =
  '2px solid color-mix(in srgb, currentColor 70%, transparent)';

function getCellBorderStyle(row: number, column: number) {
  return {
    borderTop: row === 1 || row === 4 || row === 7 ? THICK_BORDER : THIN_BORDER,
    borderLeft:
      column === 1 || column === 4 || column === 7 ? THICK_BORDER : THIN_BORDER,
    borderRight: column === 9 ? THICK_BORDER : undefined,
    borderBottom: row === 9 ? THICK_BORDER : undefined,
  };
}

function getNoticeTone(
  message: string,
  won: boolean,
): 'success' | 'danger' | 'info' {
  if (won) {
    return 'success';
  }
  if (message.toLowerCase().startsWith('error')) {
    return 'danger';
  }
  return 'info';
}

export const NtosSudoku = () => {
  const { act, data } = useBackend<NtosSudokuData>();
  const {
    grid = [],
    collapse,
    message = '',
    difficulty = 'Easy',
    hints_used = 0,
    won,
  } = data;

  const isCollapsed = Boolean(collapse);
  const isWon = Boolean(won);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const selectedCell = useMemo(
    () => grid.find((cell) => cell.index === selectedIndex) ?? null,
    [grid, selectedIndex],
  );

  const emptyCount = useMemo(
    () => grid.filter((cell) => !cell.value).length,
    [grid],
  );

  const setCellValue = useCallback(
    (index: number, value: string) => {
      const target = grid.find((cell) => cell.index === index);
      if (!target || target.static) {
        return;
      }
      act('set_cell', { index, value });
    },
    [act, grid],
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (!selectedCell) {
        return;
      }
      if (event.key >= '1' && event.key <= '9') {
        event.preventDefault();
        setCellValue(selectedCell.index, event.key);
        return;
      }
      if (
        event.key === 'Backspace' ||
        event.key === 'Delete' ||
        event.key === '0'
      ) {
        event.preventDefault();
        setCellValue(selectedCell.index, '');
        return;
      }

      let nextIndex = selectedCell.index;
      if (event.key === 'ArrowUp' && selectedCell.row > 1) {
        nextIndex -= 9;
      } else if (event.key === 'ArrowDown' && selectedCell.row < 9) {
        nextIndex += 9;
      } else if (event.key === 'ArrowLeft' && selectedCell.column > 1) {
        nextIndex -= 1;
      } else if (event.key === 'ArrowRight' && selectedCell.column < 9) {
        nextIndex += 1;
      } else {
        return;
      }
      event.preventDefault();
      setSelectedIndex(nextIndex);
    },
    [selectedCell, setCellValue],
  );

  const canEditSelected = Boolean(selectedCell && !selectedCell.static);

  const windowWidth = isCollapsed ? 410 : 760;

  return (
    <NtosWindow width={windowWidth} height={560} title="Sudoku">
      <NtosWindow.Content scrollable>
        <Stack fill g={1} onKeyDown={handleKeyDown}>
          <Stack.Item>
            <Section fill>
              <Stack vertical g={1} align="center">
                <Stack.Item>
                  <Box
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(9, 36px)',
                      gridTemplateRows: 'repeat(9, 36px)',
                      userSelect: 'none',
                    }}
                  >
                    {grid.map((cell) => {
                      const isStatic = Boolean(cell.static);
                      const isHighlighted = Boolean(cell.highlight);
                      const isSelected = cell.index === selectedIndex;

                      let buttonColor: string | undefined;
                      if (isHighlighted) {
                        buttonColor = isStatic ? 'good' : 'bad';
                      } else if (isSelected) {
                        buttonColor = 'label';
                      } else if (isStatic) {
                        buttonColor = 'transparent';
                      }

                      return (
                        <Box
                          key={cell.index}
                          style={getCellBorderStyle(cell.row, cell.column)}
                        >
                          <Button
                            fluid
                            height="100%"
                            textAlign="center"
                            bold={isStatic}
                            color={buttonColor}
                            selected={isSelected}
                            onClick={() => setSelectedIndex(cell.index)}
                            style={{
                              width: '100%',
                              height: '100%',
                              lineHeight: '30px',
                              fontSize: '18px',
                              padding: 0,
                              margin: 0,
                              borderRadius: 0,
                              backgroundColor:
                                isStatic && !isHighlighted && !isSelected
                                  ? 'color-mix(in srgb, currentColor 12%, transparent)'
                                  : undefined,
                            }}
                          >
                            {cell.value || '\u00a0'}
                          </Button>
                        </Box>
                      );
                    })}
                  </Box>
                </Stack.Item>

                <Stack.Item width="100%">
                  <Stack g={0.5} justify="center" wrap>
                    {DIGITS.map((digit) => (
                      <Stack.Item key={digit}>
                        <Button
                          width="30px"
                          textAlign="center"
                          disabled={!canEditSelected}
                          onClick={() =>
                            selectedCell &&
                            setCellValue(selectedCell.index, digit)
                          }
                        >
                          {digit}
                        </Button>
                      </Stack.Item>
                    ))}
                    <Stack.Item>
                      <Button
                        icon="eraser"
                        tooltip="Clear selected cell"
                        disabled={!canEditSelected}
                        onClick={() =>
                          selectedCell && setCellValue(selectedCell.index, '')
                        }
                      />
                    </Stack.Item>
                  </Stack>
                </Stack.Item>

                <Stack.Item width="100%">
                  <Stack g={0.5} justify="center" wrap>
                    <Stack.Item>
                      <Button
                        icon="check"
                        color="good"
                        onClick={() => act('check')}
                      >
                        Check
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button.Confirm
                        icon="undo"
                        confirmContent="Confirm?"
                        onClick={() => act('clear')}
                      >
                        Reset Grid
                      </Button.Confirm>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon={isCollapsed ? 'expand' : 'compress'}
                        onClick={() => act('collapse')}
                      >
                        {isCollapsed ? 'Expand' : 'Collapse'}
                      </Button>
                    </Stack.Item>
                  </Stack>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          {!isCollapsed && (
            <Stack.Item grow>
              <Stack vertical fill g={1}>
                <Stack.Item>
                  <Section title="How to Play">
                    <Box fontSize={0.95} lineHeight={1.4} color="label">
                      Sudoku is a classic human game of logic and deduction
                      originating from Earth, in the Sol system. Complete the
                      board by filling in digits from 1 to 9 so each digit
                      appears once per row, once per column, and once per 3×3
                      subgrid.
                    </Box>
                    <Box mt={0.75} fontSize={0.85} color="label" italic>
                      Select a cell and press 1–9 (or use the pad below). Arrow
                      keys move selection; Backspace clears a cell.
                    </Box>
                  </Section>
                </Stack.Item>

                {Boolean(message) && (
                  <Stack.Item>
                    {getNoticeTone(message, isWon) === 'success' ? (
                      <NoticeBox success>{message}</NoticeBox>
                    ) : getNoticeTone(message, isWon) === 'danger' ? (
                      <NoticeBox danger>{message}</NoticeBox>
                    ) : (
                      <NoticeBox info>{message}</NoticeBox>
                    )}
                  </Stack.Item>
                )}

                <Stack.Item>
                  <Section title="Status & Hints">
                    <Stack g={1} justify="space-between" align="center">
                      <Stack.Item>
                        <Box color="label">
                          Empty tiles: <Box as="b">{emptyCount}</Box>
                        </Box>
                        <Box color="label">
                          Hints used: <Box as="b">{hints_used}</Box>
                        </Box>
                      </Stack.Item>
                      <Stack.Item>
                        <Button.Confirm
                          icon="lightbulb"
                          confirmContent="Use hint?"
                          onClick={() => act('hint')}
                        >
                          Hint
                        </Button.Confirm>
                      </Stack.Item>
                    </Stack>
                  </Section>
                </Stack.Item>

                <Stack.Item grow>
                  <Section title="Start a New Game">
                    <Stack vertical g={1}>
                      <Stack.Item>
                        <Stack g={0.5} wrap>
                          {DIFFICULTIES.map((diff) => (
                            <Stack.Item key={diff}>
                              <Button
                                selected={difficulty === diff}
                                onClick={() =>
                                  act('difficulty', { difficulty: diff })
                                }
                              >
                                {diff}
                              </Button>
                            </Stack.Item>
                          ))}
                        </Stack>
                      </Stack.Item>
                      <Divider />
                      <Stack.Item>
                        <Button.Confirm
                          fluid
                          icon="sync"
                          textAlign="center"
                          confirmContent="Start new puzzle?"
                          onClick={() => act('newgame')}
                        >
                          Generate Grid
                        </Button.Confirm>
                      </Stack.Item>
                    </Stack>
                  </Section>
                </Stack.Item>
              </Stack>
            </Stack.Item>
          )}
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
