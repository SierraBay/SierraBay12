import { Fragment } from 'react';
import { Box, Button, Section, Stack, Table } from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

export type SkillLevelEntry = {
  blank: BooleanLike;
  val?: number;
  name?: string;
  selected?: BooleanLike;
  limit_exceeded?: BooleanLike;
  marked_for_selection?: BooleanLike;
};

export type SkillRowData = {
  name: string;
  val: number;
  ref: string;
  available: BooleanLike;
  levels: SkillLevelEntry[];
};

export type SkillCategory = {
  name: string;
  skills: SkillRowData[];
};

export type SkillUiBaseData = {
  name: string;
  job: string | null;
  special_role?: string | null;
  hide_unskilled: BooleanLike;
  skills_by_cat: SkillCategory[];
};

export const SkillUi = () => {
  const { act, data } = useBackend<SkillUiBaseData>();
  const { name, job, hide_unskilled, skills_by_cat = [] } = data;

  const isHiding = Boolean(hide_unskilled);

  return (
    <Window width={640} height={720}>
      <Window.Content scrollable>
        <Stack vertical g={0.75}>
          <Stack.Item>
            <Section
              title={`Skills for ${name}${job ? `, ${job}` : ''}`}
              buttons={
                <Button
                  icon={isHiding ? 'eye' : 'eye-slash'}
                  selected={isHiding}
                  onClick={() => act('toggle_hide_unskilled')}
                >
                  {isHiding ? 'Show All' : 'Hide Unskilled'}
                </Button>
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
                        <Table.Cell width="30%" bold>
                          {skill.name}
                        </Table.Cell>
                        {skill.levels.map((level, idx) => (
                          <Table.Cell
                            key={`${skill.ref}-${idx}`}
                            width="14%"
                            textAlign="center"
                            style={
                              level.selected
                                ? {
                                    border: '1px solid #c2bc68',
                                    color: '#e9c183',
                                    fontWeight: 'bold',
                                  }
                                : { color: '#777777' }
                            }
                          >
                            {!level.blank ? level.name : null}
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
