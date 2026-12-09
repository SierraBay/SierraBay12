import { useBackend } from '../backend';
import {
  Box,
  Button,
  Dropdown,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
} from '../components';
import { Window } from '../layouts';

type SuitCyclerData = {
  model_text: string;
  active: boolean;
  locked: boolean;
  safeties: boolean;
  emagged: boolean;
  can_repair: boolean;
  radiation_level: number;
  max_radiation_level: number;
  target_department: string | null;
  target_species: string | null;
  departments: string[];
  species: string[];
  helmet: string | null;
  suit: string | null;
  suit_damage: number;
  has_occupant: boolean;
  occupant_name: string | null;
};

export const SuitCycler = (props, context) => {
  const { act, data } = useBackend<SuitCyclerData>(context);
  const {
    model_text,
    active,
    locked,
    safeties,
    emagged,
    can_repair,
    radiation_level,
    max_radiation_level,
    target_department,
    target_species,
    departments = [],
    species = [],
    helmet,
    suit,
    suit_damage,
    has_occupant,
    occupant_name,
  } = data;
  const levels = Array.from(
    { length: max_radiation_level },
    (_, index) => index + 1
  );

  return (
    <Window width={412} height={440}>
      <Window.Content scrollable>
        {Boolean(active) && (
          <NoticeBox info>
            Processing equipment. Controls are locked during the cycle.
          </NoticeBox>
        )}
        <Section title={model_text || 'Controls'}>
          <Button
            icon={locked ? 'unlock' : 'lock'}
            selected={locked}
            disabled={active}
            onClick={() => act('toggle_lock')}
          >
            {locked ? 'Unlock Unit' : 'Lock Unit'}
          </Button>
          {Boolean(has_occupant) && (
            <Button
              icon="eject"
              color="bad"
              disabled={locked || active}
              onClick={() => act('eject_occupant')}
            >
              Eject occupant
            </Button>
          )}
        </Section>
        {Boolean(has_occupant) && (
          <NoticeBox danger>Occupant: {occupant_name}</NoticeBox>
        )}
        {!locked && (
          <>
            <Section
              title="Decontamination"
              buttons={
                <Button
                  icon="sun"
                  disabled={active || (safeties && has_occupant)}
                  onClick={() => act('begin_decontamination')}
                >
                  Start Cycle
                </Button>
              }
            >
              <LabeledList>
                <LabeledList.Item label="UV output">
                  {levels.map((level) => (
                    <Button
                      key={level}
                      selected={radiation_level === level}
                      color={level > 3 ? 'bad' : undefined}
                      disabled={active}
                      onClick={() => act('select_rad_level', { level })}
                    >
                      {level}
                    </Button>
                  ))}
                </LabeledList.Item>
                {Boolean(emagged) && (
                  <LabeledList.Item label="Occupant safety">
                    <Button.Checkbox
                      checked={safeties}
                      disabled={active}
                      onClick={() => act('toggle_safeties')}
                    >
                      Interlock
                    </Button.Checkbox>
                  </LabeledList.Item>
                )}
              </LabeledList>
            </Section>
            <Section title="Stored Equipment">
              <LabeledList>
                <LabeledList.Item
                  label="Helmet"
                  buttons={
                    <Button
                      icon="eject"
                      disabled={!helmet || active}
                      onClick={() => act('eject_helmet')}
                    >
                      Eject
                    </Button>
                  }
                >
                  {helmet || <Box color="label">Empty</Box>}
                </LabeledList.Item>
                <LabeledList.Item
                  label="Suit"
                  buttons={
                    <>
                      {Boolean(can_repair && suit && suit_damage > 0) && (
                        <Button
                          icon="wrench"
                          disabled={active}
                          onClick={() => act('repair_suit')}
                        >
                          Repair
                        </Button>
                      )}
                      <Button
                        icon="eject"
                        disabled={!suit || active}
                        onClick={() => act('eject_suit')}
                      >
                        Eject
                      </Button>
                    </>
                  }
                >
                  {suit || <Box color="label">Empty</Box>}
                </LabeledList.Item>
              </LabeledList>
            </Section>
            <Section
              title="Refit"
              buttons={
                <Button
                  icon="paint-brush"
                  color="good"
                  disabled={active || (!suit && !helmet)}
                  onClick={() => act('apply_paintjob')}
                >
                  Apply Refit
                </Button>
              }
            >
              {active ? (
                <Stack>
                  <Stack.Item>{target_department}</Stack.Item>
                  <Stack.Item>{target_species}</Stack.Item>
                </Stack>
              ) : (
                <LabeledList>
                  <LabeledList.Item label="Department">
                    <Dropdown
                      selected={target_department}
                      options={departments}
                      onSelected={(department) =>
                        act('select_department', { department })
                      }
                    />
                  </LabeledList.Item>
                  <LabeledList.Item label="Species">
                    <Dropdown
                      selected={target_species}
                      options={species}
                      onSelected={(species) =>
                        act('select_species', { species })
                      }
                    />
                  </LabeledList.Item>
                </LabeledList>
              )}
            </Section>
          </>
        )}
      </Window.Content>
    </Window>
  );
};
