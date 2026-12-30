import { Box, Button, Section, Stack, Tabs } from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { MedicalReadout } from './common/MedicalReadout';

type Data = {
  scans?: { id: string; name: string; time: string }[];
  selected?: number;
  header?: string;
  details?: string;
  active_tab: string;
  scanEnabled: boolean;
  has_disk: boolean;
  isCompatible: boolean;
};
export function BodyScanner() {
  const { data: d, act } = useBackend<Data>();
  return (
    <Window theme="medical" width={620} height={600}>
      <Window.Content>
        <Stack fill vertical>
          <Stack.Item>
            {d.scans ? (
              <Section title="Received scans" scrollable height="11em">
                {!d.scans.length && <Box color="label">No scans received</Box>}
                {d.scans.map(({ id, name, time }, i) => {
                  const params = { index: i + 1, id };
                  return (
                    <Stack key={id} align="center" mb={0.5}>
                      <Stack.Item grow>
                        <Box style={{ overflowWrap: 'anywhere' }}>{name}</Box>
                      </Stack.Item>
                      <Stack.Item color="label">{time}</Stack.Item>
                      <Stack.Item>
                        <Button
                          selected={d.selected === i + 1}
                          onClick={() => act('view', params)}
                        >
                          View
                        </Button>
                        <Button.Confirm
                          icon="trash"
                          color="bad"
                          onClick={() => act('delete', params)}
                        >
                          Delete
                        </Button.Confirm>
                      </Stack.Item>
                    </Stack>
                  );
                })}
              </Section>
            ) : (
              <Section>
                <Stack align="center" justify="space-between">
                  <Stack.Item>
                    <Button
                      icon="x-ray"
                      disabled={!d.scanEnabled || !d.isCompatible}
                      onClick={() => act('scan')}
                    >
                      {!d.scanEnabled
                        ? 'Scanner empty'
                        : d.isCompatible
                          ? 'Scan occupant'
                          : 'Incompatible lifeform'}
                    </Button>
                    <Button
                      icon="print"
                      disabled={!d.header}
                      onClick={() => act('print')}
                    >
                      Print
                    </Button>
                    <Button
                      icon="desktop"
                      disabled={!d.header}
                      onClick={() => act('push')}
                    >
                      Send to displays
                    </Button>
                    <Button.Confirm
                      icon="trash"
                      disabled={!d.header}
                      color="bad"
                      onClick={() => act('erase')}
                    >
                      Erase
                    </Button.Confirm>
                  </Stack.Item>
                  <Stack.Item>
                    <Button
                      icon="eject"
                      disabled={!d.has_disk}
                      onClick={() => act('eject')}
                    >
                      {d.has_disk ? 'Eject disk' : 'No disk'}
                    </Button>
                  </Stack.Item>
                </Stack>
              </Section>
            )}
          </Stack.Item>
          {d.header && (
            <Stack.Item>
              <Section>
                <MedicalReadout html={d.header} />
              </Section>
              <Tabs>
                {['Vitals', 'Organs', 'Reagents', 'Trauma'].map((label) => {
                  const tab = label.toLowerCase();
                  return (
                    <Tabs.Tab
                      key={tab}
                      selected={d.active_tab === tab}
                      onClick={() => act('set_tab', { tab })}
                    >
                      {label}
                    </Tabs.Tab>
                  );
                })}
              </Tabs>
            </Stack.Item>
          )}
          <Stack.Item grow minHeight={0}>
            <Section key={d.active_tab} fill scrollable>
              {d.details ? (
                <div className={'BodyScanner--' + d.active_tab}>
                  <MedicalReadout html={d.details} />
                </div>
              ) : (
                <Box color="label">No scan loaded</Box>
              )}
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
}
