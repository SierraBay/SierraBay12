import {
  Box,
  Button,
  Icon,
  Knob,
  LabeledControls,
  LabeledList,
  RoundGauge,
  Section,
  Stack,
  Tooltip,
} from 'tgui-core/components';
import { formatSiUnit } from 'tgui-core/format';
import { toFixed } from 'tgui-core/math';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

const formatPressure = (value: number) => {
  if (value < 10000) {
    return `${toFixed(value)} kPa`;
  }
  return formatSiUnit(value * 1000, 1, 'Pa');
};

type HoldingTank = {
  name: string;
  tankPressure: number;
};

type CanisterData = {
  name?: string;
  canLabel?: BooleanLike;
  portConnected: BooleanLike;
  tankPressure: number;
  pressureLimit: number;
  releasePressure: number;
  defaultReleasePressure: number;
  minReleasePressure: number;
  maxReleasePressure: number;
  valveOpen: BooleanLike;
  holdingTank?: HoldingTank | null;
  holdingTankLeakPressure?: number;
  holdingTankFragPressure?: number;
};

export const Canister = () => {
  const { act, data } = useBackend<CanisterData>();
  const {
    canLabel,
    holdingTank,
    pressureLimit = 15199,
    valveOpen,
    tankPressure = 0,
    releasePressure = 0,
    defaultReleasePressure = 101,
    minReleasePressure = 10,
    maxReleasePressure = 1013,
    portConnected,
    holdingTankLeakPressure = 3040,
    holdingTankFragPressure = 5066,
  } = data;

  return (
    <Window width={360} height={305}>
      <Window.Content>
        <Stack vertical fill g={1}>
          <Stack.Item>
            <Section
              title="Canister"
              buttons={
                Boolean(canLabel) && (
                  <Button icon="pencil-alt" onClick={() => act('relabel')}>
                    Relabel
                  </Button>
                )
              }
            >
              <LabeledControls>
                <LabeledControls.Item minWidth="66px" label="Pressure">
                  <RoundGauge
                    size={1.75}
                    value={tankPressure}
                    minValue={0}
                    maxValue={pressureLimit}
                    alertAfter={pressureLimit * 0.7}
                    ranges={{
                      good: [0, pressureLimit * 0.7],
                      average: [pressureLimit * 0.7, pressureLimit * 0.85],
                      bad: [pressureLimit * 0.85, pressureLimit],
                    }}
                    format={formatPressure}
                  />
                </LabeledControls.Item>
                <LabeledControls.Item label="Regulator">
                  <Box position="relative" left="-8px">
                    <Knob
                      size={1.25}
                      color={valveOpen ? 'yellow' : undefined}
                      value={releasePressure}
                      unit="kPa"
                      minValue={minReleasePressure}
                      maxValue={maxReleasePressure}
                      step={5}
                      stepPixelSize={1}
                      onChange={(_, value) =>
                        act('pressure', { pressure: value })
                      }
                    />
                    <Button
                      fluid
                      position="absolute"
                      top="-2px"
                      right="-20px"
                      color="transparent"
                      icon="fast-forward"
                      tooltip="Set to max pressure"
                      onClick={() =>
                        act('pressure', { pressure: maxReleasePressure })
                      }
                    />
                    <Button
                      fluid
                      position="absolute"
                      top="16px"
                      right="-20px"
                      color="transparent"
                      icon="undo"
                      tooltip="Reset to 1 atm"
                      onClick={() =>
                        act('pressure', { pressure: defaultReleasePressure })
                      }
                    />
                    <Box
                      bold
                      fontSize={0.9}
                      mt={0.25}
                      textAlign="center"
                      color={valveOpen ? 'yellow' : undefined}
                    >
                      {formatPressure(releasePressure)}
                    </Box>
                  </Box>
                </LabeledControls.Item>
                <LabeledControls.Item label="Valve">
                  <Button
                    my={0.5}
                    width="50px"
                    lineHeight={2}
                    fontSize="11px"
                    color={
                      valveOpen
                        ? holdingTank
                          ? 'caution'
                          : 'danger'
                        : undefined
                    }
                    onClick={() => act('valve')}
                  >
                    {valveOpen ? 'Open' : 'Closed'}
                  </Button>
                </LabeledControls.Item>
                <LabeledControls.Item mr={1} label="Port">
                  <Tooltip
                    content={portConnected ? 'Connected' : 'Disconnected'}
                    position="top"
                  >
                    <Box position="relative">
                      <Icon
                        size={1.25}
                        name={portConnected ? 'plug' : 'times'}
                        color={portConnected ? 'good' : 'bad'}
                      />
                    </Box>
                  </Tooltip>
                </LabeledControls.Item>
              </LabeledControls>
            </Section>
          </Stack.Item>

          <Stack.Item grow basis={0} minHeight={0}>
            <Section
              fill
              title="Holding Tank"
              buttons={
                Boolean(holdingTank) && (
                  <Button
                    icon="eject"
                    color={valveOpen ? 'danger' : undefined}
                    onClick={() => act('eject')}
                  >
                    Eject
                  </Button>
                )
              }
            >
              {holdingTank ? (
                <LabeledList>
                  <LabeledList.Item label="Label">
                    {holdingTank.name}
                  </LabeledList.Item>
                  <LabeledList.Item label="Pressure">
                    <RoundGauge
                      value={holdingTank.tankPressure}
                      minValue={0}
                      maxValue={holdingTankFragPressure * 1.15}
                      alertAfter={holdingTankLeakPressure}
                      ranges={{
                        good: [0, holdingTankLeakPressure],
                        average: [
                          holdingTankLeakPressure,
                          holdingTankFragPressure,
                        ],
                        bad: [
                          holdingTankFragPressure,
                          holdingTankFragPressure * 1.15,
                        ],
                      }}
                      format={formatPressure}
                      size={1.75}
                    />
                  </LabeledList.Item>
                </LabeledList>
              ) : (
                <Box color="average">No Holding Tank</Box>
              )}
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
