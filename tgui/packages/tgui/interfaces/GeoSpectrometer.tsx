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
import { sanitizeText } from '../sanitize';

type GeoSpectrometerData = {
  spectrometer_linked?: BooleanLike;
  last_scan_data?: string;
  scan_progress: number;
  scanning: BooleanLike;
  scanner_seal_integrity: number;
  scanner_rpm: number;
  scanner_temperature: number;
  coolant_usage_rate: number;
  unused_coolant_abs: number;
  unused_coolant_per: number;
  coolant_purity: number;
  optimal_wavelength: number;
  maser_wavelength: number;
  maser_efficiency: number;
  radiation: number;
  t_left_radspike: number;
  rad_shield_on: BooleanLike;
  pad_linked: BooleanLike;
  pad_target?: string;
};

const MASER_STEPS = [-2, -1, -0.5, 0.5, 1, 2];
const COOLANT_STEPS = [-10, -3, -1, 1, 3, 10];

const ScanPadSection = () => {
  const { act, data } = useBackend<GeoSpectrometerData>();
  const {
    scanning,
    pad_linked,
    pad_target,
    scanner_seal_integrity = 0,
  } = data;

  return (
    <Section
      title="Anomaly Scan Pad"
      buttons={
        <Stack g={0.5} align="center">
          <Stack.Item>
            <Box color={scanning ? 'average' : 'label'} bold mr={0.75}>
              {scanning ? 'SCANNING' : 'STANDBY'}
            </Box>
          </Stack.Item>
          <Stack.Item>
            {scanning ? (
              <Button
                icon="stop"
                color="bad"
                onClick={() => act('halt_external_scan')}
              >
                Halt Scan
              </Button>
            ) : (
              <Button
                icon="play"
                color="good"
                disabled={
                  !pad_linked || !pad_target || scanner_seal_integrity <= 0
                }
                onClick={() => act('begin_external_scan')}
              >
                Begin Scan
              </Button>
            )}
          </Stack.Item>
          <Stack.Item>
            <Button icon="sync" onClick={() => act('sync_pad')}>
              Sync Pad
            </Button>
          </Stack.Item>
        </Stack>
      }
    >
      <LabeledList>
        <LabeledList.Item label="Pad Status">
          <Box color={pad_linked ? 'good' : 'bad'} bold>
            {pad_linked ? 'Linked' : 'Not Linked — Press Sync Pad'}
          </Box>
        </LabeledList.Item>
        <LabeledList.Item label="Target">
          {pad_target ? (
            <Box color="good" bold>
              {pad_target}
            </Box>
          ) : (
            <Box color="label" italic>
              No target on pad
            </Box>
          )}
        </LabeledList.Item>
      </LabeledList>
    </Section>
  );
};

const ScannerColumn = () => {
  const { data } = useBackend<GeoSpectrometerData>();
  const {
    spectrometer_linked,
    scan_progress = 0,
    scanner_seal_integrity = 0,
    scanner_rpm = 0,
    scanner_temperature = 0,
  } = data;

  return (
    <Stack vertical fill g={1}>
      <Stack.Item>
        <Section title="Scan Progress & Seal">
          <LabeledList>
            <LabeledList.Item label="Analysis">
              <ProgressBar
                value={Math.min(100, Math.max(0, scan_progress))}
                minValue={0}
                maxValue={100}
                color="good"
              >
                {scan_progress}%
              </ProgressBar>
            </LabeledList.Item>
            <LabeledList.Item label="Vacuum Seal">
              <ProgressBar
                value={Math.min(100, Math.max(0, scanner_seal_integrity))}
                minValue={0}
                maxValue={100}
                ranges={{
                  good: [66, Infinity],
                  average: [33, 66],
                  bad: [-Infinity, 33],
                }}
              >
                {scanner_seal_integrity}%
              </ProgressBar>
            </LabeledList.Item>
          </LabeledList>
          {Boolean(spectrometer_linked) && scanner_seal_integrity < 25 && (
            <NoticeBox danger mt={0.75} mb={0}>
              Seal breach imminent — apply nanopaste.
            </NoticeBox>
          )}
        </Section>
      </Stack.Item>

      <Stack.Item grow>
        <Section title="Environment" fill>
          <LabeledList>
            <LabeledList.Item label="Centrifuge">
              <ProgressBar
                value={Math.min(1000, Math.max(0, scanner_rpm))}
                minValue={0}
                maxValue={1000}
              >
                {scanner_rpm} RPM
              </ProgressBar>
            </LabeledList.Item>
            <LabeledList.Item label="Temperature">
              <ProgressBar
                value={Math.min(1273, Math.max(0, scanner_temperature))}
                minValue={0}
                maxValue={1273}
                ranges={{
                  bad: [1000, Infinity],
                  average: [250, 1000],
                  good: [-Infinity, 250],
                }}
              >
                {scanner_temperature} K
              </ProgressBar>
            </LabeledList.Item>
          </LabeledList>
          {scanner_temperature > 1000 && (
            <NoticeBox danger mt={0.75} mb={0}>
              Critical temperature — failure at 1273 K.
            </NoticeBox>
          )}
        </Section>
      </Stack.Item>
    </Stack>
  );
};

