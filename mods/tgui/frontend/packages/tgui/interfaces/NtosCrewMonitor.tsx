import { useState } from 'react';
import {
  Box,
  Button,
  Input,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';
import { decodeHtmlEntities } from 'tgui-core/string';

import { useBackend } from '../backend';
import { NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { sanitizeText } from '../sanitize';
import { CrewMonitorMapViewport } from './common/CrewMonitorMapViewport';

const VITAL_SENSOR = 2;
const TRACKING_SENSOR = 3;
// NanoMap images are 1024 pixels across at four pixels per tile.
const MAP_TILES = 256;

type SensorColor = 'neutral' | 'good' | 'average' | 'bad' | 'highlight';

type CrewReading = {
  ref: string;
  name: string;
  assignment: string;
  rank: string;
  sensor_type: number;
  alert: BooleanLike;
  pulse?: number | string;
  true_pulse?: number;
  pulse_span?: SensorColor;
  charge?: number | string;
  charge_span?: SensorColor | 'N/A';
  pressure?: string;
  oxygenation?: string;
  oxygenation_span?: SensorColor | '';
  bodytemp?: number;
  area: string;
  x: number;
  y: number;
  z: number;
};

type Deck = {
  z: number;
  number: number;
  image: string | null;
};

export type NtosCrewMonitorData = NTOSData & {
  crewmembers: CrewReading[];
  decks: Deck[];
  host_z: number | null;
  is_ai: BooleanLike;
};

const plainText = (value: string) =>
  decodeHtmlEntities(sanitizeText(value, []));

const statusText = (reading: CrewReading) =>
  reading.alert ? 'Medical issue detected' : 'No issues detected';

const hasLocation = ({ sensor_type, x, y, z }: CrewReading) =>
  sensor_type >= TRACKING_SENSOR && x > 0 && y > 0 && z > 0;

const mapPoint = ({ x, y }: CrewReading) => ({
  x: (x - 0.5) / MAP_TILES,
  y: 1 - (y - 0.5) / MAP_TILES,
});

const canShowOnMap = (reading: CrewReading, decks: Deck[]) =>
  hasLocation(reading) &&
  reading.x <= MAP_TILES &&
  reading.y <= MAP_TILES &&
  decks.some(({ z, image }) => z === reading.z && image);

export const NtosCrewMonitor = () => {
  const { act, data } = useBackend<NtosCrewMonitorData>();
  const [showMap, setShowMap] = useState(false);
  const [search, setSearch] = useState('');
  const [alertsOnly, setAlertsOnly] = useState(false);
  const [selectedZ, setSelectedZ] = useState<number>();
  const [selectedRef, setSelectedRef] = useState<string>();
  const [focusedRef, setFocusedRef] = useState<string>();
  const { crewmembers = [], decks = [], host_z, is_ai } = data;
  const query = search.trim().toLowerCase();
  const alertCount = crewmembers.filter(({ alert }) => alert).length;
  const visibleCrew = crewmembers
    .filter(
      ({ alert, name, assignment, area }) =>
        (!alertsOnly || alert) &&
        (!query ||
          [name, assignment, area].some((value) =>
            plainText(value).toLowerCase().includes(query),
          )),
    )
    .sort((a, b) => Number(Boolean(b.alert)) - Number(Boolean(a.alert)));

  return (
    <NtosWindow width={820} height={720}>
      <NtosWindow.Content scrollable>
        <Section
          title="Crew Sensors"
          buttons={
            <>
              <Button
                icon="list"
                selected={!showMap}
                onClick={() => setShowMap(false)}
              >
                List
              </Button>
              <Button
                icon="map-location-dot"
                selected={showMap}
                onClick={() => setShowMap(true)}
              >
                Map
              </Button>
            </>
          }
        >
          {showMap ? (
            <CrewTrackerMap
              decks={decks}
              preferredDeck={selectedZ ?? host_z}
              readings={crewmembers}
              selectedRef={selectedRef}
              focusedRef={focusedRef}
              onSelectDeck={(z) => {
                setSelectedZ(z);
                setSelectedRef(undefined);
                setFocusedRef(undefined);
              }}
              onSelectSignal={setSelectedRef}
              onTrack={is_ai ? (ref) => act('track', { ref }) : undefined}
            />
          ) : (
            <>
              <Box
                mb={1}
                style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}
              >
                <Box style={{ flex: '1 1 16rem' }}>
                  <Input
                    fluid
                    placeholder="Search name, job, or area"
                    value={search}
                    onInput={(_, value) => setSearch(value)}
                    onChange={(_, value) => setSearch(value)}
                  />
                </Box>
                <Button
                  icon="circle-exclamation"
                  color={alertCount ? 'bad' : undefined}
                  selected={alertsOnly}
                  onClick={() => setAlertsOnly(!alertsOnly)}
                >
                  Alerts ({alertCount})
                </Button>
              </Box>
              {visibleCrew.length ? (
                <Box
                  style={{
                    display: 'grid',
                    gridTemplateColumns:
                      'repeat(auto-fit, minmax(min(100%, 19rem), 1fr))',
                    gap: '0.5rem',
                  }}
                >
                  {visibleCrew.map((reading) => (
                    <Section key={reading.ref} title={plainText(reading.name)}>
                      <Stack vertical>
                        <Stack.Item>
                          <Box>{plainText(reading.assignment)}</Box>
                          <Box color={reading.alert ? 'bad' : undefined}>
                            {statusText(reading)}
                          </Box>
                        </Stack.Item>
                        {reading.sensor_type >= VITAL_SENSOR && (
                          <Stack.Item>
                            <Vitals
                              reading={reading}
                              deckNumber={
                                decks.find(({ z }) => z === reading.z)?.number
                              }
                            />
                          </Stack.Item>
                        )}
                        {(canShowOnMap(reading, decks) || Boolean(is_ai)) && (
                          <Stack.Item>
                            {canShowOnMap(reading, decks) && (
                              <Button
                                icon="location-dot"
                                onClick={() => {
                                  setSelectedZ(reading.z);
                                  setSelectedRef(reading.ref);
                                  setFocusedRef(reading.ref);
                                  setShowMap(true);
                                }}
                              >
                                Show on map
                              </Button>
                            )}
                            {Boolean(is_ai) && (
                              <Button
                                icon="crosshairs"
                                disabled={!hasLocation(reading)}
                                onClick={() =>
                                  act('track', { ref: reading.ref })
                                }
                              >
                                Track
                              </Button>
                            )}
                          </Stack.Item>
                        )}
                      </Stack>
                    </Section>
                  ))}
                </Box>
              ) : (
                <NoticeBox info>
                  {crewmembers.length
                    ? 'No sensors match the current filters'
                    : 'No active suit sensors in range'}
                </NoticeBox>
              )}
            </>
          )}
        </Section>
      </NtosWindow.Content>
    </NtosWindow>
  );
};

const Vitals = ({
  reading,
  deckNumber,
}: {
  reading: CrewReading;
  deckNumber?: number;
}) => {
  const {
    area,
    bodytemp,
    charge,
    charge_span,
    oxygenation,
    oxygenation_span,
    pressure,
    pulse,
    pulse_span,
    true_pulse,
    x,
    y,
    z,
  } = reading;
  const hasCharge = pulse === 'N/A' && charge_span && charge_span !== 'N/A';
  const level =
    deckNumber === undefined ? `Z level ${z}` : `Deck ${deckNumber}`;

  return (
    <LabeledList>
      {hasCharge ? (
        <LabeledList.Item label="Charge" color={charge_span}>
          {typeof charge === 'number' ? `${charge}%` : charge}
        </LabeledList.Item>
      ) : (
        <LabeledList.Item label="Pulse" color={pulse_span}>
          {pulse ?? 'N/A'}
          {pulse !== undefined && pulse !== 'N/A' && true_pulse !== -1
            ? ' bpm'
            : ''}
        </LabeledList.Item>
      )}
      <LabeledList.Item label="BP">
        {pressure ?? 'N/A'}
        {oxygenation && (
          <>
            {' ('}
            <Box inline color={oxygenation_span || undefined}>
              {oxygenation}
            </Box>
            {' oxygenation)'}
          </>
        )}
      </LabeledList.Item>
      <LabeledList.Item label="Temp">
        {bodytemp === undefined ? 'N/A' : `${bodytemp.toFixed(1)} °C`}
      </LabeledList.Item>
      <LabeledList.Item label="Location">
        {hasLocation(reading)
          ? `${plainText(area)}, ${level} (${x}, ${y})`
          : 'Not Available'}
      </LabeledList.Item>
    </LabeledList>
  );
};

const CrewTrackerMap = (props: {
  decks: Deck[];
  preferredDeck: number | null;
  readings: CrewReading[];
  selectedRef?: string;
  focusedRef?: string;
  onSelectDeck: (z: number) => void;
  onSelectSignal: (ref: string) => void;
  onTrack?: (ref: string) => void;
}) => {
  const {
    decks,
    preferredDeck,
    readings,
    selectedRef,
    focusedRef,
    onSelectDeck,
    onSelectSignal,
    onTrack,
  } = props;
  const orderedDecks = [...decks].sort((a, b) => a.number - b.number);
  const deck = decks.find(({ z }) => z === preferredDeck) ?? orderedDecks[0];

  if (!deck) {
    return <NoticeBox info>No deck maps are configured</NoticeBox>;
  }

  const signals = readings.filter((reading) => canShowOnMap(reading, decks));
  const markers = signals.filter(({ z }) => z === deck.z);
  const selected = markers.find(({ ref }) => ref === selectedRef);
  const focused = markers.find(({ ref }) => ref === focusedRef);

  return (
    <Stack vertical>
      <Stack.Item>
        <Box inline bold mr={1}>
          Deck
        </Box>
        {orderedDecks.map(({ z, number, image }) => {
          const count = signals.filter((signal) => signal.z === z).length;
          return (
            <Button
              key={z}
              selected={z === deck.z}
              aria-label={`Deck ${number}`}
              tooltip={
                image ? `${count} tracking signals` : 'Map image unavailable'
              }
              onClick={() => onSelectDeck(z)}
            >
              {number}
              {count > 0 && ` (${count})`}
            </Button>
          );
        })}
      </Stack.Item>
      {deck.image ? (
        <>
          <Stack.Item>
            <CrewMonitorMapViewport
              key={deck.image}
              image={deck.image}
              deck={deck.number}
              focus={focused && mapPoint(focused)}
            >
              {markers.map((reading) => (
                <MapMarker
                  key={reading.ref}
                  reading={reading}
                  selected={selected?.ref === reading.ref}
                  onSelect={() => onSelectSignal(reading.ref)}
                />
              ))}
            </CrewMonitorMapViewport>
          </Stack.Item>
          <Stack.Item>
            {selected ? (
              <Stack align="center" justify="space-between">
                <Stack.Item grow>
                  <Box bold>{plainText(selected.name)}</Box>
                  <Box color="label">
                    {plainText(selected.assignment)} ·{' '}
                    {plainText(selected.area)} ({selected.x}, {selected.y})
                  </Box>
                  <Box color={selected.alert ? 'bad' : 'label'}>
                    {statusText(selected)}
                  </Box>
                </Stack.Item>
                {onTrack && (
                  <Stack.Item>
                    <Button
                      icon="crosshairs"
                      onClick={() => onTrack(selected.ref)}
                    >
                      Track
                    </Button>
                  </Stack.Item>
                )}
              </Stack>
            ) : (
              <Box color="label">
                {markers.length
                  ? `${markers.length} tracking signals on this deck`
                  : 'No tracking signals on this deck'}
              </Box>
            )}
          </Stack.Item>
        </>
      ) : (
        <Stack.Item>
          <NoticeBox info>No map image is available for this deck</NoticeBox>
        </Stack.Item>
      )}
    </Stack>
  );
};

const MapMarker = ({
  reading,
  selected,
  onSelect,
}: {
  reading: CrewReading;
  selected: boolean;
  onSelect: () => void;
}) => {
  const { x, y, name, assignment, rank, area, alert } = reading;
  const point = mapPoint(reading);
  const role =
    rank && rank !== assignment ? `${assignment} / ${rank}` : assignment;
  const tooltip = `${plainText(name)} (${plainText(role)}) — ${statusText(reading)} — ${plainText(area)} (${x}, ${y})`;

  return (
    <Box
      style={{
        position: 'absolute',
        left: `${point.x * 100}%`,
        top: `${point.y * 100}%`,
        transform: 'translate(-50%, -50%)',
        zIndex: selected ? 1 : undefined,
        outline: selected ? '2px solid currentColor' : undefined,
      }}
    >
      <Button
        icon={alert ? 'circle-exclamation' : 'location-dot'}
        color={alert ? 'bad' : 'good'}
        aria-label={tooltip}
        tooltip={tooltip}
        m={0}
        onClick={onSelect}
      />
    </Box>
  );
};
