import {
  Box,
  Button,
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
  radio: 'green',
  deptradio: 'purple',
  comradio: 'blue',
  syndradio: 'red',
  centradio: 'teal',
  airadio: 'pink',
  secradio: 'red',
  engradio: 'orange',
  medradio: 'teal',
  sciradio: 'purple',
  supradio: 'brown',
  srvradio: 'olive',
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

  const height = 115 + (channels.length > 0 ? channels.length * 25 + 16 : 0);

  return (
    <Window
      width={330}
      height={Math.min(460, height)}
      theme={use_synd_mode ? 'syndicate' : undefined}
    >
      <Window.Content scrollable>
        <Section>
          <LabeledList>
            <LabeledList.Item label="Frequency">
              <NumberInput
                animated
                unit="kHz"
                step={0.2}
                stepPixelSize={10}
                minValue={min_freq / 10}
                maxValue={max_freq / 10}
                value={Number(freq)}
                format={(value) => value.toFixed(1)}
                onChange={tuneTo}
              />
              {!!default_freq && (
                <Button
                  ml={0.5}
                  icon="undo"
                  tooltip={`Reset to ${default_freq} kHz`}
                  onClick={() => act('default_freq')}
                />
              )}
              {tunedChannel && (
                <Box
                  inline
                  color={
                    (tunedChannel.chan_span &&
                      SPAN_COLORS[tunedChannel.chan_span]) ||
                    'green'
                  }
                  ml={1}
                >
                  [{tunedChannel.display_name}]
                </Box>
              )}
            </LabeledList.Item>
            <LabeledList.Item label="Audio">
              <Button
                textAlign="center"
                width="37px"
                icon={speaker ? 'volume-up' : 'volume-mute'}
                selected={Boolean(speaker) && !spk_cut}
                disabled={Boolean(spk_cut)}
                tooltip={spk_cut ? 'Speaker wire cut' : 'Toggle speaker'}
                onClick={() => act('listen')}
              />
              <Button
                textAlign="center"
                width="37px"
                icon={mic_status ? 'microphone' : 'microphone-slash'}
                selected={Boolean(mic_status) && !mic_cut}
                disabled={Boolean(mic_cut)}
                tooltip={mic_cut ? 'Microphone wire cut' : 'Toggle microphone'}
                onClick={() => act('talk')}
              />
            </LabeledList.Item>
            {channels.length > 0 && (
              <LabeledList.Item label="Channels">
                <Stack vertical>
                  {channels.map((channel) => (
                    <Stack.Item key={channel.chan}>
                      {channel.secure_channel ? (
                        <Button.Checkbox
                          checked={!channel.sec_channel_listen}
                          onClick={() =>
                            act('listen', { ch_name: channel.chan })
                          }
                        >
                          {channel.display_name}
                        </Button.Checkbox>
                      ) : (
                        <Button.Checkbox
                          checked={String(rawfreq) === String(channel.chan)}
                          onClick={() =>
                            act('spec_freq', { freq: channel.chan })
                          }
                        >
                          {channel.display_name}
                        </Button.Checkbox>
                      )}
                    </Stack.Item>
                  ))}
                </Stack>
              </LabeledList.Item>
            )}
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
