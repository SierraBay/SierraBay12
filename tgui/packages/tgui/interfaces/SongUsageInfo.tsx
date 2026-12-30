import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type SongUsageInfoData = {
  channels_left?: number;
  max_channels?: number;
  events_active?: number;
  max_events?: number;
  instrument_channels?: number;
  max_instrument_channels?: number;
};

export const SongUsageInfo = () => {
  const { data } = useBackend<SongUsageInfoData>();

  const maxChannels = Math.max(1, data.max_channels ?? 1);
  const maxEvents = Math.max(1, data.max_events ?? 1);
  const maxInstChannels = Math.max(1, data.max_instrument_channels ?? 1);

  const channelsLeft = Math.max(
    0,
    Math.min(data.channels_left ?? 0, maxChannels),
  );
  const eventsActive = Math.max(
    0,
    Math.min(data.events_active ?? 0, maxEvents),
  );
  const instChannels = Math.max(
    0,
    Math.min(data.instrument_channels ?? 0, maxInstChannels),
  );

  const channelsPct = Math.round((channelsLeft / maxChannels) * 100);
  const eventsPct = Math.round((eventsActive / maxEvents) * 100);
  const instPct = Math.round((instChannels / maxInstChannels) * 100);

  const overloaded = eventsPct >= 80 || channelsPct <= 15;

  return (
    <Window width={460} height={225}>
      <Window.Content>
        <Stack vertical fill g={0.6}>
          <Stack.Item grow>
            <Section
              fill
              title="Audio Resource Usage"
              buttons={
                <Button
                  icon={overloaded ? 'exclamation-triangle' : 'check-circle'}
                  color={overloaded ? 'bad' : 'good'}
                  content={overloaded ? 'High Load' : 'Nominal'}
                />
              }
            >
              <LabeledList>
                <LabeledList.Item label="Global Channels Free">
                  <ProgressBar
                    value={channelsLeft}
                    maxValue={maxChannels}
                    ranges={{
                      bad: [0, maxChannels * 0.15],
                      average: [maxChannels * 0.15, maxChannels * 0.4],
                      good: [maxChannels * 0.4, maxChannels],
                    }}
                  >
                    {`${channelsLeft} / ${maxChannels} (${channelsPct}%)`}
                  </ProgressBar>
                </LabeledList.Item>
                <LabeledList.Item label="Instrument Channels">
                  <ProgressBar
                    value={instChannels}
                    maxValue={maxInstChannels}
                    ranges={{
                      bad: [0, maxInstChannels * 0.15],
                      average: [maxInstChannels * 0.15, maxInstChannels * 0.4],
                      good: [maxInstChannels * 0.4, maxInstChannels],
                    }}
                  >
                    {`${instChannels} / ${maxInstChannels} (${instPct}%)`}
                  </ProgressBar>
                </LabeledList.Item>
                <LabeledList.Item label="Active Events">
                  <ProgressBar
                    value={eventsActive}
                    maxValue={maxEvents}
                    ranges={{
                      good: [0, maxEvents * 0.5],
                      average: [maxEvents * 0.5, maxEvents * 0.8],
                      bad: [maxEvents * 0.8, maxEvents],
                    }}
                  >
                    {`${eventsActive} / ${maxEvents} (${eventsPct}%)`}
                  </ProgressBar>
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          {overloaded && (
            <Stack.Item>
              <NoticeBox danger fontSize="11px">
                <Box>
                  Resource limit nearly reached. Lower tempo, reduce sustain
                  duration, or pause playback to avoid dropped notes.
                </Box>
              </NoticeBox>
            </Stack.Item>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};
