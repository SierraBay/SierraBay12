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

type AccessEntry = {
  name: string;
  id: string;
  req: boolean;
};

type AccessRegion = {
  name: string;
  accesses: AccessEntry[];
};

type AirlockElectronicsData = {
  regions?: AccessRegion[];
  oneAccess?: boolean;
  locked?: boolean;
  lockable?: boolean;
  autoset?: boolean;
  secure?: boolean;
  last_configurator?: string | null;
  selected_count?: number;
};

export const AirlockElectronics = () => {
  const { act, data } = useBackend<AirlockElectronicsData>();
  const {
    regions = [],
    oneAccess = false,
    locked = false,
    lockable = false,
    autoset = false,
    secure = false,
    last_configurator,
    selected_count = 0,
  } = data;

  const controlsDisabled = lockable && locked;

  return (
    <Window width={480} height={520}>
      <Window.Content scrollable>
        <Section
          title="Settings"
          buttons={
            lockable && (
              <Button
                icon={locked ? 'lock-open' : 'lock'}
                color={locked ? 'average' : 'good'}
                onClick={() => act(locked ? 'unlock' : 'lock')}
              >
                {locked ? 'Unlock' : 'Lock'}
              </Button>
            )
          }
        >
          <LabeledList>
            <LabeledList.Item
              label="Selected"
              color={selected_count > 0 ? 'good' : 'label'}
            >
              {selected_count} access{selected_count === 1 ? '' : 'es'}
            </LabeledList.Item>
            <LabeledList.Item
              label="Board"
              color={secure ? 'average' : 'label'}
            >
              {secure ? 'Secure' : 'Standard'}
            </LabeledList.Item>
            {last_configurator && (
              <LabeledList.Item label="Last Config">
                {last_configurator}
              </LabeledList.Item>
            )}
          </LabeledList>
          <Stack pt={1} g={0.5} wrap>
            <Stack.Item>
              <Button
                icon="random"
                selected={oneAccess}
                disabled={controlsDisabled}
                onClick={() => act('one_access')}
              >
                {oneAccess ? 'Current Mode: OR' : 'Current Mode: AND'}
              </Button>
            </Stack.Item>
            <Stack.Item>
              <Button
                icon="magic"
                selected={autoset}
                disabled={controlsDisabled}
                onClick={() => act('autoset')}
              >
                {autoset ? 'Autoset: On' : 'Autoset: Off'}
              </Button>
            </Stack.Item>
            <Stack.Item>
              <Button.Confirm
                icon="trash"
                color="bad"
                disabled={controlsDisabled || selected_count === 0}
                confirmContent="Clear All?"
                onClick={() => act('clear')}
              >
                Clear
              </Button.Confirm>
            </Stack.Item>
          </Stack>
        </Section>

        {controlsDisabled ? (
          <NoticeBox warning>
            Access circuit is locked. Scan an authorized ID card and press
            Unlock to modify settings.
          </NoticeBox>
        ) : (
          <Section title="Accesses">
            {regions.length === 0 ? (
              <Box color="label">No access entries available.</Box>
            ) : (
              regions.map(
                (region) =>
                  region.accesses.length > 0 && (
                    <Section key={region.name} title={region.name}>
                      <Stack wrap g={0.35}>
                        {region.accesses.map((entry) => (
                          <Stack.Item key={entry.id}>
                            <Button.Checkbox
                              checked={entry.req}
                              onClick={() =>
                                act('access', { access: entry.id })
                              }
                            >
                              {entry.name}
                            </Button.Checkbox>
                          </Stack.Item>
                        ))}
                      </Stack>
                    </Section>
                  ),
              )
            )}
          </Section>
        )}
      </Window.Content>
    </Window>
  );
};
