import {
  Box,
  Button,
  Icon,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type SuitStorageData = {
  powered: boolean;
  panelopen: boolean;
  open: boolean;
  locked: boolean;
  uv: boolean;
  superuv: boolean;
  safeties: boolean;
  has_occupant: boolean;
  occupant_name: string | null;
  helmet: string | null;
  suit: string | null;
  boots: string | null;
  tank: string | null;
  mask: string | null;
};

const slots = [
  { key: 'helmet', label: 'Helmet', icon: 'hard-hat' },
  { key: 'mask', label: 'Mask', icon: 'mask' },
  { key: 'suit', label: 'Suit', icon: 'user-astronaut' },
  { key: 'tank', label: 'Tank', icon: 'tint' },
  { key: 'boots', label: 'Boots', icon: 'shoe-prints' },
] as const;

export const SuitStorageUnit = () => {
  const { act, data } = useBackend<SuitStorageData>();
  const {
    powered,
    panelopen,
    open,
    locked,
    uv,
    superuv,
    safeties,
    has_occupant,
    occupant_name,
  } = data;

  const busy = !powered || Boolean(uv);
  const canEjectSlots = !panelopen && open && !locked;
  const filledCount = slots.filter(({ key }) => Boolean(data[key])).length;
  const baseHeight = panelopen ? 235 : 335;
  const alertHeight =
    (powered ? 0 : 42) + (uv ? 42 : 0) + (has_occupant ? 48 : 0);

  return (
    <Window width={420} height={baseHeight + alertHeight}>
      <Window.Content>
        <Stack fill vertical>
          {!powered && (
            <Stack.Item>
              <NoticeBox danger mb={0}>
                Unit has no power.
              </NoticeBox>
            </Stack.Item>
          )}
          {Boolean(uv) && (
            <Stack.Item>
              <NoticeBox info mb={0}>
                Sterilization in progress ({superuv ? '15 nm' : '185 nm'}).
              </NoticeBox>
            </Stack.Item>
          )}
          {Boolean(has_occupant) && (
            <Stack.Item>
              <NoticeBox danger mb={0}>
                <Stack align="center">
                  <Stack.Item grow minWidth={0}>
                    Occupant: <b>{occupant_name}</b>
                  </Stack.Item>
                  {!panelopen && (
                    <Stack.Item>
                      <Button
                        icon="eject"
                        disabled={busy || locked}
                        onClick={() => act('eject_guy')}
                      >
                        Eject
                      </Button>
                    </Stack.Item>
                  )}
                </Stack>
              </NoticeBox>
            </Stack.Item>
          )}

          <Stack.Item>
            <Section
              title="Unit Status"
              buttons={
                !panelopen && (
                  <Stack g={0.5}>
                    {locked ? (
                      <Stack.Item>
                        <Button
                          icon="unlock"
                          disabled={busy}
                          onClick={() => act('toggle_lock')}
                        >
                          Unlock
                        </Button>
                      </Stack.Item>
                    ) : open ? (
                      <Stack.Item>
                        <Button
                          icon="door-closed"
                          disabled={busy}
                          onClick={() => act('toggle_open')}
                        >
                          Close Hatch
                        </Button>
                      </Stack.Item>
                    ) : (
                      <>
                        <Stack.Item>
                          <Button
                            icon="door-open"
                            disabled={busy}
                            onClick={() => act('toggle_open')}
                          >
                            Open Hatch
                          </Button>
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            icon="sun"
                            color={superuv ? 'bad' : undefined}
                            tooltip={`UV cycle (${superuv ? '15 nm' : '185 nm'})`}
                            disabled={busy}
                            onClick={() => act('start_UV')}
                          >
                            Sterilize
                          </Button>
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            icon="lock"
                            disabled={busy}
                            onClick={() => act('toggle_lock')}
                          >
                            Lock
                          </Button>
                        </Stack.Item>
                      </>
                    )}
                  </Stack>
                )
              }
            >
              <Stack justify="space-between" align="center" g={1}>
                <Stack.Item>
                  <Icon
                    name={powered ? 'bolt' : 'power-off'}
                    color={powered ? 'good' : 'bad'}
                    mr={0.5}
                  />
                  <Box inline color={powered ? 'good' : 'bad'} bold>
                    {powered ? 'Powered' : 'Offline'}
                  </Box>
                </Stack.Item>
                <Stack.Item>
                  <Icon
                    name={open ? 'door-open' : 'door-closed'}
                    color={open ? 'average' : 'label'}
                    mr={0.5}
                  />
                  <Box inline color={open ? 'average' : 'default'}>
                    {open ? 'Hatch Open' : 'Hatch Closed'}
                  </Box>
                </Stack.Item>
                <Stack.Item>
                  <Icon
                    name={locked ? 'lock' : 'unlock'}
                    color={locked ? 'average' : 'good'}
                    mr={0.5}
                  />
                  <Box inline color={locked ? 'average' : 'good'}>
                    {locked ? 'Locked' : 'Unlocked'}
                  </Box>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          <Stack.Item grow minHeight={0}>
            {panelopen ? (
              <Section fill title="Maintenance">
                <LabeledList>
                  <LabeledList.Item label="UV wavelength">
                    <Button
                      icon="sun"
                      selected={superuv}
                      color={superuv ? 'bad' : undefined}
                      disabled={Boolean(uv)}
                      onClick={() => act('toggleUV')}
                    >
                      {superuv ? '15 nm (Super UV)' : '185 nm (Standard)'}
                    </Button>
                  </LabeledList.Item>
                  <LabeledList.Item label="Occupant safety">
                    <Button.Checkbox
                      checked={safeties}
                      disabled={Boolean(uv)}
                      onClick={() => act('togglesafeties')}
                    >
                      Interlock
                    </Button.Checkbox>
                  </LabeledList.Item>
                </LabeledList>
              </Section>
            ) : (
              <Section
                fill
                scrollable
                title={`Storage (${filledCount}/${slots.length})`}
              >
                <LabeledList>
                  {slots.map(({ key, label, icon }) => {
                    const item = data[key];
                    return (
                      <LabeledList.Item
                        key={key}
                        label={
                          <Box inline>
                            <Icon
                              name={icon}
                              color={item ? 'label' : 'grey'}
                              mr={0.75}
                            />
                            {label}
                          </Box>
                        }
                        buttons={
                          canEjectSlots && (
                            <Button
                              icon="eject"
                              disabled={busy || !item}
                              tooltip={
                                item ? `Eject ${label.toLowerCase()}` : undefined
                              }
                              onClick={() => act(`dispense_${key}`)}
                            >
                              Eject
                            </Button>
                          )
                        }
                      >
                        <Box
                          inline
                          color={item ? 'default' : 'label'}
                          style={{ overflowWrap: 'anywhere' }}
                        >
                          {item || 'Empty'}
                        </Box>
                      </LabeledList.Item>
                    );
                  })}
                </LabeledList>
              </Section>
            )}
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
