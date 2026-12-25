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

import { useBackend } from '../backend';
import { Window } from '../layouts';

type ScanLine = {
  text: string;
  tone: 'bad' | 'average' | 'good' | 'notice' | 'plain';
  bold?: boolean;
};

type StasisPodData = {
  power?: boolean;
  stasis_multiplier?: number;
  has_occupant?: boolean;
  occupant_name?: string | null;
  occupant_dead?: boolean;
  occupant_stat?: number;
  health?: number | null;
  max_health?: number;
  oxy_loss?: number;
  tox_loss?: number;
  burn_loss?: number;
  brute_loss?: number;
  trained?: boolean;
  scan_lines?: ScanLine[];
};

const OCCUPANT_STATUS: Record<
  number,
  { label: string; color: string; icon: string }
> = {
  0: { label: 'Conscious', color: 'good', icon: 'check' },
  1: { label: 'Unconscious', color: 'average', icon: 'bed' },
  2: { label: 'Dead', color: 'bad', icon: 'skull' },
};

function toneToColor(tone: ScanLine['tone']): string | undefined {
  switch (tone) {
    case 'bad':
      return 'bad';
    case 'average':
      return 'average';
    case 'good':
      return 'good';
    case 'notice':
      return 'white';
    default:
      return undefined;
  }
}

function fmtDmg(value: number): string {
  return value <= 0 ? '0' : value.toFixed(1);
}

/**
 * Adapted from Goonstation Sleeper.tsx (Occupant Statistics with status icon,
 * Overall Health ProgressBar, and OXY/TOX/BURN/BRUTE damage breakdown) plus
 * structured plain-text diagnostic lines (no raw HTML from DM).
 */
export const StasisPod = () => {
  const { act, data } = useBackend<StasisPodData>();
  const {
    power = false,
    stasis_multiplier = 20,
    has_occupant = false,
    occupant_name = null,
    occupant_dead = false,
    occupant_stat = 0,
    health = null,
    max_health = 100,
    oxy_loss = 0,
    tox_loss = 0,
    burn_loss = 0,
    brute_loss = 0,
    trained = false,
    scan_lines = [],
  } = data;

  const statusMeta =
    OCCUPANT_STATUS[occupant_dead ? 2 : occupant_stat] || OCCUPANT_STATUS[0];
  const hasVitals =
    has_occupant && power && trained && typeof health === 'number';
  const maxHp = Math.max(max_health, 1);

  const height = hasVitals
    ? Math.min(500, Math.max(290, 245 + scan_lines.length * 19))
    : 225;

  return (
    <Window width={380} height={height}>
      <Window.Content scrollable>
        <Section
          title="Occupant Statistics"
          buttons={
            has_occupant && power ? (
              <Button.Confirm
                icon="eject"
                color="average"
                confirmContent="Eject?"
                onClick={() => act('eject')}
              >
                Eject
              </Button.Confirm>
            ) : (
              <Button
                icon="eject"
                disabled={!has_occupant}
                onClick={() => act('eject')}
              >
                Eject
              </Button>
            )
          }
        >
          <LabeledList>
            <LabeledList.Item label="Power" color={power ? 'good' : 'bad'}>
              {power ? `Online (${stasis_multiplier}× stasis)` : 'No Power'}
            </LabeledList.Item>
            <LabeledList.Item label="Occupant">
              {has_occupant ? (
                <>
                  <Icon
                    name={statusMeta.icon}
                    color={statusMeta.color}
                    mr={0.5}
                  />
                  {occupant_name || 'Unknown'}{' '}
                  <Box inline color={statusMeta.color} bold>
                    ({statusMeta.label})
                  </Box>
                </>
              ) : (
                <Box inline color="label">
                  The stasis pod is unoccupied.
                </Box>
              )}
            </LabeledList.Item>
            {hasVitals && (
              <>
                <LabeledList.Item label="Health">
                  <ProgressBar
                    value={health}
                    minValue={0}
                    maxValue={maxHp}
                    ranges={{
                      good: [maxHp * 0.85, Infinity],
                      average: [maxHp * 0.45, maxHp * 0.85],
                      bad: [-Infinity, maxHp * 0.45],
                    }}
                  >
                    {Math.round((health / maxHp) * 100)}%
                  </ProgressBar>
                </LabeledList.Item>
                <LabeledList.Item label="Damage">
                  <Stack g={0.5} fontFamily="monospace" fontSize={0.9}>
                    <Stack.Item grow>
                      <Box color="teal" bold>
                        OXY {fmtDmg(oxy_loss)}
                      </Box>
                    </Stack.Item>
                    <Stack.Item grow>
                      <Box color="good" bold>
                        TOX {fmtDmg(tox_loss)}
                      </Box>
                    </Stack.Item>
                    <Stack.Item grow>
                      <Box color="average" bold>
                        BRN {fmtDmg(burn_loss)}
                      </Box>
                    </Stack.Item>
                    <Stack.Item grow>
                      <Box color="bad" bold>
                        BRT {fmtDmg(brute_loss)}
                      </Box>
                    </Stack.Item>
                  </Stack>
                </LabeledList.Item>
              </>
            )}
          </LabeledList>
        </Section>

        <Section title="Medical Telemetry">
          {!has_occupant ? (
            <Box color="label">No occupant inside pod.</Box>
          ) : !power ? (
            <NoticeBox danger>
              No power. Stasis field offline — eject occupant immediately.
            </NoticeBox>
          ) : !trained ? (
            <NoticeBox>
              Trained medical skill required to read diagnostic telemetry.
            </NoticeBox>
          ) : scan_lines.length === 0 ? (
            <Box color="label">No diagnostic data available.</Box>
          ) : (
            <Stack vertical g={0.3}>
              {scan_lines.map((line, index) => (
                <Stack.Item key={index}>
                  <Box
                    color={toneToColor(line.tone)}
                    bold={Boolean(line.bold)}
                    style={{ overflowWrap: 'anywhere' }}
                  >
                    {line.text}
                  </Box>
                </Stack.Item>
              ))}
            </Stack>
          )}
        </Section>
      </Window.Content>
    </Window>
  );
};
