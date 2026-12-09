import { useBackend } from '../backend';
import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
} from '../components';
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
  { key: 'helmet', label: 'Helmet' },
  { key: 'mask', label: 'Mask' },
  { key: 'suit', label: 'Suit' },
  { key: 'tank', label: 'Tank' },
  { key: 'boots', label: 'Boots' },
] as const;

export const SuitStorageUnit = (props, context) => {
  const { act, data } = useBackend<SuitStorageData>(context);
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
  const baseHeight = panelopen ? 165 : open ? 260 : 125;
  const alertHeight =
    (powered ? 0 : 42) + (uv ? 42 : 0) + (has_occupant ? 48 : 0);

  return (
    <Window width={410} height={baseHeight + alertHeight}>
      <Window.Content scrollable>
        {!powered && <NoticeBox danger>Unit has no power.</NoticeBox>}
        {Boolean(uv) && <NoticeBox info>Sterilization in progress.</NoticeBox>}
        {Boolean(has_occupant) && (
          <NoticeBox danger>
            <Stack align="center">
              <Stack.Item grow>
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
        )}
        {panelopen ? (
          <Section title="Maintenance">
            <LabeledList>
              <LabeledList.Item label="UV wavelength">
                <Button
                  icon="sun"
                  selected={superuv}
                  disabled={Boolean(uv)}
                  onClick={() => act('toggleUV')}
                >
                  {superuv ? '15 nm' : '185 nm'}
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
        ) : open ? (
          <Section
            title="Equipment"
            buttons={
              <Button
                icon="door-closed"
                disabled={busy}
                onClick={() => act('toggle_open')}
              >
                Close Hatch
              </Button>
            }
          >
            <LabeledList>
              {slots.map(({ key, label }) => {
                const item = data[key];
                return (
                  <LabeledList.Item
                    key={key}
                    label={label}
                    buttons={
                      <Button
                        icon="eject"
                        disabled={busy || !item}
                        tooltip={item ? `Eject ${label.toLowerCase()}` : null}
                        onClick={() => act(`dispense_${key}`)}
                      >
                        Eject
                      </Button>
                    }
                  >
                    {item || (
                      <Box inline color="label">
                        Empty
                      </Box>
                    )}
                  </LabeledList.Item>
                );
              })}
            </LabeledList>
          </Section>
        ) : (
          <Section title={locked ? 'Locked' : 'Hatch Closed'}>
            <Stack>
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
          </Section>
        )}
      </Window.Content>
    </Window>
  );
};
