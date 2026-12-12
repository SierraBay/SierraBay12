import { type FormEvent, useLayoutEffect, useRef, useState } from 'react';
import { Icon } from 'tgui-core/components';
import { type BooleanLike, classes } from 'tgui-core/react';

import { useBackend } from '../backend';
import { type NTOSData, NtosWindow } from '../layouts/NtosWindow';

type Channel = {
  id: number;
  title: string;
  locked: BooleanLike;
};

type Message = {
  id: number;
  author: string;
  text: string;
  time: string;
  own: BooleanLike;
};

type ActiveChannel = {
  id: number;
  title: string;
  manage: BooleanLike;
  members: { id: number; name: string; operator: BooleanLike }[];
  messages: Message[];
};

type Data = NTOSData & {
  online: BooleanLike;
  nickname: string;
  muted: BooleanLike;
  admin_mode: BooleanLike;
  can_admin: BooleanLike;
  channels?: Channel[];
  current_channel?: ActiveChannel | null;
};

export function NtosRelayChat() {
  const { act, data } = useBackend<Data>();
  const [query, setQuery] = useState('');
  const [showChannels, setShowChannels] = useState(false);
  const {
    admin_mode,
    can_admin,
    channels = [],
    current_channel: channel,
    muted,
    nickname,
    online,
  } = data;
  const visibleChannels = channels.filter(({ title }) =>
    title.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <NtosWindow title="NTNet Relay Chat Client" width={760} height={560}>
      <NtosWindow.Content fitted>
        <div
          className={classes([
            'NtosRelayChat',
            (!channel || showChannels) && 'NtosRelayChat--showChannels',
          ])}
        >
          <aside className="NtosRelayChat__sidebar" aria-label="Relay channels">
            <div className="NtosRelayChat__bar">
              <span className="NtosRelayChat__mark">
                <Icon name="broadcast-tower" />
              </span>
              <div className="NtosRelayChat__label">
                <strong>NTNet Relay</strong>
                <small>NanoTrasen</small>
              </div>
              <button
                type="button"
                className="NtosRelayChat__iconButton"
                aria-label="New channel"
                title="New channel"
                disabled={!online}
                onClick={() => act('create')}
              >
                <Icon name="plus" />
              </button>
            </div>
            <label className="NtosRelayChat__search">
              <Icon name="search" />
              <input
                aria-label="Search channels"
                placeholder="Search channels"
                value={query}
                onChange={(event) => setQuery(event.currentTarget.value)}
              />
            </label>
            <nav className="NtosRelayChat__channels" aria-label="Channels">
              {visibleChannels.map(({ id, title, locked }) => {
                const selected = id === channel?.id;
                return (
                  <button
                    key={id}
                    type="button"
                    className="NtosRelayChat__channel"
                    aria-current={selected ? 'true' : undefined}
                    onClick={() => {
                      setShowChannels(false);
                      if (!selected) act('join', { id });
                    }}
                  >
                    <span className="NtosRelayChat__channelIcon">
                      <Icon name={locked ? 'lock' : 'hashtag'} />
                    </span>
                    <span className="NtosRelayChat__label">
                      <strong>{title}</strong>
                      <small>
                        {selected
                          ? 'Connected'
                          : locked
                            ? 'Password required'
                            : 'Open channel'}
                      </small>
                    </span>
                  </button>
                );
              })}
              {!visibleChannels.length && (
                <p className="NtosRelayChat__listEmpty">
                  {!online
                    ? 'Relay offline'
                    : query.trim()
                      ? 'No matching channels'
                      : 'No channels in range'}
                </p>
              )}
            </nav>
            <div className="NtosRelayChat__bar NtosRelayChat__account">
              <span className="NtosRelayChat__accountIcon">
                <Icon name={admin_mode ? 'shield-alt' : 'user'} />
              </span>
              <div className="NtosRelayChat__label">
                <strong>{nickname}</strong>
                <small>
                  {admin_mode
                    ? 'Relay administrator'
                    : muted
                      ? 'Notifications muted'
                      : 'Local profile'}
                </small>
              </div>
              <details className="NtosRelayChat__menu NtosRelayChat__menu--account">
                <summary title="Relay settings" aria-label="Relay settings">
                  <Icon name="cog" />
                </summary>
                <div className="NtosRelayChat__popover">
                  <button
                    type="button"
                    disabled={!online}
                    onClick={() => act('nickname')}
                  >
                    Change nickname
                  </button>
                  <button
                    type="button"
                    onClick={() => act('toggle_notifications')}
                  >
                    {muted ? 'Unmute notifications' : 'Mute notifications'}
                  </button>
                  {!!can_admin && (
                    <button
                      type="button"
                      disabled={!online}
                      onClick={() => act('toggle_admin')}
                    >
                      {admin_mode
                        ? 'Exit administration'
                        : 'Relay administration'}
                    </button>
                  )}
                </div>
              </details>
            </div>
          </aside>
          {channel ? (
            <Conversation
              key={channel.id}
              channel={channel}
              onBack={() => setShowChannels(true)}
            />
          ) : (
            <main className="NtosRelayChat__main NtosRelayChat__empty">
              <Icon name="comments" />
              <strong>
                {online ? 'Select a channel' : 'NTNet relay offline'}
              </strong>
              <span>
                {online
                  ? 'Open a relay channel from the list'
                  : 'Check the NTNet connection in the status bar'}
              </span>
            </main>
          )}
        </div>
      </NtosWindow.Content>
    </NtosWindow>
  );
}

