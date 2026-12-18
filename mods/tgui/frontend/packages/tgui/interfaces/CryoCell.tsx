import { Button, ProgressBar, Section } from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { CollectionBeaker, Patient } from './common/MedicalReadout';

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
export function CryoCell() {
  const { data: d, act } = useBackend<Data>();
  return (
    <Window theme="medical" width={510} height={520}>
      <Window.Content scrollable>
        <Section
          title="Cell temperature"
          buttons={
            <Button
              icon="power-off"
              selected={!!d.isOperating}
              onClick={() => act(d.isOperating ? 'switchOff' : 'switchOn')}
            >
              {d.isOperating ? 'On' : 'Off'}
            </Button>
          }
        >
          <ProgressBar
            color={d.cellTemperatureStatus}
            value={d.cellTemperature}
            maxValue={310}
          >
            {d.cellTemperature} K ·{' '}
            {d.cellTemperatureStatus === 'bad'
              ? 'Too warm'
              : d.cellTemperatureStatus === 'average'
                ? 'Warm'
                : 'Cold'}
          </ProgressBar>
        </Section>
        <Section
          title="Stasis"
          buttons={(
            [
              ['Low', d.fast_stasis_mult, 'goFast'],
              ['Standard', 1, 'goRegular'],
              ['High', d.slow_stasis_mult, 'goSlow'],
            ] as const
          ).map(([label, value, action]) => (
            <Button
              key={action}
              selected={d.current_stasis_mult === value}
              onClick={() => act(action)}
            >
              {label} {value}×
            </Button>
          ))}
        />
        <CollectionBeaker
          label={d.beakerLabel}
          volume={d.beakerVolume}
          capacity={d.capacity}
          eject={() => act('ejectBeaker')}
        />
        <Patient scan={d.occupant} eject={() => act('ejectOccupant')} />
      </Window.Content>
    </Window>
  );
}
