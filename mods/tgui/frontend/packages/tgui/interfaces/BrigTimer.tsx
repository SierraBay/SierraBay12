import {
  Box,
  Button,
  Knob,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type BrigFlash = {
  ref: string;
  name: string;
  ready: boolean;
};

type BrigTimerData = {
  id?: string | null;
  timing?: boolean;
  minutes?: number;
  seconds?: number;
  time_left?: number;
  has_access?: boolean;
  inoperable?: boolean;
  flashes?: BrigFlash[];
  has_case_dossier?: boolean;
  linked_offender?: string | null;
  linked_minutes?: number | null;
  active_sentences?: number;
};

function padTwo(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, '0');
}

function formatSec(totalSec: number): string {
  const clamped = Math.max(0, Math.round(totalSec));
  return `${padTwo(Math.floor(clamped / 60))}:${padTwo(clamped % 60)}`;
}

/**
 * Adapted from Goonstation DoorTimer (Knob + digital readout) and /tg/station
 * BrigTimer.tsx (Short/Medium/Long presets + step adjustment buttons), keeping
 * SierraBay12 cell flashers and SecMate sentence linking.
 */
export const BrigTimer = () => {
  const { act, data } = useBackend<BrigTimerData>();
  const {
    timing = false,
    minutes = 0,
    seconds = 0,
    time_left,
    has_access = false,
    inoperable = false,
    flashes = [],
    has_case_dossier = false,
    linked_offender = null,
    linked_minutes = null,
    active_sentences = 0,
  } = data;

  const totalSeconds =
    typeof time_left === 'number' ? time_left : minutes * 60 + seconds;
  const controlsDisabled = !has_access || inoperable;
  const adjustDisabled = controlsDisabled || timing;
  const flashHeight = flashes.length > 0 ? 50 + flashes.length * 26 : 0;
  const dossierHeight = has_case_dossier ? 95 : 0;
  const alertHeight = inoperable ? 42 : !has_access ? 38 : 0;
  const windowHeight = 205 + flashHeight + dossierHeight + alertHeight;

  return (
    <Window width={310} height={windowHeight}>
      <Window.Content>
        <Section
          title="Cell Timer"
          buttons={
            <Button
              width={5.8}
              textAlign="center"
              icon={timing ? 'stop' : 'play'}
              color={timing ? 'bad' : 'good'}
              disabled={controlsDisabled}
              onClick={() => act('toggle')}
            >
              {timing ? 'Stop' : 'Start'}
            </Button>
          }
        >
          {inoperable && (
            <NoticeBox danger>Timer unpowered or inoperable.</NoticeBox>
          )}
          {!inoperable && !has_access && (
            <NoticeBox>Security access required (read-only).</NoticeBox>
          )}
          <Stack align="center" justify="center" g={1.25} my={0.5}>
            <Stack.Item>
              <Knob
                size={1.45}
                minValue={0}
                maxValue={3600}
                step={30}
                stepPixelSize={2}
                value={Math.max(0, Math.min(3600, totalSeconds))}
                format={formatSec}
                color={timing ? 'yellow' : 'green'}
                onChange={(_, value) => {
                  if (!adjustDisabled) {
                    act('set_time', { seconds: value });
                  }
                }}
              />
            </Stack.Item>
            <Stack.Item>
              <Box
                fontFamily="monospace"
                fontSize="2.2em"
                bold
                color={timing ? 'average' : 'good'}
                style={{
                  backgroundColor: 'rgba(0, 0, 0, 0.45)',
                  padding: '2px 10px',
                  borderRadius: 'var(--border-radius-small)',
                }}
              >
                {padTwo(minutes)}:{padTwo(seconds)}
              </Box>
            </Stack.Item>
          </Stack>
          <Stack justify="space-between" g={0.35} mt={0.5}>
            <Stack.Item grow>
              <Button
                fluid
                textAlign="center"
                icon="fast-backward"
                disabled={adjustDisabled}
                onClick={() => act('adjust', { adjust: -600 })}
              >
                -1m
              </Button>
            </Stack.Item>
            <Stack.Item grow>
              <Button
                fluid
                textAlign="center"
                icon="minus"
                disabled={adjustDisabled}
                onClick={() => act('adjust', { adjust: -100 })}
              >
                -10s
              </Button>
            </Stack.Item>
            <Stack.Item grow>
              <Button
                fluid
                textAlign="center"
                icon="plus"
                disabled={adjustDisabled}
                onClick={() => act('adjust', { adjust: 100 })}
              >
                +10s
              </Button>
            </Stack.Item>
            <Stack.Item grow>
              <Button
                fluid
                textAlign="center"
                icon="fast-forward"
                disabled={adjustDisabled}
                onClick={() => act('adjust', { adjust: 600 })}
              >
                +1m
              </Button>
            </Stack.Item>
          </Stack>
          <Stack justify="space-between" g={0.35} mt={0.4}>
            <Stack.Item grow>
              <Button
                fluid
                textAlign="center"
                icon="hourglass-start"
                disabled={adjustDisabled}
                onClick={() => act('preset', { preset: 'short' })}
              >
                Short (3m)
              </Button>
            </Stack.Item>
            <Stack.Item grow>
              <Button
                fluid
                textAlign="center"
                icon="hourglass-half"
                disabled={adjustDisabled}
                onClick={() => act('preset', { preset: 'medium' })}
              >
                Med (5m)
              </Button>
            </Stack.Item>
            <Stack.Item grow>
              <Button
                fluid
                textAlign="center"
                icon="hourglass-end"
                disabled={adjustDisabled}
                onClick={() => act('preset', { preset: 'long' })}
              >
                Long (10m)
              </Button>
            </Stack.Item>
          </Stack>
        </Section>

        {flashes.length > 0 && (
          <Section title="Cell Flashers">
            <LabeledList>
              {flashes.map((flash, idx) => (
                <LabeledList.Item
                  key={flash.ref || idx}
                  label={flash.name || `Flasher ${idx + 1}`}
                  color={flash.ready ? 'good' : 'average'}
                  buttons={
                    <Button
                      width={7}
                      textAlign="center"
                      icon="lightbulb"
                      disabled={controlsDisabled || !flash.ready}
                      onClick={() => act('flash', { ref: flash.ref })}
                    >
                      {flash.ready ? 'Flash' : 'Recharging'}
                    </Button>
                  }
                >
                  {flash.ready ? 'Ready' : 'Recharging'}
                </LabeledList.Item>
              ))}
            </LabeledList>
          </Section>
        )}

        {has_case_dossier && (
          <Section title="SecMate Sentence">
            <LabeledList>
              <LabeledList.Item label="Linked">
                {linked_offender ? (
                  <>
                    <Box inline bold>
                      {linked_offender}
                    </Box>
                    {typeof linked_minutes === 'number' && (
                      <Box inline color="label" ml={0.5}>
                        ({linked_minutes}m)
                      </Box>
                    )}
                  </>
                ) : (
                  <Box inline color="label">
                    None
                  </Box>
                )}
              </LabeledList.Item>
            </LabeledList>
            <Stack g={0.4} mt={0.5}>
              <Stack.Item grow>
                <Button
                  fluid
                  textAlign="center"
                  icon="folder-open"
                  disabled={adjustDisabled || active_sentences === 0}
                  tooltip={
                    active_sentences === 0
                      ? 'No active brig sentences in SecMate'
                      : undefined
                  }
                  onClick={() => act('load_punishment')}
                >
                  Load ({active_sentences})
                </Button>
              </Stack.Item>
              {linked_offender && (
                <Stack.Item>
                  <Button
                    icon="times"
                    tooltip="Clear linked sentence"
                    disabled={adjustDisabled}
                    onClick={() => act('clear_punishment')}
                  >
                    Clear
                  </Button>
                </Stack.Item>
              )}
            </Stack>
          </Section>
        )}
      </Window.Content>
    </Window>
  );
};
