import { useBackend } from '../backend';
import {
  Box,
  Button,
  LabeledList,
  NumberInput,
  ProgressBar,
  Section,
  Stack,
} from '../components';
import { Window } from '../layouts';

type Channel = {
  chan: string;
  display_name: string;
  secure_channel?: number;
  sec_channel_listen?: number;
};

type RadioData = {
  has_power: boolean;
  power: boolean;
  has_cell: boolean;
  charge: number | null;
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
  has_loudspeaker?: boolean;
  loudspeaker?: boolean;
  has_subspace?: boolean;
  subspace?: boolean;
  channels: Channel[];
};

export const Radio = (props, context) => {
  const { act, data } = useBackend<RadioData>(context);
  const {
    has_power,
    power,
    has_cell,
    charge,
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
    has_loudspeaker,
    loudspeaker,
    has_subspace,
    subspace,
    channels = [],
  } = data;
  const tuned = channels.find(
    (channel) =>
      !channel.secure_channel && String(channel.chan) === String(rawfreq)
  );
  const tune = (_, value: number) => {
    const adjusted =
      min_freq + 2 * Math.round((Math.round(value * 10) - min_freq) / 2);
    const delta = adjusted - Number(rawfreq);
    if (delta) act('freq', { delta });
  };

  return (
    <Window
      width={350}
      height={Math.min(
        520,
        108 +
          (has_power ? 52 : 0) +
          (has_subspace || has_loudspeaker ? 26 : 0) +
          (channels.length ? channels.length * 25 + 16 : 0)
      )}
      theme={use_synd_mode ? 'syndicate' : undefined}
    >
      <Window.Content scrollable>
        <Section>
          <LabeledList>
            <LabeledList.Item label="Frequency">
              <NumberInput
                value={Number(freq)}
                minValue={min_freq / 10}
                maxValue={max_freq / 10}
                step={0.2}
                stepPixelSize={10}
                width="70px"
                unit="kHz"
                format={(value) => value.toFixed(1)}
                onChange={tune}
              />
              {Boolean(default_freq) && (
                <Button
                  ml={0.5}
                  icon="undo"
                  tooltip={`Reset to ${default_freq} kHz`}
                  onClick={() => act('default_freq')}
                />
              )}
              {tuned && (
                <Box inline ml={1} color="label">
                  [{tuned.display_name}]
                </Box>
              )}
            </LabeledList.Item>
            <LabeledList.Item label="Audio">
              <Button
                icon={speaker ? 'volume-up' : 'volume-mute'}
                selected={speaker}
                disabled={spk_cut}
                tooltip={spk_cut ? 'Speaker wire cut' : 'Toggle speaker'}
                onClick={() => act('listen')}
              />
              <Button
                icon={mic_status ? 'microphone' : 'microphone-slash'}
                selected={mic_status}
                disabled={mic_cut}
                tooltip={mic_cut ? 'Microphone wire cut' : 'Toggle microphone'}
                onClick={() => act('talk')}
              />
            </LabeledList.Item>
            {Boolean(has_subspace || has_loudspeaker) && (
              <LabeledList.Item label="Modes">
                {Boolean(has_subspace) && (
                  <Button
                    icon="broadcast-tower"
                    selected={subspace}
                    onClick={() => act('mode', { mode: subspace ? 0 : 1 })}
                  >
                    Subspace
                  </Button>
                )}
                {Boolean(has_loudspeaker) && (
                  <Button
                    icon="bullhorn"
                    selected={loudspeaker}
                    onClick={() =>
                      act('shutup', { shutup: loudspeaker ? 1 : 0 })
                    }
                  >
                    Loudspeaker
                  </Button>
                )}
              </LabeledList.Item>
            )}
            {Boolean(has_power) && (
              <>
                <LabeledList.Item label="Power">
                  <Button
                    icon="power-off"
                    selected={power}
                    disabled={!power && !has_cell}
                    onClick={() => act('power')}
                  >
                    {power ? 'On' : 'Off'}
                  </Button>
                </LabeledList.Item>
                <LabeledList.Item label="Battery">
                  {has_cell && charge !== null ? (
                    <ProgressBar
                      value={charge / 100}
                      ranges={{
                        good: [0.5, 1],
                        average: [0.2, 0.5],
                        bad: [0, 0.2],
                      }}
                    >
                      {charge}%
                    </ProgressBar>
                  ) : (
                    <Box color="bad">No battery</Box>
                  )}
                </LabeledList.Item>
              </>
            )}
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
                        <Button
                          icon="walkie-talkie"
                          selected={channel === tuned}
                          tooltip={`Tune to ${channel.display_name}`}
                          onClick={() =>
                            act('spec_freq', { freq: channel.chan })
                          }
                        >
                          {channel.display_name}
                        </Button>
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
