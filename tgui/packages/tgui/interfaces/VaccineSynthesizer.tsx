import {
  Box,
  Button,
  Icon,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';
import { type BooleanLike, classes } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type GridCell = {
  code: string;
  index: number;
  state: number;
};

export type VaccineSynthesizerData = {
  phase?: number;
  integrity?: number;
  max_integrity?: number;
  has_dish?: BooleanLike;
  virus_name?: string | null;
  subphase?: number;
  hint?: string;
  targets_total?: number;
  targets_found?: number;
  current_round?: number;
  max_rounds?: number;
  mutation_flash?: BooleanLike;
  reveal_timer?: number;
  reveal_duration?: number;
  grid?: GridCell[];
  synth_progress?: number;
  synth_max?: number;
};

const PHASE_IDLE = 0;
const PHASE_READY = 1;
const PHASE_GAME = 2;
const PHASE_SYNTHESIZING = 3;
const PHASE_COMPLETE = 4;
const PHASE_FAILED = 5;

const SUBPHASE_REVEAL = 0;

export const VaccineSynthesizer = () => {
  const { act, data } = useBackend<VaccineSynthesizerData>();
  const {
    phase = PHASE_IDLE,
    integrity = 0,
    max_integrity = 3,
    virus_name,
    subphase = SUBPHASE_REVEAL,
    hint = '',
    targets_total = 0,
    targets_found = 0,
    current_round = 1,
    max_rounds = 1,
    mutation_flash,
    reveal_timer = 0,
    reveal_duration = 0,
    grid = [],
    synth_progress = 0,
    synth_max = 1,
  } = data;

  const pips = Array.from({ length: Math.max(0, max_integrity) }, (_, i) => i);

  return (
    <Window width={460} height={520} title="Vaccine Synthesizer">
      <Window.Content>
        <Stack vertical fill g={1}>
          {phase === PHASE_IDLE && (
            <Stack.Item grow>
              <Section title="Culture Chamber" fill>
                <Stack vertical align="center" justify="center" fill g={1}>
                  <Stack.Item>
                    <Icon name="flask" size={3} color="label" />
                  </Stack.Item>
                  <Stack.Item bold textAlign="center">
                    Insert a virus culture dish to begin vaccine research.
                  </Stack.Item>
                  <Stack.Item color="label" textAlign="center">
                    The synthesizer analyzes the pathogen and guides you through
                    antigen identification to compile a vaccine beaker.
                  </Stack.Item>
                </Stack>
              </Section>
            </Stack.Item>
          )}

          {phase === PHASE_READY && (
            <Stack.Item grow>
              <Section
                title="Culture Loaded"
                fill
                buttons={
                  <Button
                    icon="eject"
                    color="bad"
                    onClick={() => act('eject')}
                  >
                    Eject Dish
                  </Button>
                }
              >
                <Stack vertical g={1.25} fill justify="center">
                  <Stack.Item textAlign="center">
                    <Box color="label" fontSize="0.9em" mb={0.5}>
                      PATHOGEN SAMPLE
                    </Box>
                    <Box
                      bold
                      fontSize="1.25em"
                      style={{ overflowWrap: 'anywhere' }}
                    >
                      {virus_name || 'Unidentified Strain'}
                    </Box>
                  </Stack.Item>
                  <Stack.Item textAlign="center" color="label">
                    Viable pathogen sample detected. Begin the calibration
                    protocol to synthesize a targeted vaccine.
                  </Stack.Item>
                  <Stack.Item textAlign="center">
                    <Button
                      icon="play"
                      color="good"
                      onClick={() => act('begin')}
                    >
                      Begin Vaccine Protocol
                    </Button>
                  </Stack.Item>
                </Stack>
              </Section>
            </Stack.Item>
          )}

          {phase === PHASE_GAME && (
            <>
              <Stack.Item>
                <Section
                  title="Antigen Identification"
                  buttons={
                    max_rounds > 1 && (
                      <Box color="average" bold>
                        Round {current_round} / {max_rounds}
                      </Box>
                    )
                  }
                >
                  <Stack vertical g={0.75}>
                    <Stack.Item>
                      <Stack align="center" justify="space-between" g={1}>
                        <Stack.Item minWidth={0} grow>
                          Locate <b>{targets_total}</b> pathogen marker
                          {targets_total !== 1 ? 's' : ''} in the grid.
                        </Stack.Item>
                        <Stack.Item color="good" bold>
                          Found: {targets_found} / {targets_total}
                        </Stack.Item>
                      </Stack>
                    </Stack.Item>
                    <Stack.Item>
                      <Stack align="center" justify="space-between" g={1}>
                        <Stack.Item color="label">Integrity</Stack.Item>
                        <Stack.Item>
                          <Stack align="center" g={0.75}>
                            <Stack.Item>
                              <div className="VaccineSynthesizer__pips">
                                {pips.map((i) => (
                                  <span
                                    key={i}
                                    className={classes([
                                      'VaccineSynthesizer__pip',
                                      i >= integrity &&
                                        'VaccineSynthesizer__pip--lost',
                                    ])}
                                  />
                                ))}
                              </div>
                            </Stack.Item>
                            <Stack.Item
                              bold
                              color={
                                integrity <= 1
                                  ? 'bad'
                                  : integrity < max_integrity
                                    ? 'average'
                                    : 'good'
                              }
                            >
                              {integrity} / {max_integrity}
                            </Stack.Item>
                          </Stack>
                        </Stack.Item>
                      </Stack>
                    </Stack.Item>
                  </Stack>
                </Section>
              </Stack.Item>

              {subphase === SUBPHASE_REVEAL && (
                <Stack.Item>
                  <div className="VaccineSynthesizer__banner">
                    <Icon name="eye" />
                    <span>MEMORIZE THE GRID</span>
                  </div>
                  {reveal_duration > 0 && (
                    <ProgressBar
                      mt={0.5}
                      value={Math.max(0, reveal_timer)}
                      minValue={0}
                      maxValue={Math.max(1, reveal_duration)}
                      color="blue"
                    >
                      {Math.max(0, reveal_timer)} ticks left
                    </ProgressBar>
                  )}
                </Stack.Item>
              )}

              {Boolean(hint) && (
                <Stack.Item>
                  <div className="VaccineSynthesizer__hint">{hint}</div>
                </Stack.Item>
              )}

              {Boolean(mutation_flash) && (
                <Stack.Item>
                  <NoticeBox warning mb={0}>
                    <Icon name="exclamation-triangle" mr={0.5} />
                    Grid mutation detected — unrevealed markers shifted!
                  </NoticeBox>
                </Stack.Item>
              )}

              <Stack.Item grow minHeight={0}>
                <div
                  className={classes([
                    'VaccineSynthesizer__grid',
                    Boolean(mutation_flash) &&
                      'VaccineSynthesizer__grid--mutated',
                  ])}
                >
                  {grid.map((cell) => {
                    if (cell.state === 1) {
                      return (
                        <Button
                          key={cell.index}
                          disabled
                          icon="check"
                          className="VaccineSynthesizer__cell VaccineSynthesizer__cell--found"
                        >
                          {cell.code}
                        </Button>
                      );
                    }
                    if (cell.state === 2) {
                      return (
                        <Button
                          key={cell.index}
                          disabled
                          icon="times"
                          className="VaccineSynthesizer__cell VaccineSynthesizer__cell--wrong"
                        >
                          {cell.code}
                        </Button>
                      );
                    }
                    if (subphase === SUBPHASE_REVEAL) {
                      return (
                        <Button
                          key={cell.index}
                          disabled
                          className="VaccineSynthesizer__cell VaccineSynthesizer__cell--reveal"
                        >
                          {cell.code}
                        </Button>
                      );
                    }
                    return (
                      <Button
                        key={cell.index}
                        className="VaccineSynthesizer__cell VaccineSynthesizer__cell--hidden"
                        onClick={() => act('pick', { index: cell.index })}
                      >
                        {cell.code}
                      </Button>
                    );
                  })}
                </div>
              </Stack.Item>

              <Stack.Item>
                <Section>
                  <Stack justify="space-between" align="center" g={1}>
                    <Stack.Item color="label" minWidth={0} grow>
                      Aborting resets calibration and ejects the dish intact.
                    </Stack.Item>
                    <Stack.Item>
                      <Button.Confirm
                        icon="eject"
                        color="danger"
                        confirmContent="Confirm Abort?"
                        onClick={() => act('eject')}
                      >
                        Abort &amp; Eject
                      </Button.Confirm>
                    </Stack.Item>
                  </Stack>
                </Section>
              </Stack.Item>
            </>
          )}

          {phase === PHASE_SYNTHESIZING && (
            <Stack.Item grow>
              <Section title="Synthesizing Vaccine" fill>
                <Stack vertical align="center" justify="center" fill g={1.25}>
                  <Stack.Item>
                    <Icon name="spinner" spin size={2} color="good" />
                  </Stack.Item>
                  <Stack.Item
                    bold
                    fontSize="1.15em"
                    textAlign="center"
                    style={{ overflowWrap: 'anywhere' }}
                  >
                    {virus_name || 'Pathogen Sample'}
                  </Stack.Item>
                  <Stack.Item color="label" textAlign="center">
                    Antigen markers identified. Compiling antibody sequence...
                  </Stack.Item>
                  <Stack.Item width="85%">
                    <ProgressBar
                      value={synth_progress}
                      minValue={0}
                      maxValue={Math.max(1, synth_max)}
                      color="good"
                    >
                      {synth_progress} / {synth_max}
                    </ProgressBar>
                  </Stack.Item>
                </Stack>
              </Section>
            </Stack.Item>
          )}

          {phase === PHASE_COMPLETE && (
            <Stack.Item grow>
              <Section title="Synthesis Complete" fill>
                <Stack vertical align="center" justify="center" fill g={1}>
                  <Stack.Item>
                    <NoticeBox success>
                      <Icon name="check-circle" mr={0.5} />
                      VACCINE SYNTHESIZED
                    </NoticeBox>
                  </Stack.Item>
                  <Stack.Item textAlign="center">
                    The vaccine beaker has been dispensed. Inject or ingest the
                    antibody solution to gain immunity.
                  </Stack.Item>
                  <Stack.Item color="label" textAlign="center">
                    The virus culture dish has been consumed in the process.
                  </Stack.Item>
                  <Stack.Item>
                    <Button
                      icon="check"
                      color="good"
                      onClick={() => act('collect')}
                    >
                      Acknowledge
                    </Button>
                  </Stack.Item>
                </Stack>
              </Section>
            </Stack.Item>
          )}

          {phase === PHASE_FAILED && (
            <Stack.Item grow>
              <Section title="Calibration Failed" fill>
                <Stack vertical align="center" justify="center" fill g={1}>
                  <Stack.Item>
                    <NoticeBox danger>
                      <Icon name="exclamation-triangle" mr={0.5} />
                      CALIBRATION FAILED
                    </NoticeBox>
                  </Stack.Item>
                  <Stack.Item textAlign="center">
                    Sample integrity compromised due to too many incorrect
                    selections. The viral culture remains intact.
                  </Stack.Item>
                  <Stack.Item>
                    <Stack g={0.75} wrap justify="center">
                      <Stack.Item>
                        <Button
                          icon="redo"
                          color="good"
                          onClick={() => act('retry')}
                        >
                          Retry Protocol
                        </Button>
                      </Stack.Item>
                      <Stack.Item>
                        <Button
                          icon="eject"
                          color="bad"
                          onClick={() => act('eject')}
                        >
                          Eject Dish
                        </Button>
                      </Stack.Item>
                    </Stack>
                  </Stack.Item>
                </Stack>
              </Section>
            </Stack.Item>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};
