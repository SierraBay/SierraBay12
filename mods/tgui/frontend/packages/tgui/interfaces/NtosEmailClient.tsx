import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { sanitizePencodeHtml } from '../sanitize';

type Folder = 'Inbox' | 'Sent' | 'Spam' | 'Deleted';

type Attachment = { name: string; size: number };
type Contact = { name: string; job: string; login: string };
type MessageSummary = {
  id: number;
  title: string;
  address: string;
  time: string;
};
type Message = MessageSummary & { body: string; attachment: Attachment | null };

type MailView =
  | { page: 'folder'; folder: Folder; messages: MessageSummary[] }
  | { page: 'message'; folder: Folder; message: Message }
  | {
      page: 'compose';
      title: string;
      recipient: string;
      body: string;
      attachment: Attachment | null;
    }
  | { page: 'addressbook'; accounts: Contact[] }
  | { page: 'download'; file: Attachment; progress: number; speed: number };

export type NtosEmailClientData = NTOSData & {
  folders: Folder[];
  online: BooleanLike;
  can_use_disk: BooleanLike;
  notice?: string | null;
  notice_success?: BooleanLike;
  account?: string | null;
  muted?: BooleanLike;
  view?: MailView | null;
  login_name?: string;
  has_password?: BooleanLike;
  can_use_id?: BooleanLike;
};

type MailAct = ReturnType<typeof useBackend<NtosEmailClientData>>['act'];

const mailTags = [
  'b',
  'br',
  'center',
  'code',
  'div',
  'h1',
  'h2',
  'h3',
  'hr',
  'i',
  'li',
  'ol',
  'p',
  'pre',
  'span',
  'table',
  'td',
  'th',
  'tr',
  'u',
  'ul',
];
const wrapText = { overflowWrap: 'anywhere' } as const;

const MailBody = ({ body }: { body: string }) => (
  <Box
    className="PencodeContent"
    style={{ ...wrapText, overflowX: 'auto' }}
    dangerouslySetInnerHTML={{ __html: sanitizePencodeHtml(body, mailTags) }}
  />
);

const attachmentLabel = ({ name, size }: Attachment) => `${name} (${size} GQ)`;

export const NtosEmailClient = () => {
  const { act, data } = useBackend<NtosEmailClientData>();
  const { account, muted, notice, notice_success, online, view } = data;

  return (
    <NtosWindow title="Email Client" width={620} height={500}>
      <NtosWindow.Content scrollable>
        {!online ? (
          <NoticeBox warning>NTNet connection unavailable.</NoticeBox>
        ) : (
          <>
            {notice && (
              <NoticeBox
                {...(notice_success ? { success: true } : { warning: true })}
              >
                <Stack align="center" wrap>
                  <Stack.Item grow>{notice}</Stack.Item>
                  <Stack.Item>
                    <Button onClick={() => act('dismiss_notice')}>
                      Dismiss
                    </Button>
                  </Stack.Item>
                </Stack>
              </NoticeBox>
            )}
            {account && view ? (
              <>
                {view.page !== 'download' && (
                  <Section title={account}>
                    <Button
                      icon="pen-to-square"
                      onClick={() => act('new_message')}
                    >
                      New Message
                    </Button>
                    <Button icon="key" onClick={() => act('change_password')}>
                      Change Password
                    </Button>
                    <Button icon="bell" onClick={() => act('set_notification')}>
                      Set Notification
                    </Button>
                    <Button
                      icon={muted ? 'volume-xmark' : 'volume-high'}
                      onClick={() => act('mute')}
                    >
                      {muted ? 'Unmute' : 'Mute'}
                    </Button>
                    <Button
                      icon="right-from-bracket"
                      onClick={() => act('logout')}
                    >
                      Log Out
                    </Button>
                  </Section>
                )}
                <Mailbox view={view} act={act} data={data} />
              </>
            ) : (
              <Login data={data} act={act} />
            )}
          </>
        )}
      </NtosWindow.Content>
    </NtosWindow>
  );
};

