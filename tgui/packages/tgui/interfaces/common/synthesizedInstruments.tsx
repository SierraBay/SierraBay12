import { useState } from 'react';
import {
  Box,
  Button,
  Input,
  NoticeBox,
  NumberInput,
  Section,
  Slider,
  Stack,
  Table,
} from 'tgui-core/components';

export const MIDI_MIN = 21;
export const MIDI_MAX = 108;

export const NOTE_NAMES = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
] as const;

const BLACK_KEY_INDICES = new Set([1, 3, 6, 8, 10]);

export const isBlackKey = (midi: number): boolean =>
  BLACK_KEY_INDICES.has(((midi % 12) + 12) % 12);

export const midiToNote = (midi: number): string => {
  const safe = Math.round(midi);
  const idx = ((safe % 12) + 12) % 12;
  const octave = Math.floor(safe / 12);
  return `${NOTE_NAMES[idx]}${octave}`;
};

export type AudioParamStatic = {
  index: number;
  name: string;
  desc: string;
  min: number;
  max: number;
  default: number;
  real: boolean;
};

export type AudioParamEditorData = {
  available?: boolean;
  params: AudioParamStatic[];
  values: number[];
};

type AudioParamEditorProps = {
  title: string;
  params: AudioParamStatic[];
  values: number[];
  disabled?: boolean;
  disabledMessage?: string;
  onSet: (index: number, value: number) => void;
  onReset: (index: number) => void;
  onResetAll: () => void;
  onDescribe: (index: number) => void;
};

const formatParamValue = (val: number, real: boolean): string => {
  if (!Number.isFinite(val)) {
    return '0';
  }
  return real ? String(Number(val.toFixed(4))) : String(Math.round(val));
};

const getStep = (param: AudioParamStatic): number => {
  if (!param.real) {
    return 1;
  }
  const span = Math.abs(param.max - param.min);
  if (span <= 0.5) {
    return 0.001;
  }
  if (span <= 2) {
    return 0.01;
  }
  if (span <= 20) {
    return 0.1;
  }
  return 1;
};

