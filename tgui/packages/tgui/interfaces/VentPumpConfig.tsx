import { Box, Button, LabeledList, Section } from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type VentPumpConfigData = {
  name: string;
  releasing: boolean;
  welded: boolean;
};

export const VentPumpConfig = () => {
  const { act, data } = useBackend<VentPumpConfigData>();
  const { name, releasing, welded } = data;

  return (
    <Window width={320} height={145}>
      <Window.Content>
        <Section
          title="Vent Mode"
          buttons={
            <Button icon="exchange-alt" onClick={() => act('toggle_mode')}>
              Toggle
            </Button>
          }
        >
          <LabeledList>
            <LabeledList.Item label="Device">
              <Box style={{ overflowWrap: 'anywhere' }}>{name}</Box>
            </LabeledList.Item>
            <LabeledList.Item
              label="Direction"
              color={releasing ? 'good' : 'bad'}
            >
              {releasing ? 'Releasing' : 'Siphoning'}
            </LabeledList.Item>
            {welded && (
              <LabeledList.Item label="Warning" color="bad">
                Vent is welded shut
              </LabeledList.Item>
            )}
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
