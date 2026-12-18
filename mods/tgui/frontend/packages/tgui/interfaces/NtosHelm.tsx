import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  Divider,
  Input,
  LabeledList,
  NoticeBox,
  NumberInput,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { type NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { sanitizeText } from '../sanitize';

type Waypoint = {
  key: string;
  name: string;
  x: number;
  y: number;
};

export type NtosHelmData = NTOSData & {
  connected: BooleanLike;
  viewing_silicon?: BooleanLike;
  has_ship_interface?: BooleanLike;
  max_x?: number;
  max_y?: number;
  sector?: string;
  sector_info?: string;
  landed?: string;
  ship_x?: number;
  ship_y?: number;
  has_destination?: BooleanLike;
  destination_x?: number;
  destination_y?: number;
  max_speed_limit?: number;
  speed_limit?: number;
  acceleration_limit?: number;
  acceleration?: number;
  heading?: number;
  autopilot?: BooleanLike;
  manual_control?: BooleanLike;
  can_burn?: BooleanLike;
  can_throw_off?: BooleanLike;
  has_pursuers?: BooleanLike;
  throw_off_cooldown?: number;
  speed?: number;
  speed_slow?: BooleanLike;
  speed_fast?: BooleanLike;
  eta?: string;
  waypoints?: Waypoint[];
};

type RouteInfo = {
  distance: number;
  bearing: number | null;
  cardinal: string | null;
};

const CARDINAL_POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;

const DIRECTIONS = [
  { direction: 9, rotation: -45, label: 'Northwest' },
  { direction: 1, rotation: 0, label: 'North' },
  { direction: 5, rotation: 45, label: 'Northeast' },
  { direction: 8, rotation: -90, label: 'West' },
  { direction: 0, rotation: 0, label: 'Brake' },
  { direction: 4, rotation: 90, label: 'East' },
  { direction: 10, rotation: -135, label: 'Southwest' },
  { direction: 2, rotation: 180, label: 'South' },
  { direction: 6, rotation: 135, label: 'Southeast' },
] as const;

const MONO_STYLE = {
  fontFamily: 'monospace',
  fontVariantNumeric: 'tabular-nums',
} as const;

function normalizeAngle(angle: number): number {
  return ((Math.round(angle) % 360) + 360) % 360;
}

function angleToCardinal(angle: number): string {
  const normalized = normalizeAngle(angle);
  return CARDINAL_POINTS[Math.round(normalized / 45) % 8];
}

function formatHeading(heading: number | undefined, isMoving: boolean): string {
  if (!isMoving) {
    return '---';
  }
  const normalized = normalizeAngle(heading ?? 0);
  return `${String(normalized).padStart(3, '0')}\u00B0 ${angleToCardinal(normalized)}`;
}

function computeRoute(
  shipX: number | undefined,
  shipY: number | undefined,
  destX: number | undefined,
  destY: number | undefined,
): RouteInfo | null {
  if (
    shipX === undefined ||
    shipY === undefined ||
    destX === undefined ||
    destY === undefined
  ) {
    return null;
  }
  const dx = destX - shipX;
  const dy = destY - shipY;
  const distance = Math.max(Math.abs(dx), Math.abs(dy));
  if (distance === 0) {
    return { distance: 0, bearing: null, cardinal: null };
  }
  const bearing = normalizeAngle((Math.atan2(dx, dy) * 180) / Math.PI);
  return {
    distance,
    bearing,
    cardinal: angleToCardinal(bearing),
  };
}

export const NtosHelm = () => {
  const { act, data } = useBackend<NtosHelmData>();
  const {
    connected,
    viewing_silicon,
    has_ship_interface = true,
    waypoints = [],
    max_x,
    max_y,
    has_destination,
    destination_x,
    destination_y,
    ship_x,
    ship_y,
  } = data;

  const [targetX, setTargetX] = useState(destination_x || ship_x || 1);
  const [targetY, setTargetY] = useState(destination_y || ship_y || 1);

  useEffect(() => {
    if (has_destination && destination_x && destination_y) {
      setTargetX(destination_x);
      setTargetY(destination_y);
    }
  }, [has_destination, destination_x, destination_y]);

  const coordinateMaxX = Math.max(max_x || 1, 1);
  const coordinateMaxY = Math.max(max_y || 1, 1);
  const isSiliconRestricted = Boolean(viewing_silicon);
  const hasInterface = Boolean(has_ship_interface);
  const controlsLocked = isSiliconRestricted || !hasInterface;

  const route = useMemo(
    () =>
      has_destination
        ? computeRoute(ship_x, ship_y, destination_x, destination_y)
        : null,
    [has_destination, ship_x, ship_y, destination_x, destination_y],
  );

  return (
    <NtosWindow title="Helm Control" width={810} height={630}>
      <NtosWindow.Content scrollable>
        <Stack fill vertical g={0.75}>
          {!hasInterface && (
            <Stack.Item>
              <NoticeBox danger mb={0}>
                Hardware Error: Ship interface card not detected. Helm controls
                are disabled.
              </NoticeBox>
            </Stack.Item>
          )}
          {!connected ? (
            <Stack.Item>
              <NoticeBox danger mb={0}>
                Helm connection lost.
                <Button ml={1} icon="sync" onClick={() => act('reconnect')}>
                  Reconnect
                </Button>
              </NoticeBox>
            </Stack.Item>
          ) : (
            <>
              {isSiliconRestricted && (
                <Stack.Item>
                  <NoticeBox danger mb={0}>
                    Remote AI systems detected. Firewall protections forbid
                    remote AI control.
                  </NoticeBox>
                </Stack.Item>
              )}

              <Stack.Item>
                <FlightDataBar />
              </Stack.Item>

              <Stack.Item>
                <Stack g={0.75}>
                  <Stack.Item grow basis={0} minWidth="360px">
                    <ManualControlPanel
                      controlsLocked={controlsLocked}
                      destinationBearing={route?.bearing ?? null}
                    />
                  </Stack.Item>
                  <Stack.Item grow basis={0}>
                    <AutopilotPanel
                      controlsLocked={controlsLocked}
                      maxX={coordinateMaxX}
                      maxY={coordinateMaxY}
                      targetX={targetX}
                      targetY={targetY}
                      setTargetX={setTargetX}
                      setTargetY={setTargetY}
                      route={route}
                    />
                  </Stack.Item>
                </Stack>
              </Stack.Item>

              <Stack.Item>
                <NavigationDataPanel />
              </Stack.Item>

              <Stack.Item grow>
                <WaypointsPanel
                  waypoints={waypoints}
                  maxX={coordinateMaxX}
                  maxY={coordinateMaxY}
                  controlsLocked={controlsLocked}
                />
              </Stack.Item>
            </>
          )}
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};

const FlightDataBar = () => {
  const { data } = useBackend<NtosHelmData>();
  const {
    speed = 0,
    speed_slow,
    speed_fast,
    heading,
    ship_x,
    ship_y,
    acceleration = 0,
    eta,
  } = data;

  const isMoving = speed > 0;
  const speedColor = !isMoving
    ? 'label'
    : speed_slow
      ? 'good'
      : speed_fast
        ? 'average'
        : undefined;

  return (
    <Section title="Flight Data">
      <Stack align="center" justify="space-between" g={1.5}>
        <Stack.Item>
          <Box color="label" fontSize={0.85}>
            Speed
          </Box>
          <Box bold fontSize={1.2} color={speedColor} style={MONO_STYLE}>
            {speed.toFixed(2)} Gm/h
          </Box>
        </Stack.Item>

        <Stack.Item align="stretch">
          <Divider vertical />
        </Stack.Item>

        <Stack.Item>
          <Box color="label" fontSize={0.85}>
            Heading
          </Box>
          <Box
            bold
            fontSize={1.2}
            color={isMoving ? undefined : 'label'}
            style={MONO_STYLE}
          >
            {formatHeading(heading, isMoving)}
          </Box>
        </Stack.Item>

        <Stack.Item align="stretch">
          <Divider vertical />
        </Stack.Item>

        <Stack.Item>
          <Box color="label" fontSize={0.85}>
            Coordinates
          </Box>
          <Box bold fontSize={1.2} style={MONO_STYLE}>
            {ship_x !== undefined && ship_y !== undefined
              ? `${ship_x} : ${ship_y}`
              : '-- : --'}
          </Box>
        </Stack.Item>

        <Stack.Item align="stretch">
          <Divider vertical />
        </Stack.Item>

        <Stack.Item>
          <Box color="label" fontSize={0.85}>
            Acceleration
          </Box>
          <Box style={MONO_STYLE}>{acceleration.toFixed(2)} Gm/h/s</Box>
        </Stack.Item>

        <Stack.Item>
          <Box color="label" fontSize={0.85}>
            Next Grid ETA
          </Box>
          <Box style={MONO_STYLE}>{eta || 'N/A'}</Box>
        </Stack.Item>
      </Stack>
    </Section>
  );
};

type NavigationCompassProps = {
  heading: number;
  isMoving: boolean;
  destinationBearing: number | null;
};

const NavigationCompass = (props: NavigationCompassProps) => {
  const { heading, isMoving, destinationBearing } = props;
  const center = 48;
  const radius = 33;

  return (
    <svg
      width="96"
      height="96"
      viewBox="0 0 96 96"
      aria-label={
        isMoving
          ? `Compass heading ${normalizeAngle(heading)} degrees`
          : 'Compass stationary'
      }
      style={{ display: 'block', flexShrink: 0 }}
    >
      <circle
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.3}
        strokeWidth={1.2}
      />

      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
        const isCardinal = deg % 90 === 0;
        const inner = isCardinal ? radius - 5 : radius - 3;
        return (
          <line
            key={deg}
            x1={center}
            y1={center - radius}
            x2={center}
            y2={center - inner}
            stroke="currentColor"
            strokeOpacity={isCardinal ? 0.6 : 0.3}
            strokeWidth={isCardinal ? 1.4 : 1}
            transform={`rotate(${deg} ${center} ${center})`}
          />
        );
      })}

      <text
        x={center}
        y={10}
        textAnchor="middle"
        fontSize="8"
        fontFamily="monospace"
        fill="currentColor"
        fillOpacity={0.85}
      >
        N
      </text>
      <text
        x={88}
        y={center + 3}
        textAnchor="middle"
        fontSize="8"
        fontFamily="monospace"
        fill="currentColor"
        fillOpacity={0.7}
      >
        E
      </text>
      <text
        x={center}
        y={92}
        textAnchor="middle"
        fontSize="8"
        fontFamily="monospace"
        fill="currentColor"
        fillOpacity={0.7}
      >
        S
      </text>
      <text
        x={8}
        y={center + 3}
        textAnchor="middle"
        fontSize="8"
        fontFamily="monospace"
        fill="currentColor"
        fillOpacity={0.7}
      >
        W
      </text>

      {destinationBearing !== null && (
        <polygon
          points={`${center},${center - radius - 1} ${center - 3.5},${center - radius - 6} ${center + 3.5},${center - radius - 6}`}
          fill="currentColor"
          fillOpacity={0.75}
          transform={`rotate(${destinationBearing} ${center} ${center})`}
        />
      )}

      {isMoving ? (
        <g transform={`rotate(${normalizeAngle(heading)} ${center} ${center})`}>
          <line
            x1={center}
            y1={center + 8}
            x2={center}
            y2={center - radius + 7}
            stroke="currentColor"
            strokeWidth={2}
          />
          <polygon
            points={`${center},${center - radius + 4} ${center - 4},${center - radius + 12} ${center + 4},${center - radius + 12}`}
            fill="currentColor"
          />
        </g>
      ) : (
        <circle
          cx={center}
          cy={center}
          r={2.5}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.6}
          strokeWidth={1.5}
        />
      )}
    </svg>
  );
};

