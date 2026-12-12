import {
  Box,
  Button,
  ColorBox,
  LabeledList,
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
    use_synd_mode,
    channels = [],
  } = data;

  return (
    <Window
      width={380}
      height={channels.length > 0 ? 380 : 210}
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
                        selected={!mic_status}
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
                        selected={!speaker}
                        onClick={() => speaker && act('listen')}
                      />
                    </>
                  )}
                </LabeledList.Item>
                <LabeledList.Item label="Frequency">
                  <Stack align="center">
                    <Stack.Item width="55px" bold>
                      {freq}
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        content="--"
                        onClick={() => act('freq', { delta: -10 })}
                      />
                      <Button
                        content="-"
                        onClick={() => act('freq', { delta: -2 })}
                      />
                      <Button
                        content="+"
                        onClick={() => act('freq', { delta: 2 })}
                      />
                      <Button
                        content="++"
                        onClick={() => act('freq', { delta: 10 })}
                      />
                      {!!default_freq && (
                        <Button
                          ml={1}
                          content={default_freq}
                          tooltip="Reset to default frequency"
                          onClick={() => act('default_freq')}
                        />
                      )}
                    </Stack.Item>
                  </Stack>
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>
          {channels.length > 0 && (
            <Stack.Item grow>
              <Section fill scrollable title="Channels">
                <LabeledList>
                  {channels.map((channel) => (
                    <LabeledList.Item
                      key={channel.chan}
                      label={channel.display_name}
                    >
                      <Stack align="center">
                        <Stack.Item>
                          <ColorBox
                            mr={1}
                            color={
                              (channel.chan_span &&
                                SPAN_COLORS[channel.chan_span]) ||
                              '#008000'
                            }
                          />
                        </Stack.Item>
                        <Stack.Item>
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
                                selected={!!channel.sec_channel_listen}
                                onClick={() =>
                                  act('listen', { ch_name: channel.chan })
                                }
                              />
                            </>
                          ) : (
                            <Button
                              content="Switch"
                              selected={
                                String(rawfreq) === String(channel.chan)
                              }
                              onClick={() =>
                                act('spec_freq', { freq: channel.chan })
                              }
                            />
                          )}
                        </Stack.Item>
                      </Stack>
                    </LabeledList.Item>
                  ))}
                </LabeledList>
              </Section>
            </Stack.Item>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};
