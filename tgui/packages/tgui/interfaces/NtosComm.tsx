import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Input,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
  Table,
  Tabs,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { sanitizePencodeHtml } from '../sanitize';
import { mapNtosProgramIcon } from './common/ntos';

const STATE_DEFAULT = 1;
const STATE_MESSAGELIST = 2;
const STATE_VIEWMESSAGE = 3;
const STATE_STATUSDISPLAY = 4;
const STATE_ALERT_LEVEL = 5;

type CommMessage = {
  id: number;
  title: string;
  contents: string;
};

type SecurityLevelOption = {
  title: string;
  ref: string;
};

type EvacOption = {
  option_text: string;
  option_target: string;
  needs_syscontrol: BooleanLike;
  silicon_allowed: BooleanLike;
};

type NtosCommData = NTOSData & {
  authenticated?: BooleanLike;
  net_comms?: BooleanLike;
  net_syscont?: BooleanLike;
  emagged?: BooleanLike;
  have_printer?: BooleanLike;
  isAI?: BooleanLike;
  state?: number;
  boss_short?: string;
  message_line1?: string;
  message_line2?: string;
  announcement_cooldown?: BooleanLike;
  centcomm_cooldown?: BooleanLike;
  relay_online?: BooleanLike;
  current_security_level_ref?: string;
  current_security_level_title?: string;
  cannot_change_security_level?: BooleanLike;
  current_security_level_is_high_security_level?: BooleanLike;
  security_levels?: SecurityLevelOption[];
  messages?: CommMessage[];
  message_current?: CommMessage | null;
  evac_options?: EvacOption[];
};

const STATUS_IMAGES = [
  { label: 'EC Logo', image: 'default', icon: 'cog' },
  { label: 'EVA Ban', image: 'eva_ban', icon: 'ban' },
  { label: 'Lockdown', image: 'lockdown', icon: 'lock' },
  { label: 'Medical', image: 'medical', icon: 'first-aid' },
  { label: 'Biohazard', image: 'biohazard', icon: 'biohazard' },
  { label: 'Radiation', image: 'radiation', icon: 'radiation' },
  { label: 'Internals', image: 'internals', icon: 'head-side-mask' },
  { label: 'Evacuation', image: 'evacuation', icon: 'exclamation-triangle' },
] as const;

