import { Component } from 'inferno';
import { useBackend, useLocalState } from '../backend';
import {
  Box,
  Button,
  Input,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
} from '../components';
import { Window } from '../layouts';

type DiskInfo = {
  name: string;
  track_title: string | null;
  rewrites_left: number;
  rewrites_max: number;
  ruined: boolean;
  icon_state: string | null;
  icon: string | null;
};

type MusicWriterData = {
  writing: boolean;
  customer_name: string | null;
  cooldown: number;
  cooldown_max: number;
  holding_tape: boolean;
  disk: DiskInfo | null;
};

const TAPE_PALETTES: Record<
  string,
  { shell: string; stroke: string; strip: string; text: string }
> = {
  tape_blue: {
    shell: '#1b3a5c',
    stroke: '#3a72ab',
    strip: '#c9e0f5',
    text: '#13273d',
  },
  tape_red: {
    shell: '#5c1f24',
    stroke: '#a83d46',
    strip: '#f5cfd2',
    text: '#3d1316',
  },
  tape_yellow: {
    shell: '#594818',
    stroke: '#b59436',
    strip: '#f7ecc8',
    text: '#362b0b',
  },
  tape_purple: {
    shell: '#3d2459',
    stroke: '#7e4eb5',
    strip: '#e4d4f7',
    text: '#241436',
  },
  tape_white: {
    shell: '#323a46',
    stroke: '#607085',
    strip: '#dfe6ee',
    text: '#19212b',
  },
};

const formatDuration = (deciseconds: number): string => {
  const totalSeconds = Math.max(0, Math.ceil(deciseconds / 10));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return mins > 0 ? `${mins}m ${String(secs).padStart(2, '0')}s` : `${secs}s`;
};

type CassetteDeckBayProps = {
  disk: DiskInfo | null;
  writing: boolean;
  cooldown: number;
};

class CassetteDeckBay extends Component<
  CassetteDeckBayProps,
  { angle: number }
> {
  timer: ReturnType<typeof setInterval> | null = null;

  constructor(props: CassetteDeckBayProps) {
    super(props);
    this.state = { angle: 0 };
  }

  componentDidMount() {
    this.timer = setInterval(() => {
      if (this.props.writing) {
        this.setState((prev) => ({ angle: (prev.angle + 12) % 360 }));
      }
    }, 65);
  }

  componentWillUnmount() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  render() {
    const { disk, writing, cooldown } = this.props;
    const { angle } = this.state;
    const palette =
      (disk?.icon_state && TAPE_PALETTES[disk.icon_state]) ||
      TAPE_PALETTES.tape_white;

    return (
      <svg
        viewBox="0 0 360 92"
        width="100%"
        height="92"
        style={{
          display: 'block',
          background: '#0e131a',
          border: '1px solid #263140',
          'border-radius': '3px',
        }}
      >
        <rect
          x="10"
          y="8"
          width="340"
          height="76"
          rx="4"
          fill={disk ? palette.shell : '#121821'}
          stroke={disk ? palette.stroke : '#283344'}
          stroke-width="1.5"
          stroke-dasharray={disk ? undefined : '5 3'}
        />

        {disk ? (
          <g>
            {/* Label strip */}
            <rect
              x="24"
              y="14"
              width="312"
              height="20"
              rx="2"
              fill={palette.strip}
            />
            <rect
              x="24"
              y="30"
              width="312"
              height="4"
              fill={writing ? '#48b878' : cooldown > 0 ? '#d49b35' : '#4a7eb5'}
            />
            <text
              x="32"
              y="26"
              fill={palette.text}
              font-size="10.5"
              font-weight="700"
              font-family="Consolas, monospace"
            >
              {(disk.track_title || 'BLANK CASSETTE').slice(0, 38)}
            </text>

            {/* Reel window */}
            <rect
              x="76"
              y="40"
              width="208"
              height="30"
              rx="3"
              fill="#0b0f14"
              stroke="#1f2936"
              stroke-width="1"
            />
            <line
              x1="122"
              y1="55"
              x2="238"
              y2="55"
              stroke={writing ? '#78d4a0' : '#4d5d70'}
              stroke-width="2"
            />

            {[108, 252].map((cx) => (
              <g key={cx} transform={`translate(${cx}, 55)`}>
                <circle
                  r="11"
                  fill="#19212c"
                  stroke="#6f7f94"
                  stroke-width="1.5"
                />
                <g transform={`rotate(${angle})`}>
                  <line
                    x1="-7"
                    y1="0"
                    x2="7"
                    y2="0"
                    stroke="#b7c6d9"
                    stroke-width="1.5"
                  />
                  <line
                    x1="0"
                    y1="-7"
                    x2="0"
                    y2="7"
                    stroke="#b7c6d9"
                    stroke-width="1.5"
                  />
                </g>
                <circle r="3.5" fill="#0b0f14" />
              </g>
            ))}

            {/* Bottom tape bridge & write-protect tabs */}
            <polygon
              points="110,74 250,74 242,84 118,84"
              fill="#151b24"
              stroke="#2a3545"
              stroke-width="1"
            />
            <circle cx="136" cy="79" r="2" fill="#4f6075" />
            <circle cx="224" cy="79" r="2" fill="#4f6075" />
            <rect
              x="312"
              y="72"
              width="8"
              height="6"
              rx="1"
              fill={disk.rewrites_left > 0 ? '#5ac47f' : '#c94c4c'}
            />
            <rect
              x="323"
              y="72"
              width="8"
              height="6"
              rx="1"
              fill={disk.rewrites_left > 1 ? '#5ac47f' : '#26303d'}
            />
          </g>
        ) : (
          <g>
            <circle
              cx="114"
              cy="46"
              r="11"
              fill="#0c1017"
              stroke="#273242"
              stroke-width="1.5"
            />
            <circle
              cx="246"
              cy="46"
              r="11"
              fill="#0c1017"
              stroke="#273242"
              stroke-width="1.5"
            />
            <text
              x="180"
              y="50"
              text-anchor="middle"
              fill="#5a6c82"
              font-size="11"
              font-weight="700"
              font-family="Consolas, monospace"
            >
              EMPTY TAPE SLOT
            </text>
          </g>
        )}
      </svg>
    );
  }
}