const Login = ({ act, data }: { act: MailAct; data: NtosEmailClientData }) => (
  <Section title="NTNet Email">
    <LabeledList>
      <LabeledList.Item label="Email address">
        <Button icon="pen" onClick={() => act('edit_login')}>
          {data.login_name || 'Enter Email Address'}
        </Button>
      </LabeledList.Item>
      <LabeledList.Item label="Password">
        <Button icon="lock" onClick={() => act('edit_password')}>
          {data.has_password ? 'Password Set' : 'Enter Password'}
        </Button>
      </LabeledList.Item>
    </LabeledList>
    <Box mt={1}>
      <Button color="good" icon="right-to-bracket" onClick={() => act('login')}>
        Log In
      </Button>
      {Boolean(data.can_use_id) && (
        <Button icon="id-card" onClick={() => act('login_id')}>
          Log In with ID
        </Button>
      )}
    </Box>
  </Section>
);

const Mailbox = ({
  view,
  act,
  data,
}: {
  view: MailView;
  act: MailAct;
  data: NtosEmailClientData;
}) => {
  switch (view.page) {
    case 'folder':
      return <MailFolder view={view} act={act} folders={data.folders} />;
    case 'message':
      return (
        <ReadMail
          view={view}
          act={act}
          canUseDisk={Boolean(data.can_use_disk)}
        />
      );
    case 'compose':
      return (
        <ComposeMail
          view={view}
          act={act}
          canUseDisk={Boolean(data.can_use_disk)}
        />
      );
    case 'addressbook':
      return (
        <Section title="Address Book">
          <Button icon="arrow-left" onClick={() => act('close')}>
            Back
          </Button>
          <Button icon="pen" onClick={() => act('edit_recipient')}>
            Enter Email Address
          </Button>
          <Stack vertical mt={1}>
            {view.accounts.map((contact) => (
              <Stack.Item key={contact.login}>
                <Button
                  fluid
                  onClick={() =>
                    act('select_recipient', { login: contact.login })
                  }
                >
                  {contact.name} · {contact.job} · {contact.login}
                </Button>
              </Stack.Item>
            ))}
            {!view.accounts.length && (
              <Stack.Item>No contacts found.</Stack.Item>
            )}
          </Stack>
        </Section>
      );
    case 'download':
      return (
        <Section title="Downloading Attachment">
          <LabeledList>
            <LabeledList.Item label="File">{view.file.name}</LabeledList.Item>
            <LabeledList.Item label="Progress">
              <ProgressBar
                value={view.progress}
                maxValue={Math.max(1, view.file.size)}
              >
                {view.progress} / {view.file.size} GQ
              </ProgressBar>
            </LabeledList.Item>
            <LabeledList.Item label="Speed">{view.speed} GQ/s</LabeledList.Item>
          </LabeledList>
          <Box mt={1}>
            <Button icon="xmark" onClick={() => act('cancel_download')}>
              Cancel Download
            </Button>
          </Box>
        </Section>
      );
  }
};

const MailFolder = ({
  view,
  act,
  folders,
}: {
  view: Extract<MailView, { page: 'folder' }>;
  act: MailAct;
  folders: Folder[];
}) => (
  <Section title={view.folder}>
    {folders.map((folder) => (
      <Button
        key={folder}
        selected={folder === view.folder}
        onClick={() => act('set_folder', { folder })}
      >
        {folder}
      </Button>
    ))}
    <Stack vertical mt={1}>
      {view.messages.map((message) => (
        <Stack.Item key={message.id}>
          <Section>
            <Stack align="center" justify="space-between" wrap>
              <Stack.Item grow basis="14rem" style={wrapText}>
                <Button
                  icon="envelope-open"
                  onClick={() => act('view', { id: message.id })}
                >
                  {message.title || 'No subject'}
                </Button>
                <Box color="label">
                  {view.folder === 'Sent' ? 'To' : 'From'} {message.address} ·{' '}
                  {message.time}
                </Box>
              </Stack.Item>
              <Stack.Item>
                <MessageActions
                  message={message}
                  folder={view.folder}
                  act={act}
                />
              </Stack.Item>
            </Stack>
          </Section>
        </Stack.Item>
      ))}
      {!view.messages.length && (
        <Stack.Item>
          <Box color="label">No messages in this folder.</Box>
        </Stack.Item>
      )}
    </Stack>
  </Section>
);

