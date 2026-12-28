import {
  Button,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { CollectionBeaker, Patient } from './common/MedicalReadout';

type Data = {
  power: boolean;
  occupant?: string;
  dead: boolean;
  filtering: boolean;
  pump: boolean;
  skill_check: boolean;
  beaker: number;
  capacity?: number;
  stasis: number;
  settings: number[];
  reagents: { name: string; amount?: number }[];
};

export function Sleeper() {
  const { data: d, act } = useBackend<Data>();
  return (
    <Window theme="medical" width={560} height={640}>
      <Window.Content scrollable>
        <Patient scan={d.occupant} eject={() => act('eject')} />
        {!d.power ? (
          <NoticeBox danger>Power unavailable</NoticeBox>
        ) : (
          <>
            <Section
              title="Stasis"
              buttons={d.settings.map((value) => (
                <Button
                  key={value}
                  selected={d.stasis === value}
                  onClick={() => act('stasis', { value })}
                >
                  {value === 1 ? 'Off' : value + '×'}
                </Button>
              ))}
            >
              {d.skill_check ? (
                <>
                  {(
                    [
                      ['filter', 'Dialysis', d.filtering],
                      ['pump', 'Stomach pump', d.pump],
                    ] as const
                  ).map(([action, label, active]) => (
                    <Button
                      key={action}
                      selected={!!active}
                      disabled={
                        !d.occupant || d.beaker < 0 || (!active && !d.beaker)
                      }
                      onClick={() => act(action)}
                    >
                      {label} · {active ? 'On' : 'Off'}
                    </Button>
                  ))}
                  {d.beaker === 0 && (
                    <NoticeBox>Collection beaker full</NoticeBox>
                  )}
                  {d.beaker < 0 && (
                    <NoticeBox>
                      Insert a collection beaker to enable dialysis and pumping.
                    </NoticeBox>
                  )}
                  {!d.occupant && (
                    <NoticeBox>
                      Load a patient to enable dialysis and stomach pumping.
                    </NoticeBox>
                  )}
                </>
              ) : (
                <NoticeBox>
                  Basic medical training required for dialysis and pumping.
                </NoticeBox>
              )}
            </Section>
            <CollectionBeaker
              capacity={d.capacity}
              volume={d.capacity ? d.capacity - d.beaker : 0}
              label={d.beaker + ' u free'}
              eject={() => act('beaker')}
            />
            <Section title="Bloodstream · 20 u limit per reagent">
              {Boolean(d.dead) && (
                <NoticeBox danger>
                  Patient is deceased — chemical injection disabled.
                </NoticeBox>
              )}
              {d.reagents.map(({ name, amount }) => (
                <Stack key={name} align="center" mb={0.5}>
                  <Stack.Item grow minWidth={0}>
                    <ProgressBar
                      value={amount ?? 0}
                      maxValue={20}
                      color={(amount ?? 0) >= 15 ? 'average' : 'teal'}
                    >
                      {name}{' '}
                      {typeof amount === 'number'
                        ? +amount.toFixed(2) + ' u'
                        : '—'}
                    </ProgressBar>
                  </Stack.Item>
                  {[5, 10].map((dose) => {
                    const overLimit =
                      typeof amount === 'number' && amount + dose > 20;
                    const tooltip = !d.occupant
                      ? 'Chamber empty.'
                      : d.dead
                        ? 'Patient is deceased.'
                        : overLimit
                          ? 'Exceeds 20 u reagent limit.'
                          : undefined;
                    return (
                      <Stack.Item key={dose}>
                        <Button
                          icon="syringe"
                          disabled={
                            !d.occupant ||
                            !!d.dead ||
                            typeof amount !== 'number' ||
                            overLimit
                          }
                          tooltip={tooltip}
                          onClick={() =>
                            act('chemical', { chemical: name, amount: dose })
                          }
                        >
                          {dose} u
                        </Button>
                      </Stack.Item>
                    );
                  })}
                </Stack>
              ))}
            </Section>
          </>
        )}
      </Window.Content>
    </Window>
  );
}
