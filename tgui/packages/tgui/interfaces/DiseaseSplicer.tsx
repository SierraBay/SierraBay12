import {
  Box,
  Button,
  Icon,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type VirusEffect = {
  name: string;
  stage: number;
  badness: number;
  reference: string;
};

type BufferEffect = {
  name: string;
  stage: number;
};

export type DiseaseSplicerData = {
  dish_inserted?: BooleanLike;
  has_virus?: BooleanLike;
  growth?: number;
  analysed?: BooleanLike;
  affected_species?: string | null;
  buffer?: BufferEffect | null;
  species_buffer?: string | null;
  busy?: string | null;
  busy_remaining?: number;
  busy_total?: number;
  effects?: VirusEffect[];
  info?: string | null;
};

const SPLICE_STAGES = [1, 2, 3, 4];

export const DiseaseSplicer = () => {
  const { act, data } = useBackend<DiseaseSplicerData>();
  const {
    dish_inserted,
    has_virus,
    growth = 0,
    affected_species,
    buffer,
    species_buffer,
    busy,
    busy_remaining = 0,
    busy_total = 0,
    effects = [],
    info,
  } = data;

  const canSpliceBase = Boolean(dish_inserted) && Boolean(has_virus) && growth >= 50;
  const elapsed = busy_total > 0 ? Math.max(0, busy_total - busy_remaining) : 0;

  let spliceDisabledReason = '';
  if (!dish_inserted) {
    spliceDisabledReason = 'No dish loaded.';
  } else if (!has_virus) {
    spliceDisabledReason = 'No virus detected in dish.';
  } else if (growth < 50) {
    spliceDisabledReason = 'Requires at least 50% growth density.';
  }

  return (
    <Window width={420} height={620} title="Disease Splicer">
      <Window.Content>
        <Stack vertical fill g={1}>
          {busy ? (
            <Stack.Item grow minHeight={0}>
              <Section title="Processing" fill>
                <Stack vertical g={1}>
                  <Stack.Item>
                    <NoticeBox warning>
                      <Icon name="spinner" spin mr={0.75} />
                      {busy}
                    </NoticeBox>
                  </Stack.Item>
                  {busy_total > 0 && (
                    <Stack.Item>
                      <ProgressBar
                        value={elapsed}
                        minValue={0}
                        maxValue={Math.max(1, busy_total)}
                        color="average"
                      >
                        {busy_remaining} ticks remaining
                      </ProgressBar>
                    </Stack.Item>
                  )}
                  <Stack.Item color="label">
                    Thank you for your patience.
                  </Stack.Item>
                </Stack>
              </Section>
            </Stack.Item>
          ) : (
            <>
              <Stack.Item>
                <Section
                  title="Virus Dish"
                  buttons={
                    <Button
                      icon="eject"
                      disabled={!dish_inserted}
                      onClick={() => act('eject')}
                    >
                      Eject Dish
                    </Button>
                  }
                >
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
                        {dish_inserted ? `${growth}%` : 'No dish'}
                        {Boolean(dish_inserted) && growth < 50
                          ? ' (need 50%)'
                          : ''}
                      </ProgressBar>
                    </LabeledList.Item>
                    {!info && Boolean(affected_species) && (
                      <LabeledList.Item label="Affected Species">
                        <Box style={{ overflowWrap: 'anywhere' }}>
                          {affected_species}
                        </Box>
                      </LabeledList.Item>
                    )}
                  </LabeledList>
                </Section>
              </Stack.Item>

              <Stack.Item grow minHeight={0}>
                <Section title="Symptoms" fill scrollable>
                  {info ? (
                    <Box color="average">{info}</Box>
                  ) : effects.length === 0 ? (
                    <Box color="label">No symptoms detected.</Box>
                  ) : (
                    <Table>
                      {effects.map((effect) => (
                        <Table.Row
                          key={effect.reference}
                          className="candystripe"
                        >
                          <Table.Cell collapsing color="label" pr={1}>
                            Stage {effect.stage}
                          </Table.Cell>
                          <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                            <Box inline>{effect.name}</Box>
                            {effect.badness > 1 && (
                              <Box inline color="bad" bold ml={0.75}>
                                <Icon name="exclamation-triangle" mr={0.35} />
                                Dangerous
                              </Box>
                            )}
                          </Table.Cell>
                        </Table.Row>
                      ))}
                    </Table>
                  )}
                </Section>
              </Stack.Item>

              {!info && effects.length > 0 && (
                <Stack.Item>
                  <Section title="Reverse Engineering">
                    <NoticeBox danger mb={0.75}>
                      <Icon name="exclamation-triangle" mr={0.5} />
                      CAUTION: Reverse engineering destroys the viral sample.
                    </NoticeBox>
                    <Stack wrap g={0.5}>
                      {effects.map((effect) => (
                        <Stack.Item key={effect.reference}>
                          <Button.Confirm
                            icon="exchange-alt"
                            color="danger"
                            confirmContent={`Destroy & #${effect.stage}?`}
                            tooltip={`Extract stage ${effect.stage} (${effect.name}) into buffer and consume dish.`}
                            onClick={() =>
                              act('grab', { ref: effect.reference })
                            }
                          >
                            Stage #{effect.stage}
                          </Button.Confirm>
                        </Stack.Item>
                      ))}
                      <Stack.Item>
                        <Button.Confirm
                          icon="exchange-alt"
                          color="danger"
                          disabled={!affected_species}
                          confirmContent="Destroy & Species?"
                          tooltip="Extract affected species into buffer and consume dish."
                          onClick={() => act('affected_species')}
                        >
                          Species
                        </Button.Confirm>
                      </Stack.Item>
                    </Stack>
                  </Section>
                </Stack.Item>
              )}

              <Stack.Item>
                <Section
                  title="Memory Buffer"
                  buttons={
                    <Button
                      icon="save"
                      disabled={!buffer && !species_buffer}
                      tooltip={
                        buffer || species_buffer
                          ? 'Write buffered sequence to a GNA disk.'
                          : 'Buffer is empty.'
                      }
                      onClick={() => act('disk')}
                    >
                      Save To Disk
                    </Button>
                  }
                >
                  <LabeledList>
                    <LabeledList.Item label="Stored">
                      {buffer ? (
                        <Box style={{ overflowWrap: 'anywhere' }}>
                          <b>{buffer.name}</b> (Stage {buffer.stage})
                        </Box>
                      ) : species_buffer ? (
                        <Box style={{ overflowWrap: 'anywhere' }}>
                          <b>Species:</b> {species_buffer}
                        </Box>
                      ) : (
                        <Box color="label">Empty</Box>
                      )}
                    </LabeledList.Item>
                  </LabeledList>

                  {Boolean(species_buffer) && (
                    <Stack wrap g={0.5} mt={0.75}>
                      <Stack.Item>
                        <Button
                          icon="dna"
                          disabled={!canSpliceBase}
                          onClick={() => act('splice', { target: -1 })}
                        >
                          Splice Species
                        </Button>
                      </Stack.Item>
                    </Stack>
                  )}

                  {Boolean(buffer) && !species_buffer && (
                    <Stack wrap g={0.5} mt={0.75}>
                      {SPLICE_STAGES.map((stage) => {
                        const stageTooLow = buffer!.stage > stage;
                        return (
                          <Stack.Item key={stage}>
                            <Button
                              icon="dna"
                              disabled={!canSpliceBase || stageTooLow}
                              tooltip={
                                stageTooLow
                                  ? `Requires slot stage >= ${buffer!.stage}.`
                                  : spliceDisabledReason || undefined
                              }
                              onClick={() => act('splice', { target: stage })}
                            >
                              Splice #{stage}
                            </Button>
                          </Stack.Item>
                        );
                      })}
                    </Stack>
                  )}

                  {(Boolean(buffer) || Boolean(species_buffer)) && (
                    <Box color="label" fontSize="0.9em" mt={0.5}>
                      {spliceDisabledReason
                        ? spliceDisabledReason
                        : buffer && buffer.stage > 1
                          ? `Symptom requires target slot #${buffer.stage} or higher.`
                          : 'Select a target slot to splice into the loaded dish.'}
                    </Box>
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