function Conversation(props: { channel: ActiveChannel; onBack: () => void }) {
  const { act } = useBackend<Data>();
  const { channel, onBack } = props;
  const { id, title, manage, members, messages } = channel;
  const [draft, setDraft] = useState('');
  const transcript = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  const latestId = messages[messages.length - 1]?.id;

  useLayoutEffect(() => {
    if (transcript.current && following.current) {
      transcript.current.scrollTop = transcript.current.scrollHeight;
    }
  }, [latestId]);

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = draft.trim();
    if (!message) return;
    following.current = true;
    act('send', { id, message });
    setDraft('');
  }

  return (
    <main className="NtosRelayChat__main" aria-label={title}>
      <header className="NtosRelayChat__bar">
        <button
          type="button"
          className="NtosRelayChat__iconButton NtosRelayChat__back"
          aria-label="Back to channels"
          onClick={onBack}
        >
          <Icon name="arrow-left" />
        </button>
        <span className="NtosRelayChat__channelIcon">
          <Icon name="hashtag" />
        </span>
        <div className="NtosRelayChat__label">
          <strong>{title}</strong>
          <small>
            {members.length} {members.length === 1 ? 'member' : 'members'}
          </small>
        </div>
        <details className="NtosRelayChat__menu">
          <summary title="Channel details" aria-label="Channel details">
            <Icon name="ellipsis-h" />
          </summary>
          <div className="NtosRelayChat__popover">
            <strong>Members</strong>
            <ul className="NtosRelayChat__members">
              {members.map((member) => (
                <li key={member.id}>
                  <span>{member.name}</span>
                  {!!member.operator && <small>Operator</small>}
                </li>
              ))}
              {!members.length && <li>No members connected</li>}
            </ul>
            <button type="button" onClick={() => act('save_log', { id })}>
              Save log
            </button>
            {!!manage && (
              <>
                <button type="button" onClick={() => act('rename', { id })}>
                  Rename channel
                </button>
                <button type="button" onClick={() => act('password', { id })}>
                  Set password
                </button>
                <button type="button" onClick={() => act('delete', { id })}>
                  Delete channel
                </button>
              </>
            )}
            <button type="button" onClick={() => act('leave', { id })}>
              Leave channel
            </button>
          </div>
        </details>
      </header>
      <div
        className="NtosRelayChat__transcript"
        role="log"
        aria-label="Channel messages"
        tabIndex={0}
        ref={transcript}
        onScroll={(event) => {
          const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
          following.current = scrollHeight - scrollTop - clientHeight < 32;
        }}
      >
        <div className="NtosRelayChat__messages">
          {messages.map(({ id, author, text, time, own }) =>
            author ? (
              <div
                key={id}
                className={classes([
                  'NtosRelayChat__message',
                  !!own && 'NtosRelayChat__message--own',
                ])}
              >
                <header>
                  <strong>{author}</strong>
                  <time>{time}</time>
                </header>
                <div>{text}</div>
              </div>
            ) : (
              <div className="NtosRelayChat__event" key={id}>
                <time>{time}</time> {text}
              </div>
            ),
          )}
          {!messages.length && (
            <p className="NtosRelayChat__event">No messages yet</p>
          )}
        </div>
      </div>
      <form className="NtosRelayChat__composer" onSubmit={send}>
        <input
          aria-label="Message"
          maxLength={512}
          placeholder="Write a message"
          value={draft}
          onChange={(event) => setDraft(event.currentTarget.value)}
        />
        <button type="submit" disabled={!draft.trim()}>
          <Icon name="paper-plane" />
          <span>Send</span>
        </button>
      </form>
    </main>
  );
}