const MessageActions = ({
  message,
  folder,
  act,
}: {
  message: MessageSummary;
  folder: Folder;
  act: MailAct;
}) => (
  <Box>
    <Button icon="reply" onClick={() => act('reply', { id: message.id })}>
      Reply
    </Button>
    <Button icon="share" onClick={() => act('forward', { id: message.id })}>
      Forward
    </Button>
    {folder === 'Deleted' ? (
      <Button.Confirm
        icon="trash"
        color="bad"
        onClick={() => act('delete', { id: message.id })}
      >
        Delete Permanently
      </Button.Confirm>
    ) : (
      <Button icon="trash" onClick={() => act('delete', { id: message.id })}>
        Delete
      </Button>
    )}
  </Box>
);

const ReadMail = ({
  view,
  act,
  canUseDisk,
}: {
  view: Extract<MailView, { page: 'message' }>;
  act: MailAct;
  canUseDisk: boolean;
}) => {
  const { message, folder } = view;
  return (
    <Section title={message.title || 'No subject'}>
      <LabeledList>
        <LabeledList.Item label={folder === 'Sent' ? 'To' : 'From'}>
          {message.address}
        </LabeledList.Item>
        <LabeledList.Item label="Time">{message.time}</LabeledList.Item>
        {message.attachment && (
          <LabeledList.Item label="Attachment">
            {attachmentLabel(message.attachment)}
          </LabeledList.Item>
        )}
      </LabeledList>
      <Box my={2}>
        <MailBody body={message.body} />
      </Box>
      <MessageActions message={message} folder={folder} act={act} />
      <Button icon="arrow-left" onClick={() => act('close')}>
        Back to Folder
      </Button>
      {canUseDisk && (
        <Button
          icon="floppy-disk"
          onClick={() => act('save', { id: message.id })}
        >
          Save to Disk
        </Button>
      )}
      {canUseDisk && message.attachment && (
        <Button
          icon="download"
          onClick={() => act('download_attachment', { id: message.id })}
        >
          Save Attachment
        </Button>
      )}
    </Section>
  );
};

const ComposeMail = ({
  view,
  act,
  canUseDisk,
}: {
  view: Extract<MailView, { page: 'compose' }>;
  act: MailAct;
  canUseDisk: boolean;
}) => (
  <Section title="Compose">
    <LabeledList>
      <LabeledList.Item label="To">
        <Button icon="pen" onClick={() => act('edit_recipient')}>
          {view.recipient || 'Enter Email Address'}
        </Button>
        <Button icon="address-book" onClick={() => act('addressbook')}>
          Address Book
        </Button>
      </LabeledList.Item>
      <LabeledList.Item label="Subject">
        <Button icon="pen" onClick={() => act('edit_title')}>
          {view.title || 'Enter Subject'}
        </Button>
      </LabeledList.Item>
      {view.attachment && (
        <LabeledList.Item label="Attachment">
          {attachmentLabel(view.attachment)}
          <Button icon="xmark" ml={1} onClick={() => act('remove_attachment')}>
            Remove
          </Button>
        </LabeledList.Item>
      )}
    </LabeledList>
    <Box my={1}>
      <Button icon="pen" onClick={() => act('edit_body')}>
        Edit Message
      </Button>
      {canUseDisk && (
        <Button icon="paperclip" onClick={() => act('add_attachment')}>
          {view.attachment ? 'Replace Attachment' : 'Add Attachment'}
        </Button>
      )}
    </Box>
    {view.body && (
      <Box my={2}>
        <MailBody body={view.body} />
      </Box>
    )}
    <Button color="good" icon="paper-plane" onClick={() => act('send')}>
      Send
    </Button>
    <Button icon="xmark" onClick={() => act('close')}>
      Cancel
    </Button>
  </Section>
);
