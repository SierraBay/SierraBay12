import {
  Box,
  Button,
  Dropdown,
  Icon,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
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

export const SuitCycler = () => {
  const { act, data } = useBackend<SuitCyclerData>();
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
    (_, index) => index + 1,
  );
  const canRefit = !active && Boolean(suit || helmet);
  const baseHeight = locked ? 235 : emagged ? 425 : 400;
  const alertHeight = (active ? 44 : 0) + (has_occupant ? 48 : 0);

  return (
    <Window width={420} height={baseHeight + alertHeight}>
      <Window.Content>
        <Stack fill vertical>
          {Boolean(active) && (
            <Stack.Item>
              <NoticeBox info mb={0}>
                Processing equipment. Controls are locked during the cycle.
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
                  <Stack.Item>
                    <Button
                      icon="eject"
                      color="bad"
                      disabled={locked || active}
                      onClick={() => act('eject_occupant')}
                    >
                      Eject
                    </Button>
                  </Stack.Item>
                </Stack>
              </NoticeBox>
            </Stack.Item>
          )}

          <Stack.Item>
            <Section
              title={model_text ? `${model_text} Unit` : 'Unit Status'}
              buttons={
                <Button
                  icon={locked ? 'unlock' : 'lock'}
                  selected={locked}
                  disabled={active}
                  onClick={() => act('toggle_lock')}
                >
                  {locked ? 'Unlock' : 'Lock'}
                </Button>
              }
            >
              <Stack justify="space-between" align="center" g={1}>
                <Stack.Item>
                  <Icon
                    name={active ? 'cog' : 'check-circle'}
                    spin={active}
                    color={active ? 'average' : 'good'}
                    mr={0.5}
                  />
                  <Box inline color={active ? 'average' : 'good'} bold>
                    {active ? 'Cycling' : 'Ready'}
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
                <Stack.Item>
                  <Icon
                    name="sun"
                    color={radiation_level > 3 ? 'bad' : 'label'}
                    mr={0.5}
                  />
                  <Box inline color={radiation_level > 3 ? 'bad' : 'default'}>
                    UV {radiation_level}/{max_radiation_level}
                  </Box>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title="Stored Equipment">
              <LabeledList>
                <LabeledList.Item
                  label="Helmet"
                  buttons={
                    !locked && (
                      <Button
                        icon="eject"
                        disabled={!helmet || active}
                        onClick={() => act('eject_helmet')}
                      >
                        Eject
                      </Button>
                    )
                  }
                >
                  <Box
                    inline
                    color={helmet ? 'default' : 'label'}
                    style={{ overflowWrap: 'anywhere' }}
                  >
                    {helmet || 'Empty'}
                  </Box>
                </LabeledList.Item>
                <LabeledList.Item
                  label="Suit"
                  buttons={
                    !locked && (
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
                    )
                  }
                >
                  <Box
                    inline
                    color={suit ? 'default' : 'label'}
                    style={{ overflowWrap: 'anywhere' }}
                  >
                    {suit || 'Empty'}
                  </Box>
                  {Boolean(suit && suit_damage > 0) && (
                    <Box inline color="average" ml={1}>
                      (Damaged)
                    </Box>
                  )}
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          {!locked && (
            <>
              <Stack.Item>
                <Section
                  title="Decontamination"
                  buttons={
                    <Button
                      icon="sun"
                      disabled={active || (safeties && has_occupant)}
                      tooltip={
                        active
                          ? 'Cycle in progress'
                          : safeties && has_occupant
                            ? 'Eject occupant first'
                            : undefined
                      }
                      onClick={() => act('begin_decontamination')}
                    >
                      Start Cycle
                    </Button>
                  }
                >
                  <LabeledList>
                    <LabeledList.Item label="UV output">
                      <Stack g={0.5} align="center">
                        {levels.map((level) => (
                          <Stack.Item key={level}>
                            <Button
                              minWidth="26px"
                              textAlign="center"
                              selected={radiation_level === level}
                              color={level > 3 ? 'bad' : undefined}
                              disabled={active}
                              onClick={() =>
                                act('select_rad_level', { level })
                              }
                            >
                              {level}
                            </Button>
                          </Stack.Item>
                        ))}
                      </Stack>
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
              </Stack.Item>

              <Stack.Item>
                <Section
                  title="Refit"
                  buttons={
                    <Button
                      icon="paint-brush"
                      color="good"
                      disabled={!canRefit}
                      tooltip={
                        active
                          ? 'Cycle in progress'
                          : !suit && !helmet
                            ? 'Insert a helmet or suit to refit'
                            : undefined
                      }
                      onClick={() => act('apply_paintjob')}
                    >
                      Apply Refit
                    </Button>
                  }
                >
                  {active ? (
                    <Stack g={1}>
                      <Stack.Item color="label">Target:</Stack.Item>
                      <Stack.Item>{target_department}</Stack.Item>
                      <Stack.Item color="label">·</Stack.Item>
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
              </Stack.Item>
            </>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};
