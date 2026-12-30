import { useEffect, useRef, useState } from 'react';
import { Box, Button, Input, Section, Stack } from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { type NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { sanitizeText } from '../sanitize';

export type NtosTerminalData = NTOSData & {
  name?: string;
  computer_name?: string;
  is_remote?: BooleanLike;
  history: string[];
};

export const NtosTerminal = () => {
  const { act, data } = useBackend<NtosTerminalData>();
  const {
    name = 'Terminal',
    computer_name = 'NTOS',
    is_remote,
    history = [],
  } = data;

  const [command, setCommand] = useState('');
  const [sentCommands, setSentCommands] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const endRef = useRef<HTMLDivElement>(null);
  const inputWrapperRef = useRef<HTMLDivElement>(null);

  const focusInput = () => {
    const doFocus = () => {
      const inputEl = inputWrapperRef.current?.querySelector('input');
      if (inputEl && document.activeElement !== inputEl) {
        inputEl.focus();
      }
    };
    doFocus();
    setTimeout(doFocus, 0);
  };

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'auto' });
    focusInput();
  }, [history.length]);

  const submitCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      focusInput();
      return;
    }
    act('submit', { input: trimmed });
    setSentCommands((prev) =>
      prev[prev.length - 1] === trimmed ? prev : [...prev.slice(-49), trimmed],
    );
    setHistoryIndex(-1);
    setCommand('');
    focusInput();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      submitCommand(command);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (sentCommands.length === 0) {
        return;
      }
      const nextIndex =
        historyIndex === -1
          ? sentCommands.length - 1
          : Math.max(0, historyIndex - 1);
      setHistoryIndex(nextIndex);
      setCommand(sentCommands[nextIndex]);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (historyIndex === -1) {
        return;
      }
      const nextIndex = historyIndex + 1;
      if (nextIndex >= sentCommands.length) {
        setHistoryIndex(-1);
        setCommand('');
      } else {
        setHistoryIndex(nextIndex);
        setCommand(sentCommands[nextIndex]);
      }
    }
  };

  const safeTitle = sanitizeText(
    is_remote ? `${name} — ${computer_name}` : name,
  );

  return (
    <NtosWindow title={safeTitle} width={720} height={540}>
      <NtosWindow.Content>
        <Stack vertical fill g={0.75}>
          <Stack.Item grow>
            <Section
              fill
              scrollable
              title={is_remote ? 'Remote Session' : 'Shell Output'}
              buttons={
                <>
                  <Button
                    icon="question-circle"
                    tooltip="List available commands"
                    onClick={() => {
                      act('submit', { input: 'man' });
                      focusInput();
                    }}
                  >
                    man
                  </Button>
                  <Button
                    icon="trash"
                    tooltip="Clear terminal output"
                    onClick={() => {
                      act('submit', { input: 'clear' });
                      focusInput();
                    }}
                  >
                    clear
                  </Button>
                  <Button
                    icon="sign-out-alt"
                    color="bad"
                    tooltip="Exit terminal"
                    onClick={() => act('submit', { input: 'exit' })}
                  >
                    exit
                  </Button>
                </>
              }
            >
              {history.length === 0 ? (
                <Box fontFamily="monospace" color="label" italic>
                  NTOS Terminal ready. Type &apos;man&apos; for a list of
                  available commands.
                </Box>
              ) : (
                <Stack vertical g={0.25}>
                  {history.map((line, index) => {
                    const isInputEcho = line.startsWith('> ');
                    return (
                      <Stack.Item key={index}>
                        <Box
                          fontFamily="monospace"
                          bold={isInputEcho}
                          color={isInputEcho ? 'good' : undefined}
                          style={{ whiteSpace: 'pre-wrap' }}
                        >
                          {sanitizeText(line)}
                        </Box>
                      </Stack.Item>
                    );
                  })}
                </Stack>
              )}
              <div ref={endRef} />
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section>
              <Stack align="center" g={0.75}>
                <Stack.Item>
                  <Box fontFamily="monospace" bold color="good">
                    {'>'}
                  </Box>
                </Stack.Item>
                <Stack.Item grow>
                  <div ref={inputWrapperRef}>
                    <Input
                      fluid
                      autoFocus
                      monospace
                      placeholder="Type command and press Enter ('man' for help)..."
                      value={command}
                      onInput={(_e, value) => {
                        setCommand(value);
                        setHistoryIndex(-1);
                      }}
                      onChange={(_e, value) => setCommand(value)}
                      onEnter={(_e, value) => submitCommand(value)}
                      onKeyDown={handleKeyDown}
                    />
                  </div>
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="chevron-right"
                    onClick={() => submitCommand(command)}
                  >
                    Enter
                  </Button>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
