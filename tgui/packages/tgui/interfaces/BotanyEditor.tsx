import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type PlantGene = {
  source: string;
  mask: string;
  filename: string;
  size: number;
};

type BotanyDisk = {
  max_capacity: number;
  used_capacity: number;
  stored_genes?: PlantGene[];
};

type BotanyEditorData = {
  active: BooleanLike;
  loaded_gene?: PlantGene | null;
  disk?: BotanyDisk | null;
  seed?: { name: string; degradation: number } | null;
};

export const BotanyEditor = () => {
  const { act, data } = useBackend<BotanyEditorData>();
  const { active, loaded_gene, disk, seed } = data;

  return (
    <Window width={660} height={500}>
      <Window.Content>
        {active ? (
          <NoticeBox>Applying genetic modification... please wait.</NoticeBox>
        ) : (
          <Stack fill g={1}>
            <Stack.Item grow basis={0} minHeight={0}>
              <Stack vertical fill g={1}>
                {Boolean(loaded_gene) && (
                  <Stack.Item>
                    <Section
                      title="Buffered Gene"
                      buttons={
                        <Stack g={0.4}>
                          <Stack.Item>
                            <Button
                              icon="times"
                              onClick={() => act('clear_gene')}
                            >
                              Clear
                            </Button>
                          </Stack.Item>
                          {Boolean(seed) && (
                            <Stack.Item>
                              <Button
                                icon="syringe"
                                color="good"
                                disabled={seed!.degradation >= 100}
                                onClick={() => act('apply_gene')}
                              >
                                Apply to Target
                              </Button>
                            </Stack.Item>
                          )}
                        </Stack>
                      }
                    >
                      <LabeledList>
                        <LabeledList.Item label="Source">
                          {loaded_gene!.source}
                        </LabeledList.Item>
                        <LabeledList.Item label="Locus">
                          {loaded_gene!.mask}
                        </LabeledList.Item>
                      </LabeledList>
                    </Section>
                  </Stack.Item>
                )}

                <Stack.Item grow basis={0} minHeight={0}>
                  <Section
                    title="Modification Target"
                    fill
                    buttons={
                      Boolean(seed) && (
                        <Button
                          icon="eject"
                          onClick={() => act('eject_seed')}
                        >
                          Eject Target
                        </Button>
                      )
                    }
                  >
                    {seed ? (
                      <LabeledList>
                        <LabeledList.Item label="Target">
                          {seed.name}
                        </LabeledList.Item>
                        <LabeledList.Item label="Degradation">
                          <Box
                            color={
                              seed.degradation >= 75
                                ? 'bad'
                                : seed.degradation >= 40
                                  ? 'average'
                                  : 'good'
                            }
                          >
                            {seed.degradation}%
                          </Box>
                        </LabeledList.Item>
                      </LabeledList>
                    ) : (
                      <Box color="label" italic>
                        No target seed packet loaded.
                      </Box>
                    )}
                  </Section>
                </Stack.Item>
              </Stack>
            </Stack.Item>

            <Stack.Item grow basis={0} minHeight={0}>
              <Section
                title="Loaded Disk"
                fill
                scrollable
                buttons={
                  Boolean(disk) && (
                    <Button icon="eject" onClick={() => act('eject_disk')}>
                      Eject Disk
                    </Button>
                  )
                }
              >
                {!disk ? (
                  <Box color="label" italic>
                    No disk loaded.
                  </Box>
                ) : (
                  <Stack vertical g={1}>
                    <Stack.Item>
                      <ProgressBar
                        value={disk.used_capacity}
                        minValue={0}
                        maxValue={Math.max(1, disk.max_capacity)}
                        color="good"
                      >
                        {disk.used_capacity} / {disk.max_capacity} GQ
                      </ProgressBar>
                    </Stack.Item>
                    <Stack.Item>
                      {(disk.stored_genes || []).length === 0 ? (
                        <Box color="label" italic>
                          No stored genes.
                        </Box>
                      ) : (
                        <Stack vertical g={0.5}>
                          {disk.stored_genes!.map((gene) => (
                            <Stack.Item key={gene.filename}>
                              <Box
                                p={0.75}
                                backgroundColor="rgba(255, 255, 255, 0.04)"
                              >
                                <Stack
                                  align="center"
                                  justify="space-between"
                                  g={0.5}
                                >
                                  <Stack.Item grow minWidth={0}>
                                    <Box bold>{gene.mask}</Box>
                                    <Box color="label" fontSize="11px">
                                      Source: {gene.source}
                                    </Box>
                                  </Stack.Item>
                                  <Stack.Item>
                                    <Stack g={0.3}>
                                      <Stack.Item>
                                        <Button
                                          icon="upload"
                                          onClick={() =>
                                            act('load_gene', {
                                              filename: gene.filename,
                                            })
                                          }
                                        >
                                          Load
                                        </Button>
                                      </Stack.Item>
                                      <Stack.Item>
                                        <Button
                                          icon="trash"
                                          color="bad"
                                          onClick={() =>
                                            act('delete_gene', {
                                              filename: gene.filename,
                                            })
                                          }
                                        />
                                      </Stack.Item>
                                    </Stack>
                                  </Stack.Item>
                                </Stack>
                              </Box>
                            </Stack.Item>
                          ))}
                        </Stack>
                      )}
                    </Stack.Item>
                  </Stack>
                )}
              </Section>
            </Stack.Item>
          </Stack>
        )}
      </Window.Content>
    </Window>
  );
};
