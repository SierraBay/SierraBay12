import { useMemo, useState } from 'react';
import { Box, Button, Section, Stack } from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import {
  isBlackKey,
  MIDI_MAX,
  MIDI_MIN,
  midiToNote,
} from './common/synthesizedInstruments';

type PianoKeyDef = {
  id: number;
  is_black: boolean;
  name: string;
};

type PianoVisualizerData = {
  keys?: PianoKeyDef[];
  active_notes?: number[];
  instrument_name?: string;
  playing?: boolean;
};

const WHITE_W = 22;
const WHITE_H = 136;
const BLACK_W = 14;
const BLACK_H = 84;

const buildFallbackKeys = (): PianoKeyDef[] => {
  const keys: PianoKeyDef[] = [];
  for (let i = MIDI_MIN; i <= MIDI_MAX; i++) {
    keys.push({
      id: i,
      is_black: isBlackKey(i),
      name: midiToNote(i),
    });
  }
  return keys;
};

export const PianoVisualizer = () => {
  const { data } = useBackend<PianoVisualizerData>();
  const [fitMode, setFitMode] = useState(true);

  const keys = useMemo(
    () =>
      Array.isArray(data.keys) && data.keys.length > 0
        ? data.keys
        : buildFallbackKeys(),
    [data.keys],
  );

  const activeSet = useMemo(
    () => new Set(Array.isArray(data.active_notes) ? data.active_notes : []),
    [data.active_notes],
  );

  const layout = useMemo(() => {
    const whites: Array<PianoKeyDef & { x: number }> = [];
    const blacks: Array<PianoKeyDef & { x: number }> = [];
    let whiteIdx = 0;

    for (const key of keys) {
      if (key.is_black) {
        blacks.push({
          ...key,
          x: whiteIdx * WHITE_W - BLACK_W / 2,
        });
      } else {
        whites.push({
          ...key,
          x: whiteIdx * WHITE_W,
        });
        whiteIdx++;
      }
    }

    return {
      whites,
      blacks,
      totalWidth: Math.max(1, whiteIdx * WHITE_W),
    };
  }, [keys]);

  const activeNames = useMemo(() => {
    const names: string[] = [];
    for (const key of keys) {
      if (activeSet.has(key.id)) {
        names.push(key.name);
      }
    }
    return names;
  }, [keys, activeSet]);

  return (
    <Window width={1180} height={265}>
      <Window.Content>
        <Stack vertical fill g={0.6}>
          <Stack.Item>
            <Section
              title="Piano Visualizer"
              buttons={
                <Stack align="center" g={0.6}>
                  <Stack.Item>
                    <Box color="label" fontSize="11px">
                      {data.instrument_name || 'Instrument'}
                    </Box>
                  </Stack.Item>
                  <Stack.Item>
                    <Box
                      color={data.playing ? 'good' : 'label'}
                      bold={Boolean(data.playing)}
                      fontSize="11px"
                    >
                      {data.playing ? 'PLAYING' : 'IDLE'}
                    </Box>
                  </Stack.Item>
                  <Stack.Item>
                    <Button
                      compact
                      icon={fitMode ? 'search-plus' : 'compress'}
                      selected={!fitMode}
                      content={fitMode ? 'Fit All' : 'Wide Scroll'}
                      onClick={() => setFitMode((prev) => !prev)}
                    />
                  </Stack.Item>
                </Stack>
              }
            >
              <Stack align="center" g={0.8}>
                <Stack.Item>
                  <Box color="label" fontSize="11px">
                    Active ({activeNames.length}):
                  </Box>
                </Stack.Item>
                <Stack.Item grow minWidth={0}>
                  <Box
                    fontFamily="Consolas, monospace"
                    color={activeNames.length > 0 ? 'good' : 'label'}
                    fontSize="11px"
                    style={{
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {activeNames.length > 0
                      ? activeNames.join('  ')
                      : 'No active notes'}
                  </Box>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          <Stack.Item grow minHeight={0}>
            <Box
              fillPositionedParent={false}
              style={{
                background: '#0d1117',
                border: '2px solid #2b3442',
                borderRadius: '6px',
                padding: '8px',
                overflowX: fitMode ? 'hidden' : 'auto',
                overflowY: 'hidden',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <svg
                viewBox={`0 0 ${layout.totalWidth} ${WHITE_H}`}
                width={fitMode ? '100%' : `${layout.totalWidth}px`}
                height="100%"
                preserveAspectRatio="none"
                style={{ display: 'block', userSelect: 'none' }}
              >
                <defs>
                  <linearGradient id="pv-white" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#e8edf2" />
                    <stop offset="80%" stopColor="#ffffff" />
                    <stop offset="100%" stopColor="#cdd4dc" />
                  </linearGradient>
                  <linearGradient id="pv-black" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3c434d" />
                    <stop offset="85%" stopColor="#0a0c10" />
                    <stop offset="100%" stopColor="#262c36" />
                  </linearGradient>
                  <linearGradient id="pv-active" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00eeff" />
                    <stop offset="100%" stopColor="#0088ee" />
                  </linearGradient>
                </defs>

                {layout.whites.map((key) => {
                  const active = activeSet.has(key.id);
                  const isC = key.id % 12 === 0;
                  return (
                    <g key={key.id}>
                      <rect
                        x={key.x + 0.5}
                        y={active ? 1.5 : 0.5}
                        width={WHITE_W - 1}
                        height={WHITE_H - (active ? 2 : 1)}
                        rx="2"
                        ry="2"
                        fill={active ? 'url(#pv-active)' : 'url(#pv-white)'}
                        stroke={active ? '#00e5ff' : '#8a95a5'}
                        strokeWidth={active ? '1.5' : '0.8'}
                      />
                      {(isC || active) && (
                        <text
                          x={key.x + WHITE_W / 2}
                          y={WHITE_H - 8}
                          textAnchor="middle"
                          fill={active ? '#031d2b' : '#4a5568'}
                          fontSize="8"
                          fontWeight="700"
                          fontFamily="Consolas, monospace"
                        >
                          {key.name}
                        </text>
                      )}
                    </g>
                  );
                })}

                {layout.blacks.map((key) => {
                  const active = activeSet.has(key.id);
                  return (
                    <g key={key.id}>
                      <rect
                        x={key.x}
                        y={active ? 1.5 : 0}
                        width={BLACK_W}
                        height={BLACK_H}
                        rx="2"
                        ry="2"
                        fill={active ? 'url(#pv-active)' : 'url(#pv-black)'}
                        stroke={active ? '#00f2ff' : '#050608'}
                        strokeWidth={active ? '1.4' : '1'}
                      />
                      {active && (
                        <text
                          x={key.x + BLACK_W / 2}
                          y={BLACK_H - 6}
                          textAnchor="middle"
                          fill="#031d2b"
                          fontSize="6.5"
                          fontWeight="700"
                          fontFamily="Consolas, monospace"
                        >
                          {key.name}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </Box>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
