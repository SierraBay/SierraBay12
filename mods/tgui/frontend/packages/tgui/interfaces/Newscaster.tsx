import { useState } from 'react';
import {
  Box,
  Button,
  Icon,
  Input,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
  Tabs,
  TextArea,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type FeedMessage = {
  index: number;
  ref: string;
  author: string;
  body: string;
  message_type: string;
  time_stamp: string;
  is_admin: boolean;
  caption: string;
  photo: string | null;
  body_censored: boolean;
  author_censored: boolean;
};

type FeedChannel = {
  ref: string;
  id: number;
  name: string;
  author: string;
  locked: boolean;
  censored: boolean;
  is_admin: boolean;
  views: number;
  can_post: boolean;
  author_censored: boolean;
  messages: FeedMessage[];
};

type WantedIssue = {
  criminal: string;
  description: string;
  prosecutor: string;
  is_admin: boolean;
  photo: string | null;
};

type NewscasterData = {
  unit_no: number;
  security_caster: boolean;
  scanned_user: string;
  paper_remaining: number;
  company_name: string;
  station_name: string;
  has_photo: boolean;
  photo_preview: string | null;
  channels: FeedChannel[];
  wanted_issue: WantedIssue | null;
  total_messages: number;
  active_channels: number;
};

export const Newscaster = () => {
  const { act, data } = useBackend<NewscasterData>();
  const {
    unit_no = 0,
    security_caster = false,
    scanned_user = 'Unknown',
    paper_remaining = 0,
    company_name = '',
    channels = [],
    wanted_issue = null,
    total_messages = 0,
    active_channels = 0,
  } = data;

  const [tab, setTab] = useState<string>('channels');
  const [selectedChannelRef, setSelectedChannelRef] = useState<string | null>(
    null,
  );
  const [storyChannelRef, setStoryChannelRef] = useState<string | null>(null);
  const [storyBody, setStoryBody] = useState<string>('');
  const [newChannelName, setNewChannelName] = useState<string>('');
  const [newChannelLocked, setNewChannelLocked] = useState<boolean>(false);
  const [wantedCriminal, setWantedCriminal] = useState<string>('');
  const [wantedDesc, setWantedDesc] = useState<string>('');
  const [censorChannelRef, setCensorChannelRef] = useState<string | null>(null);

  const selectedChannel =
    channels.find((c) => c.ref === selectedChannelRef) || null;
  const censorChannel =
    channels.find((c) => c.ref === censorChannelRef) || null;
  const writableChannels = channels.filter((c) => c.can_post);
  const effectiveStoryRef =
    writableChannels.find((c) => c.ref === storyChannelRef)?.ref ||
    writableChannels[0]?.ref ||
    null;

  return (
    <Window width={640} height={560}>
      <Window.Content>
        <Stack fill vertical>
          <Stack.Item>
            <Section
              title={`Newscaster Unit #${unit_no}`}
              buttons={
                <Stack align="center">
                  <Stack.Item>
                    <Box inline color="label" mr={1}>
                      ID:{' '}
                      <Box
                        inline
                        bold
                        color={scanned_user === 'Unknown' ? 'bad' : 'good'}
                      >
                        {scanned_user}
                      </Box>
                    </Box>
                  </Stack.Item>
                  <Stack.Item>
                    <Button
                      icon="sync"
                      content="Re-scan"
                      onClick={() => act('rescan')}
                    />
                  </Stack.Item>
                </Stack>
              }
            >
              {Boolean(wanted_issue) && (
                <NoticeBox danger mb={1}>
                  <Stack align="center" justify="space-between">
                    <Stack.Item>
                      <b>WANTED: {wanted_issue!.criminal}</b> —{' '}
                      {wanted_issue!.description}
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="exclamation-triangle"
                        color="bad"
                        content="View Wanted"
                        onClick={() => setTab('wanted')}
                      />
                    </Stack.Item>
                  </Stack>
                </NoticeBox>
              )}
              <Tabs fluid>
                <Tabs.Tab
                  icon="newspaper"
                  selected={tab === 'channels'}
                  onClick={() => setTab('channels')}
                >
                  News
                </Tabs.Tab>
                <Tabs.Tab
                  icon="pen"
                  selected={tab === 'post'}
                  onClick={() => setTab('post')}
                >
                  Post Story
                </Tabs.Tab>
                <Tabs.Tab
                  icon="plus-circle"
                  selected={tab === 'create'}
                  onClick={() => setTab('create')}
                >
                  New Channel
                </Tabs.Tab>
                <Tabs.Tab
                  icon="print"
                  selected={tab === 'print'}
                  onClick={() => setTab('print')}
                >
                  Print
                </Tabs.Tab>
                {Boolean(wanted_issue) && (
                  <Tabs.Tab
                    icon="exclamation-triangle"
                    selected={tab === 'wanted'}
                    onClick={() => setTab('wanted')}
                  >
                    Wanted
                  </Tabs.Tab>
                )}
                {Boolean(security_caster) && (
                  <Tabs.Tab
                    icon="shield-alt"
                    selected={tab === 'security'}
                    onClick={() => setTab('security')}
                  >
                    Security
                  </Tabs.Tab>
                )}
              </Tabs>
            </Section>
          </Stack.Item>

          {tab === 'channels' && (
            <Stack.Item grow minHeight={0}>
              <Stack fill>
                <Stack.Item basis="190px" shrink={0} minHeight={0}>
                  <Section fill scrollable title="Channels">
                    {channels.length === 0 ? (
                      <Box color="label">No channels</Box>
                    ) : (
                      <Stack vertical g={0.5}>
                        {channels.map((channel) => (
                          <Stack.Item key={channel.ref}>
                            <Button
                              fluid
                              textAlign="left"
                              selected={selectedChannelRef === channel.ref}
                              tooltip={channel.name}
                              onClick={() => {
                                if (selectedChannelRef !== channel.ref) {
                                  setSelectedChannelRef(channel.ref);
                                  act('view_channel', {
                                    channel_ref: channel.ref,
                                  });
                                }
                              }}
                            >
                              <Stack align="center" g={0.75}>
                                <Stack.Item shrink={0}>
                                  <Icon
                                    name={
                                      channel.censored ? 'ban' : 'newspaper'
                                    }
                                  />
                                </Stack.Item>
                                <Stack.Item grow minWidth={0}>
                                  <Box
                                    overflow="hidden"
                                    style={{
                                      whiteSpace: 'nowrap',
                                      textOverflow: 'ellipsis',
                                    }}
                                  >
                                    {channel.name}
                                  </Box>
                                </Stack.Item>
                              </Stack>
                            </Button>
                          </Stack.Item>
                        ))}
                      </Stack>
                    )}
                  </Section>
                </Stack.Item>
                <Stack.Item grow basis={0} minWidth={0} minHeight={0}>
                  {selectedChannel ? (
                    <FeedChannelContent
                      channel={selectedChannel}
                      companyName={company_name}
                      onPost={() => {
                        setStoryChannelRef(selectedChannel.ref);
                        setTab('post');
                      }}
                    />
                  ) : (
                    <Section fill title="Feed">
                      <NoticeBox>
                        {channels.length
                          ? 'Select a channel to read its stories.'
                          : 'No local feeds available.'}
                      </NoticeBox>
                    </Section>
                  )}
                </Stack.Item>
              </Stack>
            </Stack.Item>
          )}

          {tab === 'post' && (
            <Stack.Item grow>
              <Section fill scrollable title="Submit New Feed Story">
                {scanned_user === 'Unknown' && (
                  <NoticeBox danger mb={1}>
                    Unverified user: equip an ID card and click Re-scan to post
                    stories.
                  </NoticeBox>
                )}
                <LabeledList>
                  <LabeledList.Item label="Channel">
                    {writableChannels.length === 0 ? (
                      <Box color="bad">No writable channels available.</Box>
                    ) : (
                      writableChannels.map((ch) => (
                        <Button
                          key={ch.ref}
                          content={ch.name}
                          selected={effectiveStoryRef === ch.ref}
                          onClick={() => setStoryChannelRef(ch.ref)}
                        />
                      ))
                    )}
                  </LabeledList.Item>
                  <LabeledList.Item label="Story">
                    <TextArea
                      fluid
                      height="140px"
                      value={storyBody}
                      placeholder="Write your feed story..."
                      onInput={(_, val) => setStoryBody(val)}
                      onChange={(_, val) => setStoryBody(val)}
                    />
                  </LabeledList.Item>
                  <LabeledList.Item label="Photo">
                    <Stack vertical>
                      <Stack.Item>
                        {data.has_photo ? (
                          <Button
                            icon="trash"
                            color="bad"
                            content="Remove Attached Photo"
                            onClick={() => act('clear_photo')}
                          />
                        ) : (
                          <Button
                            icon="camera"
                            content="Attach Photo From Hand"
                            onClick={() => act('attach_photo')}
                          />
                        )}
                      </Stack.Item>
                      {Boolean(data.photo_preview) && (
                        <Stack.Item>
                          <img
                            className="Newscaster__photo Newscaster__photo--preview"
                            src={`data:image/png;base64,${data.photo_preview}`}
                            alt="Attached photo preview"
                          />
                        </Stack.Item>
                      )}
                    </Stack>
                  </LabeledList.Item>
                  <LabeledList.Item label="">
                    <Button
                      icon="paper-plane"
                      color="good"
                      content="Submit Story"
                      disabled={
                        !effectiveStoryRef ||
                        !storyBody.trim() ||
                        scanned_user === 'Unknown'
                      }
                      onClick={() => {
                        act('submit_story', {
                          channel_ref: effectiveStoryRef,
                          body: storyBody,
                        });
                        setStoryBody('');
                        setTab('channels');
                      }}
                    />
                  </LabeledList.Item>
                </LabeledList>
              </Section>
            </Stack.Item>
          )}

          {tab === 'create' && (
            <Stack.Item grow>
              <Section fill title="Create Feed Channel">
                {scanned_user === 'Unknown' && (
                  <NoticeBox danger mb={1}>
                    Unverified user: equip an ID card and click Re-scan to
                    create a channel.
                  </NoticeBox>
                )}
                <LabeledList>
                  <LabeledList.Item label="Channel Name">
                    <Input
                      fluid
                      value={newChannelName}
                      placeholder="Enter channel name..."
                      onInput={(_, val) => setNewChannelName(val)}
                      onChange={(_, val) => setNewChannelName(val)}
                    />
                  </LabeledList.Item>
                  <LabeledList.Item label="Author">
                    <Box bold>{scanned_user}</Box>
                  </LabeledList.Item>
                  <LabeledList.Item label="Public Feeds">
                    <Button
                      icon={newChannelLocked ? 'lock' : 'unlock'}
                      color={newChannelLocked ? 'average' : 'good'}
                      content={
                        newChannelLocked
                          ? 'NO (Author Only)'
                          : 'YES (Public Submissions)'
                      }
                      onClick={() => setNewChannelLocked(!newChannelLocked)}
                    />
                  </LabeledList.Item>
                  <LabeledList.Item label="">
                    <Button.Confirm
                      icon="plus"
                      color="good"
                      content="Create Channel"
                      confirmContent="Confirm Creation?"
                      disabled={
                        !newChannelName.trim() || scanned_user === 'Unknown'
                      }
                      onClick={() => {
                        act('create_channel', {
                          name: newChannelName,
                          locked: newChannelLocked ? 1 : 0,
                        });
                        setNewChannelName('');
                        setTab('channels');
                      }}
                    />
                  </LabeledList.Item>
                </LabeledList>
              </Section>
            </Stack.Item>
          )}

          {tab === 'print' && (
            <Stack.Item grow>
              <Section fill title="Print Newspaper">
                <LabeledList>
                  <LabeledList.Item label="Total Channels">
                    {channels.length} ({active_channels} active)
                  </LabeledList.Item>
                  <LabeledList.Item label="Total Stories">
                    {total_messages}
                  </LabeledList.Item>
                  <LabeledList.Item label="Liquid Paper">
                    <Box color={paper_remaining > 0 ? 'good' : 'bad'}>
                      {paper_remaining * 100} cm^3 ({paper_remaining} sheets)
                    </Box>
                  </LabeledList.Item>
                  <LabeledList.Item label="">
                    <Button
                      icon="print"
                      color="good"
                      content="Print Newspaper"
                      disabled={paper_remaining <= 0}
                      onClick={() => act('print_paper')}
                    />
                  </LabeledList.Item>
                </LabeledList>
              </Section>
            </Stack.Item>
          )}

          {tab === 'wanted' && Boolean(wanted_issue) && (
            <Stack.Item grow>
              <Section fill scrollable title="Stationwide Wanted Issue">
                <NoticeBox danger>
                  Submitted by: <b>{wanted_issue!.prosecutor}</b>
                </NoticeBox>
                <LabeledList>
                  <LabeledList.Item label="Criminal">
                    <Box bold color="bad">
                      {wanted_issue!.criminal}
                    </Box>
                  </LabeledList.Item>
                  <LabeledList.Item label="Description">
                    {wanted_issue!.description}
                  </LabeledList.Item>
                  {Boolean(wanted_issue!.photo) && (
                    <LabeledList.Item label="Photo">
                      <img
                        className="Newscaster__photo"
                        src={`data:image/png;base64,${wanted_issue!.photo}`}
                        alt={wanted_issue!.criminal}
                      />
                    </LabeledList.Item>
                  )}
                </LabeledList>
              </Section>
            </Stack.Item>
          )}

          {tab === 'security' && Boolean(security_caster) && (
            <Stack.Item grow>
              <Section fill scrollable title="Security Controls">
                <Section
                  title={
                    wanted_issue
                      ? 'Edit / Remove Wanted Issue'
                      : 'Publish Wanted Issue'
                  }
                >
                  <LabeledList>
                    <LabeledList.Item label="Criminal Name">
                      <Input
                        fluid
                        value={wantedCriminal || wanted_issue?.criminal || ''}
                        placeholder="Criminal name..."
                        onInput={(_, val) => setWantedCriminal(val)}
                        onChange={(_, val) => setWantedCriminal(val)}
                      />
                    </LabeledList.Item>
                    <LabeledList.Item label="Description">
                      <TextArea
                        fluid
                        height="70px"
                        value={wantedDesc || wanted_issue?.description || ''}
                        placeholder="Reason and details..."
                        onInput={(_, val) => setWantedDesc(val)}
                        onChange={(_, val) => setWantedDesc(val)}
                      />
                    </LabeledList.Item>
                    <LabeledList.Item label="Photo">
                      {data.has_photo ? (
                        <Button
                          icon="trash"
                          color="bad"
                          content="Delete Photo"
                          onClick={() => act('clear_photo')}
                        />
                      ) : (
                        <Button
                          icon="camera"
                          content="Attach Photo"
                          onClick={() => act('attach_photo')}
                        />
                      )}
                    </LabeledList.Item>
                    <LabeledList.Item label="">
                      <Button.Confirm
                        icon="gavel"
                        color="good"
                        content={
                          wanted_issue ? 'Update Issue' : 'Publish Issue'
                        }
                        confirmContent="Confirm Wanted?"
                        disabled={
                          !(wantedCriminal || wanted_issue?.criminal) ||
                          !(wantedDesc || wanted_issue?.description) ||
                          scanned_user === 'Unknown'
                        }
                        onClick={() =>
                          act('submit_wanted', {
                            criminal:
                              wantedCriminal || wanted_issue?.criminal || '',
                            description:
                              wantedDesc || wanted_issue?.description || '',
                          })
                        }
                      />
                      {Boolean(wanted_issue) && (
                        <Button.Confirm
                          ml={1}
                          icon="times"
                          color="bad"
                          content="Take Down Issue"
                          confirmContent="Confirm Removal?"
                          disabled={wanted_issue!.is_admin}
                          onClick={() => act('cancel_wanted')}
                        />
                      )}
                    </LabeledList.Item>
                  </LabeledList>
                </Section>

                <Section
                  mt={1}
                  title="Censorship & D-Notices"
                  buttons={
                    censorChannel && (
                      <Button
                        icon="arrow-left"
                        content="All Channels"
                        onClick={() => setCensorChannelRef(null)}
                      />
                    )
                  }
                >
                  {censorChannel ? (
                    <Stack vertical>
                      <Stack.Item>
                        <Stack align="center" justify="space-between">
                          <Stack.Item>
                            <Box bold>{censorChannel.name}</Box>
                            <Box color="label">
                              Author: {censorChannel.author}
                            </Box>
                          </Stack.Item>
                          <Stack.Item>
                            <Button
                              icon="user-slash"
                              disabled={censorChannel.is_admin}
                              selected={censorChannel.author_censored}
                              content={
                                censorChannel.author_censored
                                  ? 'Uncensor Author'
                                  : 'Censor Author'
                              }
                              onClick={() =>
                                act('censor_channel_author', {
                                  channel_ref: censorChannel.ref,
                                })
                              }
                            />
                            <Button
                              icon="ban"
                              color={censorChannel.censored ? 'good' : 'bad'}
                              disabled={censorChannel.is_admin}
                              content={
                                censorChannel.censored
                                  ? 'Lift D-Notice'
                                  : 'Bestow D-Notice'
                              }
                              onClick={() =>
                                act('toggle_d_notice', {
                                  channel_ref: censorChannel.ref,
                                })
                              }
                            />
                          </Stack.Item>
                        </Stack>
                      </Stack.Item>
                      {censorChannel.messages.map((msg) => (
                        <Stack.Item key={msg.ref}>
                          <Section
                            title={`${msg.message_type} by ${msg.author}`}
                            buttons={
                              <>
                                <Button
                                  disabled={msg.is_admin}
                                  selected={msg.body_censored}
                                  content={
                                    msg.body_censored
                                      ? 'Undo Body'
                                      : 'Censor Body'
                                  }
                                  onClick={() =>
                                    act('censor_story_body', {
                                      message_ref: msg.ref,
                                    })
                                  }
                                />
                                <Button
                                  disabled={msg.is_admin}
                                  selected={msg.author_censored}
                                  content={
                                    msg.author_censored
                                      ? 'Undo Author'
                                      : 'Censor Author'
                                  }
                                  onClick={() =>
                                    act('censor_story_author', {
                                      message_ref: msg.ref,
                                    })
                                  }
                                />
                              </>
                            }
                          >
                            {msg.body}
                          </Section>
                        </Stack.Item>
                      ))}
                    </Stack>
                  ) : (
                    <Stack vertical>
                      {channels.map((ch) => (
                        <Stack.Item key={ch.ref}>
                          <Button
                            fluid
                            color={ch.censored ? 'bad' : undefined}
                            content={`${ch.name}${
                              ch.censored ? ' [D-NOTICE]' : ''
                            }`}
                            onClick={() => setCensorChannelRef(ch.ref)}
                          />
                        </Stack.Item>
                      ))}
                    </Stack>
                  )}
                </Section>
              </Section>
            </Stack.Item>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};

type FeedChannelContentProps = {
  channel: FeedChannel;
  companyName: string;
  onPost: () => void;
};

const FeedChannelContent = ({
  channel,
  companyName,
  onPost,
}: FeedChannelContentProps) => (
  <Section fill scrollable title="Feed">
    <Stack align="center" justify="space-between" g={1} mb={1}>
      <Stack.Item grow minWidth={0}>
        <Box bold fontSize="14px" style={{ overflowWrap: 'anywhere' }}>
          {channel.name}
        </Box>
        <Box color="label">
          By {channel.author} · {channel.views}{' '}
          {channel.views === 1 ? 'view' : 'views'}
        </Box>
      </Stack.Item>
      {Boolean(channel.can_post) && (
        <Stack.Item shrink={0}>
          <Button icon="pen" content="Post" onClick={onPost} />
        </Stack.Item>
      )}
    </Stack>
    {channel.censored ? (
      <NoticeBox danger>
        ATTENTION: This channel has been marked with a {companyName} D-Notice.
        No further feed story additions are allowed while the D-Notice is in
        effect.
      </NoticeBox>
    ) : channel.messages.length === 0 ? (
      <NoticeBox>No feed stories found in channel.</NoticeBox>
    ) : (
      <Stack vertical>
        {channel.messages.map((msg) => (
          <Stack.Item key={msg.ref}>
            <Section
              title={`${msg.message_type} by ${msg.author}`}
              buttons={<Box color="label">{msg.time_stamp}</Box>}
            >
              <Box mb={msg.photo ? 1 : 0}>{msg.body}</Box>
              {Boolean(msg.photo) && (
                <Box>
                  <img
                    className="Newscaster__photo"
                    src={`data:image/png;base64,${msg.photo}`}
                    alt={msg.caption || 'Attached photo'}
                  />
                  {Boolean(msg.caption) && (
                    <Box bold mt={0.5}>
                      {msg.caption}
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
);
