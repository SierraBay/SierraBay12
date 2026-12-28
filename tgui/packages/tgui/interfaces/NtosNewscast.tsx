import { useState } from 'react';
import {
  Box,
  Button,
  Icon,
  Input,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { sanitizeText } from '../sanitize';

type FeedChannel = {
  ref: string;
  id: number;
  name: string;
  author: string;
  admin: BooleanLike;
  censored: BooleanLike;
  story_count?: number;
};

type FeedStory = {
  story_ref: string;
  author: string;
  body: string;
  timestamp: string;
  message_type?: string | null;
  caption?: string | null;
  photo: string | null;
};

type NtosNewscastData = NTOSData & {
  has_network?: BooleanLike;
  notifs_enabled?: BooleanLike;
  prog_state?: number;
  company_name?: string;
  station_name?: string;
  channels?: FeedChannel[];
  active_channel?: FeedChannel | null;
  active_stories?: FeedStory[];
};

const NEWSCAST_VIEW_CHANNEL = 2;

export const NtosNewscast = () => {
  const { act, data } = useBackend<NtosNewscastData>();
  const [filterText, setFilterText] = useState('');

  const {
    has_network,
    notifs_enabled,
    prog_state = 1,
    company_name = 'Nanotrasen',
    station_name = 'the station',
    channels = [],
    active_channel = null,
    active_stories = [],
    PC_stationdate,
    PC_stationtime,
  } = data;

  const isViewingChannel =
    prog_state === NEWSCAST_VIEW_CHANNEL && Boolean(active_channel);

  const query = filterText.trim().toLowerCase();
  const filteredChannels = query
    ? channels.filter(
        (channel) =>
          channel.name?.toLowerCase().includes(query) ||
          channel.author?.toLowerCase().includes(query),
      )
    : channels;

  return (
    <NtosWindow width={600} height={620}>
      <NtosWindow.Content scrollable>
        <Stack vertical fill>
          {!has_network ? (
            <Stack.Item>
              <NoticeBox danger>
                <Box bold fontSize={1.1} mb={0.5}>
                  NO NETWORK FOUND
                </Box>
                <Box>
                  Couldn&apos;t fetch news data from a feed network. Ensure you
                  have a connection to NTNet and there is a network broadcaster
                  in your sector.
                </Box>
              </NoticeBox>
            </Stack.Item>
          ) : (
            <>
              <Stack.Item>
                <Section
                  title={
                    isViewingChannel && active_channel
                      ? `Newscast — ${active_channel.name}`
                      : 'Newscast'
                  }
                  buttons={
                    <Stack align="center">
                      {isViewingChannel && (
                        <Stack.Item>
                          <Button
                            icon="arrow-left"
                            onClick={() => act('return_to_home')}
                          >
                            Return
                          </Button>
                        </Stack.Item>
                      )}
                      <Stack.Item>
                        <Button
                          icon={notifs_enabled ? 'bell' : 'bell-slash'}
                          selected={Boolean(notifs_enabled)}
                          onClick={() => act('toggle_notifs')}
                        >
                          {notifs_enabled
                            ? 'Notifications: On'
                            : 'Notifications: Off'}
                        </Button>
                      </Stack.Item>
                    </Stack>
                  }
                >
                  <Stack align="center" justify="space-between">
                    <Stack.Item>
                      <Box color="good">
                        <Icon name="signal" mr={1} />
                        Interface and networks operational.
                      </Box>
                    </Stack.Item>
                    {(Boolean(PC_stationdate) || Boolean(PC_stationtime)) && (
                      <Stack.Item>
                        <Box color="label">
                          {PC_stationdate} {PC_stationtime}
                        </Box>
                      </Stack.Item>
                    )}
                  </Stack>
                </Section>
              </Stack.Item>

              {isViewingChannel && active_channel ? (
                <Stack.Item grow>
                  <Section
                    fill
                    scrollable
                    title={active_channel.name}
                    buttons={
                      <Box color="label">
                        Created by {active_channel.author}
                      </Box>
                    }
                  >
                    {active_channel.censored ? (
                      <NoticeBox danger>
                        <Box bold fontSize={1.1} mb={0.5}>
                          CHANNEL LOCKED
                        </Box>
                        <Box mb={1}>
                          This channel has been deemed as threatening to the
                          welfare of {station_name}, and marked with a{' '}
                          {company_name} D-Notice.
                        </Box>
                        <Box>
                          Stories may not be published or viewed while the
                          D-Notice is in effect. For further information, please
                          contact the network administrator or a security
                          representative.
                        </Box>
                      </NoticeBox>
                    ) : active_stories.length === 0 ? (
                      <NoticeBox>
                        This network has submitted no stories during the current
                        time slot. Please use network-specific sites, apps, and
                        archives to access stories submitted outside of this time
                        slot.
                      </NoticeBox>
                    ) : (
                      <Stack vertical>
                        {active_stories.map((story) => (
                          <Stack.Item key={story.story_ref}>
                            <Section
                              title={`${story.message_type || 'Story'} by ${
                                story.author
                              }`}
                              buttons={
                                <Box color="label">{story.timestamp}</Box>
                              }
                            >
                              <Box
                                preserveWhitespace
                                mb={story.photo ? 1 : 0}
                                dangerouslySetInnerHTML={{
                                  __html: sanitizeText(story.body || ''),
                                }}
                              />
                              {Boolean(story.photo) && (
                                <Box>
                                  <img
                                    className="Newscaster__photo"
                                    src={`data:image/png;base64,${story.photo}`}
                                    alt={story.caption || 'Attached photo'}
                                  />
                                  {Boolean(story.caption) && (
                                    <Box bold mt={0.5}>
                                      {story.caption}
                                    </Box>
                                  )}
                                </Box>
                              )}
                            </Section>
                          </Stack.Item>
                        ))}
                      </Stack>
                    )}
                  </Section>
                </Stack.Item>
              ) : (
                <Stack.Item grow>
                  <Section
                    fill
                    scrollable
                    title={`Connected Channels (${filteredChannels.length})`}
                    buttons={
                      <Input
                        width="200px"
                        placeholder="Filter channels..."
                        value={filterText}
                        onInput={(_, val) => setFilterText(val)}
                        onChange={(_, val) => setFilterText(val)}
                      />
                    }
                  >
                    {channels.length === 0 ? (
                      <NoticeBox danger>
                        <Box bold fontSize={1.1} mb={0.5}>
                          NO CHANNELS FOUND
                        </Box>
                        <Box>
                          Couldn&apos;t locate any channels on the local NTNet
                          instance. Please try again in a few minutes.
                        </Box>
                      </NoticeBox>
                    ) : filteredChannels.length === 0 ? (
                      <NoticeBox>No channels match your filter.</NoticeBox>
                    ) : (
                      <Stack vertical>
                        {filteredChannels.map((channel) => (
                          <Stack.Item key={channel.ref}>
                            <Button
                              fluid
                              textAlign="left"
                              color={channel.censored ? 'bad' : undefined}
                              onClick={() =>
                                act('view_channel', { ref: channel.ref })
                              }
                            >
                              <Stack align="center" justify="space-between">
                                <Stack.Item>
                                  <Icon
                                    name={
                                      channel.censored ? 'ban' : 'newspaper'
                                    }
                                    mr={1}
                                  />
                                  <Box inline bold>
                                    {channel.name}
                                  </Box>
                                  {Boolean(channel.author) && (
                                    <Box inline color="label" ml={1}>
                                      by {channel.author}
                                    </Box>
                                  )}
                                </Stack.Item>
                                <Stack.Item>
                                  {channel.censored ? (
                                    <Box inline bold color="bad">
                                      [D-NOTICE]
                                    </Box>
                                  ) : (
                                    channel.story_count !== undefined && (
                                      <Box inline color="label">
                                        {channel.story_count}{' '}
                                        {channel.story_count === 1
                                          ? 'story'
                                          : 'stories'}
                                      </Box>
                                    )
                                  )}
                                </Stack.Item>
                              </Stack>
                            </Button>
                          </Stack.Item>
                        ))}
                      </Stack>
                    )}
                  </Section>
                </Stack.Item>
              )}
            </>
          )}
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
