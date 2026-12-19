import {
  Box,
  Button,
  ColorBox,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type Source = {
  name: string;
  volume: number;
  capacity?: number;
  color?: string;
  icon?: string;
  id?: string;
};
type Data = {
  selected: string;
  capacity: number;
  synthReagents: Source[];
  bottles: Source[];
};
export function BorgHypo() {
  const { data, act } = useBackend<Data>();
  const synthReagents = data.synthReagents ?? [];
  const bottles = data.bottles ?? [];
  const source = ({
    name,
    volume,
    capacity = data.capacity,
    color,
    icon,
    id,
  }: Source) => {
    const selected = id ?? name;
    const active = data.selected === selected;
    return (
      <Stack align="center" key={selected} mb={0.5}>
        <Stack.Item width="32px" textAlign="center">
          {icon ? (
            <img width={32} src={'data:image/png;base64,' + icon} />
          ) : (
            <ColorBox color={color?.slice(0, 7) || 'grey'} />
          )}
        </Stack.Item>
        <Stack.Item grow minWidth={0} basis={0}>
          <Button
            fluid
            tooltip={name}
            style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}
            selected={active}
            icon={active ? 'check' : 'circle'}
            disabled={!!id && !volume}
            onClick={() => act('select', { selected })}
          >
            {name}
          </Button>
        </Stack.Item>
        <Stack.Item width="110px">
          <ProgressBar
            color={volume ? 'teal' : 'bad'}
            value={volume}
            maxValue={capacity || 1}
          >
            {+volume.toFixed(2)} / {capacity} u
          </ProgressBar>
        </Stack.Item>
      </Stack>
    );
  };
  return (
    <Window theme="medical" width={440} height={425}>
      <Window.Content scrollable>
        <Section title="Synthesizer">{synthReagents.map(source)}</Section>
        <Section title="External containers">
          {bottles.length ? (
            bottles.map(source)
          ) : (
            <Box color="label">No containers available</Box>
          )}
        </Section>
      </Window.Content>
    </Window>
  );
}