const MaserColumn = () => {
  const { act, data } = useBackend<GeoSpectrometerData>();
  const {
    optimal_wavelength = 0,
    maser_wavelength = 0,
    maser_efficiency = 0,
    radiation = 0,
    rad_shield_on,
  } = data;

  return (
    <Stack vertical fill g={1}>
      <Stack.Item>
        <Section title="MASER Tuning">
          <LabeledList>
            <LabeledList.Item label="Efficiency">
              <ProgressBar
                value={Math.min(100, Math.max(0, maser_efficiency))}
                minValue={0}
                maxValue={100}
                ranges={{
                  good: [66, Infinity],
                  average: [33, 66],
                  bad: [-Infinity, 33],
                }}
              >
                {maser_efficiency}%
              </ProgressBar>
            </LabeledList.Item>
            <LabeledList.Item label="Optimal">
              <ProgressBar
                value={Math.min(10000, Math.max(0, optimal_wavelength))}
                minValue={0}
                maxValue={10000}
                color="good"
              >
                {optimal_wavelength} nm
              </ProgressBar>
            </LabeledList.Item>
            <LabeledList.Item label="Current">
              <ProgressBar
                value={Math.min(10000, Math.max(0, maser_wavelength))}
                minValue={0}
                maxValue={10000}
              >
                {maser_wavelength} nm
              </ProgressBar>
            </LabeledList.Item>
          </LabeledList>
          <Stack wrap g={0.4} mt={0.75}>
            {MASER_STEPS.map((step) => (
              <Stack.Item key={step} grow>
                <Button
                  fluid
                  textAlign="center"
                  onClick={() => act('maserWavelength', { delta: step })}
                >
                  {step > 0 ? `+${step}` : `${step}`}
                </Button>
              </Stack.Item>
            ))}
          </Stack>
        </Section>
      </Stack.Item>

      <Stack.Item grow>
        <Section
          title="Radiation"
          fill
          buttons={
            <Button
              icon="shield-alt"
              color={rad_shield_on ? 'good' : undefined}
              onClick={() => act('toggle_rad_shield')}
            >
              {rad_shield_on ? 'Shield On' : 'Shield Off'}
            </Button>
          }
        >
          <LabeledList>
            <LabeledList.Item label="Ambient">
              <ProgressBar
                value={Math.min(100, Math.max(0, radiation))}
                minValue={0}
                maxValue={100}
                ranges={{
                  bad: [65, Infinity],
                  average: [15, 65],
                  good: [-Infinity, 15],
                }}
              >
                {radiation} mSv
              </ProgressBar>
            </LabeledList.Item>
          </LabeledList>
          {Boolean(rad_shield_on) && (
            <NoticeBox mt={0.75} mb={0}>
              Radiation shield active — scan paused.
            </NoticeBox>
          )}
        </Section>
      </Stack.Item>
    </Stack>
  );
};

const CoolingSection = () => {
  const { act, data } = useBackend<GeoSpectrometerData>();
  const {
    coolant_usage_rate = 0,
    unused_coolant_abs = 0,
    unused_coolant_per = 0,
    coolant_purity = 0,
  } = data;

  return (
    <Section title="Cryogenic Cooling">
      <Stack g={1.5} align="center" wrap>
        <Stack.Item grow basis={0} minWidth="180px">
          <Box color="label" fontSize="11px" mb={0.25}>
            Coolant Reserve
          </Box>
          <ProgressBar
            value={Math.min(100, Math.max(0, unused_coolant_per))}
            minValue={0}
            maxValue={100}
            ranges={{
              good: [66, Infinity],
              average: [33, 66],
              bad: [-Infinity, 33],
            }}
          >
            {unused_coolant_abs} u ({unused_coolant_per}%)
          </ProgressBar>
        </Stack.Item>
        <Stack.Item grow basis={0} minWidth="160px">
          <Box color="label" fontSize="11px" mb={0.25}>
            Purity
          </Box>
          <ProgressBar
            value={Math.min(100, Math.max(0, coolant_purity))}
            minValue={0}
            maxValue={100}
            ranges={{
              good: [66, Infinity],
              average: [33, 66],
              bad: [-Infinity, 33],
            }}
          >
            {coolant_purity}%
          </ProgressBar>
        </Stack.Item>
        <Stack.Item grow basis={0} minWidth="240px">
          <Box color="label" fontSize="11px" mb={0.25}>
            Flow Rate:{' '}
            <Box as="span" color="white" bold>
              {coolant_usage_rate} u/s
            </Box>
          </Box>
          <Stack g={0.4}>
            {COOLANT_STEPS.map((step) => (
              <Stack.Item key={step} grow>
                <Button
                  fluid
                  textAlign="center"
                  onClick={() => act('coolantRate', { delta: step })}
                >
                  {step === -10
                    ? 'MIN'
                    : step === 10
                      ? 'MAX'
                      : step > 0
                        ? `+${step}`
                        : `${step}`}
                </Button>
              </Stack.Item>
            ))}
          </Stack>
        </Stack.Item>
      </Stack>
    </Section>
  );
};

export const GeoSpectrometer = () => {
  const { data } = useBackend<GeoSpectrometerData>();
  const { spectrometer_linked = true, last_scan_data } = data;

  const formattedScan = last_scan_data
    ? sanitizeText(last_scan_data.replace(/<br\s*\/?\s*>/gi, '\n'), [])
    : '';

  return (
    <Window width={820} height={660}>
      <Window.Content scrollable>
        <Stack vertical g={1}>
          {!spectrometer_linked && (
            <Stack.Item>
              <NoticeBox danger>No spectrometer linked.</NoticeBox>
            </Stack.Item>
          )}

          <Stack.Item>
            <ScanPadSection />
          </Stack.Item>

          <Stack.Item>
            <Stack g={1} align="stretch">
              <Stack.Item grow basis={0}>
                <ScannerColumn />
              </Stack.Item>
              <Stack.Item grow basis={0}>
                <MaserColumn />
              </Stack.Item>
            </Stack>
          </Stack.Item>

          <Stack.Item>
            <CoolingSection />
          </Stack.Item>

          {Boolean(formattedScan) && (
            <Stack.Item>
              <Section title="Latest Analysis Results">
                <Box preserveWhitespace>{formattedScan}</Box>
              </Section>
            </Stack.Item>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};
