import {
  Box,
  Button,
  LabeledList,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { HazardBox } from './common/AirlockInstruments';

type NtnetRelayData = {
  relay_id?: string | number;
  enabled?: BooleanLike;
  dos_capacity?: number;
  dos_overload?: number;
  dos_crashed?: BooleanLike;
  portable_drive?: BooleanLike;
  banned_count?: number;
};

const BUFFER_RANGES: Record<string, [number, number]> = {
  good: [0, 50],
  average: [50, 80],
  bad: [80, 100],
};

export const NtnetRelay = () => {
  const { act, data } = useBackend<NtnetRelayData>();
  const {
    relay_id,
    enabled,
    dos_capacity = 500,
    dos_overload = 0,
    dos_crashed,
    portable_drive,
    banned_count = 0,
  } = data;

  const isEnabled = Boolean(enabled);
  const bufferPct =
    dos_capacity > 0
      ? Math.min(100, Math.round((dos_overload / dos_capacity) * 100))
      : 0;

  return (
    <Window
      width={420}
      height={dos_crashed ? 175 : 230}
      title={relay_id ? `NTNet Relay #${relay_id}` : 'NTNet Quantum Relay'}
    >
      <Window.Content>
        {dos_crashed ? (
          <HazardBox>
            <Box color="white" fontSize="14px" bold mb={0.5}>
              NETWORK BUFFERS OVERLOADED
            </Box>
            <Box color="average" fontSize="11px" mb={1}>
              Overload Recovery Mode — traffic buffers overflowed and further
              requests are being dropped. Administrative override may cause data
              loss.
            </Box>
            <Stack justify="flex-end">
              <Stack.Item>
                <Button.Confirm
                  icon="radiation"
                  color="bad"
                  confirmContent="Purge buffers?"
                  onClick={() => act('restart')}
                >
                  Purge Buffered Traffic
                </Button.Confirm>
              </Stack.Item>
            </Stack>
          </HazardBox>
        ) : (
          <Stack vertical g={1}>
            <Stack.Item>
              <Section title="Relay Status">
                <LabeledList>
                  <LabeledList.Item
                    label="Operational State"
                    color={isEnabled ? 'good' : 'bad'}
                    buttons={
                      <Button
                        width={7.5}
                        textAlign="center"
                        icon="power-off"
                        color={isEnabled ? 'good' : 'bad'}
                        onClick={() => act('toggle')}
                      >
                        {isEnabled ? 'Enabled' : 'Disabled'}
                      </Button>
                    }
                  >
                    {isEnabled ? 'Routing traffic' : 'Offline'}
                  </LabeledList.Item>
                  <LabeledList.Item label="Network Buffer">
                    <ProgressBar
                      value={bufferPct}
                      minValue={0}
                      maxValue={100}
                      ranges={BUFFER_RANGES}
                    >
                      {dos_overload} / {dos_capacity} GQ
                    </ProgressBar>
                  </LabeledList.Item>
                  <LabeledList.Item
                    label="Portable Drive"
                    buttons={
                      <Button
                        icon="eject"
                        disabled={!portable_drive}
                        onClick={() => act('eject_drive')}
                      >
                        Eject
                      </Button>
                    }
                  >
                    {portable_drive ? (
                      'Installed'
                    ) : (
                      <Box color="label" italic>
                        Drive slot empty
                      </Box>
                    )}
                  </LabeledList.Item>
                </LabeledList>
              </Section>
            </Stack.Item>

            <Stack.Item>
              <HazardBox>
                <Stack align="center" justify="space-between">
                  <Stack.Item>
                    <Box color="white" bold>
                      Network Blacklist
                    </Box>
                    <Box color="average" fontSize="11px">
                      {banned_count > 0
                        ? `${banned_count} banned device(s) listed`
                        : 'Clear all banned device IDs'}
                    </Box>
                  </Stack.Item>
                  <Stack.Item>
                    <Button.Confirm
                      icon="trash"
                      color="bad"
                      confirmContent="Purge blacklist?"
                      onClick={() => act('purge')}
                    >
                      Purge Blacklist
                    </Button.Confirm>
                  </Stack.Item>
                </Stack>
              </HazardBox>
            </Stack.Item>
          </Stack>
        )}
      </Window.Content>
    </Window>
  );
};
