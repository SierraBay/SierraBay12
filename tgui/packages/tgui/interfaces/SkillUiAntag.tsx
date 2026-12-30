import { Fragment } from 'react';
import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import type { SkillUiBaseData } from './SkillUi';

type SelectionEntry = {
  name: string;
  level: number;
  remaining: number;
};

type AntagSkillData = SkillUiBaseData & {
  selection_data: SelectionEntry[];
  can_choose: BooleanLike;
};

export const SkillUiAntag = () => {
  const { act, data } = useBackend<AntagSkillData>();
  const {
    name,
    job,
    special_role,
    skills_by_cat = [],
    selection_data = [],
    can_choose,
  } = data;

  const canChoose = Boolean(can_choose);
  const roleLabel =
    job && special_role && job !== special_role
      ? `${job}, ${special_role}`
      : job || special_role || 'Unassigned';

  return (
    <Window width={680} height={740}>
      <Window.Content scrollable>
        <Stack vertical g={0.75}>
          <Stack.Item>
            <Section
              title={`Skills for ${name}`}
              buttons={
                canChoose ? (
                  <Button
                    icon="check"
                    color="good"
                    onClick={() => act('submit')}
                  >
                    Submit Selection
                  </Button>
                ) : (
                  <Button
                    icon="question-circle"
                    onClick={() => act('admin_reset')}
                  >
                    Ask Admins for Reset
                  </Button>
                )
              }
            >
              <LabeledList>
                <LabeledList.Item label="Current Assignment">
                  {roleLabel}
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item>
            {canChoose ? (
              <Section title="Remaining Skill Picks">
                <LabeledList>
                  {selection_data.map((entry) => (
                    <LabeledList.Item key={entry.level} label={entry.name}>
                      <Box bold color={entry.remaining > 0 ? 'good' : 'label'}>
                        Remaining: {entry.remaining}
                      </Box>
                    </LabeledList.Item>
                  ))}
                </LabeledList>
              </Section>
            ) : (
              <NoticeBox mb={0}>You may not reselect your skills.</NoticeBox>
            )}
          </Stack.Item>

          <Stack.Item>
            <Section
              title={canChoose ? 'Choose Extra Skills' : 'Current Skills'}
              buttons={
                canChoose && (
                  <Button
                    icon="check"
                    color="good"
                    onClick={() => act('submit')}
                  >
                    Submit Selection
                  </Button>
                )
              }
            >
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
                              level.selected ? (
                                <Button fluid selected textAlign="center">
                                  {level.name}
                                </Button>
                              ) : !canChoose ? (
                                <Button fluid disabled textAlign="center">
                                  {level.name}
                                </Button>
                              ) : level.marked_for_selection ? (
                                <Button
                                  fluid
                                  color="average"
                                  textAlign="center"
                                  onClick={() =>
                                    act('remove_skill', {
                                      skill: skill.ref,
                                      level: level.val,
                                    })
                                  }
                                >
                                  {level.name}
                                </Button>
                              ) : !level.limit_exceeded ? (
                                <Button
                                  fluid
                                  textAlign="center"
                                  onClick={() =>
                                    act('add_skill', {
                                      skill: skill.ref,
                                      level: level.val,
                                    })
                                  }
                                >
                                  {level.name}
                                </Button>
                              ) : (
                                <Button fluid disabled textAlign="center">
                                  {level.name}
                                </Button>
                              )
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
