import {
  Box,
  Button,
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
    92 +
      wires.length * 29 +
      (holder_name ? 34 : 0) +
      (statuses.length || can_remove_cell ? statuses.length * 20 + 26 : 0) +
      (tamper_resistant ? 36 : 0),
  );

  return (
    <Window width={385} height={height}>
      <Window.Content>
        <Stack fill vertical>
          {Boolean(holder_name) && (
            <Stack.Item>
              <NoticeBox textAlign="center">
                {holder_name} Wire Configuration
              </NoticeBox>
            </Stack.Item>
          )}
          <Stack.Item grow>
            <Section fill>
              <LabeledList>
                {wires.map((wire) => {
                  const cssColor = wire.display_color.replace(/ /g, '');
                  return (
                    <LabeledList.Item
                      key={wire.key}
                      className="candystripe"
                      label={wire.display_color}
                      labelColor={cssColor}
                      color={cssColor}
                      buttons={
                        <>
                          <Button
                            content={wire.cut ? 'Mend' : 'Cut'}
                            color={wire.cut ? 'bad' : undefined}
                            onClick={() => act('cut', { wire: wire.color })}
                          />
                          <Button
                            content="Pulse"
                            disabled={wire.cut}
                            onClick={() => act('pulse', { wire: wire.color })}
                          />
                          <Button
                            content={wire.attached ? 'Detach' : 'Attach'}
                            selected={wire.attached}
                            onClick={() => act('attach', { wire: wire.color })}
                          />
                          <Button
                            icon="search"
                            tooltip="Examine wire"
                            onClick={() => act('examine', { wire: wire.color })}
                          />
                        </>
                      }
                    >
                      {Boolean(wire.label) && <i>({wire.label})</i>}
                    </LabeledList.Item>
                  );
                })}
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
                    mt={statuses.length > 0 ? 1 : 0}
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
              <NoticeBox info mb={0}>
                Tamper-resistant electronics installed.
              </NoticeBox>
            </Stack.Item>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};
