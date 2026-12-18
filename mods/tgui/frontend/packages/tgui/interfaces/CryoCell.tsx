import {
  Box,
  Button,
  LabeledControls,
  RoundGauge,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { CollectionBeaker, MedicalReadout } from './common/MedicalReadout';

type Data = {
  isOperating: boolean;
  occupant?: string;
  cellTemperature: number;
  cellTemperatureStatus: string;
  beakerLabel: string;
  beakerVolume: number;
  capacity?: number;
  fast_stasis_mult: number;
  slow_stasis_mult: number;
  current_stasis_mult: number;
};

const TEMP_WARNING = 170;
const TEMP_DANGER = 273;
const TEMP_MAX = 310;

export function CryoCell() {
  const { data: d, act } = useBackend<Data>();
  const tempLabel =
    d.cellTemperatureStatus === 'bad'
      ? 'Too warm'
      : d.cellTemperatureStatus === 'average'
        ? 'Warm'
        : 'Cold';

  const stasisOptions = [
    ['Low', d.fast_stasis_mult, 'goFast'],
    ['Standard', 1, 'goRegular'],
    ['High', d.slow_stasis_mult, 'goSlow'],
  ] as const;

  return (
    <Window theme="medical" width={460} height={430}>
      <Window.Content>
        <Stack fill vertical>
          <Stack.Item>
            <Section
              title="Cryo Unit"
              buttons={
                <Button
                  icon="power-off"
                  selected={!!d.isOperating}
                  color={d.isOperating ? undefined : 'bad'}
                  onClick={() => act(d.isOperating ? 'switchOff' : 'switchOn')}
                >
                  {d.isOperating ? 'On' : 'Off'}
                </Button>
              }
            >
              <Stack align="center" g={2}>
                <Stack.Item>
                  <LabeledControls>
                    <LabeledControls.Item minWidth="92px" label="Temperature">
                      <RoundGauge
                        size={1.75}
                        value={d.cellTemperature}
                        minValue={0}
                        maxValue={TEMP_MAX}
                        alertAfter={TEMP_DANGER}
                        ranges={{
                          good: [0, TEMP_WARNING],
                          average: [TEMP_WARNING, TEMP_DANGER],
                          bad: [TEMP_DANGER, TEMP_MAX],
                        }}
                        format={(value) => `${Math.round(value)} K`}
                      />
                      <Box
                        mt={0.5}
                        fontSize={0.9}
                        bold
                        color={d.cellTemperatureStatus}
                      >
                        {tempLabel}
                      </Box>
                    </LabeledControls.Item>
                  </LabeledControls>
                </Stack.Item>
                <Stack.Item grow minWidth={0}>
                  <Box color="label" mb={0.5}>
                    Stasis factor
                  </Box>
                  <Stack g={0.5} wrap>
                    {stasisOptions.map(([label, value, action]) => (
                      <Stack.Item key={action}>
                        <Button
                          selected={d.current_stasis_mult === value}
                          onClick={() => act(action)}
                        >
                          {label} {value}×
                        </Button>
                      </Stack.Item>
                    ))}
                  </Stack>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>
          <Stack.Item>
            <CollectionBeaker
              label={d.beakerLabel}
              volume={d.beakerVolume}
              capacity={d.capacity}
              eject={() => act('ejectBeaker')}
            />
          </Stack.Item>
          <Stack.Item grow minHeight={0}>
            <Section
              fill
              scrollable
              title="Patient"
              buttons={
                <Button
                  icon="eject"
                  disabled={!d.occupant}
                  onClick={() => act('ejectOccupant')}
                >
                  Eject occupant
                </Button>
              }
            >
              {d.occupant ? (
                <MedicalReadout html={d.occupant} />
              ) : (
                <Box color="label">Chamber empty</Box>
              )}
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
}
