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
import { NtosBinaryStream } from './common/NtosExtras';

type DosRelayEntry = {
  id: number | string;
  operable: BooleanLike;
};

export type NtosDosData = NTOSData & {
  error?: string | null;
  active?: BooleanLike;
  target_id?: number | string | null;
  speed?: number;
  percentage?: number;
  dos_strings?: string[];
  relays?: DosRelayEntry[];
  focus?: number | string | null;
};

export const NtosDos = () => {
  const { act, data } = useBackend<NtosDosData>();
  const { error, active, target_id, speed = 0, percentage = 0, focus } = data;
  const dos_strings = data.dos_strings ?? [];
  const relays = data.relays ?? [];

  return (
    <NtosWindow title="DoS Traffic Generator" width={480} height={410}>
      <NtosWindow.Content scrollable>
        {error ? (
          <Section
            title="System Error"
            buttons={
              <Button icon="redo" onClick={() => act('PRG_reset')}>
                Reset
              </Button>
            }
          >
            <NoticeBox danger>{error}</NoticeBox>
          </Section>
        ) : active ? (
          <Section
            title={`Flooding Relay ${target_id ?? ''}`}
            buttons={
              <Button icon="stop" color="bad" onClick={() => act('PRG_reset')}>
                Abort
              </Button>
            }
          >
            <Stack vertical g={1}>
              <Stack.Item>
                <LabeledList>
                  <LabeledList.Item label="Transmit Rate">
                    {speed} GQ/s
                  </LabeledList.Item>
                  <LabeledList.Item label="Relay Overload">
                    <ProgressBar value={percentage} minValue={0} maxValue={100}>
                      {percentage}%
                    </ProgressBar>
                  </LabeledList.Item>
                </LabeledList>
              </Stack.Item>
              {dos_strings.length > 0 && (
                <Stack.Item>
                  <NtosBinaryStream lines={dos_strings} />
                </Stack.Item>
              )}
            </Stack>
          </Section>
        ) : (
          <Section
            title="Select Target Relay"
            buttons={
              <Button
                icon="bolt"
                color="bad"
                disabled={focus === null || focus === undefined}
                onClick={() => act('PRG_execute')}
              >
                Execute
              </Button>
            }
          >
            <Stack vertical g={1}>
              <Stack.Item>
                <LabeledList>
                  <LabeledList.Item label="Targeted Device ID">
                    <Box bold>
                      {focus !== null && focus !== undefined ? focus : 'None'}
                    </Box>
                  </LabeledList.Item>
                </LabeledList>
              </Stack.Item>
              <Stack.Item>
                {relays.length === 0 ? (
                  <NoticeBox warning>
                    No NTNet quantum relays detected on network.
                  </NoticeBox>
                ) : (
                  <Stack wrap g={0.5}>
                    {relays.map((relay) => (
                      <Stack.Item key={String(relay.id)}>
                        <Button
                          icon="broadcast-tower"
                          selected={focus === relay.id}
                          color={!relay.operable ? 'bad' : undefined}
                          tooltip={
                            relay.operable
                              ? `Target Relay ${relay.id}`
                              : `Relay ${relay.id} (Offline)`
                          }
                          onClick={() =>
                            act('PRG_target_relay', { relay: relay.id })
                          }
                        >
                          Relay {relay.id}
                          {!relay.operable ? ' (Offline)' : ''}
                        </Button>
                      </Stack.Item>
                    ))}
                  </Stack>
                )}
              </Stack.Item>
            </Stack>
          </Section>
        )}
      </NtosWindow.Content>
    </NtosWindow>
  );
};
