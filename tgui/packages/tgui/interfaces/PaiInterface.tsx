import { Box, Button, LabeledList, Section, Stack } from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type Emotion = {
  name: string;
  id: number;
};

type BoughtSoftware = {
  name: string;
  id: string;
  on: BooleanLike;
};

type AvailableSoftware = {
  name: string;
  id: string;
  ram: number;
};

type Data = {
  emotions: Emotion[];
  current_emotion: number | null;
  bought: BoughtSoftware[];
  not_bought: AvailableSoftware[];
  available_ram: number;
  holoproj?: BooleanLike;
  hackcover?: BooleanLike;
  hackspeed?: number;
};

export const PaiInterface = () => {
  const { act, data } = useBackend<Data>();
  const {
    emotions = [],
    current_emotion,
    bought = [],
    not_bought = [],
    available_ram = 0,
    holoproj,
    hackcover,
    hackspeed,
  } = data;

  const hasModUpgrades =
    holoproj !== undefined ||
    hackcover !== undefined ||
    hackspeed !== undefined;

  return (
    <Window width={480} height={580}>
      <Window.Content scrollable>
        <Stack vertical g={0.75}>
          <Stack.Item>
            <Section title="Emotion">
              <Stack wrap g={0.5}>
                {emotions.map((emote) => (
                  <Stack.Item key={emote.id}>
                    <Button
                      selected={current_emotion === emote.id}
                      onClick={() => act('image', { id: emote.id })}
                    >
                      {emote.name}
                    </Button>
                  </Stack.Item>
                ))}
              </Stack>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title="Installed Software">
              {bought.length > 0 ? (
                <Stack wrap g={0.5}>
                  {bought.map((soft) => (
                    <Stack.Item key={soft.id}>
                      <Button
                        selected={Boolean(soft.on)}
                        onClick={() => act('software', { id: soft.id })}
                      >
                        {soft.name}
                      </Button>
                    </Stack.Item>
                  ))}
                </Stack>
              ) : (
                <Box color="label">No software installed.</Box>
              )}
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section
              title="Downloadable Software"
              buttons={
                <Box bold color="average">
                  Available RAM: {available_ram}
                </Box>
              }
            >
              {not_bought.length > 0 ? (
                <Stack wrap g={0.5}>
                  {not_bought.map((soft) => (
                    <Stack.Item key={soft.id}>
                      <Button
                        disabled={soft.ram > available_ram}
                        onClick={() => act('purchase', { id: soft.id })}
                      >
                        {soft.name} ({soft.ram} RAM)
                      </Button>
                    </Stack.Item>
                  ))}
                </Stack>
              ) : (
                <Box color="label">All available software installed.</Box>
              )}
            </Section>
          </Stack.Item>

          {hasModUpgrades && (
            <Stack.Item>
              <Section title="Hardware Upgrades">
                <LabeledList>
                  {holoproj !== undefined && (
                    <LabeledList.Item label="Holoprojector">
                      <Box color={holoproj ? 'good' : 'label'}>
                        {holoproj ? 'Advanced' : 'Standard'}
                      </Box>
                    </LabeledList.Item>
                  )}
                  {hackcover !== undefined && (
                    <LabeledList.Item label="Stealth Cover">
                      <Box color={hackcover ? 'good' : 'label'}>
                        {hackcover ? 'Installed' : 'None'}
                      </Box>
                    </LabeledList.Item>
                  )}
                  {hackspeed !== undefined && (
                    <LabeledList.Item label="Intrusion Speed">
                      <Box color="average">{hackspeed}x</Box>
                    </LabeledList.Item>
                  )}
                </LabeledList>
              </Section>
            </Stack.Item>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};
