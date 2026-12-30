import {
  Box,
  Button,
  LabeledList,
  ProgressBar,
  Section,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type JanitorCartData = {
  name?: string;
  water_volume?: number;
  water_max?: number;
  bag?: string | null;
  mop?: string | null;
  spray?: string | null;
  replacer?: string | null;
  signs_count?: number;
  signs_max?: number;
};

export const JanitorCart = () => {
  const { act, data } = useBackend<JanitorCartData>();
  const {
    name = 'Janitorial Cart',
    water_volume = 0,
    water_max = 180,
    bag,
    mop,
    spray,
    replacer,
    signs_count = 0,
    signs_max = 4,
  } = data;

  const slots = [
    { key: 'garbage', label: 'Trash Bag', value: bag },
    { key: 'mop', label: 'Mop', value: mop },
    { key: 'spray', label: 'Spray Bottle', value: spray },
    { key: 'replacer', label: 'Light Replacer', value: replacer },
    {
      key: 'sign',
      label: 'Caution Signs',
      value: signs_count > 0 ? `${signs_count} / ${signs_max}` : null,
    },
  ];

  return (
    <Window width={300} height={265} title={name}>
      <Window.Content>
        <Section title="Bucket">
          <ProgressBar
            value={water_volume}
            minValue={0}
            maxValue={Math.max(1, water_max)}
            color="blue"
          >
            {water_volume} / {water_max} u
          </ProgressBar>
        </Section>

        <Section title="Attached Equipment">
          <LabeledList>
            {slots.map((slot) => (
              <LabeledList.Item
                key={slot.key}
                label={slot.label}
                buttons={
                  <Button
                    icon="hand-paper"
                    disabled={!slot.value}
                    onClick={() => act('take', { item: slot.key })}
                  >
                    Take
                  </Button>
                }
              >
                {slot.value ? (
                  slot.value
                ) : (
                  <Box color="label" italic>
                    Empty
                  </Box>
                )}
              </LabeledList.Item>
            ))}
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
