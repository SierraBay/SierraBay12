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
  { key: 'suit', label: 'Suit', icon: 'user-astronaut' },
  { key: 'helmet', label: 'Helmet', icon: 'hard-hat' },
  { key: 'mask', label: 'Mask', icon: 'head-side-mask' },
  { key: 'boots', label: 'Boots', icon: 'shoe-prints' },
  { key: 'tank', label: 'Tank', icon: 'wind' },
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

  return (
    <Window width={366} height={open || has_occupant ? 350 : 220}>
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
                    disabled={!powered || locked || uv}
                    onClick={() => act('eject_guy')}
                  >
                    Eject occupant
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
                  disabled={uv}
                  onClick={() => act('toggleUV')}
                >
                  {superuv ? '15 nm' : '185 nm'}
                </Button>
              </LabeledList.Item>
              <LabeledList.Item label="Occupant safety">
                <Button.Checkbox
                  checked={safeties}
                  disabled={uv}
                  onClick={() => act('togglesafeties')}
                >
                  Interlock
                </Button.Checkbox>
              </LabeledList.Item>
            </LabeledList>
          </Section>
        ) : (
          <Section
            title={locked ? 'Locked' : open ? 'Hatch open' : 'Hatch closed'}
          >
            {locked ? (
              <Button
                icon="unlock"
                disabled={!powered || uv}
                onClick={() => act('toggle_lock')}
              >
                Unlock
              </Button>
            ) : (
              <>
                <Button
                  icon={open ? 'door-closed' : 'door-open'}
                  disabled={!powered || uv}
                  onClick={() => act('toggle_open')}
                >
                  {open ? 'Close Hatch' : 'Open Hatch'}
                </Button>
                {!open && (
                  <>
                    <Button
                      icon="sun"
                      disabled={!powered || uv}
                      onClick={() => act('start_UV')}
                    >
                      Sterilize
                    </Button>
                    <Button
                      icon="lock"
                      disabled={!powered || uv}
                      onClick={() => act('toggle_lock')}
                    >
                      Lock
                    </Button>
                  </>
                )}
              </>
            )}
          </Section>
        )}
        {!panelopen && Boolean(open) && (
          <Section title="Equipment">
            <LabeledList>
              {slots.map(({ key, label, icon }) => (
                <LabeledList.Item key={key} label={label}>
                  <Button
                    icon={icon}
                    disabled={!powered || uv || !data[key]}
                    tooltip={`Eject ${label.toLowerCase()}`}
                    onClick={() => act(`dispense_${key}`)}
                  >
                    {data[key] || <Box color="label">Empty</Box>}
                  </Button>
                </LabeledList.Item>
              ))}
            </LabeledList>
          </Section>
        )}
      </Window.Content>
    </Window>
  );
};