type ManualControlPanelProps = {
  controlsLocked: boolean;
  destinationBearing: number | null;
};

const ManualControlPanel = (props: ManualControlPanelProps) => {
  const { controlsLocked, destinationBearing } = props;
  const { act, data } = useBackend<NtosHelmData>();
  const {
    can_burn,
    manual_control,
    heading = 0,
    speed = 0,
    can_throw_off = true,
    has_pursuers = true,
    throw_off_cooldown = 0,
  } = data;

  const isMoving = speed > 0;
  const thrustersReady = Boolean(can_burn) && !controlsLocked;
  const throwOffSupported = Boolean(can_throw_off);
  const throwOffOnCooldown = throw_off_cooldown > 0;
  const throwOffDisabled =
    controlsLocked || !throwOffSupported || !has_pursuers || throwOffOnCooldown;

  const throwOffTooltip = !throwOffSupported
    ? 'This vessel cannot perform throw-off maneuvers'
    : throwOffOnCooldown
      ? `Maneuver recharging (${throw_off_cooldown}s)`
      : !has_pursuers
        ? 'No vessels in close proximity'
        : 'Disengage nearby pursuing vessels';

  return (
    <Section
      title="Manual Control"
      fill
      buttons={
        <Stack align="center" g={1}>
          <Stack.Item>
            <Box
              fontSize={0.9}
              color={controlsLocked ? 'bad' : manual_control ? 'good' : 'label'}
            >
              {controlsLocked
                ? 'Locked'
                : manual_control
                  ? 'Direct: Active'
                  : 'Direct: Standby'}
            </Box>
          </Stack.Item>
          <Stack.Item>
            <Button
              selected={Boolean(manual_control)}
              disabled={controlsLocked}
              onClick={() => act('manual_control')}
            >
              {manual_control ? 'Disengage' : 'Engage'}
            </Button>
          </Stack.Item>
        </Stack>
      }
    >
      <Stack vertical justify="space-between" fill g={1}>
        <Stack.Item>
          <Stack align="center" justify="space-around" g={1.5}>
            <Stack.Item>
              <NavigationCompass
                heading={heading}
                isMoving={isMoving}
                destinationBearing={destinationBearing}
              />
            </Stack.Item>
            <Stack.Item>
              <Stack vertical align="center" g={0.5}>
                {[
                  DIRECTIONS.slice(0, 3),
                  DIRECTIONS.slice(3, 6),
                  DIRECTIONS.slice(6),
                ].map((row, rowIndex) => (
                  <Stack.Item key={rowIndex}>
                    <Stack g={0.5}>
                      {row.map(({ direction, rotation, label }) => (
                        <Stack.Item key={label}>
                          <Button
                            width="28px"
                            textAlign="center"
                            icon={direction === 0 ? 'hand-paper' : 'arrow-up'}
                            iconRotation={rotation}
                            tooltip={label}
                            disabled={!thrustersReady}
                            onClick={() =>
                              direction
                                ? act('move', { direction })
                                : act('brake')
                            }
                          />
                        </Stack.Item>
                      ))}
                    </Stack>
                  </Stack.Item>
                ))}
                <Stack.Item>
                  <Box
                    fontSize={0.85}
                    color={
                      controlsLocked ? 'bad' : can_burn ? 'good' : 'average'
                    }
                  >
                    {controlsLocked
                      ? 'Controls Locked'
                      : can_burn
                        ? 'Thrusters: Ready'
                        : 'Thrusters: Unavailable'}
                  </Box>
                </Stack.Item>
              </Stack>
            </Stack.Item>
          </Stack>
        </Stack.Item>

        <Stack.Item>
          <Divider />
          <Stack mt={0.75} align="center" justify="space-between" g={1}>
            <Stack.Item>
              <Box color="label" fontSize={0.9}>
                {!throwOffSupported
                  ? 'Throw Off: Unavailable on this hull'
                  : throwOffOnCooldown
                    ? `Throw Off: Cooldown (${throw_off_cooldown}s)`
                    : has_pursuers
                      ? 'Throw Off: Ready'
                      : 'Throw Off: No vessels nearby'}
              </Box>
            </Stack.Item>
            <Stack.Item>
              <Button
                disabled={throwOffDisabled}
                tooltip={throwOffTooltip}
                onClick={() => act('throw_off')}
              >
                {throwOffOnCooldown
                  ? `Throw Off (${throw_off_cooldown}s)`
                  : 'Throw Off'}
              </Button>
            </Stack.Item>
          </Stack>
        </Stack.Item>
      </Stack>
    </Section>
  );
};