export const MusicWriter = (props, context) => {
  const { act, data } = useBackend<MusicWriterData>(context);
  const {
    writing,
    customer_name,
    cooldown,
    cooldown_max = 1800,
    holding_tape,
    disk,
  } = data;

  const [trackTitle, setTrackTitle] = useLocalState<string>(
    context,
    'trackTitle',
    ''
  );

  const rewritesColor = !disk
    ? 'label'
    : disk.rewrites_left >= 2
      ? 'good'
      : disk.rewrites_left === 1
        ? 'average'
        : 'bad';

  return (
    <Window width={420} height={405}>
      <Window.Content>
        <Stack fill vertical>
          <Stack.Item>
            <Section
              title="Cassette Deck"
              buttons={
                disk ? (
                  <Button
                    icon="eject"
                    disabled={Boolean(writing)}
                    content="Eject"
                    onClick={() => act('eject')}
                  />
                ) : null
              }
            >
              <CassetteDeckBay
                disk={disk}
                writing={Boolean(writing)}
                cooldown={cooldown}
              />
            </Section>
          </Stack.Item>

          <Stack.Item grow>
            <Section fill title="Writer Control">
              {Boolean(writing) ? (
                <Stack fill vertical justify="space-between">
                  <Stack.Item>
                    <NoticeBox info>
                      Memory scan complete. Writing tune from{' '}
                      {customer_name || 'user'}&apos;s neural imprint... Please
                      stand still.
                    </NoticeBox>
                  </Stack.Item>
                  <Stack.Item>
                    <ProgressBar value={1} maxValue={1} color="good">
                      Writing Magnetic Tape...
                    </ProgressBar>
                  </Stack.Item>
                </Stack>
              ) : cooldown > 0 ? (
                <Stack fill vertical justify="space-between">
                  <Stack.Item>
                    <NoticeBox color="orange">
                      Recalibrating magnetic write head for the next session.
                    </NoticeBox>
                  </Stack.Item>
                  <Stack.Item>
                    <ProgressBar
                      value={cooldown}
                      maxValue={cooldown_max}
                      color="average"
                    >
                      Cooldown: {formatDuration(cooldown)}
                    </ProgressBar>
                  </Stack.Item>
                </Stack>
              ) : !disk ? (
                <Stack fill vertical justify="space-between">
                  <Stack.Item>
                    <NoticeBox info>
                      Please insert a music cassette into the drive slot.
                    </NoticeBox>
                  </Stack.Item>
                  {Boolean(holding_tape) && (
                    <Stack.Item>
                      <Button
                        fluid
                        icon="sign-in-alt"
                        color="good"
                        content="Insert Cassette From Hand"
                        onClick={() => act('insert')}
                      />
                    </Stack.Item>
                  )}
                </Stack>
              ) : (
                <Stack fill vertical justify="space-between">
                  <Stack.Item>
                    <LabeledList>
                      <LabeledList.Item label="Cassette">
                        <Stack align="center">
                          {Boolean(disk.icon) && (
                            <Stack.Item>
                              <img
                                src={`data:image/png;base64,${disk.icon}`}
                                style={{
                                  width: '20px',
                                  height: '20px',
                                  'vertical-align': 'middle',
                                  '-ms-interpolation-mode': 'nearest-neighbor',
                                  'image-rendering': 'pixelated',
                                }}
                              />
                            </Stack.Item>
                          )}
                          <Stack.Item>{disk.name}</Stack.Item>
                        </Stack>
                      </LabeledList.Item>
                      <LabeledList.Item label="Current Track">
                        {disk.track_title || (
                          <Box color="label">Blank / Unrecorded</Box>
                        )}
                      </LabeledList.Item>
                      <LabeledList.Item label="Rewrites Left">
                        <Box bold color={rewritesColor}>
                          {disk.rewrites_left} / {disk.rewrites_max}
                        </Box>
                      </LabeledList.Item>
                      <LabeledList.Item label="Track Label">
                        <Input
                          fluid
                          placeholder="Leave blank to prompt..."
                          value={trackTitle}
                          onInput={(_, val) => setTrackTitle(val)}
                          onChange={(_, val) => setTrackTitle(val)}
                        />
                      </LabeledList.Item>
                    </LabeledList>
                  </Stack.Item>
                  <Stack.Item>
                    <Button
                      fluid
                      icon="compact-disc"
                      color="good"
                      disabled={disk.rewrites_left <= 0}
                      content={
                        disk.rewrites_left > 0
                          ? `Write Cassette (${disk.rewrites_left} left)`
                          : 'No Rewrites Remaining'
                      }
                      onClick={() => {
                        act('write', { title: trackTitle });
                        setTrackTitle('');
                      }}
                    />
                  </Stack.Item>
                </Stack>
              )}
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
