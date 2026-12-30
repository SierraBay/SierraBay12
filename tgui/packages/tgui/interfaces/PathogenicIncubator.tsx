import {
  Box,
  Button,
  Icon,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

export type PathogenicIncubatorData = {
  chemicals_inserted?: BooleanLike;
  beaker_name?: string | null;
  dish_inserted?: BooleanLike;
  food_supply?: number;
  radiation?: number;
  toxins?: number;
  on?: BooleanLike;
  system_in_use?: BooleanLike;
  chemical_volume?: number;
  max_chemical_volume?: number;
  has_virus?: BooleanLike;
  growth?: number;
  infection_rate?: number | null;
  analysed?: BooleanLike;
  has_blood?: BooleanLike;
  can_breed_virus?: BooleanLike;
  blood_already_infected?: BooleanLike;
};

export const PathogenicIncubator = () => {
  const { act, data } = useBackend<PathogenicIncubatorData>();
  const {
    chemicals_inserted,
    beaker_name,
    dish_inserted,
    food_supply = 0,
    radiation = 0,
    toxins = 0,
    on,
    system_in_use,
    chemical_volume = 0,
    max_chemical_volume = 1,
    has_virus,
    growth = 0,
    infection_rate,
    analysed,
    has_blood,
    can_breed_virus,
    blood_already_infected,
  } = data;

  const isOn = Boolean(on);
  const radMicroSv = (radiation * 10000).toLocaleString('en-US');

  let breedingStatus = 'N/A';
  let breedingColor: string | undefined = 'label';
  if (!chemicals_inserted) {
    breedingStatus = 'No container loaded';
  } else if (!dish_inserted) {
    breedingStatus = 'N/A — no dish loaded';
  } else if (!has_virus) {
    breedingStatus = 'N/A — no virus in dish';
  } else if (can_breed_virus) {
    breedingStatus = 'Suitable';
    breedingColor = 'good';
  } else if (!has_blood) {
    breedingStatus = 'No hemolytic samples detected';
    breedingColor = 'average';
  }

  return (
    <Window width={420} height={620} title="Pathogenic Incubator">
      <Window.Content scrollable>
        <Stack vertical g={1}>
          <Stack.Item>
            <Section
              title="Environmental Conditions"
              buttons={
                <Stack g={0.25}>
                  <Stack.Item>
                    <Button
                      icon="power-off"
                      selected={isOn}
                      disabled={!isOn && !dish_inserted}
                      tooltip={
                        !isOn && !dish_inserted
                          ? 'Insert a virus dish before turning on.'
                          : undefined
                      }
                      onClick={() => {
                        if (!isOn) {
                          act('power');
                        }
                      }}
                    >
                      On
                    </Button>
                  </Stack.Item>
                  <Stack.Item>
                    <Button
                      icon="times"
                      selected={!isOn}
                      onClick={() => {
                        if (isOn) {
                          act('power');
                        }
                      }}
                    >
                      Off
                    </Button>
                  </Stack.Item>
                </Stack>
              }
            >
              <Stack vertical g={0.75}>
                {!dish_inserted && !isOn && (
                  <Stack.Item color="label" fontSize="0.9em">
                    Load a virus dish to enable incubator power.
                  </Stack.Item>
                )}

                <Stack.Item>
                  <Stack wrap g={0.5}>
                    <Stack.Item>
                      <Button icon="radiation" onClick={() => act('rad')}>
                        Add Radiation (+10)
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button.Confirm
                        icon="trash"
                        color="danger"
                        disabled={!system_in_use}
                        confirmContent="Flush?"
                        tooltip={
                          system_in_use
                            ? 'Purge food, radiation, and toxins.'
                            : 'System is already clear.'
                        }
                        onClick={() => act('flush')}
                      >
                        Flush System
                      </Button.Confirm>
                    </Stack.Item>
                  </Stack>
                </Stack.Item>

                <Stack.Item>
                  <LabeledList>
                    <LabeledList.Item label="Virus Food">
                      <ProgressBar
                        value={food_supply}
                        minValue={0}
                        maxValue={100}
                        color={food_supply > 0 ? 'good' : undefined}
                      >
                        {food_supply} / 100
                      </ProgressBar>
                    </LabeledList.Item>
                    <LabeledList.Item label="Radiation Level">
                      <ProgressBar
                        value={radiation}
                        minValue={0}
                        maxValue={100}
                        color={
                          radiation >= 50
                            ? 'bad'
                            : radiation >= 25
                              ? 'average'
                              : 'good'
                        }
                      >
                        {radMicroSv} µSv ({radiation}%)
                      </ProgressBar>
                    </LabeledList.Item>
                    <LabeledList.Item label="Toxicity">
                      <ProgressBar
                        value={toxins}
                        minValue={0}
                        maxValue={100}
                        color={
                          toxins >= 50
                            ? 'bad'
                            : toxins >= 25
                              ? 'average'
                              : 'good'
                        }
                      >
                        {toxins}%
                      </ProgressBar>
                    </LabeledList.Item>
                  </LabeledList>
                </Stack.Item>

                {radiation > 50 && (
                  <Stack.Item>
                    <NoticeBox warning mb={0}>
                      <Icon name="radiation" mr={0.5} />
                      High radiation ({'>'}50): risk of major mutation.
                    </NoticeBox>
                  </Stack.Item>
                )}

                {toxins > 70 && (
                  <Stack.Item>
                    <NoticeBox danger mb={0}>
                      <Icon name="skull-crossbones" mr={0.5} />
                      Critical toxicity ({'>'}70%): viral culture will die.
                    </NoticeBox>
                  </Stack.Item>
                )}
              </Stack>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section
              title="Chemicals"
              buttons={
                <Button
                  icon="eject"
                  disabled={!chemicals_inserted}
                  onClick={() => act('ejectchem')}
                >
                  Eject Chemicals
                </Button>
              }
            >
              <Box minHeight="84px">
                <Stack vertical g={0.75}>
                  <Stack.Item>
                    <LabeledList>
                      <LabeledList.Item label="Container">
                        {chemicals_inserted ? (
                          <Box style={{ overflowWrap: 'anywhere' }}>
                            {beaker_name || 'Loaded container'}
                          </Box>
                        ) : (
                          <Box color="average">No chemicals inserted.</Box>
                        )}
                      </LabeledList.Item>
                      <LabeledList.Item label="Volume">
                        <ProgressBar
                          value={chemicals_inserted ? chemical_volume : 0}
                          minValue={0}
                          maxValue={Math.max(1, max_chemical_volume)}
                          color={chemicals_inserted ? 'good' : undefined}
                        >
                          {chemicals_inserted
                            ? `${+chemical_volume.toFixed(1)} / ${max_chemical_volume} u`
                            : 'No container'}
                        </ProgressBar>
                      </LabeledList.Item>
                      <LabeledList.Item label="Breeding Env.">
                        <Box color={breedingColor}>{breedingStatus}</Box>
                      </LabeledList.Item>
                    </LabeledList>
                  </Stack.Item>

                  {Boolean(blood_already_infected) && (
                    <Stack.Item>
                      <NoticeBox danger mb={0}>
                        <Icon name="exclamation-triangle" mr={0.5} />
                        CAUTION: Viral infection detected in blood sample.
                      </NoticeBox>
                    </Stack.Item>
                  )}

                  <Stack.Item>
                    <Button
                      icon="syringe"
                      disabled={!can_breed_virus}
                      tooltip={
                        can_breed_virus
                          ? 'Inject the loaded viral strain into the blood sample.'
                          : breedingStatus
                      }
                      onClick={() => act('virus')}
                    >
                      Breed Virus
                    </Button>
                  </Stack.Item>
                </Stack>
              </Box>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section
              title="Virus Dish"
              buttons={
                <Button
                  icon="eject"
                  disabled={!dish_inserted}
                  onClick={() => act('ejectdish')}
                >
                  Eject Dish
                </Button>
              }
            >
              <Box minHeight="56px">
                {!dish_inserted ? (
                  <Box color="average">No dish loaded.</Box>
                ) : !has_virus ? (
                  <Box color="average">Dish loaded — no virus detected.</Box>
                ) : (
                  <LabeledList>
                    <LabeledList.Item label="Growth Density">
                      <ProgressBar
                        value={growth}
                        minValue={0}
                        maxValue={100}
                        color={
                          growth >= 50
                            ? 'good'
                            : growth >= 25
                              ? 'average'
                              : 'bad'
                        }
                      >
                        {growth}%
                      </ProgressBar>
                    </LabeledList.Item>
                    <LabeledList.Item label="Infection Rate">
                      {analysed && typeof infection_rate === 'number'
                        ? infection_rate
                        : 'Unknown'}
                    </LabeledList.Item>
                  </LabeledList>
                )}
              </Box>
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