export const AudioParamEditor = (props: AudioParamEditorProps) => {
  const {
    title,
    params,
    values,
    disabled = false,
    disabledMessage,
    onSet,
    onReset,
    onResetAll,
    onDescribe,
  } = props;

  const [query, setQuery] = useState('');
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredParams = params.filter((param) => {
    if (!normalizedQuery) {
      return true;
    }
    return (
      param.name.toLowerCase().includes(normalizedQuery) ||
      param.desc.toLowerCase().includes(normalizedQuery)
    );
  });

  const modifiedCount = params.reduce((acc, param, idx) => {
    const current = values[idx] ?? param.default;
    return Math.abs(current - param.default) > 0.0001 ? acc + 1 : acc;
  }, 0);

  return (
    <Stack vertical fill>
      {disabled && disabledMessage ? (
        <Stack.Item>
          <NoticeBox danger>{disabledMessage}</NoticeBox>
        </Stack.Item>
      ) : null}

      <Stack.Item>
        <Section
          title={title}
          buttons={
            <Stack align="center">
              <Stack.Item>
                <Box color={modifiedCount > 0 ? 'average' : 'label'}>
                  {modifiedCount > 0
                    ? `${modifiedCount} modified`
                    : 'All default'}
                </Box>
              </Stack.Item>
              <Stack.Item>
                <Button.Confirm
                  icon="undo"
                  content="Reset All"
                  disabled={disabled || modifiedCount === 0}
                  onClick={onResetAll}
                />
              </Stack.Item>
            </Stack>
          }
        >
          <Stack align="center">
            <Stack.Item grow>
              <Input
                fluid
                placeholder="Filter parameters..."
                value={query}
                onInput={(_, val) => setQuery(val)}
                onChange={(_, val) => setQuery(val)}
              />
            </Stack.Item>
            {query.length > 0 && (
              <Stack.Item>
                <Button
                  icon="times"
                  tooltip="Clear filter"
                  onClick={() => setQuery('')}
                />
              </Stack.Item>
            )}
          </Stack>
        </Section>
      </Stack.Item>

      <Stack.Item grow minHeight={0}>
        <Section fill scrollable>
          {filteredParams.length === 0 ? (
            <Stack vertical align="center" justify="center" fill>
              <Stack.Item>
                <Box color="label">
                  No parameters match &quot;{query}&quot;.
                </Box>
              </Stack.Item>
              <Stack.Item>
                <Button content="Clear Filter" onClick={() => setQuery('')} />
              </Stack.Item>
            </Stack>
          ) : (
            <Table>
              {filteredParams.map((param) => {
                const rawVal = values[param.index - 1];
                const currentVal = Number.isFinite(rawVal)
                  ? rawVal
                  : param.default;
                const step = getStep(param);
                const invalidRange = param.max <= param.min;
                const safeMax = invalidRange ? param.min + step : param.max;
                const isModified =
                  Math.abs(currentVal - param.default) > 0.0001;
                const isExpanded = expandedIndex === param.index;

                return (
                  <Table.Row key={param.index} className="candystripe">
                    <Table.Cell>
                      <Stack vertical g={0.4}>
                        <Stack.Item>
                          <Stack align="center" justify="space-between">
                            <Stack.Item minWidth={0} grow>
                              <Stack align="center" g={0.6}>
                                <Stack.Item>
                                  <Box bold={isModified}>{param.name}</Box>
                                </Stack.Item>
                                <Stack.Item>
                                  <Box
                                    fontSize="10px"
                                    color={param.real ? 'blue' : 'label'}
                                  >
                                    {param.real ? 'real' : 'int'}
                                  </Box>
                                </Stack.Item>
                              </Stack>
                            </Stack.Item>
                            <Stack.Item>
                              <Stack g={0.4}>
                                <Stack.Item>
                                  <Button
                                    icon="question"
                                    compact
                                    selected={isExpanded}
                                    tooltip={`Show description (${param.min} to ${param.max}, default ${param.default})`}
                                    onClick={() => {
                                      setExpandedIndex(
                                        isExpanded ? null : param.index,
                                      );
                                      onDescribe(param.index);
                                    }}
                                  />
                                </Stack.Item>
                                <Stack.Item>
                                  <Button
                                    icon="undo"
                                    compact
                                    disabled={disabled || !isModified}
                                    tooltip={`Reset to ${param.default}`}
                                    onClick={() => onReset(param.index)}
                                  />
                                </Stack.Item>
                              </Stack>
                            </Stack.Item>
                          </Stack>
                        </Stack.Item>

                        <Stack.Item>
                          <Stack align="center" g={0.8}>
                            <Stack.Item grow>
                              <Slider
                                value={Math.min(
                                  Math.max(currentVal, param.min),
                                  safeMax,
                                )}
                                minValue={param.min}
                                maxValue={safeMax}
                                step={step}
                                stepPixelSize={1}
                                disabled={disabled || invalidRange}
                                color={isModified ? 'average' : undefined}
                                onChange={(_, val) => {
                                  if (!disabled && Number.isFinite(val)) {
                                    onSet(
                                      param.index,
                                      param.real ? val : Math.round(val),
                                    );
                                  }
                                }}
                              >
                                {formatParamValue(currentVal, param.real)}
                              </Slider>
                            </Stack.Item>
                            <Stack.Item width="78px">
                              <NumberInput
                                width="78px"
                                value={currentVal}
                                minValue={param.min}
                                maxValue={safeMax}
                                step={step}
                                disabled={disabled || invalidRange}
                                onChange={(val) => {
                                  if (!disabled && Number.isFinite(val)) {
                                    onSet(
                                      param.index,
                                      param.real ? val : Math.round(val),
                                    );
                                  }
                                }}
                              />
                            </Stack.Item>
                          </Stack>
                        </Stack.Item>

                        {isExpanded && (
                          <Stack.Item>
                            <Box
                              p={0.8}
                              mt={0.3}
                              backgroundColor="rgba(0, 0, 0, 0.25)"
                              color="label"
                              fontSize="11px"
                              style={{ whiteSpace: 'pre-line' }}
                            >
                              {`${param.desc.trim()}\nRange: ${param.min} .. ${param.max} | Default: ${param.default}`}
                            </Box>
                          </Stack.Item>
                        )}
                      </Stack>
                    </Table.Cell>
                  </Table.Row>
                );
              })}
            </Table>
          )}
        </Section>
      </Stack.Item>
    </Stack>
  );
};
