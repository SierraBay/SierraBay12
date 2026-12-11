import {
  Box,
  Button,
  ProgressBar,
  Section,
  Stack,
  Tabs,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type MaterialEntry = {
  id: string;
  name: string;
  amount: number;
  ejectable?: boolean;
};

type DesignMaterial = {
  id: string;
  name: string;
  req: number;
};

type DesignEntry = {
  name: string;
  filename: string;
  can_build?: boolean;
  time?: number;
  materials?: DesignMaterial[];
};

type QueueEntry = DesignEntry & {
  ind: number;
  error: number;
};

type RoboticsFabricatorData = {
  error?: string | null;
  paused: boolean;
  unfolded: string | null;
  speed: number;
  disk?: {
    name: string;
    read_only: boolean;
  };
  categories?: string[];
  show_category?: string;
  materials?: MaterialEntry[];
  designs: DesignEntry[];
  current?: DesignEntry;
  progress?: number;
  queue: QueueEntry[];
  queue_max: number;
};

export const RoboticsFabricator = () => {
  const { act, data } = useBackend<RoboticsFabricatorData>();
  const {
    error,
    paused,
    unfolded,
    disk,
    categories = [],
    show_category,
    materials = [],
    designs = [],
    current,
    progress = 0,
    queue = [],
    queue_max,
  } = data;

  return (
    <Window width={720} height={680}>
      <Window.Content scrollable>
        <Stack vertical fill>
          <Stack.Item>
            <Section
              title="Controls"
              buttons={
                <>
                  <Button icon="download" onClick={() => act('insert')}>
                    Insert Material
                  </Button>
                  <Button
                    icon={disk ? 'eject' : 'compact-disc'}
                    onClick={() => act('disk')}
                  >
                    {disk ? `Eject ${disk.name}` : 'Insert Disk'}
                  </Button>
                </>
              }
            >
              {error && (
                <Box color="bad" mb={1}>
                  {error}
                </Box>
              )}
              {current ? (
                <Stack align="center">
                  <Stack.Item grow>
                    <ProgressBar value={progress} maxValue={current.time || 1}>
                      {paused ? 'PAUSED: ' : 'Building: '}
                      {current.name}
                    </ProgressBar>
                  </Stack.Item>
                  <Stack.Item>
                    <Button
                      icon={paused ? 'play' : 'pause'}
                      onClick={() => act('pause')}
                    >
                      {paused ? 'Resume' : 'Pause'}
                    </Button>
                    <Button
                      icon="times"
                      color="bad"
                      onClick={() => act('abort_print')}
                    >
                      Abort
                    </Button>
                  </Stack.Item>
                </Stack>
              ) : (
                <Box color="label">Idle</Box>
              )}
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title="Materials">
              {materials.length === 0 ? (
                <Box color="label">No materials loaded.</Box>
              ) : (
                <Stack wrap>
                  {materials.map((mat) => (
                    <Stack.Item key={mat.id} mr={1} mb={1}>
                      <Button
                        disabled={!!current && !paused}
                        onClick={() => act('eject_material', { value: mat.id })}
                      >
                        {mat.name}: {mat.amount}
                      </Button>
                    </Stack.Item>
                  ))}
                </Stack>
              )}
            </Section>
          </Stack.Item>

          <Stack.Item grow>
            <Stack fill>
              <Stack.Item grow={2}>
                <Section title="Designs" fill scrollable>
                  {categories.length > 0 && (
                    <Tabs>
                      {categories.map((cat, idx) => (
                        <Tabs.Tab
                          key={cat}
                          selected={cat === show_category}
                          onClick={() => act('category', { value: idx + 1 })}
                        >
                          {cat}
                        </Tabs.Tab>
                      ))}
                    </Tabs>
                  )}
                  <Stack vertical>
                    {designs.length === 0 ? (
                      <Box color="label">No designs available.</Box>
                    ) : (
                      designs.map((design) => (
                        <Stack.Item key={design.filename}>
                          <Stack align="center">
                            <Stack.Item grow>
                              <Button
                                fluid
                                icon={
                                  unfolded === design.filename
                                    ? 'chevron-down'
                                    : 'chevron-right'
                                }
                                onClick={() =>
                                  act('unfold', { value: design.filename })
                                }
                              >
                                {design.name}
                              </Button>
                            </Stack.Item>
                            <Stack.Item>
                              <Button
                                icon="print"
                                disabled={!design.can_build}
                                onClick={() =>
                                  act('add_to_queue', {
                                    value: design.filename,
                                  })
                                }
                              >
                                Build
                              </Button>
                              <Button
                                icon="layer-group"
                                disabled={!design.can_build}
                                onClick={() =>
                                  act('add_to_queue', {
                                    value: design.filename,
                                    several: 1,
                                  })
                                }
                              >
                                xN
                              </Button>
                            </Stack.Item>
                          </Stack>
                          {unfolded === design.filename && design.materials && (
                            <Box pl={2} py={0.5} color="label">
                              {design.materials
                                .map((m) => `${m.name}: ${m.req}`)
                                .join(', ')}
                            </Box>
                          )}
                        </Stack.Item>
                      ))
                    )}
                  </Stack>
                </Section>
              </Stack.Item>

              <Stack.Item grow={1}>
                <Section
                  title={`Queue (${queue.length}/${queue_max})`}
                  fill
                  scrollable
                >
                  {queue.length === 0 ? (
                    <Box color="label">Queue is empty.</Box>
                  ) : (
                    <Stack vertical>
                      {queue.map((item) => (
                        <Stack.Item key={`${item.ind}-${item.filename}`}>
                          <Stack align="center">
                            <Stack.Item
                              grow
                              color={item.error ? 'bad' : undefined}
                            >
                              {item.ind}. {item.name}
                            </Stack.Item>
                            <Stack.Item>
                              <Button
                                icon="arrow-up"
                                disabled={item.ind <= 1}
                                onClick={() =>
                                  act('move_up_queue', { value: item.ind })
                                }
                              />
                              <Button
                                icon="arrow-down"
                                disabled={item.ind >= queue.length}
                                onClick={() =>
                                  act('move_down_queue', { value: item.ind })
                                }
                              />
                              <Button
                                icon="times"
                                color="bad"
                                onClick={() =>
                                  act('remove_from_queue', {
                                    value: item.ind,
                                  })
                                }
                              />
                            </Stack.Item>
                          </Stack>
                        </Stack.Item>
                      ))}
                    </Stack>
                  )}
                </Section>
              </Stack.Item>
            </Stack>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
