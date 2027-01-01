import { useBackend } from '../backend';
import {
  Box,
  Button,
  Collapsible,
  LabeledList,
  NoticeBox,
  Section,
} from '../components';
import { Window } from '../layouts';
import { XenofloraSample } from './common/XenofloraSample';

const MISSING_READING = 'Awaiting measurement';

const formatGravity = (gravity) => {
  if (typeof gravity !== 'number') {
    return MISSING_READING;
  }
  const movement =
    gravity < 1
      ? ' (easier movement)'
      : gravity > 1
        ? ' (harder movement)'
        : '';
  return gravity + ' g' + movement;
};

const PlanetRecord = (props, context) => {
  const { planet, canManageSurvey } = props;
  const { flora_reports, flora_target } = planet;
  const { act } = useBackend(context);
  return (
    <Section title={planet.name + ' (' + planet.coordinates + ')'}>
      <LabeledList>
        <LabeledList.Item label="Gravity">
          {formatGravity(planet.gravity)}
        </LabeledList.Item>
        <LabeledList.Item label="Atmosphere">
          {planet.atmosphere || MISSING_READING}
        </LabeledList.Item>
        <LabeledList.Item label="Surface">
          {planet.surface || MISSING_READING}
        </LabeledList.Item>
        <LabeledList.Item label="Grant">
          {planet.grant_paid ? (
            <Box color="good">Paid to the department</Box>
          ) : planet.complete ? (
            <Button
              icon="check"
              content="Claim Grant"
              disabled={!canManageSurvey}
              tooltip={
                !canManageSurvey ? 'Expedition access required' : undefined
              }
              onClick={() => act('claim', { ref: planet.ref })}
            />
          ) : (
            'Atmosphere, surface, and gravity readings are required'
          )}
        </LabeledList.Item>
        <LabeledList.Item label="Xenoflora">
          {flora_target
            ? flora_reports.length >= flora_target
              ? 'Objective complete (' + flora_reports.length + ' reports)'
              : flora_reports.length +
                ' / ' +
                flora_target +
                ' reports published'
            : 'No native flora detected'}
        </LabeledList.Item>
      </LabeledList>
      {!!flora_reports.length && (
        <Box mt={1}>
          {flora_reports.map((report) => (
            <Collapsible
              key={report.id}
              title={report.species + ' (' + report.terrain + ')'}
            >
              <XenofloraSample sample={report} />
            </Collapsible>
          ))}
        </Box>
      )}
    </Section>
  );
};

export const PlanetarySurvey = (props, context) => {
  const { act, data } = useBackend(context);
  const {
    authorized,
    can_manage_survey,
    can_shutdown,
    connected,
    grant,
    planets,
  } = data;
  return (
    <Window width={560} height={560}>
      <Window.Content scrollable>
        <Section
          title="Field Objectives"
          buttons={
            <>
              <Button
                icon="minus"
                tooltip="Return to NTOS"
                onClick={() => act('minimize')}
              />
              <Button
                icon="times"
                tooltip="Exit Survey"
                onClick={() => act('exit')}
              />
              {!!can_shutdown && (
                <Button
                  icon="power-off"
                  tooltip="Shut Down NTOS"
                  onClick={() => act('shutdown')}
                />
              )}
            </>
          }
        >
          <Box as="ol" mt={0}>
            <li>
              Load the planetary survey crate from expedition storage onto the
              shuttle.
            </li>
            <li>
              Secure the stations with a wrench on the exoplanet. Place the
              atmospheric analysis station and gravimeter outdoors. Place the
              spectrometer on natural terrain or next to a rock outcrop.
            </li>
            <li>
              Open each panel with an empty hand, calibrate the station, and
              start the measurement.
            </li>
            <li>
              Stand next to the stations and upload the readings over NTNet.
              Unbolt and transport the stations if the site is out of network
              range.
            </li>
          </Box>
          <Button
            icon="upload"
            content="Upload Readings"
            disabled={!connected || !can_manage_survey}
            tooltip={
              authorized && !can_manage_survey
                ? 'Expedition access required'
                : undefined
            }
            onClick={() => act('upload')}
          />
        </Section>
        <Section title="Xenoflora Objectives">
          <Box as="ol" mt={0} mb={0}>
            <li>
              Use sampling vials from the survey crate on wild native plants.
              Look for different species and terrain types.
            </li>
            <li>
              Bring the sealed vials to the Xenoflora Lab on the Sierra's first
              deck for analysis and publication.
            </li>
          </Box>
        </Section>
        {!authorized ? (
          <NoticeBox warning>
            Expedition or xenobiology access is required to open the survey log.
          </NoticeBox>
        ) : !connected ? (
          <NoticeBox warning>
            Connect to NTNet to open the shared survey log and claim grants.
          </NoticeBox>
        ) : !planets.length ? (
          <NoticeBox info>
            The survey log has no known exoplanets yet.
          </NoticeBox>
        ) : (
          <>
            {planets.map((planet) => (
              <PlanetRecord
                key={planet.ref}
                planet={planet}
                canManageSurvey={can_manage_survey}
              />
            ))}
            <NoticeBox info>
              The expedition department receives {grant} thalers per completed
              survey.
            </NoticeBox>
          </>
        )}
      </Window.Content>
    </Window>
  );
};
