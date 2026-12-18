import { useState } from 'react';
import {
  Box,
  Button,
  Input,
  LabeledList,
  Section,
  Stack,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NTOSData, NtosWindow } from '../layouts/NtosWindow';

export type NtosRevelationData = NTOSData & {
  armed?: BooleanLike;
  filedesc?: string;
};

export const NtosRevelation = () => {
  const { act, data } = useBackend<NtosRevelationData>();
  const { armed, filedesc = 'Revelation' } = data;
  const [aliasDraft, setAliasDraft] = useState('');

  const handleObfuscate = () => {
    const trimmed = aliasDraft.trim();
    if (!trimmed) {
      return;
    }
    act('PRG_obfuscate', { name: trimmed });
    setAliasDraft('');
  };

  return (
    <NtosWindow title="Revelation Virus" width={440} height={295}>
      <NtosWindow.Content>
        <Stack vertical g={1}>
          <Stack.Item>
            <Section
              title="Payload Controls"
              buttons={
                <Button.Confirm
                  icon="radiation"
                  color="bad"
                  confirmContent="Confirm Overload?"
                  disabled={!armed}
                  onClick={() => act('PRG_activate')}
                >
                  Activate
                </Button.Confirm>
              }
            >
              <LabeledList>
                <LabeledList.Item label="Payload Status">
                  <Box bold color={armed ? 'bad' : 'label'}>
                    {armed ? 'ARMED' : 'DISARMED'}
                  </Box>
                </LabeledList.Item>
                <LabeledList.Item label="Program Name">
                  {filedesc}
                </LabeledList.Item>
                <LabeledList.Item label="Arming">
                  <Button
                    icon={armed ? 'shield-alt' : 'exclamation-triangle'}
                    color={armed ? 'average' : 'bad'}
                    onClick={() => act('PRG_arm')}
                  >
                    {armed ? 'Disarm' : 'Arm'}
                  </Button>
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title="Obfuscate Program Name">
              <Stack g={0.5} align="center">
                <Stack.Item grow>
                  <Input
                    fluid
                    placeholder="Enter new program alias..."
                    value={aliasDraft}
                    onInput={(_, val) => setAliasDraft(val)}
                    onChange={(_, val) => setAliasDraft(val)}
                    onEnter={handleObfuscate}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="mask"
                    disabled={!aliasDraft.trim()}
                    onClick={handleObfuscate}
                  >
                    Obfuscate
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
