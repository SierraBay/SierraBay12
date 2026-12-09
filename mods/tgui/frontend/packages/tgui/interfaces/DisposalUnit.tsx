import { useBackend } from '../backend';
import {
  Box,
  Button,
  LabeledList,
  ProgressBar,
  Section,
  Stack,
} from '../components';
import { Window } from '../layouts';

type DisposalUnitData = {
  flush: boolean;
  mode: number;
  flushing: boolean;
  is_ai: boolean;
  pressure: number;
  contents_count: number;
};

const getModeLabel = (mode: number): string => {
  if (mode < 0) {
    return 'Power Disabled';
  }
  if (mode === 0) {
    return 'Off';
  }
  if (mode === 1) {
    return 'Pressurizing';
  }
  return 'Ready';
};

export const DisposalUnit = (props, context) => {
  const { act, data } = useBackend<DisposalUnitData>(context);
  const {
    flush,
    mode,
    flushing,
    is_ai,
    pressure = 0,
    contents_count = 0,
  } = data;

  const isLocked = Boolean(flushing);
  const isUnpowered = mode === -1;

  return (
    <Window width={340} height={210}>
      <Window.Content>
        <Section fill>
          <LabeledList>
            <LabeledList.Item label="Handle">
              <Stack align="center">
                <Stack.Item>
                  <Button
                    icon="trash"
                    color={flush ? 'bad' : 'default'}
                    disabled={Boolean(is_ai) || isUnpowered || isLocked}
                    content={flush ? 'Disengage' : 'Engage'}
                    onClick={() => act('handle')}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Box bold color={flush ? 'bad' : 'label'}>
                    {flush ? 'Engaged' : 'Disengaged'}
                  </Box>
                </Stack.Item>
              </Stack>
            </LabeledList.Item>
            <LabeledList.Item label="Pump">
              <Stack align="center">
                <Stack.Item>
                  <Button
                    icon="power-off"
                    color={mode > 0 ? 'good' : 'bad'}
                    disabled={isUnpowered || isLocked}
                    content={mode > 0 ? 'On' : 'Off'}
                    onClick={() => act('pump')}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Box color={mode > 0 ? 'good' : 'label'}>
                    {getModeLabel(mode)}
                  </Box>
                </Stack.Item>
              </Stack>
            </LabeledList.Item>
            <LabeledList.Item label="Pressure">
              <ProgressBar
                value={Math.min(Math.max(pressure / 100, 0), 1)}
                ranges={{
                  good: [0.99, Infinity],
                  average: [0.5, 0.99],
                  bad: [-Infinity, 0.5],
                }}
              >
                {pressure}%
              </ProgressBar>
            </LabeledList.Item>
            <LabeledList.Item label="Contents">
              <Button
                icon="eject"
                disabled={Boolean(is_ai) || isLocked || contents_count === 0}
                content={`Eject Contents (${contents_count})`}
                onClick={() => act('eject')}
              />
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
