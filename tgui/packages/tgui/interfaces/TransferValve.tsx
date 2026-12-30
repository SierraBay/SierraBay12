import { Box, Button, LabeledList, Section, Stack } from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type Data = {
  attachmentOne: string | null;
  attachmentTwo: string | null;
  valveAttachment: string | null;
  valveOpen: BooleanLike;
  armed: BooleanLike;
};

export const TransferValve = () => {
  const { act, data } = useBackend<Data>();
  const { attachmentOne, attachmentTwo, valveAttachment, valveOpen, armed } =
    data;

  const isArmed = Boolean(armed);
  const isOpen = Boolean(valveOpen);
  const bothTanks = Boolean(attachmentOne && attachmentTwo);
  const canArm = bothTanks && Boolean(valveAttachment) && !isArmed;

  return (
    <Window width={420} height={240}>
      <Window.Content>
        <Stack vertical fill>
          <Stack.Item grow>
            <Section
              title="Attachments"
              fill
              buttons={
                isArmed && (
                  <Box color="bad" bold>
                    ARMED
                  </Box>
                )
              }
            >
              <LabeledList>
                <LabeledList.Item
                  label="Attachment One"
                  buttons={
                    <Button
                      icon="eject"
                      disabled={!attachmentOne || isArmed}
                      onClick={() => act('tankone')}
                    >
                      Remove
                    </Button>
                  }
                >
                  {attachmentOne || (
                    <Box italic color="label">
                      None
                    </Box>
                  )}
                </LabeledList.Item>

                <LabeledList.Item
                  label="Attachment Two"
                  buttons={
                    <Button
                      icon="eject"
                      disabled={!attachmentTwo || isArmed}
                      onClick={() => act('tanktwo')}
                    >
                      Remove
                    </Button>
                  }
                >
                  {attachmentTwo || (
                    <Box italic color="label">
                      None
                    </Box>
                  )}
                </LabeledList.Item>

                <LabeledList.Item label="Valve Attachment">
                  <Stack align="center" wrap g={0.5}>
                    <Stack.Item grow minWidth={0}>
                      {valveAttachment || (
                        <Box italic color="label">
                          None
                        </Box>
                      )}
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="eject"
                        disabled={!valveAttachment || isArmed}
                        onClick={() => act('rem_device')}
                      >
                        Remove
                      </Button>
                    </Stack.Item>
                    {Boolean(valveAttachment) && (
                      <>
                        <Stack.Item>
                          <Button
                            icon="wrench"
                            disabled={isArmed}
                            onClick={() => act('device')}
                          >
                            View
                          </Button>
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            icon="bolt"
                            color={isArmed ? 'danger' : undefined}
                            disabled={!isArmed}
                            onClick={() => act('activate')}
                          >
                            Trigger
                          </Button>
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            icon="exclamation-triangle"
                            color={isArmed ? 'bad' : 'average'}
                            disabled={!canArm}
                            onClick={() => act('arm')}
                          >
                            Arm
                          </Button>
                        </Stack.Item>
                      </>
                    )}
                  </Stack>
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title="Valve Status">
              <Stack>
                <Stack.Item grow>
                  <Button
                    fluid
                    icon="lock-open"
                    textAlign="center"
                    selected={isOpen}
                    disabled={!bothTanks || isArmed}
                    onClick={() => act('open')}
                  >
                    Open
                  </Button>
                </Stack.Item>
                <Stack.Item grow>
                  <Button
                    fluid
                    icon="lock"
                    textAlign="center"
                    selected={!isOpen}
                    disabled={!bothTanks || isArmed}
                    onClick={() => act('open')}
                  >
                    Close
                  </Button>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
