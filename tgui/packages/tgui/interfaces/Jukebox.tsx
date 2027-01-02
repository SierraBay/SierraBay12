import { Component, useState } from 'react';
import {
  Box,
  Button,
  Input,
  NoticeBox,
  Section,
  Slider,
  Stack,
  Table,
} from 'tgui-core/components';
import { createSearch } from 'tgui-core/string';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type TrackEntry = {
  index: number;
  title: string;
  author: string | null;
  collection: string | null;
  is_tape: boolean;
};

type JukeboxData = {
  track: string;
  author: string | null;
  collection: string | null;
  index: number;
  playing: boolean;
  volume: number;
  volume_max: number;
  emagged: boolean;
  has_tape: boolean;
  tape_name: string | null;
  is_admin: boolean;
  tracks: TrackEntry[];
};

const BAR_COUNT = 16;

type DeckVisualizerProps = {
  playing: boolean;
  volume: number;
  volumeMax: number;
  trackIndex: number;
  emagged: boolean;
  onTogglePlay: () => void;
};

type DeckVisualizerState = {
  phase: number;
  angle: number;
  bars: number[];
};

class DeckVisualizer extends Component<
  DeckVisualizerProps,
  DeckVisualizerState
> {
  timer: ReturnType<typeof setInterval> | null = null;

  constructor(props: DeckVisualizerProps) {
    super(props);
    this.state = {
      phase: 0,
      angle: 0,
      bars: Array.from({ length: BAR_COUNT }, () => 0.08),
    };
  }

  componentDidMount() {
    this.timer = setInterval(() => this.tick(), 65);
  }

  componentWillUnmount() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  tick() {
    const { playing, volume, volumeMax, trackIndex } = this.props;
    const gain =
      volume <= 0
        ? 0.04
        : volumeMax > 0
          ? Math.max(0.14, Math.min(1, volume / volumeMax))
          : 0.5;
    this.setState((prev) => {
      const nextPhase = prev.phase + (playing ? 0.34 : 0.08);
      const nextAngle = playing ? (prev.angle + 5.5) % 360 : prev.angle;
      const bars = prev.bars.map((current, i) => {
        if (!playing || volume <= 0) {
          return current * 0.7 + 0.05 * 0.3;
        }
        const seed = (trackIndex * 1.37 + i * 0.71) % 6.28;
        const waveA = Math.sin(nextPhase * (1 + (i % 3) * 0.25) + seed);
        const waveB = Math.cos(nextPhase * 1.6 - i * 0.55 + trackIndex * 0.4);
        const envelope = 1 - Math.abs(i - BAR_COUNT * 0.4) / (BAR_COUNT * 0.9);
        const target = Math.max(
          0.1,
          Math.min(1, (0.42 + 0.38 * waveA + 0.22 * waveB) * envelope * gain),
        );
        return current * 0.45 + target * 0.55;
      });
      return {
        phase: nextPhase,
        angle: nextAngle,
        bars,
      };
    });
  }

  render() {
    const { playing, volume, emagged, onTogglePlay } = this.props;
    const { angle, bars } = this.state;
    const accent = emagged ? '#ff3b30' : playing ? '#20b142' : '#4dc3ff';
    const ringGlow = emagged ? '#ff6b6b' : playing ? '#4cd964' : '#3a556e';
    const armAngle = playing ? 22 : -8;

    return (
      <div
        onClick={onTogglePlay}
        title={playing ? 'Click to Stop' : 'Click to Play'}
        style={{
          backgroundColor: '#060a0e',
          border: `1px solid ${playing ? (emagged ? '#6b2222' : '#245234') : '#243442'}`,
          cursor: 'pointer',
          padding: '4px',
        }}
      >
        <svg
          viewBox="0 0 186 78"
          width="186"
          height="78"
          style={{ display: 'block' }}
        >
          <defs>
            <pattern
              id="jukebox-vfd-mask"
              width="6"
              height="5"
              patternUnits="userSpaceOnUse"
            >
              <rect x="0" y="3.5" width="6" height="1.5" fill="#060a0e" />
            </pattern>
          </defs>

          {/* Optical Vinyl Platter */}
          <g transform={`translate(37, 39) rotate(${angle})`}>
            <circle
              cx="0"
              cy="0"
              r="31"
              fill="#0d131a"
              stroke={ringGlow}
              strokeWidth="1.5"
            />
            <circle
              cx="0"
              cy="0"
              r="24"
              fill="none"
              stroke="#1b2a38"
              strokeWidth="1"
            />
            <circle
              cx="0"
              cy="0"
              r="17"
              fill="none"
              stroke="#17232e"
              strokeWidth="1"
            />
            <line
              x1="0"
              y1="-28"
              x2="0"
              y2="-14"
              stroke={accent}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <line
              x1="0"
              y1="14"
              x2="0"
              y2="28"
              stroke="#2d4860"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <circle
              cx="0"
              cy="0"
              r="9"
              fill="#14202b"
              stroke={accent}
              strokeWidth="1.5"
            />
            <circle cx="0" cy="0" r="2.2" fill="#d0dde8" />
          </g>

          {/* Mechanical Tonearm */}
          <g transform={`translate(71, 12) rotate(${armAngle})`}>
            <circle
              cx="0"
              cy="0"
              r="3.5"
              fill="#1b2a38"
              stroke="#4d6880"
              strokeWidth="1"
            />
            <line
              x1="0"
              y1="2"
              x2="-6"
              y2="34"
              stroke="#8fa8be"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <rect
              x="-8.5"
              y="33"
              width="5"
              height="6"
              rx="1"
              fill={playing ? accent : '#4d6880'}
            />
          </g>

          {/* Divider & VFD baseline */}
          <line
            x1="80"
            y1="8"
            x2="80"
            y2="70"
            stroke="#16222d"
            strokeWidth="1"
          />
          <line
            x1="86"
            y1="70"
            x2="180"
            y2="70"
            stroke="#1f3142"
            strokeWidth="1"
          />

          {/* 16-Band Segmented VFD Spectrum Bars */}
          {bars.map((val, i) => {
            const x = 86 + i * 6;
            const maxH = 58;
            const h = Math.max(4, Math.round(val * maxH));
            const y = 69 - h;
            const barColor =
              val > 0.78 && playing && volume > 0
                ? emagged
                  ? '#ff3b30'
                  : '#f2a93b'
                : emagged
                  ? '#d9483b'
                  : playing && volume > 0
                    ? '#20b142'
                    : '#2d4b63';
            return (
              <rect key={i} x={x} y={y} width="4" height={h} fill={barColor} />
            );
          })}
          <rect
            x="84"
            y="8"
            width="98"
            height="62"
            fill="url(#jukebox-vfd-mask)"
            style={{ pointerEvents: 'none' }}
          />
        </svg>
      </div>
    );
  }
}

