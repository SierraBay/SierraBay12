import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NTOSData, NtosWindow } from '../layouts/NtosWindow';

const MISSION_STATE_REWARDED = 4;

export type RndMissionObjective = {
  description: string;
  status: string;
  completed: BooleanLike;
};

export type RndMission = {
  title: string;
  corp_name: string;
  site_name: string;
  mission_type: string;
  status: string;
  state: number;
  objectives: RndMissionObjective[];
};

export type NtosRndMissionTrackerData = NTOSData & {
  has_missions?: BooleanLike;
  missions?: RndMission[];
};

export const NtosRndMissionTracker = () => {
  const { act, data } = useBackend<NtosRndMissionTrackerData>();
  const { has_missions, missions = [] } = data;

  return (
    <NtosWindow width={600} height={540} title="R&D Mission Tracker">
      <NtosWindow.Content scrollable>
        <Stack vertical g={1}>
          <Stack.Item>
            <Section
              title="Корпоративные контракты"
              buttons={
                <Button icon="print" onClick={() => act('print_missions')}>
                  Печать
                </Button>
              }
            >
              {(!has_missions || missions.length === 0) && (
                <NoticeBox info mb={0}>
                  Контрактов нет. Контракты генерируются при обнаружении
                  заброшенных объектов в системе.
                </NoticeBox>
              )}
            </Section>
          </Stack.Item>

          {Boolean(has_missions && missions.length > 0) &&
            missions.map((mission, index) => {
              const isRewarded = mission.state === MISSION_STATE_REWARDED;
              const objectives = mission.objectives ?? [];

              return (
                <Stack.Item
                  key={`${mission.title}-${mission.site_name}-${index}`}
                >
                  <Section
                    title={mission.title}
                    buttons={
                      <Box
                        as="span"
                        bold
                        color={isRewarded ? 'good' : 'average'}
                      >
                        {mission.status}
                      </Box>
                    }
                  >
                    <LabeledList>
                      <LabeledList.Item label="Корпорация">
                        {mission.corp_name}
                      </LabeledList.Item>
                      <LabeledList.Item label="Локация">
                        {mission.site_name}
                      </LabeledList.Item>
                      <LabeledList.Item label="Тип">
                        {mission.mission_type}
                      </LabeledList.Item>
                    </LabeledList>

                    {!isRewarded && objectives.length > 0 && (
                      <Box mt={1}>
                        <Table>
                          <Table.Row header>
                            <Table.Cell>Задача</Table.Cell>
                            <Table.Cell textAlign="right" width="100px">
                              Прогресс
                            </Table.Cell>
                          </Table.Row>
                          {objectives.map((objective, objIndex) => {
                            const completed = Boolean(objective.completed);
                            return (
                              <Table.Row
                                key={`${objective.description}-${objIndex}`}
                              >
                                <Table.Cell
                                  color={completed ? 'good' : undefined}
                                >
                                  {objective.description}
                                </Table.Cell>
                                <Table.Cell
                                  textAlign="right"
                                  bold
                                  color={completed ? 'good' : 'average'}
                                >
                                  {objective.status}
                                </Table.Cell>
                              </Table.Row>
                            );
                          })}
                        </Table>
                      </Box>
                    )}
                  </Section>
                </Stack.Item>
              );
            })}
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