export const NtosComm = () => {
  const { act, data } = useBackend<NtosCommData>();

  const {
    authenticated,
    net_comms,
    net_syscont,
    emagged,
    have_printer,
    isAI,
    state = STATE_DEFAULT,
    boss_short = 'Central Command',
    message_line1 = '',
    message_line2 = '',
    announcement_cooldown,
    centcomm_cooldown,
    relay_online = 1,
    current_security_level_ref,
    current_security_level_title = 'Unknown',
    cannot_change_security_level,
    current_security_level_is_high_security_level,
    security_levels = [],
    messages = [],
    message_current,
    evac_options = [],
  } = data;

  const [line1Input, setLine1Input] = useState(message_line1);
  const [line2Input, setLine2Input] = useState(message_line2);

  useEffect(() => {
    setLine1Input(message_line1);
  }, [message_line1]);

  useEffect(() => {
    setLine2Input(message_line2);
  }, [message_line2]);

  const hasComms = Boolean(net_comms);
  const hasSysControl = Boolean(net_syscont);
  const isSilicon = Boolean(isAI);
  const isEmagged = Boolean(emagged);
  const hasPrinter = Boolean(have_printer);
  const onAnnounceCooldown = Boolean(announcement_cooldown);
  const onCentcommCooldown = Boolean(centcomm_cooldown);
  const isRelayOnline = Boolean(relay_online);

  return (
    <NtosWindow width={620} height={540}>
      <NtosWindow.Content scrollable>
        {!authenticated ? (
          <NoticeBox danger>
            You are unauthorized. Please insert an ID card with Bridge access.
          </NoticeBox>
        ) : (
          <Stack vertical fill g={1}>
            <Stack.Item>
              <Tabs>
                <Tabs.Tab
                  selected={state === STATE_DEFAULT}
                  icon={mapNtosProgramIcon('flag')}
                  onClick={() => act('sw_menu', { target: STATE_DEFAULT })}
                >
                  Overview
                </Tabs.Tab>
                {hasComms && (
                  <Tabs.Tab
                    selected={
                      state === STATE_MESSAGELIST || state === STATE_VIEWMESSAGE
                    }
                    icon="envelope"
                    onClick={() =>
                      act('sw_menu', { target: STATE_MESSAGELIST })
                    }
                  >
                    Messages ({messages.length})
                  </Tabs.Tab>
                )}
                {hasSysControl && (
                  <Tabs.Tab
                    selected={state === STATE_STATUSDISPLAY}
                    icon="tv"
                    onClick={() =>
                      act('sw_menu', { target: STATE_STATUSDISPLAY })
                    }
                  >
                    Status Display
                  </Tabs.Tab>
                )}
                {!isSilicon && hasSysControl && hasComms && (
                  <Tabs.Tab
                    selected={state === STATE_ALERT_LEVEL}
                    icon="exclamation-triangle"
                    onClick={() =>
                      act('sw_menu', { target: STATE_ALERT_LEVEL })
                    }
                  >
                    Alert Level
                  </Tabs.Tab>
                )}
              </Tabs>
            </Stack.Item>

            {state === STATE_DEFAULT && (
              <>
                <Stack.Item>
                  <Section
                    title="Command"
                    buttons={
                      <Box color="label">
                        Alert:{' '}
                        <Box inline bold>
                          {current_security_level_title}
                        </Box>
                      </Box>
                    }
                  >
                    <Stack vertical g={1}>
                      <Stack.Item>
                        <Button
                          fluid
                          icon="bullhorn"
                          disabled={isSilicon || !hasComms || onAnnounceCooldown}
                          tooltip={
                            onAnnounceCooldown
                              ? 'Announcement array is on cooldown (60s).'
                              : undefined
                          }
                          onClick={() => act('announce')}
                        >
                          {onAnnounceCooldown
                            ? 'Make an Announcement (Cooldown)'
                            : 'Make an Announcement'}
                        </Button>
                      </Stack.Item>
                      <Stack.Item>
                        <Button
                          fluid
                          icon="exclamation-triangle"
                          disabled={isSilicon || !hasSysControl || !hasComms}
                          onClick={() =>
                            act('sw_menu', { target: STATE_ALERT_LEVEL })
                          }
                        >
                          Change Alert Level
                        </Button>
                      </Stack.Item>
                      <Stack.Item>
                        <Button
                          fluid
                          icon="tv"
                          disabled={!hasSysControl}
                          onClick={() =>
                            act('sw_menu', { target: STATE_STATUSDISPLAY })
                          }
                        >
                          Set Status Display
                        </Button>
                      </Stack.Item>
                    </Stack>
                  </Section>
                </Stack.Item>

                <Stack.Item>
                  <Section title="Communications">
                    <Stack vertical g={1}>
                      <Stack.Item>
                        <Button
                          fluid
                          icon="envelope-open-text"
                          disabled={!hasComms}
                          onClick={() =>
                            act('sw_menu', { target: STATE_MESSAGELIST })
                          }
                        >
                          Message List ({messages.length})
                        </Button>
                      </Stack.Item>
                      <Stack.Item>
                        {isEmagged ? (
                          <Button
                            fluid
                            color="bad"
                            icon="satellite-dish"
                            disabled={
                              isSilicon || !hasComms || onCentcommCooldown
                            }
                            onClick={() =>
                              act('message', { target: 'emagged' })
                            }
                          >
                            {onCentcommCooldown
                              ? 'Emergency Message [UNKNOWN] (Recycling)'
                              : 'Send an Emergency Message to [UNKNOWN]'}
                          </Button>
                        ) : (
                          <Button
                            fluid
                            icon="satellite-dish"
                            disabled={
                              isSilicon ||
                              !hasComms ||
                              onCentcommCooldown ||
                              !isRelayOnline
                            }
                            tooltip={
                              !isRelayOnline
                                ? 'No Emergency Bluespace Relay detected.'
                                : onCentcommCooldown
                                  ? 'Arrays recycling (30s).'
                                  : undefined
                            }
                            onClick={() =>
                              act('message', { target: 'regular' })
                            }
                          >
                            {onCentcommCooldown
                              ? `Emergency Message to ${boss_short} (Recycling)`
                              : `Send an Emergency Message to ${boss_short}`}
                          </Button>
                        )}
                      </Stack.Item>
                      {!isEmagged && !isRelayOnline && (
                        <Stack.Item>
                          <NoticeBox>
                            No Emergency Bluespace Relay detected. Long-range
                            transmission unavailable.
                          </NoticeBox>
                        </Stack.Item>
                      )}
                    </Stack>
                  </Section>
                </Stack.Item>

                <Stack.Item>
                  <Section title="Additional Controls">
                    <Stack vertical g={1}>
                      <Stack.Item>
                        <Stack g={1}>
                          <Stack.Item grow>
                            <Button
                              fluid
                              icon="unlock"
                              disabled={!hasSysControl}
                              onClick={() => act('unbolt_doors')}
                            >
                              Unbolt Saferoom Doors
                            </Button>
                          </Stack.Item>
                          <Stack.Item grow>
                            <Button
                              fluid
                              icon="lock"
                              disabled={!hasSysControl}
                              onClick={() => act('bolt_doors')}
                            >
                              Bolt Saferoom Doors
                            </Button>
                          </Stack.Item>
                        </Stack>
                      </Stack.Item>
                      {evac_options.length > 0 ? (
                        evac_options.map((option) => (
                          <Stack.Item key={option.option_target}>
                            <Button
                              fluid
                              color="bad"
                              icon="shuttle-van"
                              disabled={
                                (Boolean(option.needs_syscontrol) &&
                                  !hasSysControl) ||
                                (!option.silicon_allowed && isSilicon)
                              }
                              onClick={() =>
                                act('evac', { target: option.option_target })
                              }
                            >
                              {option.option_text}
                            </Button>
                          </Stack.Item>
                        ))
                      ) : (
                        <Stack.Item>
                          <NoticeBox>
                            No further evacuation options currently available.
                          </NoticeBox>
                        </Stack.Item>
                      )}
                    </Stack>
                  </Section>
                </Stack.Item>
              </>
            )}

            {state === STATE_MESSAGELIST && (
              <Stack.Item grow>
                <Section
                  fill
                  scrollable
                  title="Incoming Messages"
                  buttons={
                    <Button
                      icon="arrow-left"
                      onClick={() => act('sw_menu', { target: STATE_DEFAULT })}
                    >
                      Back
                    </Button>
                  }
                >
                  {messages.length > 0 ? (
                    <Table>
                      <Table.Row header>
                        <Table.Cell>Title</Table.Cell>
                        <Table.Cell collapsing>Action</Table.Cell>
                      </Table.Row>
                      {messages.map((msg) => (
                        <Table.Row key={msg.id} className="candystripe">
                          <Table.Cell>{msg.title}</Table.Cell>
                          <Table.Cell collapsing>
                            <Button
                              icon="eye"
                              onClick={() =>
                                act('viewmessage', { target: msg.id })
                              }
                            >
                              View
                            </Button>
                          </Table.Cell>
                        </Table.Row>
                      ))}
                    </Table>
                  ) : (
                    <Box color="label" p={2} textAlign="center">
                      There are no messages.
                    </Box>
                  )}
                </Section>
              </Stack.Item>
            )}

            {state === STATE_VIEWMESSAGE && (
              <Stack.Item grow>
                <Section
                  fill
                  scrollable
                  title={message_current?.title || 'Message'}
                  buttons={
                    <Stack g={1}>
                      {hasPrinter && Boolean(message_current) && (
                        <Stack.Item>
                          <Button
                            icon="print"
                            onClick={() => act('printmessage')}
                          >
                            Print
                          </Button>
                        </Stack.Item>
                      )}
                      <Stack.Item>
                        <Button
                          icon="arrow-left"
                          onClick={() =>
                            act('sw_menu', { target: STATE_MESSAGELIST })
                          }
                        >
                          Back
                        </Button>
                      </Stack.Item>
                    </Stack>
                  }
                >
                  {message_current ? (
                    <LabeledList>
                      <LabeledList.Item label="Title">
                        {message_current.title}
                      </LabeledList.Item>
                      <LabeledList.Item label="Contents">
                        <Box
                          preserveWhitespace
                          className="PencodeContent"
                          dangerouslySetInnerHTML={{
                            __html: sanitizePencodeHtml(
                              String(message_current.contents ?? ''),
                            ),
                          }}
                        />
                      </LabeledList.Item>
                    </LabeledList>
                  ) : (
                    <NoticeBox>No message selected.</NoticeBox>
                  )}
                </Section>
              </Stack.Item>
            )}

            {state === STATE_STATUSDISPLAY && (
              <Stack.Item grow>
                <Section
                  fill
                  scrollable
                  title="Status Display Control"
                  buttons={
                    <Button
                      icon="arrow-left"
                      onClick={() => act('sw_menu', { target: STATE_DEFAULT })}
                    >
                      Back
                    </Button>
                  }
                >
                  <LabeledList>
                    <LabeledList.Item label="General">
                      <Stack wrap g={1}>
                        <Stack.Item>
                          <Button
                            icon="trash"
                            onClick={() =>
                              act('setstatus', { target: 'blank' })
                            }
                          >
                            Clear
                          </Button>
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            icon="clock"
                            onClick={() => act('setstatus', { target: 'time' })}
                          >
                            Local Time
                          </Button>
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            icon="shuttle-van"
                            onClick={() =>
                              act('setstatus', { target: 'shuttle' })
                            }
                          >
                            Evacuation ETA
                          </Button>
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            icon="comment-alt"
                            onClick={() =>
                              act('setstatus', { target: 'message' })
                            }
                          >
                            Message
                          </Button>
                        </Stack.Item>
                      </Stack>
                    </LabeledList.Item>

                    <LabeledList.Item label="Message Line 1">
                      <Stack g={1}>
                        <Stack.Item grow>
                          <Input
                            fluid
                            maxLength={40}
                            placeholder="(none)"
                            value={line1Input}
                            onInput={(_e, value) => setLine1Input(value)}
                            onEnter={() =>
                              act('setstatus', {
                                target: 'line1',
                                text: line1Input,
                              })
                            }
                          />
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            icon="check"
                            onClick={() =>
                              act('setstatus', {
                                target: 'line1',
                                text: line1Input,
                              })
                            }
                          >
                            Set
                          </Button>
                        </Stack.Item>
                      </Stack>
                    </LabeledList.Item>

                    <LabeledList.Item label="Message Line 2">
                      <Stack g={1}>
                        <Stack.Item grow>
                          <Input
                            fluid
                            maxLength={40}
                            placeholder="(none)"
                            value={line2Input}
                            onInput={(_e, value) => setLine2Input(value)}
                            onEnter={() =>
                              act('setstatus', {
                                target: 'line2',
                                text: line2Input,
                              })
                            }
                          />
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            icon="check"
                            onClick={() =>
                              act('setstatus', {
                                target: 'line2',
                                text: line2Input,
                              })
                            }
                          >
                            Set
                          </Button>
                        </Stack.Item>
                      </Stack>
                    </LabeledList.Item>

                    <LabeledList.Item label="Alert Display">
                      <Stack wrap g={1}>
                        <Stack.Item>
                          <Button
                            icon="exclamation-triangle"
                            onClick={() =>
                              act('setstatus', { target: 'alert' })
                            }
                          >
                            Current Security Level
                          </Button>
                        </Stack.Item>
                        {STATUS_IMAGES.map((preset) => (
                          <Stack.Item key={preset.image}>
                            <Button
                              icon={preset.icon}
                              onClick={() =>
                                act('setstatus', {
                                  target: 'image',
                                  image: preset.image,
                                })
                              }
                            >
                              {preset.label}
                            </Button>
                          </Stack.Item>
                        ))}
                      </Stack>
                    </LabeledList.Item>

                    <LabeledList.Item label="Status Border">
                      <Button
                        icon="border-all"
                        disabled={!hasComms}
                        onClick={() => act('toggle_alert_border')}
                      >
                        Toggle
                      </Button>
                    </LabeledList.Item>
                  </LabeledList>
                </Section>
              </Stack.Item>
            )}

            {state === STATE_ALERT_LEVEL && (
              <Stack.Item grow>
                <Section
                  fill
                  scrollable
                  title="Alert Level Control"
                  buttons={
                    <Button
                      icon="arrow-left"
                      onClick={() => act('sw_menu', { target: STATE_DEFAULT })}
                    >
                      Back
                    </Button>
                  }
                >
                  <Stack vertical g={1}>
                    <Stack.Item>
                      <LabeledList>
                        <LabeledList.Item label="Current Security Level">
                          <Box bold>{current_security_level_title}</Box>
                        </LabeledList.Item>
                      </LabeledList>
                    </Stack.Item>

                    {cannot_change_security_level ? (
                      <Stack.Item>
                        <NoticeBox danger>
                          The self-destruct mechanism is active! Find a way to
                          deactivate the mechanism, or evacuate.
                        </NoticeBox>
                      </Stack.Item>
                    ) : current_security_level_is_high_security_level ? (
                      <Stack.Item>
                        <NoticeBox danger>
                          This emergency may not be resolved from this system!
                          Utilize the authentication devices.
                        </NoticeBox>
                      </Stack.Item>
                    ) : (
                      <Stack.Item>
                        <Box color="label" mb={1}>
                          Set Security Level:
                        </Box>
                        <Stack vertical g={1}>
                          {security_levels.map((level) => (
                            <Stack.Item key={level.ref}>
                              <Button
                                fluid
                                selected={
                                  current_security_level_ref === level.ref
                                }
                                disabled={
                                  current_security_level_ref === level.ref ||
                                  isSilicon
                                }
                                onClick={() =>
                                  act('setalert', { target: level.ref })
                                }
                              >
                                {level.title}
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

            {state !== STATE_DEFAULT &&
              state !== STATE_MESSAGELIST &&
              state !== STATE_VIEWMESSAGE &&
              state !== STATE_STATUSDISPLAY &&
              state !== STATE_ALERT_LEVEL && (
                <Stack.Item>
                  <NoticeBox danger>
                    <Stack align="center" justify="space-between">
                      <Stack.Item>
                        Something went wrong. Please reset your console.
                      </Stack.Item>
                      <Stack.Item>
                        <Button
                          onClick={() =>
                            act('sw_menu', { target: STATE_DEFAULT })
                          }
                        >
                          Back
                        </Button>
                      </Stack.Item>
                    </Stack>
                  </NoticeBox>
                </Stack.Item>
              )}
          </Stack>
        )}
      </NtosWindow.Content>
    </NtosWindow>
  );
};
