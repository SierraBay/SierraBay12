import {
  Box,
  Button,
  Icon,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type DiskFile = {
  filename: string;
  filetype: string;
  size: number;
};

type ClonerDisk = {
  disk_name?: string;
  used_capacity: number;
  max_capacity: number;
  files?: DiskFile[];
};

type DiskClonerData = {
  copying: BooleanLike;
  copyingtotal?: number;
  copyingnow?: number;
  disk1?: ClonerDisk;
  disk2?: ClonerDisk;
};

const DiskSlot = ({
  title,
  slot,
  disk,
  copying,
  warnNonEmpty,
}: {
  title: string;
  slot: 'f' | 's';
  disk?: ClonerDisk;
  copying: BooleanLike;
  warnNonEmpty?: boolean;
}) => {
  const { act } = useBackend<DiskClonerData>();
  const files = disk?.files || [];

  return (
    <Section
      title={title}
      fill
      buttons={
        <Button
          icon="eject"
          disabled={Boolean(copying)}
          onClick={() => act('eject', { slot })}
        >
          {disk ? 'Eject' : 'Insert'}
        </Button>
      }
    >
      {!disk ? (
        <NoticeBox info>No disk inserted.</NoticeBox>
      ) : (
        <Stack vertical fill g={0.75}>
          <Stack.Item>
            <Box bold mb={0.5}>
              {disk.disk_name || 'data disk'}
            </Box>
            <ProgressBar
              value={disk.used_capacity}
              minValue={0}
              maxValue={Math.max(1, disk.max_capacity)}
              color={warnNonEmpty && disk.used_capacity > 0 ? 'average' : 'good'}
            >
              {disk.used_capacity} / {disk.max_capacity} GQ
            </ProgressBar>
          </Stack.Item>
          <Stack.Item grow basis={0} minHeight={0}>
            <Section fill scrollable>
              {files.length === 0 ? (
                <Box color="label" italic textAlign="center" p={1}>
                  Empty
                </Box>
              ) : (
                <Stack vertical g={0.3}>
                  {files.map((file, idx) => (
                    <Stack.Item key={`${file.filename}-${idx}`}>
                      <Stack justify="space-between" g={1}>
                        <Stack.Item grow minWidth={0}>
                          <Box
                            color={file.filetype === 'SCD' ? 'average' : 'white'}
                            style={{
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {file.filename}.{file.filetype}
                          </Box>
                        </Stack.Item>
                        <Stack.Item>
                          <Box color="label" fontSize="11px">
                            {file.size} GQ
                          </Box>
                        </Stack.Item>
                      </Stack>
                    </Stack.Item>
                  ))}
                </Stack>
              )}
            </Section>
          </Stack.Item>
        </Stack>
      )}
    </Section>
  );
};

export const DiskCloner = () => {
  const { act, data } = useBackend<DiskClonerData>();
  const { copying, copyingtotal = 0, copyingnow = 0, disk1, disk2 } = data;
  const canStart = Boolean(disk1 && disk2 && disk2.used_capacity === 0);

  return (
    <Window width={580} height={480}>
      <Window.Content>
        <Stack vertical fill g={1}>
          <Stack.Item>
            <Section
              title="Disk Cloner"
              buttons={
                copying ? (
                  <Button
                    icon="times"
                    color="bad"
                    onClick={() => act('start')}
                  >
                    Stop
                  </Button>
                ) : (
                  <Button
                    icon="play"
                    color="good"
                    disabled={!canStart}
                    onClick={() => act('start')}
                  >
                    Copy
                  </Button>
                )
              }
            >
              {copying ? (
                <ProgressBar
                  value={copyingnow}
                  minValue={0}
                  maxValue={Math.max(1, copyingtotal)}
                  color="good"
                >
                  Copying: {copyingnow} / {copyingtotal}
                </ProgressBar>
              ) : (
                <Box color="label">
                  {canStart
                    ? 'Ready to clone Source Disk to Target Disk.'
                    : 'Insert a source disk and an empty target disk.'}
                </Box>
              )}
            </Section>
          </Stack.Item>

          <Stack.Item grow basis={0} minHeight={0}>
            <Stack fill g={1} align="stretch">
              <Stack.Item grow basis={0} minHeight={0}>
                <DiskSlot
                  title="Source Disk (Slot 1)"
                  slot="f"
                  disk={disk1}
                  copying={copying}
                />
              </Stack.Item>
              <Stack.Item align="center">
                <Icon name="arrow-right" size={1.5} color="label" />
              </Stack.Item>
              <Stack.Item grow basis={0} minHeight={0}>
                <DiskSlot
                  title="Target Disk (Slot 2)"
                  slot="s"
                  disk={disk2}
                  copying={copying}
                  warnNonEmpty
                />
              </Stack.Item>
            </Stack>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
