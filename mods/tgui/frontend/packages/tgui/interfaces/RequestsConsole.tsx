import { useState } from 'react';
import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
  Tabs,
  TextArea,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type ParsedMessage = {
  header: string;
  lines: string[];
  high_priority: boolean;
  reply_to: string | null;
};

type RequestsConsoleData = {
  department: string;
  screen: number;
  message_log: ParsedMessage[];
  newmessagepriority: number;
  silent: boolean;
  announcementConsole: boolean;
  assist_dept: string[];
  supply_dept: string[];
  info_dept: string[];
  message: string;
  recipient: string;
  priority: number;
  msgStamped: string | null;
  msgVerified: string | null;
  announceAuth: boolean;
};

const MAIN_MENU = 0;
const ASSISTANCE = 1;
const SUPPLIES = 2;
const INFORMATION = 3;
const SENT = 4;
const FAILED = 5;
const INBOX = 6;
const COMPOSE = 7;
const ANNOUNCE = 8;

export const RequestsConsole = () => {
  const { act, data } = useBackend<RequestsConsoleData>();
  const {
    screen = MAIN_MENU,
    message_log = [],
    newmessagepriority,
    silent,
    announcementConsole,
    assist_dept = [],
    supply_dept = [],
    info_dept = [],
    message = '',
    recipient,
    priority,
    msgStamped,
    msgVerified,
    announceAuth,
  } = data;

  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? message;
  const showInbox = screen === MAIN_MENU || screen === INBOX;
  const showAnnouncement = screen === ANNOUNCE && Boolean(announcementConsole);
  const showWrite = !showInbox && !showAnnouncement;

  const categories = [
    { screen: ASSISTANCE, title: 'Assistance', departments: assist_dept },
    { screen: SUPPLIES, title: 'Supplies', departments: supply_dept },
    { screen: INFORMATION, title: 'Information', departments: info_dept },
  ];
  const category = categories.find((item) => item.screen === screen);

  const navigate = (destination: number) => {
    if (destination === screen) return;
    setDraft(null);
    act('setScreen', { screen: destination });
  };
  const selectRecipient = (department: string, priority: number) => {
    setDraft(null);
    act('select_recipient', { department, priority });
  };

  return (
    <Window width={500} height={540}>
      <Window.Content>
        <Stack fill vertical>
          {newmessagepriority > 0 && (
            <Stack.Item>
              <NoticeBox danger={newmessagepriority > 1}>
                {newmessagepriority > 1
                  ? 'Unread high-priority messages'
                  : 'Unread messages'}
              </NoticeBox>
            </Stack.Item>
          )}
          <Stack.Item>
            <Tabs fluid>
              <Tabs.Tab
                icon="envelope-open"
                selected={showInbox}
                onClick={() => navigate(INBOX)}
              >
                View Messages
              </Tabs.Tab>
              <Tabs.Tab
                icon="pen"
                selected={showWrite}
                onClick={() => navigate(ASSISTANCE)}
              >
                Write Message
              </Tabs.Tab>
              {Boolean(announcementConsole) && (
                <Tabs.Tab
                  icon="bullhorn"
                  selected={showAnnouncement}
                  onClick={() => navigate(ANNOUNCE)}
                >
                  Announcement
                </Tabs.Tab>
              )}
            </Tabs>
          </Stack.Item>
          <Stack.Item grow>
            {showInbox && (
              <Section fill scrollable title="Message Log">
                {message_log.length === 0 && (
                  <NoticeBox>No messages have been received.</NoticeBox>
                )}
                {message_log.map((entry, index) => (
                  <Section
                    key={index}
                    title={entry.header}
                    buttons={
                      entry.reply_to && (
                        <Button
                          icon="reply"
                          onClick={() => selectRecipient(entry.reply_to!, 1)}
                        >
                          Reply to {entry.reply_to}
                        </Button>
                      )
                    }
                  >
                    {entry.lines.map((line, index) => (
                      <Box
                        key={index}
                        color={
                          entry.high_priority && index === 0 ? 'bad' : undefined
                        }
                      >
                        {line}
                      </Box>
                    ))}
                  </Section>
                ))}
              </Section>
            )}
            {category && (
              <Section fill scrollable title="Select a department">
                <Tabs fluid>
                  {categories.map((item) => (
                    <Tabs.Tab
                      key={item.screen}
                      selected={item.screen === screen}
                      onClick={() => navigate(item.screen)}
                    >
                      {item.title}
                    </Tabs.Tab>
                  ))}
                </Tabs>
                {category.departments.length === 0 ? (
                  <NoticeBox>No departments available.</NoticeBox>
                ) : (
                  <LabeledList>
                    {category.departments.map((department) => (
                      <LabeledList.Item key={department} label={department}>
                        <Button
                          icon="envelope"
                          onClick={() => selectRecipient(department, 1)}
                        >
                          Message
                        </Button>
                        <Button
                          icon="exclamation-circle"
                          color="bad"
                          onClick={() => selectRecipient(department, 2)}
                        >
                          High Priority
                        </Button>
                      </LabeledList.Item>
                    ))}
                  </LabeledList>
                )}
              </Section>
            )}
            {(screen === SENT || screen === FAILED) && (
              <Section fill>
                <NoticeBox
                  {...(screen === SENT ? { success: true } : { danger: true })}
                >
                  {screen === SENT
                    ? 'Message sent.'
                    : 'The message could not be delivered.'}
                </NoticeBox>
                <Button icon="pen" onClick={() => navigate(ASSISTANCE)}>
                  Write Message
                </Button>
              </Section>
            )}
            {(screen === COMPOSE || showAnnouncement) && (
              <Section
                fill
                scrollable
                title={showAnnouncement ? 'Station Announcement' : recipient}
              >
                {screen === COMPOSE && priority === 2 && (
                  <NoticeBox danger>High Priority</NoticeBox>
                )}
                <TextArea
                  fluid
                  height="165px"
                  value={text}
                  placeholder={
                    showAnnouncement
                      ? 'Write an announcement…'
                      : 'Write a message…'
                  }
                  onInput={(_, value) => setDraft(value)}
                  onChange={(_, value) => {
                    setDraft(value);
                    act('set_message', { message: value });
                  }}
                />
                <Section mt={1}>
                  {showAnnouncement ? (
                    <>
                      <NoticeBox success={announceAuth}>
                        {announceAuth
                          ? 'ID verified.'
                          : 'Swipe your ID to authenticate.'}
                      </NoticeBox>
                      <Button icon="id-card" onClick={() => act('auth_item')}>
                        Use Held ID
                      </Button>
                      <Button.Confirm
                        icon="bullhorn"
                        color="good"
                        content="Announce"
                        confirmContent="Confirm Announcement?"
                        disabled={!announceAuth || !text.trim()}
                        onClick={() => {
                          act('send_announcement', { message: text });
                          setDraft(null);
                        }}
                      />
                    </>
                  ) : (
                    <>
                      <LabeledList>
                        <LabeledList.Item label="ID">
                          {msgVerified || 'Unverified'}
                        </LabeledList.Item>
                        <LabeledList.Item label="Stamp">
                          {msgStamped || 'Unstamped'}
                        </LabeledList.Item>
                      </LabeledList>
                      <Button icon="id-card" onClick={() => act('auth_item')}>
                        Use Held ID / Stamp
                      </Button>
                      <Button
                        icon="paper-plane"
                        color="good"
                        disabled={!text.trim()}
                        onClick={() => {
                          act('send_message', { message: text });
                          setDraft(null);
                        }}
                      >
                        Send Message
                      </Button>
                    </>
                  )}
                  <Button icon="trash" onClick={() => navigate(MAIN_MENU)}>
                    Discard
                  </Button>
                </Section>
              </Section>
            )}
          </Stack.Item>
          <Stack.Item>
            <Button.Checkbox
              fluid
              checked={!silent}
              onClick={() => act('toggleSilent')}
            >
              Speaker
            </Button.Checkbox>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
