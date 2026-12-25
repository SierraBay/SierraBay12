import {
  Box,
  Button,
  ColorBox,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type Wire = {
  key: number;
  color: string;
  display_color: string;
  cut: boolean;
  attached: boolean;
  label: string | null;
};

type WiresData = {
  wires: Wire[];
  statuses: string[];
  tamper_resistant: boolean;
  holder_name: string;
  can_remove_cell?: boolean;
};

export const Wires = () => {
  const { act, data } = useBackend<WiresData>();
  const {
    wires = [],
    statuses = [],
    tamper_resistant,
    holder_name,
    can_remove_cell,
  } = data;
  const height = Math.min(
    680,
    110 +
      wires.length * 29 +
      statuses.length * 24 +
      (tamper_resistant ? 38 : 0) +
      (can_remove_cell ? 32 : 0),
  );

  return (
    <Window width={475} height={height}>
      <Window.Content scrollable>
        <Stack vertical>
          <Stack.Item>
            <NoticeBox textAlign="center">
              Wiring {holder_name && `· ${holder_name}`}
            </NoticeBox>
          </Stack.Item>
          <Stack.Item>
            <Section>
              <LabeledList>
                {wires.map((wire) => (
                  <LabeledList.Item
                    key={wire.key}
                    label={
                      wire.display_color.charAt(0).toUpperCase() +
                      wire.display_color.slice(1)
                    }
                    buttons={
                      <>
                        <Button
                          width={5.5}
                          textAlign="center"
                          icon={wire.cut ? 'wrench' : 'cut'}
                          color={wire.cut ? 'bad' : undefined}
                          onClick={() => act('cut', { wire: wire.color })}
                        >
                          {wire.cut ? 'Mend' : 'Cut'}
                        </Button>
                        <Button
                          width={5.5}
                          textAlign="center"
                          icon="bolt"
                          disabled={wire.cut}
                          onClick={() => act('pulse', { wire: wire.color })}
                        >
                          Pulse
                        </Button>
                        <Button
                          width={6}
                          textAlign="center"
                          icon={wire.attached ? 'unlink' : 'plug'}
                          selected={wire.attached}
                          onClick={() => act('attach', { wire: wire.color })}
                        >
                          {wire.attached ? 'Detach' : 'Attach'}
                        </Button>
                        <Button
                          icon="search"
                          tooltip="Examine wire"
                          onClick={() => act('examine', { wire: wire.color })}
                        />
                      </>
                    }
                  >
                    <ColorBox
                      mr={0.5}
                      color={wire.display_color.replace(/ /g, '')}
                    />
                    {wire.label && (
                      <Box inline italic>
                        {wire.label}
                      </Box>
                    )}
                  </LabeledList.Item>
                ))}
              </LabeledList>
            </Section>
          </Stack.Item>
          {(statuses.length > 0 || Boolean(can_remove_cell)) && (
            <Stack.Item>
              <Section>
                {statuses.map((line, index) => (
                  <Box key={index}>{line}</Box>
                ))}
                {Boolean(can_remove_cell) && (
                  <Button
                    icon="battery-half"
                    onClick={() => act('remove_cell')}
                  >
                    Remove Cell
                  </Button>
                )}
              </Section>
            </Stack.Item>
          )}
          {Boolean(tamper_resistant) && (
            <Stack.Item>
              <NoticeBox info>
                Tamper-resistant electronics installed.
              </NoticeBox>
            </Stack.Item>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};