type AutopilotPanelProps = {
  controlsLocked: boolean;
  maxX: number;
  maxY: number;
  targetX: number;
  targetY: number;
  setTargetX: (value: number) => void;
  setTargetY: (value: number) => void;
  route: RouteInfo | null;
};

const AutopilotPanel = (props: AutopilotPanelProps) => {
  const { act, data } = useBackend<NtosHelmData>();
  const {
    controlsLocked,
    maxX,
    maxY,
    targetX,
    targetY,
    setTargetX,
    setTargetY,
    route,
  } = props;
  const {
    has_destination,
    destination_x,
    destination_y,
    autopilot,
    speed_limit,
    max_speed_limit,
    acceleration_limit,
  } = data;

  return (
    <Section
      title="Autopilot"
      fill
      buttons={
        <Stack align="center" g={1}>
          <Stack.Item>
            <Box
              fontSize={0.9}
              color={controlsLocked ? 'bad' : autopilot ? 'good' : 'label'}
            >
              {autopilot ? 'Engaged' : 'Disengaged'}
            </Box>
          </Stack.Item>
          <Stack.Item>
            <Button
              selected={Boolean(autopilot)}
              disabled={!has_destination || controlsLocked}
              onClick={() => act('autopilot')}
            >
              {autopilot ? 'Disengage' : 'Engage'}
            </Button>
          </Stack.Item>
        </Stack>
      }
    >
      <LabeledList>
        <LabeledList.Item label="Destination">
          {controlsLocked ? (
            <Box style={MONO_STYLE}>
              {has_destination ? `${destination_x} : ${destination_y}` : 'None'}
            </Box>
          ) : (
            <Stack align="center" g={0.5}>
              <Stack.Item>
                <NumberInput
                  value={targetX}
                  minValue={1}
                  maxValue={maxX}
                  step={1}
                  width="54px"
                  onChange={(value) => setTargetX(value)}
                />
              </Stack.Item>
              <Stack.Item>:</Stack.Item>
              <Stack.Item>
                <NumberInput
                  value={targetY}
                  minValue={1}
                  maxValue={maxY}
                  step={1}
                  width="54px"
                  onChange={(value) => setTargetY(value)}
                />
              </Stack.Item>
              <Stack.Item>
                <Button
                  onClick={() =>
                    act('set_destination', { x: targetX, y: targetY })
                  }
                >
                  Set Course
                </Button>
              </Stack.Item>
              <Stack.Item>
                <Button
                  disabled={!has_destination}
                  onClick={() => act('clear_destination')}
                >
                  Clear
                </Button>
              </Stack.Item>
            </Stack>
          )}
        </LabeledList.Item>

        <LabeledList.Item label="Route">
          {has_destination && route ? (
            route.distance === 0 ? (
              <Box color="good">At destination</Box>
            ) : (
              <Box style={MONO_STYLE}>
                {route.distance} {route.distance === 1 ? 'grid' : 'grids'}
                {route.bearing !== null
                  ? ` \u00B7 ${String(route.bearing).padStart(3, '0')}\u00B0 ${route.cardinal}`
                  : ''}
              </Box>
            )
          ) : (
            <Box color="label">No course plotted</Box>
          )}
        </LabeledList.Item>

        <LabeledList.Item label="Speed Limit">
          {controlsLocked ? (
            <Box style={MONO_STYLE}>
              {speed_limit ? `${speed_limit} Gm/h` : 'Halted'}
            </Box>
          ) : (max_speed_limit || 0) > 0 ? (
            <Stack align="center" g={1}>
              <Stack.Item>
                <NumberInput
                  value={speed_limit || 0}
                  minValue={0}
                  maxValue={Math.max(max_speed_limit || 0, 1)}
                  step={0.1}
                  unit="Gm/h"
                  width="86px"
                  onChange={(value) => act('speed_limit', { value })}
                />
              </Stack.Item>
              {!speed_limit && (
                <Stack.Item>
                  <Box color="label" fontSize={0.9}>
                    Halted
                  </Box>
                </Stack.Item>
              )}
            </Stack>
          ) : (
            <Box color="label">Halted</Box>
          )}
        </LabeledList.Item>

        <LabeledList.Item label="Accel Limit">
          {controlsLocked ? (
            <Box style={MONO_STYLE}>{acceleration_limit || 0} Gm/h/s</Box>
          ) : (
            <NumberInput
              value={acceleration_limit || 0}
              minValue={0}
              maxValue={10}
              step={1}
              unit="Gm/h/s"
              width="86px"
              onChange={(value) => act('acceleration_limit', { value })}
            />
          )}
        </LabeledList.Item>
      </LabeledList>
    </Section>
  );
};

