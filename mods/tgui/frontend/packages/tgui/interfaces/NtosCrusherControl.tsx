import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { type NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { sanitizeText } from '../sanitize';

export type CrusherPistonStatus = {
  piston: number;
  progress: number;
  blocked: BooleanLike;
  action: string;
  status?: string;
  valve_open?: BooleanLike;
};

export type CrusherAirlockStatus = {
  airlock: number;
  name: string;
  open: BooleanLike;
  locked: BooleanLike;
  cur_command?: string | null;
};

export type NtosCrusherControlData = NTOSData & {
  message?: string | null;
  airlock_count: number;
  piston_count: number;
  status_airlocks?: CrusherAirlockStatus[];
  status_pistons?: CrusherPistonStatus[];
  extending: BooleanLike;
};

function getPistonColor(piston: CrusherPistonStatus): string {
  if (piston.blocked) {
    return 'bad';
  }
  if (piston.action === 'extend') {
    return 'good';
  }
  return 'average';
}

function formatPistonState(piston: CrusherPistonStatus): string {
  if (piston.blocked) {
    return 'Blocked';
  }
  if (piston.valve_open) {
    return 'Valve Open';
  }
  if (piston.action === 'extend') {
    return 'Extending';
  }
  if (piston.action === 'retract') {
    return 'Retracting';
  }
  return 'Idle';
}

export const NtosCrusherControl = () => {
  const { act, data } = useBackend<NtosCrusherControlData>();
  const {
    message,
    airlock_count = 0,
    piston_count = 0,
    status_airlocks = [],
    status_pistons = [],
    extending,
  } = data;

  const isExtending = Boolean(extending);
  const safeMessage = message ? sanitizeText(message) : null;

  return (
    <NtosWindow title="Crusher Control" width={540} height={440}>
      <NtosWindow.Content scrollable>
        <Stack vertical fill>
          {safeMessage && (
            <Stack.Item>
              <NoticeBox info>
                <Stack align="center" justify="space-between">
                  <Stack.Item grow>{safeMessage}</Stack.Item>
                  <Stack.Item>
                    <Button
                      compact
                      icon="times"
                      color="transparent"
                      tooltip="Dismiss message"
                      onClick={() => act('close')}
                    />
                  </Stack.Item>
                </Stack>
              </NoticeBox>
            </Stack.Item>
          )}
          <Stack.Item>
            <Section title="Crusher Management">
              <LabeledList>
                {piston_count === 0 && (
                  <LabeledList.Item label="Initialize Crusher">
                    <Button icon="sync" onClick={() => act('initialize')}>
                      Initialize
                    </Button>
                  </LabeledList.Item>
                )}
                {airlock_count > 0 && (
                  <LabeledList.Item label="Airlock Control">
                    <Button
                      icon="door-open"
                      onClick={() => act('hatch_open')}
                    >
                      Open
                    </Button>
                    <Button
                      icon="door-closed"
                      onClick={() => act('hatch_close')}
                    >
                      Close
                    </Button>
                  </LabeledList.Item>
                )}
                {piston_count > 0 && (
                  <LabeledList.Item label="Activate">
                    <Button
                      icon="exclamation-triangle"
                      selected={isExtending}
                      onClick={() => act('crush')}
                    >
                      Start
                    </Button>
                    <Button
                      icon="stop-circle"
                      color={isExtending ? 'bad' : undefined}
                      disabled={!isExtending}
                      onClick={() => act('abort')}
                    >
                      Abort
                    </Button>
                  </LabeledList.Item>
                )}
              </LabeledList>
            </Section>
          </Stack.Item>
          <Stack.Item grow>
            <Section title="Crusher Monitoring" fill>
              <Stack vertical>
                <Stack.Item>
                  <LabeledList>
                    <LabeledList.Item label="Linked Pistons">
                      <Box bold>{piston_count}</Box>
                    </LabeledList.Item>
                    <LabeledList.Item label="Linked Airlocks">
                      <Box bold>{airlock_count}</Box>
                    </LabeledList.Item>
                  </LabeledList>
                </Stack.Item>
                {piston_count > 0 && (
                  <Stack.Item>
                    <Table>
                      <Table.Row header>
                        <Table.Cell>Piston</Table.Cell>
                        <Table.Cell width="110px">Status</Table.Cell>
                        <Table.Cell width="55%">Progress</Table.Cell>
                      </Table.Row>
                      {status_pistons.map((piston) => (
                        <Table.Row key={piston.piston}>
                          <Table.Cell bold>Piston {piston.piston}</Table.Cell>
                          <Table.Cell color={getPistonColor(piston)}>
                            {formatPistonState(piston)}
                          </Table.Cell>
                          <Table.Cell>
                            <ProgressBar
                              value={piston.progress}
                              minValue={0}
                              maxValue={100}
                              color={getPistonColor(piston)}
                            >
                              {Math.round(piston.progress)}%
                            </ProgressBar>
                          </Table.Cell>
                        </Table.Row>
                      ))}
                    </Table>
                  </Stack.Item>
                )}
                {status_airlocks.length > 0 && (
                  <Stack.Item>
                    <Table>
                      <Table.Row header>
                        <Table.Cell>Airlock</Table.Cell>
                        <Table.Cell textAlign="right">State</Table.Cell>
                        <Table.Cell textAlign="right">Bolts</Table.Cell>
                      </Table.Row>
                      {status_airlocks.map((airlock) => (
                        <Table.Row key={airlock.airlock}>
                          <Table.Cell>{sanitizeText(airlock.name)}</Table.Cell>
                          <Table.Cell
                            textAlign="right"
                            color={airlock.open ? 'good' : 'average'}
                          >
                            {airlock.open ? 'Open' : 'Closed'}
                          </Table.Cell>
                          <Table.Cell
                            textAlign="right"
                            color={airlock.locked ? 'bad' : 'label'}
                          >
                            {airlock.locked ? 'Bolted' : 'Unbolted'}
                          </Table.Cell>
                        </Table.Row>
                      ))}
                    </Table>
                  </Stack.Item>
                )}
              </Stack>
            </Section>
          </Stack.Item>
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
