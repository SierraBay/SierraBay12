import { useState } from 'react';
import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  NumberInput,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type InjectorEntry = {
  id: string;
  ref: string;
  injecting: BooleanLike;
  has_fuel: BooleanLike;
  fueltype: string;
  depletion: number;
  injection_rate: number;
};

type FusionInjectorControlData = {
  id?: string;
  name?: string;
  injectors?: InjectorEntry[];
};

const FUEL_RANGES: Record<string, [number, number]> = {
  bad: [0, 20],
  average: [20, 50],
  good: [50, 100],
};

export const FusionInjectorControl = () => {
  const { act, data } = useBackend<FusionInjectorControlData>();
  const {
    id = 'unset',
    name = 'Fuel Injection Control Computer',
    injectors = [],
  } = data;

  const [globalRate, setGlobalRate] = useState(50);

  return (
    <Window width={440} height={480} title={name}>
      <Window.Content>
        <Stack vertical fill g={1}>
          <Stack.Item>
            <Section
              title={`Fusion Plant: ${id}`}
              buttons={
                <Button
                  icon="sync"
                  disabled={injectors.length === 0}
                  onClick={() => act('global_toggle')}
                >
                  Toggle All
                </Button>
              }
            >
              <LabeledList>
                <LabeledList.Item
                  label="Global Rate"
                  buttons={
                    <Button
                      disabled={injectors.length === 0}
                      onClick={() => act('global_rate', { value: globalRate })}
                    >
                      Apply All
                    </Button>
                  }
                >
                  <NumberInput
                    value={globalRate}
                    minValue={1}
                    maxValue={100}
                    step={5}
                    unit="%"
                    width="75px"
                    onChange={(val) => setGlobalRate(val)}
                  />
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item grow minHeight={0}>
            <Section fill scrollable title="Fuel Injectors">
              {injectors.length === 0 ? (
                <NoticeBox danger>No fuel injectors connected.</NoticeBox>
              ) : (
                <Stack vertical g={0.75}>
                  {injectors.map((inj) => {
                    const isOnline = Boolean(inj.injecting);
                    const remaining = Math.max(
                      0,
                      Math.min(100, 100 - inj.depletion),
                    );
                    return (
                      <Stack.Item key={inj.ref}>
                        <Section
                          title={`Injector ${inj.id}`}
                          buttons={
                            <Button
                              width={7.5}
                              textAlign="center"
                              icon="power-off"
                              color={isOnline ? 'good' : 'bad'}
                              onClick={() =>
                                act('toggle_injecting', { machine: inj.ref })
                              }
                            >
                              {isOnline ? 'Online' : 'Offline'}
                            </Button>
                          }
                        >
                          <LabeledList>
                            <LabeledList.Item label="Fuel Material">
                              <Box color={inj.has_fuel ? 'white' : 'bad'}>
                                {inj.fueltype}
                              </Box>
                            </LabeledList.Item>
                            <LabeledList.Item label="Remaining">
                              <ProgressBar
                                value={remaining}
                                minValue={0}
                                maxValue={100}
                                ranges={FUEL_RANGES}
                              >
                                {remaining}% ({inj.depletion}% depleted)
                              </ProgressBar>
                            </LabeledList.Item>
                            <LabeledList.Item label="Injection Rate">
                              <NumberInput
                                value={inj.injection_rate}
                                minValue={1}
                                maxValue={100}
                                step={5}
                                unit="%"
                                width="75px"
                                onChange={(val) =>
                                  act('injection_rate', {
                                    machine: inj.ref,
                                    value: val,
                                  })
                                }
                              />
                            </LabeledList.Item>
                          </LabeledList>
                        </Section>
                      </Stack.Item>
                    );
                  })}
                </Stack>
              )}
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
