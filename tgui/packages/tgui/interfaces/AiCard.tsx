import {
  Box,
  Button,
  Flex,
  LabeledList,
  NoticeBox,
  RoundGauge,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { HazardBox } from './common/AirlockInstruments';

type AiLaw = {
  index: number | string;
  law: string;
};

type AiCardData = {
  has_ai?: BooleanLike;
  name?: string;
  hardware_integrity?: number;
  backup_capacitor?: number;
  radio?: BooleanLike;
  wireless?: BooleanLike;
  operational?: BooleanLike;
  flushing?: BooleanLike;
  laws?: AiLaw[];
};

const HEALTH_RANGES: Record<string, [number, number]> = {
  bad: [0, 25],
  average: [25, 60],
  good: [60, 100],
};

function getHealthColor(pct: number): string {
  if (pct >= 60) return 'good';
  if (pct >= 25) return 'average';
  return 'bad';
}

export const AiCard = () => {
  const { act, data } = useBackend<AiCardData>();
  const {
    has_ai,
    name,
    hardware_integrity = 0,
    backup_capacitor = 0,
    radio,
    wireless,
    operational,
    flushing,
    laws = [],
  } = data;

  const title = name ? `inteliCard — ${name}` : 'inteliCard';

  return (
    <Window width={420} height={has_ai ? 460 : 150} title={title}>
      <Window.Content>
        {!has_ai ? (
          <NoticeBox info>No AI detected on storage card.</NoticeBox>
        ) : (
          <Stack vertical fill g={1}>
            <Stack.Item>
              <Section
                title="AI Core Status"
                buttons={
                  <Box bold color={operational ? 'good' : 'bad'}>
                    {operational ? 'Operational' : 'Offline'}
                  </Box>
                }
              >
                <Flex justify="space-around" align="center">
                  <Flex.Item>
                    <Box textAlign="center">
                      <Box fontSize="11px" color="label" mb={0.25}>
                        Hardware Integrity
                      </Box>
                      <RoundGauge
                        value={Math.max(0, Math.min(100, hardware_integrity))}
                        minValue={0}
                        maxValue={100}
                        size={1.4}
                        format={() => ''}
                        ranges={HEALTH_RANGES}
                      />
                      <Box
                        fontFamily="monospace"
                        bold
                        color={getHealthColor(hardware_integrity)}
                      >
                        {hardware_integrity}%
                      </Box>
                    </Box>
                  </Flex.Item>
                  <Flex.Item>
                    <Box textAlign="center">
                      <Box fontSize="11px" color="label" mb={0.25}>
                        Backup Capacitor
                      </Box>
                      <RoundGauge
                        value={Math.max(0, Math.min(100, backup_capacitor))}
                        minValue={0}
                        maxValue={100}
                        size={1.4}
                        format={() => ''}
                        ranges={HEALTH_RANGES}
                      />
                      <Box
                        fontFamily="monospace"
                        bold
                        color={getHealthColor(backup_capacitor)}
                      >
                        {backup_capacitor}%
                      </Box>
                    </Box>
                  </Flex.Item>
                </Flex>
              </Section>
            </Stack.Item>

            <Stack.Item grow minHeight={0}>
              <Section title={`Laws (${laws.length})`} fill scrollable>
                {laws.length === 0 ? (
                  <Box color="label" italic>
                    No laws found.
                  </Box>
                ) : (
                  <Table>
                    {laws.map((entry, idx) => (
                      <Table.Row
                        key={`${entry.index}-${idx}`}
                        className="candystripe"
                      >
                        <Table.Cell collapsing color="label" bold pr={1}>
                          {entry.index}.
                        </Table.Cell>
                        <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                          {entry.law}
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table>
                )}
              </Section>
            </Stack.Item>

            {Boolean(operational) && (
              <>
                <Stack.Item>
                  <Section title="Interfaces">
                    <LabeledList>
                      <LabeledList.Item
                        label="Subspace Transceiver"
                        color={radio ? 'good' : 'bad'}
                        buttons={
                          <Button
                            width={7}
                            textAlign="center"
                            icon={radio ? 'wifi' : 'times'}
                            color={radio ? 'good' : 'bad'}
                            onClick={() =>
                              act('radio', { enable: radio ? 0 : 1 })
                            }
                          >
                            {radio ? 'Enabled' : 'Disabled'}
                          </Button>
                        }
                      >
                        {radio ? 'Active' : 'Cut'}
                      </LabeledList.Item>
                      <LabeledList.Item
                        label="Wireless Interface"
                        color={wireless ? 'good' : 'bad'}
                        buttons={
                          <Button
                            width={7}
                            textAlign="center"
                            icon={wireless ? 'broadcast-tower' : 'times'}
                            color={wireless ? 'good' : 'bad'}
                            onClick={() =>
                              act('wireless', { enable: wireless ? 0 : 1 })
                            }
                          >
                            {wireless ? 'Enabled' : 'Disabled'}
                          </Button>
                        }
                      >
                        {wireless ? 'Active' : 'Cut'}
                      </LabeledList.Item>
                    </LabeledList>
                  </Section>
                </Stack.Item>

                <Stack.Item>
                  <HazardBox>
                    {flushing ? (
                      <Box color="white" bold textAlign="center" py={0.5}>
                        AI wipe in progress...
                      </Box>
                    ) : (
                      <Stack align="center" justify="space-between">
                        <Stack.Item>
                          <Box color="white" bold>
                            Memory Purge
                          </Box>
                          <Box color="average" fontSize="11px">
                            Destroys stored AI permanently
                          </Box>
                        </Stack.Item>
                        <Stack.Item>
                          <Button.Confirm
                            icon="radiation"
                            color="bad"
                            confirmContent="Wipe AI?"
                            onClick={() => act('wipe')}
                          >
                            Wipe AI
                          </Button.Confirm>
                        </Stack.Item>
                      </Stack>
                    )}
                  </HazardBox>
                </Stack.Item>
              </>
            )}
          </Stack>
        )}
      </Window.Content>
    </Window>
  );
};