const NavigationDataPanel = () => {
  const { data } = useBackend<NtosHelmData>();
  const { sector, sector_info, landed, ship_x, ship_y } = data;
  const cannotLand = Boolean(
    landed && landed.toLowerCase().includes('cannot land'),
  );

  return (
    <Section title="Navigation Data">
      <LabeledList>
        <LabeledList.Item label="Location">
          <Stack align="center" justify="space-between" g={1}>
            <Stack.Item>{sector || 'Deep Space'}</Stack.Item>
            <Stack.Item>
              <Box color="label" style={MONO_STYLE}>
                {ship_x !== undefined && ship_y !== undefined
                  ? `${ship_x} : ${ship_y}`
                  : '-- : --'}
              </Box>
            </Stack.Item>
          </Stack>
        </LabeledList.Item>
        <LabeledList.Item label="Scan Data">
          {sector_info || 'Not Available'}
        </LabeledList.Item>
        <LabeledList.Item label="Landing">
          <Box color={cannotLand ? 'label' : undefined}>
            {landed || 'Not Available'}
          </Box>
        </LabeledList.Item>
      </LabeledList>
    </Section>
  );
};

type WaypointsPanelProps = {
  waypoints: Waypoint[];
  maxX: number;
  maxY: number;
  controlsLocked: boolean;
};

