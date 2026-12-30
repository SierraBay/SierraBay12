import {
  Box,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { getDockingMeta } from './common/AirlockInstruments';

type ChildAirlock = {
  name: string;
  override_enabled: boolean;
};

type MultiDockingConsoleData = {
  offline?: boolean;
  docking_status?: string | null;
  airlocks?: ChildAirlock[];
};

export const MultiDockingConsole = () => {
  const { data } = useBackend<MultiDockingConsoleData>();
  const { offline = false, docking_status, airlocks = [] } = data;
  const anyOverride = airlocks.some((entry) => entry.override_enabled);
  const dockMeta = getDockingMeta(docking_status);

  return (
    <Window width={340} height={290}>
      <Window.Content>
        {offline ? (
          <NoticeBox danger>Master docking monitor offline.</NoticeBox>
        ) : (
          <Stack vertical fill g={1}>
            <Stack.Item>
              <Section title="Docking Status">
                <LabeledList>
                  <LabeledList.Item label="Master Link" color={dockMeta.color}>
                    {dockMeta.label}
                  </LabeledList.Item>
                  <LabeledList.Item
                    label="Override"
                    color={anyOverride ? 'average' : 'good'}
                  >
                    {anyOverride ? 'Active [Manual]' : 'None [Auto]'}
                  </LabeledList.Item>
                </LabeledList>
              </Section>
            </Stack.Item>
            <Stack.Item grow minHeight={0}>
              <Section title="Linked Airlocks" fill scrollable>
                {airlocks.length === 0 ? (
                  <Box color="label">
                    No linked airlock controllers registered.
                  </Box>
                ) : (
                  <LabeledList>
                    {airlocks.map((entry, idx) => (
                      <LabeledList.Item
                        key={`${entry.name}-${idx}`}
                        label={entry.name}
                        color={entry.override_enabled ? 'average' : 'good'}
                      >
                        {entry.override_enabled ? 'OVERRIDE' : 'AUTO'}
                      </LabeledList.Item>
                    ))}
                  </LabeledList>
                )}
              </Section>
            </Stack.Item>
          </Stack>
        )}
      </Window.Content>
    </Window>
  );
};
