import { useState } from 'react';
import {
  Box,
  Button,
  Divider,
  Input,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { HazardBox } from './common/AirlockInstruments';

type RobotEntry = {
  ref: string;
  name: string;
  location: string;
  status: string;
  locked_down: BooleanLike;
  responding: BooleanLike;
  cell: BooleanLike;
  cell_capacity: number;
  cell_current: number;
  cell_percentage: number;
  module: string;
  master_ai: string;
  can_lockdown: BooleanLike;
  hackable: BooleanLike;
  hacked: BooleanLike;
};

type RobotControlData = {
  robots?: RobotEntry[];
  is_ai?: BooleanLike;
  is_robot?: BooleanLike;
};

const CELL_RANGES: Record<string, [number, number]> = {
  good: [50, 100],
  average: [25, 50],
  bad: [0, 25],
};

function getStatusColor(robot: RobotEntry): string {
  if (!robot.responding) {
    return 'bad';
  }
  if (robot.locked_down) {
    return 'average';
  }
  return 'good';
}

export const RobotControl = () => {
  const { act, data } = useBackend<RobotControlData>();
  const { robots = [], is_robot } = data;
  const [query, setQuery] = useState('');

  const trimmed = query.trim().toLowerCase();
  const filtered = trimmed
    ? robots.filter(
        (r) =>
          r.name.toLowerCase().includes(trimmed) ||
          r.module.toLowerCase().includes(trimmed) ||
          r.location.toLowerCase().includes(trimmed),
      )
    : robots;

  return (
    <Window width={420} height={500} title="Robotics Control Console">
      <Window.Content>
        <Stack vertical fill g={1}>
          <Stack.Item>
            <Section
              title="Linked Synthetics"
              buttons={
                <Box color="label">
                  {trimmed
                    ? `${filtered.length}/${robots.length}`
                    : `${robots.length} Online`}
                </Box>
              }
            >
              <Input
                fluid
                placeholder="Filter by name, module, or location..."
                value={query}
                onInput={(_, val) => setQuery(val)}
                onChange={(_, val) => setQuery(val)}
              />
            </Section>
          </Stack.Item>

          <Stack.Item grow minHeight={0}>
            <Section fill scrollable title="Units">
              {filtered.length === 0 ? (
                <NoticeBox info>
                  {robots.length === 0
                    ? 'No linked synthetics detected.'
                    : 'No units match the current filter.'}
                </NoticeBox>
              ) : (
                <Stack vertical g={1}>
                  {filtered.map((robot) => (
                    <Stack.Item key={robot.ref}>
                      <Section
                        title={robot.name}
                        buttons={
                          <Stack g={0.5} align="center">
                            <Stack.Item>
                              <Box bold color={getStatusColor(robot)}>
                                {robot.status}
                              </Box>
                            </Stack.Item>
                            <Stack.Item>
                              <Button
                                icon="envelope"
                                tooltip="Send R-SSH Message"
                                onClick={() =>
                                  act('message', { ref: robot.ref })
                                }
                              >
                                Message
                              </Button>
                            </Stack.Item>
                          </Stack>
                        }
                      >
                        <LabeledList>
                          <LabeledList.Item label="Module">
                            {robot.module}
                          </LabeledList.Item>
                          <LabeledList.Item label="Master AI">
                            {robot.master_ai}
                          </LabeledList.Item>
                          <LabeledList.Item label="Location">
                            {robot.location}
                          </LabeledList.Item>
                          {(Boolean(robot.hackable) ||
                            Boolean(robot.hacked)) && (
                            <LabeledList.Item
                              label="Safeties"
                              color={robot.hacked ? 'bad' : 'good'}
                            >
                              {robot.hacked ? 'DISABLED' : 'ENABLED'}
                            </LabeledList.Item>
                          )}
                          <LabeledList.Item label="Power Cell">
                            {robot.cell ? (
                              <ProgressBar
                                value={robot.cell_percentage}
                                minValue={0}
                                maxValue={100}
                                ranges={CELL_RANGES}
                              >
                                {robot.cell_percentage}% ({robot.cell_current} /{' '}
                                {robot.cell_capacity})
                              </ProgressBar>
                            ) : (
                              <Box color="bad" bold>
                                Not Installed
                              </Box>
                            )}
                          </LabeledList.Item>
                        </LabeledList>

                        <Divider />

                        <Stack justify="space-between" align="center" g={0.5}>
                          <Stack.Item>
                            <Box color="label" fontSize="11px">
                              {is_robot
                                ? 'Lockdown disabled for cyborgs.'
                                : robot.can_lockdown
                                  ? 'Remote immobilization control'
                                  : 'Linked to another AI'}
                            </Box>
                          </Stack.Item>
                          <Stack.Item>
                            <Button.Confirm
                              icon={robot.locked_down ? 'unlock' : 'lock'}
                              color={robot.locked_down ? 'good' : 'average'}
                              confirmContent={
                                robot.locked_down
                                  ? 'Unlock unit?'
                                  : 'Lock down?'
                              }
                              disabled={!robot.can_lockdown}
                              onClick={() =>
                                act('lockdown', { ref: robot.ref })
                              }
                            >
                              {robot.locked_down ? 'Unlock' : 'Lockdown'}
                            </Button.Confirm>
                          </Stack.Item>
                        </Stack>

                        {Boolean(robot.hackable) && (
                          <HazardBox>
                            <Stack align="center" justify="space-between">
                              <Stack.Item>
                                <Box color="white" bold>
                                  Override Failsafes
                                </Box>
                                <Box color="average" fontSize="11px">
                                  Irreversible protocol bypass
                                </Box>
                              </Stack.Item>
                              <Stack.Item>
                                <Button.Confirm
                                  icon="skull-crossbones"
                                  color="bad"
                                  confirmContent="Hack unit?"
                                  onClick={() =>
                                    act('hack', { ref: robot.ref })
                                  }
                                >
                                  Hack
                                </Button.Confirm>
                              </Stack.Item>
                            </Stack>
                          </HazardBox>
                        )}
                      </Section>
                    </Stack.Item>
                  ))}
                </Stack>
              )}
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
