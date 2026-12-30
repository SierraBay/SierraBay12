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

type GeneMask = {
  tag: string;
  mask: string;
};

type BotanyIsolatorData = {
  active: BooleanLike;
  loaded_gene?: PlantGene | null;
  disk?: BotanyDisk | null;
  seed?: { name: string; degradation: number } | null;
  geneMasks?: GeneMask[];
  hasGenetics: BooleanLike;
  sourceName?: string;
};

export const BotanyIsolator = () => {
  const { act, data } = useBackend<BotanyIsolatorData>();
  const {
    active,
    loaded_gene,
    disk,
    seed,
    geneMasks = [],
    hasGenetics,
    sourceName,
  } = data;

  return (
    <Window width={720} height={560}>
      <Window.Content>
        {active ? (
          <NoticeBox>Processing genetic sample... please wait.</NoticeBox>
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
                          {Boolean(disk) && (
                            <Stack.Item>
                              <Button
                                icon="save"
                                color="good"
                                disabled={
                                  disk!.max_capacity - disk!.used_capacity <
                                  loaded_gene!.size
                                }
                                onClick={() => act('save_gene')}
                              >
                                Save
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

                {hasGenetics ? (
                  <Stack.Item grow basis={0} minHeight={0}>
                    <Section
                      title="Buffered Genome"
                      fill
                      scrollable
                      buttons={
                        <Button
                          icon="trash"
                          color="bad"
                          onClick={() => act('clear_buffer')}
                        >
                          Clear Genome
                        </Button>
                      }
                    >
                      <LabeledList>
                        <LabeledList.Item label="Source">
                          {sourceName}
                        </LabeledList.Item>
                        <LabeledList.Item label="Gene Decay">
                          <Box
                            color={
                              (seed?.degradation || 0) >= 75
                                ? 'bad'
                                : (seed?.degradation || 0) >= 40
                                  ? 'average'
                                  : 'good'
                            }
                          >
                            {seed?.degradation || 0}%
                          </Box>
                        </LabeledList.Item>
                      </LabeledList>
                      <Box color="label" mt={1} mb={0.5} bold>
                        Genes
                      </Box>
                      {geneMasks.length === 0 ? (
                        <NoticeBox danger>
                          Data error. Genetic record corrupt.
                        </NoticeBox>
                      ) : (
                        <Stack wrap g={0.5}>
                          {geneMasks.map((gm) => (
                            <Stack.Item key={gm.tag} basis="48%" grow>
                              <Button
                                fluid
                                icon="dna"
                                onClick={() =>
                                  act('get_gene', { tag: gm.tag })
                                }
                              >
                                {gm.mask}
                              </Button>
                            </Stack.Item>
                          ))}
                        </Stack>
                      )}
                    </Section>
                  </Stack.Item>
                ) : (
                  <Stack.Item grow basis={0} minHeight={0}>
                    <Section title="Loaded Material" fill>
                      {seed ? (
                        <Stack vertical g={1}>
                          <Stack.Item>
                            <LabeledList>
                              <LabeledList.Item label="Packet">
                                {seed.name}
                              </LabeledList.Item>
                            </LabeledList>
                          </Stack.Item>
                          <Stack.Item>
                            <Stack g={0.5}>
                              <Stack.Item>
                                <Button
                                  icon="cogs"
                                  color="good"
                                  onClick={() => act('scan_genome')}
                                >
                                  Process Genome
                                </Button>
                              </Stack.Item>
                              <Stack.Item>
                                <Button
                                  icon="eject"
                                  onClick={() => act('eject_seed')}
                                >
                                  Eject Packet
                                </Button>
                              </Stack.Item>
                            </Stack>
                          </Stack.Item>
                        </Stack>
                      ) : (
                        <Box color="label" italic>
                          No seeds loaded.
                        </Box>
                      )}
                    </Section>
                  </Stack.Item>
                )}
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
                                  g={1}
                                >
                                  <Stack.Item grow minWidth={0}>
                                    <Box bold>{gene.mask}</Box>
                                    <Box color="label" fontSize="11px">
                                      Source: {gene.source}
                                    </Box>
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
                                    >
                                      Delete
                                    </Button>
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