const WaypointsPanel = (props: WaypointsPanelProps) => {
  const { waypoints, maxX, maxY, controlsLocked } = props;
  const { act, data } = useBackend<NtosHelmData>();
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState('');
  const [x, setX] = useState(data.ship_x || 1);
  const [y, setY] = useState(data.ship_y || 1);

  const submitWaypoint = (wx: number | undefined, wy: number | undefined) => {
    const cleanName = sanitizeText(name).trim().slice(0, 40);
    act('add_waypoint', {
      name: cleanName,
      x: wx ?? 1,
      y: wy ?? 1,
    });
    setName('');
  };

  return (
    <Section
      title="Waypoints"
      fill
      buttons={
        !controlsLocked && (
          <Stack align="center" g={0.5}>
            <Stack.Item>
              <Button
                icon="save"
                tooltip="Save current ship coordinates"
                onClick={() => submitWaypoint(data.ship_x, data.ship_y)}
              >
                Save Current Position
              </Button>
            </Stack.Item>
            <Stack.Item>
              <Button
                icon={showAddForm ? 'minus' : 'plus'}
                selected={showAddForm}
                onClick={() => setShowAddForm((prev) => !prev)}
              >
                New Entry
              </Button>
            </Stack.Item>
          </Stack>
        )
      }
    >
      {showAddForm && !controlsLocked && (
        <Stack mb={1} align="center" g={0.5}>
          <Stack.Item grow>
            <Input
              fluid
              maxLength={40}
              placeholder="Waypoint name"
              value={name}
              onInput={(_e, value) => setName(value)}
              onChange={(_e, value) => setName(value)}
            />
          </Stack.Item>
          <Stack.Item>
            <NumberInput
              value={x}
              minValue={1}
              maxValue={maxX}
              step={1}
              width="54px"
              onChange={(value) => setX(value)}
            />
          </Stack.Item>
          <Stack.Item>:</Stack.Item>
          <Stack.Item>
            <NumberInput
              value={y}
              minValue={1}
              maxValue={maxY}
              step={1}
              width="54px"
              onChange={(value) => setY(value)}
            />
          </Stack.Item>
          <Stack.Item>
            <Button icon="plus" onClick={() => submitWaypoint(x, y)}>
              Add
            </Button>
          </Stack.Item>
        </Stack>
      )}

      {waypoints.length > 0 ? (
        <Table>
          <Table.Row header>
            <Table.Cell>Name</Table.Cell>
            <Table.Cell collapsing>Coordinates</Table.Cell>
            <Table.Cell collapsing textAlign="right">
              Actions
            </Table.Cell>
          </Table.Row>
          {waypoints.map((waypoint) => (
            <Table.Row key={waypoint.key}>
              <Table.Cell style={{ wordBreak: 'break-word' }}>
                {sanitizeText(waypoint.name)}
              </Table.Cell>
              <Table.Cell collapsing style={MONO_STYLE}>
                {waypoint.x} : {waypoint.y}
              </Table.Cell>
              <Table.Cell collapsing textAlign="right">
                <Button
                  tooltip="Plot course"
                  disabled={controlsLocked}
                  onClick={() => act('plot_waypoint', { key: waypoint.key })}
                >
                  Plot
                </Button>
                <Button
                  ml={0.5}
                  icon="times"
                  color="transparent"
                  tooltip="Remove waypoint"
                  disabled={controlsLocked}
                  onClick={() => act('remove_waypoint', { key: waypoint.key })}
                />
              </Table.Cell>
            </Table.Row>
          ))}
        </Table>
      ) : (
        <Box color="label">No saved navigation entries.</Box>
      )}
    </Section>
  );
};
