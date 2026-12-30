import {
  Box,
  Button,
  ColorBox,
  LabeledList,
  NumberInput,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type Channel = {
  chan: string;
  display_name: string;
  chan_span?: string;
  secure_channel?: number;
  sec_channel_listen?: number;
};

type IntercomData = {
  mic_status: boolean;
  speaker: boolean;
  mic_cut: boolean;
  spk_cut: boolean;
  freq: string;
  default_freq: string | null;
  rawfreq: string;
  min_freq?: number;
  max_freq?: number;
  use_synd_mode: boolean;
  channels: Channel[];
};

const SPAN_COLORS: Record<string, string> = {
  radio: '#008000',
  deptradio: '#993399',
  comradio: '#395A9A',
  syndradio: '#6D3F40',
  centradio: '#5C5C8A',
  airadio: '#FF00FF',
  secradio: '#A30000',
  engradio: '#A66300',
  medradio: '#008160',
  sciradio: '#993399',
  supradio: '#7F6539',
  srvradio: '#6eaa2c',
  seciradio: '#935050',
  mediradio: '#509190',
  hailradio: '#cc00aa',
  exampleradio: '#FF00FF',
  voxradio: '#f32b06',
  bearcatradio: '#590e2d',
  colonyradio: '#ceaf3e',
  verneradio: '#738465',
};

export const Intercom = () => {
  const { act, data } = useBackend<IntercomData>();
  const {
    mic_status,
    speaker,
    mic_cut,
    spk_cut,
    freq,
    default_freq,
    rawfreq,
    min_freq = 1441,
    max_freq = 1489,
    use_synd_mode,
    channels = [],
  } = data;

  const numericFreq = Number(rawfreq) || min_freq;
  const tunedChannel = channels.find(
    (ch) => !ch.secure_channel && String(ch.chan) === String(rawfreq),
  );
  const tuneTo = (khzValue: number) => {
    const adjusted =
      min_freq + 2 * Math.round((Math.round(khzValue * 10) - min_freq) / 2);
    const clamped = Math.max(min_freq, Math.min(max_freq, adjusted));
    if (clamped !== numericFreq) {
      act('freq', { target: clamped });
    }
  };

  return (
    <Window
      width={360}
      height={
        channels.length > 0
          ? Math.min(460, 196 + channels.length * 26)
          : 190
      }
      theme={use_synd_mode ? 'syndicate' : undefined}
    >
      <Window.Content>
        <Stack fill vertical>
          <Stack.Item>
            <Section title="Transceiver">
              <LabeledList>
                <LabeledList.Item label="Microphone">
                  {mic_cut ? (
                    <Box color="bad">Wire Cut</Box>
                  ) : (
                    <>
                      <Button
                        content="On"
                        selected={mic_status}
                        onClick={() => !mic_status && act('talk')}
                      />
                      <Button
                        content="Off"
                        color={!mic_status ? 'bad' : undefined}
                        onClick={() => mic_status && act('talk')}
                      />
                    </>
                  )}
                </LabeledList.Item>
                <LabeledList.Item label="Speaker">
                  {spk_cut ? (
                    <Box color="bad">Wire Cut</Box>
                  ) : (
                    <>
                      <Button
                        content="On"
                        selected={speaker}
                        onClick={() => !speaker && act('listen')}
                      />
                      <Button
                        content="Off"
                        color={!speaker ? 'bad' : undefined}
                        onClick={() => speaker && act('listen')}
                      />
                    </>
                  )}
                </LabeledList.Item>
                <LabeledList.Item label="Frequency">
                  <Stack align="center" g={0.5}>
                    <Stack.Item>
                      <NumberInput
                        animated
                        value={Number(freq)}
                        minValue={min_freq / 10}
                        maxValue={max_freq / 10}
                        step={0.2}
                        stepPixelSize={10}
                        width="72px"
                        unit="kHz"
                        format={(value) => value.toFixed(1)}
                        onChange={tuneTo}
                      />
                    </Stack.Item>
                    {!!default_freq && (
                      <Stack.Item>
                        <Button
                          icon="undo"
                          content={default_freq}
                          tooltip="Reset to default frequency"
                          onClick={() => act('default_freq')}
                        />
                      </Stack.Item>
                    )}
                    {tunedChannel && (
                      <Stack.Item>
                        <Box color="label">[{tunedChannel.display_name}]</Box>
                      </Stack.Item>
                    )}
                  </Stack>
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>
          {channels.length > 0 && (
            <Stack.Item grow minHeight={0}>
              <Section fill scrollable title="Channels">
                <LabeledList>
                  {channels.map((channel) => {
                    const isTuned =
                      !channel.secure_channel &&
                      String(rawfreq) === String(channel.chan);
                    const chanFreq = Number(channel.chan);
                    const freqLabel =
                      Number.isFinite(chanFreq) && chanFreq > 0
                        ? `${(chanFreq / 10).toFixed(1)} kHz`
                        : null;
                    return (
                      <LabeledList.Item
                        key={channel.chan}
                        label={channel.display_name}
                      >
                        <Stack align="center" g={0.75}>
                          <Stack.Item shrink={0}>
                            <ColorBox
                              color={
                                (channel.chan_span &&
                                  SPAN_COLORS[channel.chan_span]) ||
                                '#008000'
                              }
                            />
                          </Stack.Item>
                          <Stack.Item shrink={0}>
                            {channel.secure_channel ? (
                              <>
                                <Button
                                  content="On"
                                  selected={!channel.sec_channel_listen}
                                  onClick={() =>
                                    act('listen', { ch_name: channel.chan })
                                  }
                                />
                                <Button
                                  content="Off"
                                  color={
                                    channel.sec_channel_listen
                                      ? 'bad'
                                      : undefined
                                  }
                                  onClick={() =>
                                    act('listen', { ch_name: channel.chan })
                                  }
                                />
                              </>
                            ) : (
                              <Button
                                minWidth="56px"
                                textAlign="center"
                                content={isTuned ? 'Tuned' : 'Tune'}
                                selected={isTuned}
                                onClick={() =>
                                  act('spec_freq', { freq: channel.chan })
                                }
                              />
                            )}
                          </Stack.Item>
                          {!channel.secure_channel && freqLabel && (
                            <Stack.Item>
                              <Box color="label">{freqLabel}</Box>
                            </Stack.Item>
                          )}
                        </Stack>
                      </LabeledList.Item>
                    );
                  })}
                </LabeledList>
              </Section>
            </Stack.Item>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};
