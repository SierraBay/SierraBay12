import { useState } from 'react';
import {
  Box,
  Button,
  Input,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { sanitizePencodeHtml } from '../sanitize';
import {
  FakeSkillEntry,
  NtosSkillFailSection,
  NtosTerminalSection,
} from './common/NtosExtras';

type AdminAccountSummary = {
  login: string;
  uid: number;
  suspended: BooleanLike;
};

type AdminMessageSummary = {
  title: string;
  source: string;
  recipient: string;
  timestamp: string;
  uid: number;
};

export type NtosEmailAdminData = NTOSData & {
  terminal?: BooleanLike;
  skill_fail?: FakeSkillEntry[] | null;
  authorized?: BooleanLike;
  error?: string | null;
  notice?: string | null;
  notice_is_error?: BooleanLike;
  view?: 'accounts' | 'account' | 'message';
  domains?: string[];
  accounts?: AdminAccountSummary[];
  current_account?: string | null;
  cur_uid?: number;
  cur_suspended?: BooleanLike;
  messages?: AdminMessageSummary[];
  msg_title?: string;
  msg_body?: string;
  msg_timestamp?: string;
  msg_source?: string;
  msg_recipient?: string;
};

const MAIL_ALLOWED_TAGS = [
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

export const NtosEmailAdmin = () => {
  const { act, data } = useBackend<NtosEmailAdminData>();
  const {
    terminal,
    skill_fail,
    authorized,
    error,
    notice,
    notice_is_error,
    view = 'accounts',
    current_account,
    cur_uid,
    cur_suspended,
    msg_title = '',
    msg_body = '',
    msg_timestamp = '',
    msg_source = '',
    msg_recipient = '',
  } = data;
  const domains = data.domains ?? [];
  const accounts = data.accounts ?? [];
  const messages = data.messages ?? [];

  const [accountQuery, setAccountQuery] = useState('');
  const [messageQuery, setMessageQuery] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newLogin, setNewLogin] = useState('');
  const [selectedDomain, setSelectedDomain] = useState<string | null>(null);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [newPassword, setNewPassword] = useState('');

  const activeDomain =
    (selectedDomain && domains.includes(selectedDomain)
      ? selectedDomain
      : domains[0]) || '';

  const filteredAccounts = accounts.filter((acc) => {
    const q = accountQuery.trim().toLowerCase();
    return !q || acc.login.toLowerCase().includes(q);
  });

  const filteredMessages = messages.filter((msg) => {
    const q = messageQuery.trim().toLowerCase();
    return (
      !q ||
      msg.title.toLowerCase().includes(q) ||
      msg.source.toLowerCase().includes(q) ||
      msg.recipient.toLowerCase().includes(q)
    );
  });

  const handleCreateAccount = () => {
    const trimmed = newLogin.trim();
    if (!trimmed || !activeDomain) {
      return;
    }
    act('newaccount', { login: trimmed, domain: activeDomain });
    setNewLogin('');
    setShowCreateForm(false);
  };

  const handleChangePassword = () => {
    const trimmed = newPassword.trim();
    if (!trimmed) {
      return;
    }
    act('changepass', { uid: cur_uid, password: trimmed });
    setNewPassword('');
    setShowPasswordForm(false);
  };

  return (
    <NtosWindow title="Email Administration Utility" width={640} height={600}>
      <NtosWindow.Content scrollable>
        <Stack vertical g={1}>
          {Array.isArray(skill_fail) && skill_fail.length > 0 ? (
            <Stack.Item>
              <NtosSkillFailSection entries={skill_fail} />
            </Stack.Item>
          ) : error ? (
            <Stack.Item>
              <Section
                title="System Error"
                buttons={
                  <Button icon="arrow-left" onClick={() => act('back')}>
                    Return
                  </Button>
                }
              >
                <NoticeBox danger>{error}</NoticeBox>
              </Section>
            </Stack.Item>
          ) : (
            <>
              {!authorized && (
                <Stack.Item>
                  <NoticeBox warning>
                    SECURE SYSTEM — Network Administrator ID access is required
                    to perform actions.
                  </NoticeBox>
                </Stack.Item>
              )}

              {Boolean(notice) && (
                <Stack.Item>
                  <NoticeBox
                    {...(notice_is_error
                      ? { danger: true }
                      : { success: true })}
                  >
                    <Stack align="center" wrap g={1}>
                      <Stack.Item grow>{notice}</Stack.Item>
                      <Stack.Item>
                        <Button onClick={() => act('dismiss_notice')}>
                          Dismiss
                        </Button>
                      </Stack.Item>
                    </Stack>
                  </NoticeBox>
                </Stack.Item>
              )}

              {view === 'message' && (
                <Stack.Item>
                  <Section
                    title="Message Details"
                    buttons={
                      <Button
                        icon="arrow-left"
                        disabled={!authorized}
                        onClick={() => act('back')}
                      >
                        Return
                      </Button>
                    }
                  >
                    <LabeledList>
                      <LabeledList.Item label="Title">
                        <Box bold>{msg_title}</Box>
                      </LabeledList.Item>
                      <LabeledList.Item label="Source">
                        {msg_source}
                      </LabeledList.Item>
                      <LabeledList.Item label="Recipient">
                        {msg_recipient}
                      </LabeledList.Item>
                      <LabeledList.Item label="Received At">
                        {msg_timestamp}
                      </LabeledList.Item>
                      <LabeledList.Item label="Message">
                        <Box
                          className="PencodeContent"
                          style={{
                            overflowWrap: 'anywhere',
                            overflowX: 'auto',
                          }}
                          dangerouslySetInnerHTML={{
                            __html: sanitizePencodeHtml(
                              msg_body,
                              MAIL_ALLOWED_TAGS,
                            ),
                          }}
                        />
                      </LabeledList.Item>
                    </LabeledList>
                  </Section>
                </Stack.Item>
              )}

              {view === 'account' && (
                <>
                  <Stack.Item>
                    <Section
                      title="Account Administration"
                      buttons={
                        <Button
                          icon="arrow-left"
                          disabled={!authorized}
                          onClick={() => {
                            setShowPasswordForm(false);
                            act('back');
                          }}
                        >
                          Return
                        </Button>
                      }
                    >
                      <LabeledList>
                        <LabeledList.Item label="Account">
                          <Box bold>{current_account}</Box>
                        </LabeledList.Item>
                        <LabeledList.Item label="Status">
                          <Box bold color={cur_suspended ? 'bad' : 'good'}>
                            {cur_suspended ? 'Suspended' : 'Normal'}
                          </Box>
                        </LabeledList.Item>
                        <LabeledList.Item label="Options">
                          <Stack wrap g={0.5}>
                            <Stack.Item>
                              <Button
                                icon={cur_suspended ? 'unlock' : 'ban'}
                                color={cur_suspended ? 'good' : 'bad'}
                                disabled={!authorized}
                                onClick={() => act('ban', { uid: cur_uid })}
                              >
                                {cur_suspended ? 'Unsuspend' : 'Suspend'}
                              </Button>
                            </Stack.Item>
                            <Stack.Item>
                              <Button
                                icon="key"
                                selected={showPasswordForm}
                                disabled={!authorized}
                                onClick={() =>
                                  setShowPasswordForm((prev) => !prev)
                                }
                              >
                                Set Password
                              </Button>
                            </Stack.Item>
                          </Stack>
                        </LabeledList.Item>
                      </LabeledList>

                      {showPasswordForm && (
                        <Stack g={0.5} mt={1} align="center">
                          <Stack.Item grow>
                            <Input
                              fluid
                              placeholder="Enter new password..."
                              value={newPassword}
                              onInput={(_, val) => setNewPassword(val)}
                              onChange={(_, val) => setNewPassword(val)}
                              onEnter={handleChangePassword}
                            />
                          </Stack.Item>
                          <Stack.Item>
                            <Button
                              icon="check"
                              color="good"
                              disabled={!newPassword.trim() || !authorized}
                              onClick={handleChangePassword}
                            >
                              Save Password
                            </Button>
                          </Stack.Item>
                        </Stack>
                      )}
                    </Section>
                  </Stack.Item>

                  <Stack.Item>
                    <Section title={`Messages (${messages.length})`}>
                      {messages.length === 0 ? (
                        <NoticeBox info>
                          No messages found in selected account.
                        </NoticeBox>
                      ) : (
                        <Stack vertical g={0.75}>
                          <Stack.Item>
                            <Input
                              fluid
                              placeholder="Filter by title, source, or recipient..."
                              value={messageQuery}
                              onInput={(_, val) => setMessageQuery(val)}
                              onChange={(_, val) => setMessageQuery(val)}
                            />
                          </Stack.Item>
                          <Stack.Item>
                            <Table>
                              <Table.Row header>
                                <Table.Cell>Source</Table.Cell>
                                <Table.Cell>Recipient</Table.Cell>
                                <Table.Cell>Title</Table.Cell>
                                <Table.Cell collapsing>Time</Table.Cell>
                                <Table.Cell collapsing>Actions</Table.Cell>
                              </Table.Row>
                              {filteredMessages.map((msg) => (
                                <Table.Row
                                  key={msg.uid}
                                  className="candystripe"
                                >
                                  <Table.Cell>{msg.source}</Table.Cell>
                                  <Table.Cell>{msg.recipient}</Table.Cell>
                                  <Table.Cell>{msg.title}</Table.Cell>
                                  <Table.Cell>{msg.timestamp}</Table.Cell>
                                  <Table.Cell collapsing>
                                    <Button
                                      icon="envelope-open-text"
                                      disabled={!authorized}
                                      onClick={() =>
                                        act('viewmail', { uid: msg.uid })
                                      }
                                    >
                                      View
                                    </Button>
                                  </Table.Cell>
                                </Table.Row>
                              ))}
                            </Table>
                          </Stack.Item>
                        </Stack>
                      )}
                    </Section>
                  </Stack.Item>
                </>
              )}

              {view === 'accounts' && (
                <Stack.Item>
                  <Section
                    title={`NTNet Email Accounts (${accounts.length})`}
                    buttons={
                      <Button
                        icon="plus"
                        selected={showCreateForm}
                        disabled={!authorized || domains.length === 0}
                        onClick={() => setShowCreateForm((prev) => !prev)}
                      >
                        Create New Account
                      </Button>
                    }
                  >
                    <Stack vertical g={1}>
                      {showCreateForm && (
                        <Stack.Item>
                          <Section title="New Email Account">
                            <Stack vertical g={0.75}>
                              <Stack.Item>
                                <Stack g={0.5} align="center">
                                  <Stack.Item grow>
                                    <Input
                                      fluid
                                      placeholder="Account name (before @)..."
                                      value={newLogin}
                                      onInput={(_, val) => setNewLogin(val)}
                                      onChange={(_, val) => setNewLogin(val)}
                                      onEnter={handleCreateAccount}
                                    />
                                  </Stack.Item>
                                  <Stack.Item>
                                    <Box color="label">@{activeDomain}</Box>
                                  </Stack.Item>
                                  <Stack.Item>
                                    <Button
                                      icon="check"
                                      color="good"
                                      disabled={
                                        !newLogin.trim() ||
                                        !activeDomain ||
                                        !authorized
                                      }
                                      onClick={handleCreateAccount}
                                    >
                                      Create
                                    </Button>
                                  </Stack.Item>
                                </Stack>
                              </Stack.Item>
                              {domains.length > 1 && (
                                <Stack.Item>
                                  <Stack wrap g={0.5} align="center">
                                    <Stack.Item>
                                      <Box color="label">Domain:</Box>
                                    </Stack.Item>
                                    {domains.map((domain) => (
                                      <Stack.Item key={domain}>
                                        <Button
                                          selected={domain === activeDomain}
                                          onClick={() =>
                                            setSelectedDomain(domain)
                                          }
                                        >
                                          @{domain}
                                        </Button>
                                      </Stack.Item>
                                    ))}
                                  </Stack>
                                </Stack.Item>
                              )}
                            </Stack>
                          </Section>
                        </Stack.Item>
                      )}

                      <Stack.Item>
                        <Input
                          fluid
                          placeholder="Filter accounts by email address..."
                          value={accountQuery}
                          onInput={(_, val) => setAccountQuery(val)}
                          onChange={(_, val) => setAccountQuery(val)}
                        />
                      </Stack.Item>

                      <Stack.Item>
                        {filteredAccounts.length === 0 ? (
                          <Box color="label">No matching accounts found.</Box>
                        ) : (
                          <Table>
                            {filteredAccounts.map((account) => (
                              <Table.Row
                                key={account.uid}
                                className="candystripe"
                              >
                                <Table.Cell>{account.login}</Table.Cell>
                                <Table.Cell collapsing>
                                  {Boolean(account.suspended) && (
                                    <Box color="bad" bold>
                                      SUSPENDED
                                    </Box>
                                  )}
                                </Table.Cell>
                                <Table.Cell collapsing textAlign="right">
                                  <Button
                                    icon="folder-open"
                                    disabled={!authorized}
                                    onClick={() =>
                                      act('viewaccount', { uid: account.uid })
                                    }
                                  >
                                    Manage
                                  </Button>
                                </Table.Cell>
                              </Table.Row>
                            ))}
                          </Table>
                        )}
                      </Stack.Item>
                    </Stack>
                  </Section>
                </Stack.Item>
              )}
            </>
          )}

          {Boolean(terminal) && (
            <Stack.Item>
              <NtosTerminalSection />
            </Stack.Item>
          )}
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
