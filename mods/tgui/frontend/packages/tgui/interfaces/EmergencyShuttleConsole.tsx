import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { getDockingMeta, HazardBox } from './common/AirlockInstruments';

type AuthEntry = {
  auth_name: string;
  auth_hash: string | null;
};

type EmergencyShuttleConsoleData = {
  connected?: boolean;
  shuttle_status?: string;
  shuttle_state?: 'idle' | 'warmup' | 'in_transit';
  has_docking?: boolean;
  docking_status?: string | null;
  docking_override?: boolean | null;
  can_launch?: boolean;
  can_cancel?: boolean;
  can_force?: boolean;
  auth_list?: AuthEntry[];
  has_auth?: boolean;
  emagged?: boolean;
  req_authorizations?: number;
};

const AUTH_BUTTON_WIDTH = 7;

export const EmergencyShuttleConsole = () => {
  const { act, data } = useBackend<EmergencyShuttleConsoleData>();
  const {
    connected = false,
    shuttle_status = 'Unknown.',
    shuttle_state = 'idle',
    has_docking = false,
    docking_status,
    docking_override = false,
    can_launch = false,
    can_cancel = false,
    can_force = false,
    auth_list = [],
    has_auth = false,
    emagged = false,
  } = data;

  const stateColor =
    shuttle_state === 'in_transit' || shuttle_state === 'warmup'
      ? 'average'
      : 'good';
  const stateLabel =
    shuttle_state === 'in_transit'
      ? 'In Transit'
      : shuttle_state === 'warmup'
        ? 'Ignition'
        : 'Idle';
  const dockMeta = getDockingMeta(docking_status);

  return (
    <Window width={380} height={365}>
      <Window.Content>
        {!connected ? (
          <NoticeBox danger>
            Unable to establish link with emergency shuttle.
          </NoticeBox>
        ) : (
          <>
            <Section title="Shuttle Status">
              <LabeledList>
                <LabeledList.Item label="State" color={stateColor}>
                  {stateLabel}
                </LabeledList.Item>
                <LabeledList.Item label="Status">
                  {shuttle_status}
                </LabeledList.Item>
                {has_docking && (
                  <LabeledList.Item label="Docking" color={dockMeta.color}>
                    {dockMeta.label}
                    {docking_override && ' [Override]'}
                  </LabeledList.Item>
                )}
              </LabeledList>
            </Section>

            <Section title="Command Authorization" pt={1}>
              <LabeledList>
                <LabeledList.Item
                  label="Clearance"
                  color={emagged ? 'bad' : has_auth ? 'good' : 'average'}
                >
                  {emagged ? 'TAMPERED' : has_auth ? 'Authorized' : 'Required'}
                </LabeledList.Item>
                {auth_list.map((entry, idx) => {
                  const isVerified = !emagged && !!entry.auth_hash;
                  return (
                    <LabeledList.Item
                      key={`${entry.auth_hash ?? 'slot'}-${idx}`}
                      label={`Slot ${idx + 1}`}
                      color={emagged ? 'bad' : isVerified ? 'good' : 'label'}
                      buttons={
                        !emagged &&
                        (entry.auth_hash ? (
                          <Button
                            width={AUTH_BUTTON_WIDTH}
                            mt={idx > 0 ? 0.5 : 0}
                            textAlign="center"
                            icon="eject"
                            color="average"
                            onClick={() =>
                              act('removeid', {
                                auth_hash: entry.auth_hash,
                              })
                            }
                          >
                            Remove
                          </Button>
                        ) : (
                          <Button
                            width={AUTH_BUTTON_WIDTH}
                            mt={idx > 0 ? 0.5 : 0}
                            textAlign="center"
                            icon="id-card"
                            onClick={() => act('scanid')}
                          >
                            Scan ID
                          </Button>
                        ))
                      }
                    >
                      <Box inline style={{ overflowWrap: 'anywhere' }}>
                        {entry.auth_name || 'Empty'}
                      </Box>
                    </LabeledList.Item>
                  );
                })}
              </LabeledList>
            </Section>

            <HazardBox>
              <LabeledList>
                <LabeledList.Item
                  labelColor="white"
                  color={can_launch ? 'good' : 'average'}
                  label="Launch Control"
                >
                  {can_launch ? 'Ready for Ignition' : 'Awaiting Clearance'}
                </LabeledList.Item>
              </LabeledList>
              <Stack pt={1} g={0.5}>
                <Stack.Item grow>
                  <Button
                    fluid
                    p={0.5}
                    textAlign="center"
                    icon="rocket"
                    color="good"
                    disabled={!can_launch}
                    onClick={() => act('move')}
                  >
                    Launch Shuttle
                  </Button>
                </Stack.Item>
                <Stack.Item grow>
                  <Button
                    fluid
                    p={0.5}
                    textAlign="center"
                    icon="ban"
                    color="average"
                    disabled={!can_cancel}
                    onClick={() => act('cancel')}
                  >
                    Cancel
                  </Button>
                </Stack.Item>
                <Stack.Item grow>
                  <Button.Confirm
                    fluid
                    p={0.5}
                    textAlign="center"
                    icon="exclamation-triangle"
                    color="bad"
                    disabled={!can_force}
                    confirmContent="Are you sure?"
                    onClick={() => act('force')}
                  >
                    Force Launch
                  </Button.Confirm>
                </Stack.Item>
              </Stack>
            </HazardBox>
          </>
        )}
      </Window.Content>
    </Window>
  );
};
