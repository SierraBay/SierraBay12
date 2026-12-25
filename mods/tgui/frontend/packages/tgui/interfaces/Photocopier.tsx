import {
  Box,
  Button,
  LabeledList,
  NumberInput,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type PhotocopierData = {
  copyitem: string | null;
  copies: number;
  max_copies: number;
  toner: number;
  max_toner: number;
  is_ai: boolean;
};

export const Photocopier = () => {
  const { act, data } = useBackend<PhotocopierData>();
  const {
    copyitem,
    copies = 1,
    max_copies = 10,
    toner = 0,
    max_toner = 30,
    is_ai,
  } = data;

  return (
    <Window width={420} height={is_ai ? 260 : 230}>
      <Window.Content>
        <Stack fill vertical>
          <Stack.Item>
            <Section
              title="Toner"
              buttons={
                <Button
                  icon="eject"
                  disabled={toner <= 0}
                  content="Eject Toner"
                  onClick={() => act('eject_toner')}
                />
              }
            >
              <ProgressBar
                value={max_toner > 0 ? toner / max_toner : 0}
                ranges={{
                  good: [0.5, Infinity],
                  average: [0.2, 0.5],
                  bad: [-Infinity, 0.2],
                }}
              >
                {toner} / {max_toner}
              </ProgressBar>
            </Section>
          </Stack.Item>

          <Stack.Item grow>
            <Section
              fill
              title="Controls"
              buttons={
                <Button
                  icon="eject"
                  disabled={!copyitem}
                  content="Remove Document"
                  onClick={() => act('eject_item')}
                />
              }
            >
              <LabeledList>
                <LabeledList.Item label="Document">
                  {copyitem || <Box color="label">No document inserted</Box>}
                </LabeledList.Item>
                <LabeledList.Item label="Copies">
                  <NumberInput
                    value={copies}
                    minValue={1}
                    maxValue={max_copies}
                    step={1}
                    width="60px"
                    onChange={(val) => act('set_count', { copies: val })}
                  />{' '}
                  <Box inline color="label" fontSize="11px">
                    (max {max_copies})
                  </Box>
                </LabeledList.Item>
                <LabeledList.Item label="Action">
                  <Stack vertical>
                    <Stack.Item>
                      <Button
                        icon="copy"
                        color="good"
                        disabled={!copyitem || toner <= 0}
                        tooltip={
                          !copyitem
                            ? 'Insert a document to copy'
                            : toner <= 0
                              ? 'Out of toner'
                              : undefined
                        }
                        content="Copy"
                        onClick={() => act('copy_item')}
                      />
                    </Stack.Item>
                    {Boolean(is_ai) && (
                      <Stack.Item>
                        <Button
                          icon="camera"
                          disabled={toner < 5}
                          content="Print Photo from Database (5 toner)"
                          onClick={() => act('aipic')}
                        />
                      </Stack.Item>
                    )}
                  </Stack>
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
