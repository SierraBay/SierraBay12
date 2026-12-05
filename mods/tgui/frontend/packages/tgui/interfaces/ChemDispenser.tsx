import { useBackend } from '../backend';
import {
  Box,
  Button,
  ColorBox,
  Flex,
  Icon,
  NoticeBox,
  NumberInput,
  ProgressBar,
  Section,
  Stack,
} from '../components';
import { Window } from '../layouts';

type ChemicalEntry = {
  label: string;
  amount: number;
  max: number;
  color: string | null;
};

type BeakerReagent = {
  name: string;
  volume: number;
  color: string | null;
};

type ChemDispenserData = {
  amount: number;
  isBeakerLoaded: boolean;
  glass: boolean;
  beakerCurrentVolume: number | null;
  beakerMaxVolume: number | null;
  beakerContents: BeakerReagent[];
  chemicals: ChemicalEntry[];
};

const DISPENSE_AMOUNTS = [5, 10, 20, 30, 40, 50, 60];

const normalizeHex = (hex: string | null): string | undefined => {
  if (!hex) {
    return undefined;
  }
  return hex.length > 7 ? hex.slice(0, 7) : hex;
};

export const ChemDispenser = (props, context) => {
  const { act, data } = useBackend<ChemDispenserData>(context);
  const {
    amount,
    isBeakerLoaded,
    glass,
    beakerCurrentVolume,
    beakerMaxVolume,
    beakerContents = [],
    chemicals = [],
  } = data;

  const vesselName = glass ? 'Glass' : 'Beaker';
  const vesselLower = glass ? 'glass' : 'beaker';

  return (
    <Window width={565} height={620}>
      <Window.Content>
        <Stack fill vertical>
          <Stack.Item>
            <Section
              title="Dispense"
              buttons={
                <Stack align="center">
                  {DISPENSE_AMOUNTS.map((val) => (
                    <Stack.Item key={val}>
                      <Button
                        content={val}
                        selected={amount === val}
                        onClick={() => act('amount', { target: val })}
                      />
                    </Stack.Item>
                  ))}
                  <Stack.Item>
                    <NumberInput
                      value={amount}
                      minValue={0}
                      maxValue={120}
                      step={1}
                      unit="u"
                      width="54px"
                      ml={0.5}
                      onChange={(e, value) =>
                        act('amount', { target: value })
                      }
                    />
                  </Stack.Item>
                </Stack>
              }
            >
              {chemicals.length === 0 ? (
                <NoticeBox danger>No cartridges installed!</NoticeBox>
              ) : (
                <Flex wrap="wrap" mx={-0.25}>
                  {chemicals.map((chem) => (
                    <Flex.Item key={chem.label} width="33.33%" p={0.25}>
                      <Button
                        fluid
                        disabled={!isBeakerLoaded || chem.amount <= 0}
                        tooltip={`${chem.label}: ${chem.amount} / ${chem.max} u`}
                        onClick={() =>
                          act('dispense', { label: chem.label })
                        }
                      >
                        <Stack align="center" justify="space-between">
                          <Stack.Item>
                            <Icon name="tint" mr={0.5} />
                          </Stack.Item>
                          <Stack.Item
                            grow
                            style={{
                              overflow: 'hidden',
                              'text-overflow': 'ellipsis',
                              'white-space': 'nowrap',
                            }}
                          >
                            {chem.label}
                          </Stack.Item>
                          <Stack.Item>
                            <Box
                              inline
                              fontSize="11px"
                              color={
                                chem.amount <= 0
                                  ? 'bad'
                                  : chem.amount <= 50
                                    ? 'average'
                                    : undefined
                              }
                              opacity={chem.amount <= 0 ? 1 : 0.75}
                              ml={0.5}
                            >
                              {chem.amount}
                            </Box>
                          </Stack.Item>
                        </Stack>
                      </Button>
                    </Flex.Item>
                  ))}
                </Flex>
              )}
            </Section>
          </Stack.Item>

          <Stack.Item grow>
            <Section
              fill
              scrollable
              title={vesselName}
              buttons={
                <Stack align="center">
                  {Boolean(isBeakerLoaded) && (
                    <Stack.Item>
                      <Box inline color="label" mr={1}>
                        {beakerCurrentVolume} / {beakerMaxVolume} u
                      </Box>
                    </Stack.Item>
                  )}
                  <Stack.Item>
                    <Button
                      icon="eject"
                      content={`Eject ${vesselName}`}
                      disabled={!isBeakerLoaded}
                      onClick={() => act('eject')}
                    />
                  </Stack.Item>
                </Stack>
              }
            >
              {!isBeakerLoaded ? (
                <NoticeBox>No {vesselLower} loaded.</NoticeBox>
              ) : (
                <Stack vertical>
                  <Stack.Item>
                    <ProgressBar
                      value={
                        beakerMaxVolume && beakerMaxVolume > 0
                          ? (beakerCurrentVolume || 0) / beakerMaxVolume
                          : 0
                      }
                      ranges={{
                        bad: [0.95, Infinity],
                        average: [0.75, 0.95],
                        good: [-Infinity, 0.75],
                      }}
                    >
                      {beakerCurrentVolume} / {beakerMaxVolume} units
                    </ProgressBar>
                  </Stack.Item>
                  <Stack.Item>
                    {beakerContents.length === 0 ? (
                      <NoticeBox>{vesselName} is empty.</NoticeBox>
                    ) : (
                      <Stack vertical g={0.5} mt={0.5}>
                        {beakerContents.map((reagent) => {
                          const swatch = normalizeHex(reagent.color);
                          return (
                            <Stack.Item key={reagent.name}>
                              <Stack align="center">
                                <Stack.Item>
                                  <ColorBox
                                    color={swatch || '#40628a'}
                                    mr={1}
                                  />
                                </Stack.Item>
                                <Stack.Item width="58px">
                                  <Box bold>{reagent.volume}u</Box>
                                </Stack.Item>
                                <Stack.Item grow>{reagent.name}</Stack.Item>
                              </Stack>
                            </Stack.Item>
                          );
                        })}
                      </Stack>
                    )}
                  </Stack.Item>
                </Stack>
              )}
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
