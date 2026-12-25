import {
  Box,
  Button,
  LabeledList,
  ProgressBar,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import { formatPower } from 'tgui-core/format';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type CellSlot = {
  slot: number;
  used: BooleanLike;
  percentage: number;
};

type CellRackPsuData = {
  mode: number;
  transfer_max: number;
  output_load: number;
  input_load: number;
  equalise: BooleanLike;
  cells_max: number;
  cells_cur: number;
  cells_list: CellSlot[];
};

const MODE_LABELS: Record<number, { label: string; color: string }> = {
  0: { label: 'OFFLINE', color: 'bad' },
  1: { label: 'OUTPUT ONLY', color: 'average' },
  2: { label: 'INPUT ONLY', color: 'average' },
  3: { label: 'INPUT & OUTPUT', color: 'good' },
};

export const CellRackPsu = () => {
  const { act, data } = useBackend<CellRackPsuData>();
  const {
    mode = 0,
    transfer_max = 0,
    output_load = 0,
    input_load = 0,
    equalise,
    cells_max = 0,
    cells_cur = 0,
    cells_list = [],
  } = data;

  const modeInfo = MODE_LABELS[mode] || MODE_LABELS[0];

  return (
    <Window width={480} height={440}>
      <Window.Content>
        <Stack vertical fill g={1}>
          <Stack.Item>
            <Section
              title="Power Unit"
              buttons={
                <Button
                  icon="balance-scale"
                  selected={Boolean(equalise)}
                  color={equalise ? 'average' : undefined}
                  onClick={() => act('equalise')}
                >
                  {equalise ? 'Equalising' : 'Equalise'}
                </Button>
              }
            >
              <LabeledList>
                <LabeledList.Item label="Mode">
                  <Box color={modeInfo.color} bold>
                    {modeInfo.label}
                  </Box>
                </LabeledList.Item>
                <LabeledList.Item label="Control">
                  <Stack g={0.5}>
                    <Stack.Item>
                      <Button
                        selected={mode === 0}
                        color={mode === 0 ? 'bad' : undefined}
                        onClick={() => act('disable')}
                      >
                        OFF
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        selected={mode === 1}
                        onClick={() => act('enable', { mode: 1 })}
                      >
                        OUT
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        selected={mode === 2}
                        onClick={() => act('enable', { mode: 2 })}
                      >
                        IN
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        selected={mode === 3}
                        color={mode === 3 ? 'good' : undefined}
                        onClick={() => act('enable', { mode: 3 })}
                      >
                        IN / OUT
                      </Button>
                    </Stack.Item>
                  </Stack>
                </LabeledList.Item>
                <LabeledList.Item label="Input Load">
                  {formatPower(input_load)} / {formatPower(transfer_max)}
                </LabeledList.Item>
                <LabeledList.Item label="Output Load">
                  {formatPower(output_load)} / {formatPower(transfer_max)}
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item grow basis={0} minHeight={0}>
            <Section
              fill
              scrollable
              title={`Battery Slots (${cells_cur} / ${cells_max})`}
            >
              <Table>
                {cells_list.map((cell) => (
                  <Table.Row key={cell.slot} className="candystripe">
                    <Table.Cell collapsing>Cell {cell.slot}</Table.Cell>
                    <Table.Cell>
                      {cell.used ? (
                        <ProgressBar
                          value={cell.percentage}
                          minValue={0}
                          maxValue={100}
                          ranges={{
                            good: [50, Infinity],
                            average: [20, 50],
                            bad: [-Infinity, 20],
                          }}
                        >
                          {cell.percentage}%
                        </ProgressBar>
                      ) : (
                        <Box color="label" italic>
                          Empty
                        </Box>
                      )}
                    </Table.Cell>
                    <Table.Cell collapsing textAlign="right">
                      <Button
                        icon="eject"
                        disabled={!cell.used}
                        onClick={() => act('ejectcell', { slot: cell.slot })}
                      >
                        Eject
                      </Button>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table>
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
