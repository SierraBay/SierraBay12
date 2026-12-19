import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type RecipeAnalyzerData = {
  busy: BooleanLike;
  has_disk: BooleanLike;
  disk_name?: string | null;
  has_food: BooleanLike;
  food_name?: string | null;
  nutriment_total?: number;
  nutriment_cost?: number;
};

export const RecipeAnalyzer = () => {
  const { act, data } = useBackend<RecipeAnalyzerData>();
  const {
    busy,
    has_disk,
    disk_name,
    has_food,
    food_name,
    nutriment_total,
    nutriment_cost,
  } = data;

  return (
    <Window width={420} height={240}>
      <Window.Content>
        <Stack vertical fill g={1}>
          <Stack.Item>
            <Section
              title="Recipe Analyzer"
              buttons={
                <Button
                  icon="search"
                  color="good"
                  disabled={!has_food || !has_disk || Boolean(busy)}
                  onClick={() => act('analyze')}
                >
                  {busy ? 'Analyzing...' : 'Analyze Recipe'}
                </Button>
              }
            >
              <LabeledList>
                <LabeledList.Item label="Dish">
                  {has_food ? (
                    <Stack align="center" justify="space-between" g={1}>
                      <Stack.Item>
                        <Box bold>{food_name}</Box>
                        {typeof nutriment_total === 'number' && (
                          <Box color="label" fontSize="11px">
                            Nutriment: {nutriment_total} u → Cost:{' '}
                            {nutriment_cost} u
                          </Box>
                        )}
                      </Stack.Item>
                      <Stack.Item>
                        <Button
                          icon="eject"
                          disabled={Boolean(busy)}
                          onClick={() => act('eject_food')}
                        >
                          Eject
                        </Button>
                      </Stack.Item>
                    </Stack>
                  ) : (
                    <Box color="label" italic>
                      Empty — place a food item
                    </Box>
                  )}
                </LabeledList.Item>
                <LabeledList.Item label="Disk">
                  {has_disk ? (
                    <Stack align="center" justify="space-between" g={1}>
                      <Stack.Item>
                        <Box bold>{disk_name}</Box>
                      </Stack.Item>
                      <Stack.Item>
                        <Button
                          icon="eject"
                          disabled={Boolean(busy)}
                          onClick={() => act('eject_disk')}
                        >
                          Eject
                        </Button>
                      </Stack.Item>
                    </Stack>
                  ) : (
                    <Box color="label" italic>
                      No disk inserted
                    </Box>
                  )}
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>
          {Boolean(busy) && (
            <Stack.Item>
              <NoticeBox>Analyzing dish recipe... please wait.</NoticeBox>
            </Stack.Item>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};
