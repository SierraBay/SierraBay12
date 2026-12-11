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
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { mapNtosProgramIcon } from '../interfaces/common/ntos';
import { NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { sanitizeText } from '../sanitize';

export type NtosArcadeClassicData = NTOSData & {
  player_health: number;
  player_mana: number;
  player_max_health?: number;
  player_max_mana?: number;
  enemy_health: number;
  enemy_mana: number;
  enemy_max_health?: number;
  enemy_max_mana?: number;
  enemy_name: string;
  gameover: BooleanLike;
  information?: string | null;
};

const getHealthColor = (value: number, maxValue: number) => {
  const ratio = maxValue > 0 ? value / maxValue : 0;
  if (ratio > 0.5) {
    return 'good';
  }
  if (ratio > 0.25) {
    return 'average';
  }
  return 'bad';
};

export const NtosArcadeClassic = () => {
  const { act, data } = useBackend<NtosArcadeClassicData>();
  const {
    player_health = 0,
    player_mana = 0,
    player_max_health = 30,
    player_max_mana = 10,
    enemy_health = 0,
    enemy_mana = 0,
    enemy_max_health = 45,
    enemy_max_mana = 20,
    enemy_name = 'Greytide Horde',
    gameover,
    information,
  } = data;

  const isGameOver = Boolean(gameover);
  const safeEnemyName = sanitizeText(enemy_name)
    .replace(/\s+/g, ' ')
    .trim();
  const safeInformation = information ? sanitizeText(information) : '';
  const windowTitle = safeEnemyName
    ? `Defeat ${safeEnemyName}`
    : 'Arcade Battle';
  const isVictory = isGameOver && enemy_health <= 0 && player_health > 0 && player_mana > 0;
  const gameIcon = mapNtosProgramIcon('script');

  return (
    <NtosWindow width={640} height={390} title={windowTitle}>
      <NtosWindow.Content scrollable>
        <Stack vertical fill>
          <Stack.Item>
            <Section
              title={
                <>
                  <Icon name={gameIcon} mr={1} />
                  Arcade Battle
                </>
              }
              buttons={
                <Button icon="power-off" onClick={() => act('new_game')}>
                  New Game
                </Button>
              }
            >
              {isGameOver ? (
                <NoticeBox
                  color={isVictory ? 'good' : 'bad'}
                  textAlign="center"
                  mb={0}
                >
                  <Box bold fontSize={1.2} mb={1}>
                    {isVictory ? 'Victory!' : 'Game Over!'}
                  </Box>
                  {Boolean(safeInformation) && (
                    <Box mb={1}>{safeInformation}</Box>
                  )}
                  <Button
                    icon="redo"
                    color={isVictory ? 'good' : 'average'}
                    onClick={() => act('new_game')}
                  >
                    New Game
                  </Button>
                </NoticeBox>
              ) : (
                Boolean(safeInformation) && (
                  <NoticeBox info textAlign="center" mb={0}>
                    <Box italic>{safeInformation}</Box>
                  </NoticeBox>
                )
              )}
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Stack>
              <Stack.Item grow basis={0}>
                <Section fill title="Player">
                  <LabeledList>
                    <LabeledList.Item label="Name">
                      <Box bold>Hero</Box>
                    </LabeledList.Item>
                    <LabeledList.Item label="Health">
                      <ProgressBar
                        value={player_health}
                        minValue={0}
                        maxValue={Math.max(1, player_max_health)}
                        color={getHealthColor(
                          player_health,
                          player_max_health,
                        )}
                      >
                        {player_health}
                      </ProgressBar>
                    </LabeledList.Item>
                    <LabeledList.Item label="Mana">
                      <ProgressBar
                        value={player_mana}
                        minValue={0}
                        maxValue={Math.max(1, player_max_mana)}
                        color="blue"
                      >
                        {player_mana}
                      </ProgressBar>
                    </LabeledList.Item>
                  </LabeledList>
                </Section>
              </Stack.Item>

              <Stack.Item grow basis={0}>
                <Section fill title="Enemy">
                  <LabeledList>
                    <LabeledList.Item label="Name">
                      <Box bold color="bad">
                        {safeEnemyName || 'Unknown'}
                      </Box>
                    </LabeledList.Item>
                    <LabeledList.Item label="Health">
                      <ProgressBar
                        value={enemy_health}
                        minValue={0}
                        maxValue={Math.max(1, enemy_max_health)}
                        color={getHealthColor(
                          enemy_health,
                          enemy_max_health,
                        )}
                      >
                        {enemy_health}
                      </ProgressBar>
                    </LabeledList.Item>
                    <LabeledList.Item label="Mana">
                      <ProgressBar
                        value={enemy_mana}
                        minValue={0}
                        maxValue={Math.max(1, enemy_max_mana)}
                        color="teal"
                      >
                        {enemy_mana}
                      </ProgressBar>
                    </LabeledList.Item>
                  </LabeledList>
                </Section>
              </Stack.Item>
            </Stack>
          </Stack.Item>

          <Stack.Item>
            <Section title="Actions">
              <Stack justify="center" wrap>
                <Stack.Item>
                  <Button
                    icon="bolt"
                    color="bad"
                    disabled={isGameOver}
                    onClick={() => act('attack')}
                  >
                    Attack
                  </Button>
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="heart"
                    color="good"
                    disabled={isGameOver}
                    onClick={() => act('heal')}
                  >
                    Heal
                  </Button>
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="magic"
                    color="blue"
                    disabled={isGameOver}
                    onClick={() => act('regain_mana')}
                  >
                    Regain Mana
                  </Button>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
