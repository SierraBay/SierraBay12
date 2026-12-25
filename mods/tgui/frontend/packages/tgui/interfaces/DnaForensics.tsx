import {
  Box,
  Button,
  Divider,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type DnaForensicsData = {
  powered?: BooleanLike;
  scan_progress?: number;
  scanning?: BooleanLike;
  bloodsamp?: string;
  bloodsamp_desc?: string;
  lidstate?: BooleanLike;
};

export const DnaForensics = () => {
  const { act, data } = useBackend<DnaForensicsData>();
  const {
    powered = true,
    scan_progress = 0,
    scanning,
    bloodsamp = '',
    bloodsamp_desc = '',
    lidstate,
  } = data;

  const hasSample = Boolean(bloodsamp);
  const canStart = hasSample && Boolean(lidstate) && !scanning;
  const complete = scan_progress >= 100 && !scanning;

  return (
    <Window width={420} height={310} title="QuikScan DNA Analyzer">
      <Window.Content>
        {!powered ? (
          <NoticeBox danger>Scanner unpowered.</NoticeBox>
        ) : (
          <Stack vertical g={1}>
            <Stack.Item>
              <Section
                title="Scanner Controls"
                buttons={
                  <Box
                    bold
                    color={scanning ? 'average' : complete ? 'good' : 'label'}
                  >
                    {scanning ? 'Scanning' : complete ? 'Complete' : 'Standby'}
                  </Box>
                }
              >
                <Stack g={0.5}>
                  <Stack.Item grow>
                    <Button
                      fluid
                      textAlign="center"
                      icon={scanning ? 'stop' : 'microscope'}
                      color={scanning ? 'average' : 'good'}
                      disabled={!scanning && !canStart}
                      onClick={() => act('scanItem')}
                    >
                      {scanning ? 'Halt Scan' : 'Begin Scan'}
                    </Button>
                  </Stack.Item>
                  <Stack.Item grow>
                    <Button
                      fluid
                      textAlign="center"
                      icon={lidstate ? 'lock-open' : 'lock'}
                      disabled={Boolean(scanning)}
                      onClick={() => act('toggleLid')}
                    >
                      {lidstate ? 'Open Lid' : 'Close Lid'}
                    </Button>
                  </Stack.Item>
                  <Stack.Item>
                    <Button
                      icon="eject"
                      disabled={!hasSample || Boolean(scanning)}
                      onClick={() => act('ejectItem')}
                    >
                      Eject
                    </Button>
                  </Stack.Item>
                </Stack>
                <Divider />
                <LabeledList>
                  <LabeledList.Item label="Progress">
                    <ProgressBar
                      value={scan_progress}
                      minValue={0}
                      maxValue={100}
                      color={
                        complete ? 'good' : scanning ? 'average' : undefined
                      }
                    >
                      {scan_progress}%
                    </ProgressBar>
                  </LabeledList.Item>
                  <LabeledList.Item
                    label="Sample Lid"
                    color={lidstate ? 'good' : 'average'}
                  >
                    {lidstate ? 'Closed' : 'Open'}
                  </LabeledList.Item>
                </LabeledList>
                {complete && (
                  <NoticeBox success mt={0.75} mb={0}>
                    Scan completed successfully. Report printed.
                  </NoticeBox>
                )}
              </Section>
            </Stack.Item>

            <Stack.Item>
              <Section title="Loaded Sample">
                <LabeledList>
                  <LabeledList.Item label="Item">
                    {hasSample ? (
                      <Box color="good" bold>
                        {bloodsamp}
                      </Box>
                    ) : (
                      <Box color="bad">No item inserted</Box>
                    )}
                  </LabeledList.Item>
                  <LabeledList.Item label="Heuristic Analysis">
                    {bloodsamp_desc ? (
                      <Box color="average">{bloodsamp_desc}</Box>
                    ) : (
                      <Box color="label" italic>
                        Awaiting sample
                      </Box>
                    )}
                  </LabeledList.Item>
                </LabeledList>
              </Section>
            </Stack.Item>
          </Stack>
        )}
      </Window.Content>
    </Window>
  );
};
