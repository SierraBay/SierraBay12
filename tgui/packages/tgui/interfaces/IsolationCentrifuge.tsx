import {
  Box,
  Button,
  Icon,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type PathogenEntry = {
  name: string;
  spread_type: string;
  reference: string;
};

export type IsolationCentrifugeData = {
  busy?: string | null;
  busy_remaining?: number;
  busy_total?: number;
  sample_inserted?: BooleanLike;
  sample_empty?: BooleanLike;
  sample_name?: string | null;
  has_blood?: BooleanLike;
  is_antibody_sample?: BooleanLike;
  antibodies?: string | null;
  pathogens?: PathogenEntry[] | null;
};

const ROTOR_ANGLES = [0, 90, 180, 270];

const CentrifugeAnimation = (props: { isAntibody: boolean }) => {
  const { isAntibody } = props;
  return (
    <Box
      className={
        isAntibody
          ? 'IsolationCentrifuge__stage IsolationCentrifuge__stage--antibody'
          : 'IsolationCentrifuge__stage'
      }
    >
      <svg
        className="IsolationCentrifuge__svg"
        viewBox="0 0 104 104"
        aria-hidden="true"
      >
        <circle className="IsolationCentrifuge__well" cx={52} cy={52} r={48} />
        <line
          className="IsolationCentrifuge__crosshair"
          x1={52}
          y1={4}
          x2={52}
          y2={100}
        />
        <line
          className="IsolationCentrifuge__crosshair"
          x1={4}
          y1={52}
          x2={100}
          y2={52}
        />
        <g className="IsolationCentrifuge__rotor">
          {ROTOR_ANGLES.map((angle) => (
            <g key={angle} transform={`rotate(${angle} 52 52)`}>
              <rect
                className="IsolationCentrifuge__arm"
                x={48}
                y={28}
                width={8}
                height={16}
                rx={1}
              />
              <rect
                className="IsolationCentrifuge__tube"
                x={46}
                y={10}
                width={12}
                height={22}
                rx={2}
              />
              <rect
                className="IsolationCentrifuge__sample"
                x={48}
                y={12}
                width={8}
                height={9}
                rx={1}
              />
              <rect
                className="IsolationCentrifuge__cap"
                x={46}
                y={29}
                width={12}
                height={3}
              />
            </g>
          ))}
          <circle className="IsolationCentrifuge__hub" cx={52} cy={52} r={12} />
          <circle className="IsolationCentrifuge__bolt" cx={52} cy={52} r={4} />
          <line
            className="IsolationCentrifuge__bolt-slot"
            x1={48.5}
            y1={52}
            x2={55.5}
            y2={52}
          />
        </g>
      </svg>
      <Box color="label">Thank you for your patience.</Box>
    </Box>
  );
};

export const IsolationCentrifuge = () => {
  const { act, data } = useBackend<IsolationCentrifugeData>();
  const {
    busy,
    busy_remaining = 0,
    busy_total = 0,
    sample_inserted,
    sample_empty,
    sample_name,
    has_blood,
    is_antibody_sample,
    antibodies,
  } = data;
  const pathogens = data.pathogens ?? [];
  const hasFindings = Boolean(antibodies) || pathogens.length > 0;
  const canPrint = !busy && Boolean(sample_inserted) && hasFindings;
  const elapsed = busy_total > 0 ? Math.max(0, busy_total - busy_remaining) : 0;
  const isAntibodyBusy = Boolean(busy?.toLowerCase().includes('antibod'));

  return (
    <Window width={400} height={500} title="Isolation Centrifuge">
      <Window.Content>
        <Stack vertical fill g={1}>
          <Stack.Item>
            <Section
              title="Analysis"
              buttons={
                <Button
                  icon="print"
                  disabled={!canPrint}
                  tooltip={
                    busy
                      ? 'Wait for the current cycle to finish.'
                      : !sample_inserted
                        ? 'Insert a vial first.'
                        : !hasFindings
                          ? 'No antibodies or pathogens to report.'
                          : 'Print a pathology report.'
                  }
                  onClick={() => act('print')}
                >
                  Print
                </Button>
              }
            >
              <Stack align="center" justify="space-between" g={1}>
                <Stack.Item color="label">Status</Stack.Item>
                <Stack.Item
                  bold
                  color={busy ? 'average' : hasFindings ? 'good' : 'label'}
                >
                  <Icon
                    name={
                      busy ? 'spinner' : hasFindings ? 'check-circle' : 'circle'
                    }
                    spin={Boolean(busy)}
                    mr={0.5}
                  />
                  {busy
                    ? 'Processing'
                    : hasFindings
                      ? 'Sample Analysed'
                      : 'Standby'}
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          {busy ? (
            <Stack.Item grow minHeight={0}>
              <Section title="Processing" fill>
                <Stack vertical fill g={1}>
                  <Stack.Item>
                    <NoticeBox warning>
                      <Icon name="spinner" spin mr={0.75} />
                      {busy}
                    </NoticeBox>
                  </Stack.Item>
                  {busy_total > 0 && (
                    <Stack.Item>
                      <ProgressBar
                        value={elapsed}
                        minValue={0}
                        maxValue={Math.max(1, busy_total)}
                        color="average"
                      >
                        {busy_remaining} ticks remaining
                      </ProgressBar>
                    </Stack.Item>
                  )}
                  <Stack.Item
                    grow
                    minHeight={0}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <CentrifugeAnimation isAntibody={isAntibodyBusy} />
                  </Stack.Item>
                </Stack>
              </Section>
            </Stack.Item>
          ) : (
            <>
              <Stack.Item>
                <Section
                  title="Vial"
                  buttons={
                    <Button
                      icon="eject"
                      disabled={!sample_inserted}
                      onClick={() => act('sample')}
                    >
                      Eject Vial
                    </Button>
                  }
                >
                  <Box minHeight="56px">
                    {!sample_inserted ? (
                      <Box color="label">No vial detected.</Box>
                    ) : (
                      <LabeledList>
                        <LabeledList.Item label="Sample">
                          <Box style={{ overflowWrap: 'anywhere' }}>
                            {sample_name || 'Loaded vial'}
                          </Box>
                        </LabeledList.Item>
                        <LabeledList.Item label="Type">
                          {sample_empty ? (
                            <Box color="average">Empty vial</Box>
                          ) : is_antibody_sample ? (
                            <Box color="good">Antibody sample</Box>
                          ) : has_blood ? (
                            <Box color="good">Blood sample</Box>
                          ) : (
                            <Box color="average">
                              No blood or antibodies detected
                            </Box>
                          )}
                        </LabeledList.Item>
                        {!sample_empty && (
                          <LabeledList.Item label="Antibodies">
                            {antibodies ? (
                              <Box
                                bold
                                color="good"
                                style={{ overflowWrap: 'anywhere' }}
                              >
                                {antibodies}
                              </Box>
                            ) : (
                              <Box color="label">None detected</Box>
                            )}
                          </LabeledList.Item>
                        )}
                      </LabeledList>
                    )}
                    {Boolean(sample_inserted) &&
                      !sample_empty &&
                      (Boolean(has_blood) || Boolean(is_antibody_sample)) && (
                        <Stack align="center" justify="space-between" mt={1}>
                          <Stack.Item minWidth={0} grow color="label">
                            {is_antibody_sample
                              ? 'Antibodies are already isolated.'
                              : antibodies
                                ? 'Purify antibodies from this blood sample.'
                                : 'No antibodies available to isolate.'}
                          </Stack.Item>
                          <Stack.Item>
                            <Button
                              icon="syringe"
                              disabled={
                                !antibodies || Boolean(is_antibody_sample)
                              }
                              onClick={() => act('antibody')}
                            >
                              Isolate Antibodies
                            </Button>
                          </Stack.Item>
                        </Stack>
                      )}
                  </Box>
                </Section>
              </Stack.Item>

              <Stack.Item grow minHeight={0}>
                <Section title="Pathogens" fill scrollable>
                  {!sample_inserted ? (
                    <Box color="label">
                      Insert a vial containing blood to scan for pathogens.
                    </Box>
                  ) : sample_empty ? (
                    <Box color="average">Vial is empty.</Box>
                  ) : is_antibody_sample ? (
                    <Box color="label">
                      Isolated antibody sample contains no pathogens.
                    </Box>
                  ) : !has_blood ? (
                    <Box color="average">
                      No blood sample detected in vial.
                    </Box>
                  ) : pathogens.length === 0 ? (
                    <NoticeBox success>
                      No viral strains detected in blood sample.
                    </NoticeBox>
                  ) : (
                    <Table>
                      {pathogens.map((pathogen) => (
                        <Table.Row
                          key={pathogen.reference}
                          className="candystripe"
                        >
                          <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                            <Box bold>{pathogen.name}</Box>
                            <Box color="label" fontSize="0.9em">
                              Spread: {pathogen.spread_type}
                            </Box>
                          </Table.Cell>
                          <Table.Cell collapsing textAlign="right">
                            <Button
                              icon="vial"
                              onClick={() =>
                                act('isolate', { ref: pathogen.reference })
                              }
                            >
                              Isolate
                            </Button>
                          </Table.Cell>
                        </Table.Row>
                      ))}
                    </Table>
                  )}
                </Section>
              </Stack.Item>
            </>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};
