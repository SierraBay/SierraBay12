import {
  Box,
  Button,
  Dropdown,
  LabeledList,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type FaxData = {
  name: string | null;
  pdas: number;
  authenticated: boolean;
  scan: string | null;
  network: string;
  paper: string | null;
  destination: string;
  destinations: string[];
  send_cooldown?: number;
};

export const Fax = () => {
  const { act, data } = useBackend<FaxData>();
  const {
    name,
    pdas = 0,
    authenticated,
    scan,
    network,
    paper,
    destination,
    destinations = [],
    send_cooldown = 0,
  } = data;

  const isAuthenticated = Boolean(authenticated);
  const canSend =
    isAuthenticated &&
    Boolean(paper) &&
    Boolean(destination) &&
    destination !== 'Nobody' &&
    send_cooldown <= 0;

  const sendBlockReason = !isAuthenticated
    ? 'Authenticate with an ID card first'
    : !paper
      ? 'Insert a document to send'
      : !destination || destination === 'Nobody'
        ? 'Select a destination'
        : send_cooldown > 0
          ? `Ready in ${send_cooldown}s`
          : undefined;

  return (
    <Window width={400} height={340}>
      <Window.Content>
        <Stack fill vertical>
          <Stack.Item>
            <Section title={network}>
              <LabeledList>
                <LabeledList.Item label="Department">
                  <Box bold>{name || 'Unconfigured'}</Box>
                </LabeledList.Item>
                <LabeledList.Item label="Linked PDAs">{pdas}</LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section
              title="Authentication"
              buttons={
                <Button
                  icon={scan ? 'eject' : 'credit-card'}
                  content={scan ? 'Eject ID' : 'Insert ID'}
                  onClick={() => act('scan_card')}
                />
              }
            >
              <LabeledList>
                <LabeledList.Item label="ID Card">
                  {scan || <Box color="label">No card inserted</Box>}
                </LabeledList.Item>
                <LabeledList.Item label="Status">
                  {isAuthenticated ? (
                    <Stack align="center" justify="space-between" g={1}>
                      <Stack.Item>
                        <Box bold color="good">
                          Authenticated
                        </Box>
                      </Stack.Item>
                      <Stack.Item>
                        <Button
                          icon="sign-out-alt"
                          color="bad"
                          content="Logout"
                          onClick={() => act('logout')}
                        />
                      </Stack.Item>
                    </Stack>
                  ) : (
                    <Stack align="center" justify="space-between" g={1}>
                      <Stack.Item>
                        <Box color="label">Not authenticated</Box>
                      </Stack.Item>
                      <Stack.Item>
                        <Button
                          icon="sign-in-alt"
                          color="good"
                          disabled={!scan}
                          tooltip={
                            !scan ? 'Insert an ID card first' : undefined
                          }
                          content="Authenticate"
                          onClick={() => act('auth')}
                        />
                      </Stack.Item>
                    </Stack>
                  )}
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item grow>
            <Section
              fill
              title="Transmission"
              buttons={
                <Button
                  icon="eject"
                  disabled={!paper}
                  content="Remove"
                  onClick={() => act('remove')}
                />
              }
            >
              <LabeledList>
                <LabeledList.Item label="Document">
                  {paper || <Box color="label">No document inserted</Box>}
                </LabeledList.Item>
                <LabeledList.Item label="Destination">
                  <Dropdown
                    width="100%"
                    selected={destination}
                    options={destinations}
                    onSelected={(val) => act('dept', { destination: val })}
                  />
                </LabeledList.Item>
                <LabeledList.Item label="">
                  <Button
                    fluid
                    icon="paper-plane"
                    color="good"
                    disabled={!canSend}
                    tooltip={sendBlockReason}
                    content={
                      send_cooldown > 0
                        ? `Send Fax (${send_cooldown}s)`
                        : 'Send Fax'
                    }
                    onClick={() => act('send')}
                  />
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
