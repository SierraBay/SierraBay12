import { useBackend } from '../backend';
import {
  Box,
  Button,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
} from '../components';
import { Window } from '../layouts';

const Gravimeter = (props, context) => {
  const { act, data } = useBackend(context);
  const { counterweights, load, required_load, scanning, tilt, weight_limit } =
    data;
  return (
    <Section title="Gravimeter Balance">
      <Box>Match the required total weight and bring the tilt to zero.</Box>
      <Stack justify="center" mt={2} mb={2}>
        {counterweights.map((weight, index) => {
          const side = index + 1;
          const label = index === 0 ? 'Left' : 'Right';
          return (
            <Stack.Item key={side} width={10} textAlign="center">
              <Box color="label">{label} counterweight</Box>
              <Box fontSize={2} bold>
                {weight}
              </Box>
              <Button
                icon="minus"
                tooltip={'Decrease ' + label.toLowerCase() + ' weight'}
                disabled={!!scanning || weight === 0}
                onClick={() => act('set_weight', { side, change: -1 })}
              />
              <Button
                icon="plus"
                tooltip={'Increase ' + label.toLowerCase() + ' weight'}
                disabled={!!scanning || weight === weight_limit}
                onClick={() => act('set_weight', { side, change: 1 })}
              />
            </Stack.Item>
          );
        })}
      </Stack>
      <ProgressBar
        value={load}
        maxValue={weight_limit * 2}
        color={load === required_load ? 'good' : 'average'}
      >
        Total weight {load} / {required_load}
      </ProgressBar>
      <Box mt={1} color={tilt === 0 ? 'good' : 'average'}>
        {tilt === 0
          ? 'Tilt 0'
          : 'Tilted ' + (tilt > 0 ? 'left' : 'right') + ' by ' + Math.abs(tilt)}
      </Box>
    </Section>
  );
};

const AtmosphericSpectrum = (props, context) => {
  const { act, data } = useBackend(context);
  const { calibrated, matched_peaks, peaks, scanning, spectrum_error } = data;
  return (
    <Section title="Atmospheric Spectrum">
      <Box>Select the peaks from tallest to shortest.</Box>
      <Stack justify="center" mt={2} mb={2}>
        {peaks.map(({ channel, matched, strength }) => {
          const label = 'ABCDE'[channel - 1];
          return (
            <Stack.Item key={channel} width={4.5} textAlign="center">
              <Box
                height={8}
                mb={0.5}
                style={{
                  position: 'relative',
                  backgroundColor: 'rgba(0, 0, 0, 0.25)',
                  borderBottom: '1px solid #8696ab',
                }}
              >
                <Box
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    left: '12%',
                    right: '12%',
                    height: strength + '%',
                    backgroundColor: matched ? '#58a975' : '#559cc9',
                  }}
                />
              </Box>
              <Button
                fluid
                textAlign="center"
                selected={!!matched}
                disabled={!!scanning || !!matched}
                content={label + ' ' + strength + '%'}
                onClick={() => act('read_peak', { channel })}
              />
            </Stack.Item>
          );
        })}
      </Stack>
      <ProgressBar
        value={matched_peaks}
        maxValue={peaks.length}
        color={calibrated ? 'good' : 'average'}
      >
        Peaks selected {matched_peaks} / {peaks.length}
      </ProgressBar>
      {!!spectrum_error && (
        <NoticeBox warning mt={1}>
          The sequence reset. Start again with the tallest peak.
        </NoticeBox>
      )}
    </Section>
  );
};

const SoilProbe = (props, context) => {
  const { act, data } = useBackend(context);
  const { calibrated, grid_size, position, rows, scanning, signal } = data;
  return (
    <Section title="Soil Sampling Site">
      <Box>
        Move the probe across the grid to find the cell with a 100% signal.
      </Box>
      <Stack vertical mt={2} mb={2}>
        {rows.map((row, rowIndex) => (
          <Stack.Item key={rowIndex}>
            <Stack justify="center">
              {row.map((strength, columnIndex) => {
                const cell = rowIndex * grid_size + columnIndex + 1;
                return (
                  <Stack.Item key={cell}>
                    <Button
                      width={3.5}
                      textAlign="center"
                      selected={cell === position}
                      disabled={!!scanning}
                      tooltip={
                        'Row ' +
                        (rowIndex + 1) +
                        ', column ' +
                        (columnIndex + 1)
                      }
                      content={
                        typeof strength === 'number' ? strength + '%' : '\u00b7'
                      }
                      onClick={() => act('aim', { cell })}
                    />
                  </Stack.Item>
                );
              })}
            </Stack>
          </Stack.Item>
        ))}
      </Stack>
      <ProgressBar
        value={signal}
        maxValue={100}
        color={calibrated ? 'good' : 'average'}
      >
        Signal {signal}%
      </ProgressBar>
    </Section>
  );
};

export const PlanetarySurveyProbe = (props, context) => {
  const { act, data } = useBackend(context);
  const {
    calibrated,
    calibrating,
    damaged,
    mode,
    planet,
    reading,
    ready,
    scanning,
  } = data;
  return (
    <Window width={455} height={440}>
      <Window.Content scrollable>
        {!ready ? (
          <NoticeBox warning>
            {damaged
              ? 'The station is damaged.'
              : 'Secure the station at a suitable site and open its panel.'}
          </NoticeBox>
        ) : calibrating ? (
          <>
            {mode === 'gravity' && <Gravimeter />}
            {mode === 'atmosphere' && <AtmosphericSpectrum />}
            {mode === 'surface' && <SoilProbe />}
            <Section title={planet}>
              {scanning ? (
                <NoticeBox info>
                  Measurement in progress. Stay near the station.
                </NoticeBox>
              ) : (
                <Button
                  icon="search"
                  content="Start Measurement"
                  disabled={!calibrated}
                  onClick={() => act('measure')}
                />
              )}
            </Section>
          </>
        ) : (
          <Section title={planet}>
            {!!reading && (
              <>
                <NoticeBox success>
                  Reading saved. Upload it to the survey log.
                </NoticeBox>
                <Box mb={1}>{reading}</Box>
              </>
            )}
            <Button
              icon="redo"
              content="New Measurement"
              onClick={() => act('restart')}
            />
          </Section>
        )}
      </Window.Content>
    </Window>
  );
};
