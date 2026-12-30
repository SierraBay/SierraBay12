import { Fragment } from 'react';
import {
  Box,
  Button,
  LabeledList,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import type { SkillUiBaseData } from './SkillUi';

type AdminSkillData = SkillUiBaseData & {
  antag_buff: number;
  antag: BooleanLike;
};

export const SkillUiAdmin = () => {
  const { act, data } = useBackend<AdminSkillData>();
  const { name, job, antag_buff = 0, antag, skills_by_cat = [] } = data;

  return (
    <Window width={720} height={740} theme="admin">
      <Window.Content scrollable>
        <Stack vertical g={0.75}>
          <Stack.Item>
            <Section title={`Admin Skills for ${name}`}>
              <Stack vertical g={0.5}>
                <Stack.Item>
                  <LabeledList>
                    <LabeledList.Item label="Current Assignment">
                      {job || 'Unassigned'}
                    </LabeledList.Item>
                  </LabeledList>
                </Stack.Item>
                <Stack.Item>
                  <Stack wrap g={0.5}>
                    {antag_buff > 0 && (
                      <Stack.Item>
                        <Button icon="undo" onClick={() => act('reset_antag')}>
                          Allow Antag Reselection
                        </Button>
                      </Stack.Item>
                    )}
                    <Stack.Item>
                      <Button icon="eraser" onClick={() => act('reset_buffs')}>
                        Remove All Buffs
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button.Confirm
                        icon="trash"
                        color="bad"
                        onClick={() => act('reset_hard')}
                      >
                        Hard Reset
                      </Button.Confirm>
                    </Stack.Item>
                    <Stack.Item>
                      <Button icon="download" onClick={() => act('prefs')}>
                        Obtain Data From Prefs
                      </Button>
                    </Stack.Item>
                    {Boolean(antag) && (
                      <Stack.Item>
                        <Button icon="user-secret" onClick={() => act('antag')}>
                          Reset Antag Skills
                        </Button>
                      </Stack.Item>
                    )}
                    <Stack.Item>
                      <Button icon="sync" onClick={() => act('refresh')}>
                        Refresh
                      </Button>
                    </Stack.Item>
                  </Stack>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title="Skills">
              <Table>
                {skills_by_cat.map((category) => (
                  <Fragment key={category.name}>
                    <Table.Row header>
                      <Table.Cell colSpan={6}>
                        <Box color="average" bold>
                          {category.name}
                        </Box>
                      </Table.Cell>
                    </Table.Row>
                    {category.skills.map((skill) => (
                      <Table.Row key={skill.ref} className="candystripe">
                        <Table.Cell bold>{skill.name}</Table.Cell>
                        {skill.levels.map((level, idx) => (
                          <Table.Cell
                            key={`${skill.ref}-${idx}`}
                            collapsing
                            textAlign="center"
                          >
                            {!level.blank ? (
                              <Button
                                fluid
                                textAlign="center"
                                selected={Boolean(level.selected)}
                                onClick={() =>
                                  act('value_hit', {
                                    skill: skill.ref,
                                    value: level.val,
                                  })
                                }
                              >
                                {level.name}
                              </Button>
                            ) : null}
                          </Table.Cell>
                        ))}
                      </Table.Row>
                    ))}
                  </Fragment>
                ))}
              </Table>
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