const PlaybackControls = ({ onToggleMute }: { onToggleMute: () => void }) => {
  const { act, data } = useBackend<JukeboxData>();
  const { playing, track, author, collection, volume, volume_max } = data;
  return (
    <Stack vertical g={0.75}>
      <Stack.Item>
        <Box
          bold
          fontSize="14px"
          color={playing ? 'good' : 'default'}
          style={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {track}
        </Box>
        <Box color="label" fontSize="11px">
          {author || 'Station Audio Archive'}
          {collection ? ` · ${collection}` : ''}
        </Box>
      </Stack.Item>

      <Stack.Item>
        <Stack align="center" g={0.5}>
          <Stack.Item>
            <Button
              icon="step-backward"
              tooltip="Previous Track"
              onClick={() => act('last')}
            />
          </Stack.Item>
          <Stack.Item>
            <Button
              icon={playing ? 'stop' : 'play'}
              color={playing ? 'bad' : 'good'}
              content={playing ? 'Stop' : 'Play'}
              onClick={() => act(playing ? 'stop' : 'play')}
            />
          </Stack.Item>
          <Stack.Item>
            <Button
              icon="step-forward"
              tooltip="Next Track"
              onClick={() => act('next')}
            />
          </Stack.Item>
          <Stack.Item>
            <Button
              icon="random"
              content="Shuffle"
              tooltip="Pick a random track and play"
              onClick={() => act('shuffle')}
            />
          </Stack.Item>
        </Stack>
      </Stack.Item>

      <Stack.Item>
        <Stack align="center" g={0.5}>
          <Stack.Item>
            <Button
              icon={volume === 0 ? 'volume-mute' : 'volume-up'}
              color={volume === 0 ? 'bad' : undefined}
              tooltip={volume === 0 ? 'Unmute' : 'Mute'}
              onClick={onToggleMute}
            />
          </Stack.Item>
          <Stack.Item grow>
            <Slider
              animated
              value={volume}
              minValue={0}
              maxValue={Math.max(1, volume_max)}
              step={1}
              stepPixelSize={5}
              unit={`/ ${volume_max}`}
              onChange={(e, val) => act('volume', { target: val })}
            />
          </Stack.Item>
        </Stack>
      </Stack.Item>
    </Stack>
  );
};

export const Jukebox = () => {
  const { act, data } = useBackend<JukeboxData>();
  const {
    index,
    playing,
    volume,
    volume_max = 50,
    emagged,
    has_tape,
    tape_name,
    is_admin,
    tracks = [],
  } = data;

  const [searchText, setSearchText] = useState<string>('');
  const [sortAlpha, setSortAlpha] = useState<boolean>(false);
  const [lastVol, setLastVol] = useState<number>(20);

  const searcher = createSearch(
    searchText,
    (item: TrackEntry) =>
      `${item.title} ${item.author || ''} ${item.collection || ''}`,
  );
  const filteredTracks = tracks.filter(searcher);
  const displayedTracks = sortAlpha
    ? [...filteredTracks].sort((a, b) => a.title.localeCompare(b.title))
    : filteredTracks;

  const handleMuteToggle = () => {
    if (volume > 0) {
      setLastVol(volume);
      act('volume', { target: 0 });
    } else {
      act('volume', { target: lastVol > 0 ? lastVol : 20 });
    }
  };

  return (
    <Window width={520} height={600}>
      <Window.Content>
        <Stack fill vertical>
          <Stack.Item>
            <Section
              title="Leitmotif Audio Deck"
              buttons={
                <Stack align="center">
                  {Boolean(has_tape) && (
                    <Stack.Item>
                      <Button
                        icon="eject"
                        content={tape_name || 'Eject Tape'}
                        onClick={() => act('eject')}
                      />
                    </Stack.Item>
                  )}
                  {Boolean(is_admin) && (
                    <Stack.Item>
                      <Button
                        icon="wrench"
                        tooltip="Modify Current Track"
                        onClick={() => act('modify_track')}
                      />
                    </Stack.Item>
                  )}
                  <Stack.Item>
                    <Box
                      inline
                      bold
                      ml={0.5}
                      color={emagged ? 'bad' : playing ? 'good' : 'label'}
                    >
                      {emagged ? 'OVERDRIVE' : playing ? 'PLAYING' : 'STANDBY'}
                    </Box>
                  </Stack.Item>
                </Stack>
              }
            >
              <Stack align="center" g={1.25}>
                <Stack.Item>
                  <DeckVisualizer
                    playing={Boolean(playing)}
                    volume={volume}
                    volumeMax={volume_max}
                    trackIndex={index}
                    emagged={Boolean(emagged)}
                    onTogglePlay={() => act(playing ? 'stop' : 'play')}
                  />
                </Stack.Item>

                <Stack.Item grow>
                  <PlaybackControls onToggleMute={handleMuteToggle} />
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          <Stack.Item grow>
            <Section
              fill
              scrollable
              title="Library"
              buttons={
                <Stack align="center">
                  <Stack.Item>
                    <Input
                      placeholder="Filter title or artist..."
                      value={searchText}
                      onInput={(e, val) => setSearchText(val)}
                      width="165px"
                    />
                  </Stack.Item>
                  <Stack.Item>
                    <Button
                      icon="sort-alpha-down"
                      selected={sortAlpha}
                      tooltip="Sort alphabetically"
                      ml={0.5}
                      onClick={() => setSortAlpha(!sortAlpha)}
                    />
                  </Stack.Item>
                  <Stack.Item>
                    <Box inline color="label" ml={1}>
                      {displayedTracks.length} / {tracks.length}
                    </Box>
                  </Stack.Item>
                </Stack>
              }
            >
              {displayedTracks.length === 0 ? (
                <NoticeBox>No matching tracks found.</NoticeBox>
              ) : (
                <Table>
                  {displayedTracks.map((t) => {
                    const isCurrent = t.index === index;
                    return (
                      <Table.Row key={t.index} className="candystripe">
                        <Table.Cell verticalAlign="middle" p={0.25}>
                          <Button
                            fluid
                            ellipsis
                            textAlign="left"
                            color={
                              isCurrent && playing ? 'good' : 'transparent'
                            }
                            selected={isCurrent && !playing}
                            icon={
                              isCurrent && playing
                                ? 'volume-up'
                                : isCurrent
                                  ? 'play'
                                  : undefined
                            }
                            onClick={() => act('track', { index: t.index })}
                          >
                            {`${String(t.index).padStart(2, '0')} · ${t.title}`}
                          </Button>
                        </Table.Cell>
                        <Table.Cell
                          collapsing
                          verticalAlign="middle"
                          textAlign="right"
                          pr={0.75}
                        >
                          <Box
                            inline
                            color={t.is_tape ? 'average' : 'label'}
                            fontSize="11px"
                          >
                            {t.is_tape ? 'Cassette' : t.author || ''}
                          </Box>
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
