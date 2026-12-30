import {
  Button,
  LabeledList,
  ProgressBar,
  Section,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type DisposalUnitData = {
  flush: boolean;
  mode: number;
  flushing: boolean;
  is_ai: boolean;
  pressure: number;
  contents_count: number;
};

export const DisposalUnit = () => {
  const { act, data } = useBackend<DisposalUnitData>();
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

  let stateColor: string;
  let stateText: string;
  if (mode >= 2 || pressure >= 100) {
    stateColor = 'good';
    stateText = 'Ready';
  } else if (isUnpowered) {
    stateColor = 'bad';
    stateText = 'Power Disabled';
  } else if (mode === 1) {
    stateColor = 'average';
    stateText = 'Pressurizing';
  } else {
    stateColor = 'bad';
    stateText = 'Off';
  }

  return (
    <Window width={300} height={185}>
      <Window.Content>
        <Section>
          <LabeledList>
            <LabeledList.Item label="State" color={stateColor}>
              {stateText}
            </LabeledList.Item>
            <LabeledList.Item label="Pressure">
              <ProgressBar
                value={Math.min(Math.max(pressure / 100, 0), 1)}
                color="good"
              >
                {pressure}%
              </ProgressBar>
            </LabeledList.Item>
            <LabeledList.Item label="Handle">
              <Button
                icon={flush ? 'toggle-on' : 'toggle-off'}
                color={flush ? 'bad' : undefined}
                disabled={Boolean(is_ai) || isUnpowered || isLocked}
                onClick={() => act('handle')}
              >
                {flush ? 'Disengage' : 'Engage'}
              </Button>
            </LabeledList.Item>
            <LabeledList.Item label="Eject">
              <Button
                icon="sign-out-alt"
                disabled={Boolean(is_ai) || isLocked || contents_count === 0}
                onClick={() => act('eject')}
              >
                {`Eject Contents (${contents_count})`}
              </Button>
            </LabeledList.Item>
            <LabeledList.Item label="Power">
              <Button
                icon="power-off"
                disabled={isUnpowered || isLocked}
                selected={mode > 0}
                onClick={() => act('pump')}
              />
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
