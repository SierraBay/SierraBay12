import { useBackend, useLocalState } from '../backend';
import {
  Box,
  Button,
  Input,
  LabeledList,
  NoticeBox,
  NumberInput,
  Section,
  Stack,
  Table,
} from '../components';
import { Window } from '../layouts';

type Waypoint = {
  key: string;
  name: string;
  x: number;
  y: number;
};

type HelmData = {
  connected: boolean;
  viewing_silicon: boolean;
  max_x: number;
  max_y: number;
  sector?: string;
  sector_info?: string;
  landed?: string;
  ship_x?: number;
  ship_y?: number;
  has_destination?: boolean;
  destination_x?: number;
  destination_y?: number;
  max_speed_limit?: number;
  speed_limit?: number;
  acceleration_limit?: number;
  acceleration?: number;
  heading?: number;
  autopilot?: boolean;
  manual_control?: boolean;
  can_burn?: boolean;
  speed?: number;
  speed_slow?: boolean;
  speed_fast?: boolean;
  eta?: string;
  waypoints?: Waypoint[];
};

const DIRECTIONS = [
  { direction: 9, icon: 'arrow-up-left', label: 'Northwest' },
  { direction: 1, icon: 'arrow-up', label: 'North' },
  { direction: 5, icon: 'arrow-up-right', label: 'Northeast' },
  { direction: 8, icon: 'arrow-left', label: 'West' },
  { direction: 0, icon: 'hand-paper', label: 'Brake' },
  { direction: 4, icon: 'arrow-right', label: 'East' },
  { direction: 10, icon: 'arrow-down-left', label: 'Southwest' },
  { direction: 2, icon: 'arrow-down', label: 'South' },
  { direction: 6, icon: 'arrow-down-right', label: 'Southeast' },
];

export const Helm = (_, context) => {
  const { act, data } = useBackend<HelmData>(context);
  const {
    connected,
    viewing_silicon,
    waypoints = [],
    max_x,
    max_y,
  } = data;
  const [targetX, setTargetX] = useLocalState(
    context,
    'targetX',
    data.destination_x || data.ship_x || 1
  );
  const [targetY, setTargetY] = useLocalState(
    context,
    'targetY',
    data.destination_y || data.ship_y || 1
  );
  const [waypointName, setWaypointName] = useLocalState(
    context,
    'waypointName',
    ''
  );
  const [waypointX, setWaypointX] = useLocalState(
    context,
    'waypointX',
    data.ship_x || 1
  );
  const [waypointY, setWaypointY] = useLocalState(
    context,
    'waypointY',
    data.ship_y || 1
  );
  const coordinateMaxX = Math.max(max_x || 1, 1);
  const coordinateMaxY = Math.max(max_y || 1, 1);

  return (
    <Window width={760} height={690}>
      <Window.Content scrollable>
        {!connected ? (
          <NoticeBox danger>
            Helm connection lost.
            <Button ml={1} icon="sync" onClick={() => act('reconnect')}>
              Reconnect
            </Button>
          </NoticeBox>
        ) : (
          <>
            {Boolean(viewing_silicon) && (
              <NoticeBox danger>
                Remote AI systems detected. Firewall protections forbid remote
                AI control.
              </NoticeBox>
            )}
            <Stack fill vertical>
              <Stack.Item>
                <Stack>
                  <Stack.Item grow basis={0}>
                    <FlightData />
                  </Stack.Item>
                  <Stack.Item grow basis={0}>
                    <ManualControls />
                  </Stack.Item>
                </Stack>
              </Stack.Item>
              <Stack.Item>
                <Autopilot
                  maxX={coordinateMaxX}
                  maxY={coordinateMaxY}
                  targetX={targetX}
                  targetY={targetY}
                  setTargetX={setTargetX}
                  setTargetY={setTargetY}
                />
              </Stack.Item>
              <Stack.Item>
                <Navigation
                  waypoints={waypoints}
                  maxX={coordinateMaxX}
                  maxY={coordinateMaxY}
                  name={waypointName}
                  setName={setWaypointName}
                  x={waypointX}
                  y={waypointY}
                  setX={setWaypointX}
                  setY={setWaypointY}
                />
              </Stack.Item>
            </Stack>
          </>
        )}
      </Window.Content>
    </Window>
  );
};

const FlightData = (_, context) => {
  const { act, data } = useBackend<HelmData>(context);
  const {
    speed,
    speed_slow,
    speed_fast,
    acceleration_limit,
    max_speed_limit,
    viewing_silicon,
  } = data;

  return (
    <Section title="Flight Data">
      <LabeledList>
        <LabeledList.Item label="ETA to next grid">{data.eta}</LabeledList.Item>
        <LabeledList.Item label="Speed">
          <Box color={speed_slow ? 'good' : speed_fast ? 'average' : undefined}>
            {speed} Gm/h
          </Box>
        </LabeledList.Item>
        <LabeledList.Item label="Acceleration">
          {data.acceleration} Gm/h
        </LabeledList.Item>
        <LabeledList.Item label="Heading">{data.heading}&deg;</LabeledList.Item>
        <LabeledList.Item label="Acceleration limiter">
          {viewing_silicon ? (
            `${acceleration_limit || 0} Gm/h`
          ) : (
            <NumberInput
              value={acceleration_limit || 0}
              minValue={0}
              maxValue={10}
              step={1}
              unit="Gm/h"
              width="90px"
              onChange={(e, value) => act('acceleration_limit', { value })}
            />
          )}
        </LabeledList.Item>
        <LabeledList.Item label="Autopilot speed limit">
          {viewing_silicon && data.speed_limit
            ? `${data.speed_limit} Gm/h`
            : !data.speed_limit
              ? 'Halted'
              : null}
          {Boolean(!viewing_silicon && (max_speed_limit || 0) > 0) && (
            <NumberInput
              ml={1}
              value={data.speed_limit || 0}
              minValue={0}
              maxValue={Math.max(max_speed_limit || 0, 1)}
              step={0.1}
              unit="Gm/h"
              width="90px"
              onChange={(e, value) => act('speed_limit', { value })}
            />
          )}
        </LabeledList.Item>
      </LabeledList>
    </Section>
  );
};

const ManualControls = (_, context) => {
  const { act, data } = useBackend<HelmData>(context);
  const { can_burn, manual_control, viewing_silicon } = data;

  return (
    <Section title="Manual Control">
      <Stack vertical align="center">
        {[
          DIRECTIONS.slice(0, 3),
          DIRECTIONS.slice(3, 6),
          DIRECTIONS.slice(6),
        ].map((row, rowIndex) => (
            <Stack.Item key={rowIndex}>
              <Stack>
                {row.map(({ direction, icon, label }) => (
                  <Stack.Item key={label}>
                    <Button
                      icon={icon}
                      tooltip={label}
                      disabled={!can_burn || viewing_silicon}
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
      </Stack>
      <Stack mt={1}>
        <Stack.Item grow>
          <Button
            fluid
            icon="shuffle"
            selected={manual_control}
            disabled={viewing_silicon}
            onClick={() => act('manual_control')}
          >
            Direct Control: {manual_control ? 'Engaged' : 'Disengaged'}
          </Button>
        </Stack.Item>
        <Stack.Item>
          <Button
            icon="circle-arrow-down"
            disabled={viewing_silicon}
            onClick={() => act('throw_off')}
          >
            Throw Off
          </Button>
        </Stack.Item>
      </Stack>
    </Section>
  );
};

const Autopilot = (props, context) => {
  const { act, data } = useBackend<HelmData>(context);
  const { maxX, maxY, targetX, targetY, setTargetX, setTargetY } = props;
  const { has_destination, autopilot, viewing_silicon } = data;

  return (
    <Section title="Autopilot">
      <LabeledList>
        <LabeledList.Item label="Destination">
          {viewing_silicon ? (
            <>
              {data.has_destination
                ? `${data.destination_x} : ${data.destination_y}`
                : 'None'}
            </>
          ) : (
            <Stack align="center">
              <Stack.Item>
                <NumberInput
                  value={targetX}
                  minValue={1}
                  maxValue={maxX}
                  width="70px"
                  onChange={(e, value) => setTargetX(value)}
                />
              </Stack.Item>
              <Stack.Item>:</Stack.Item>
              <Stack.Item>
                <NumberInput
                  value={targetY}
                  minValue={1}
                  maxValue={maxY}
                  width="70px"
                  onChange={(e, value) => setTargetY(value)}
                />
              </Stack.Item>
              <Stack.Item>
                <Button
                  icon="crosshairs"
                  onClick={() =>
                    act('set_destination', { x: targetX, y: targetY })
                  }
                >
                  Set Course
                </Button>
              </Stack.Item>
              <Stack.Item>
                <Button
                  icon="times"
                  disabled={!has_destination}
                  onClick={() => act('clear_destination')}
                >
                  Clear
                </Button>
              </Stack.Item>
            </Stack>
          )}
        </LabeledList.Item>
        <LabeledList.Item label="Autopilot">
          <Button
            icon="gear"
            selected={autopilot}
            disabled={!has_destination || viewing_silicon}
            onClick={() => act('autopilot')}
          >
            {autopilot ? 'Engaged' : 'Disengaged'}
          </Button>
        </LabeledList.Item>
      </LabeledList>
    </Section>
  );
};

const Navigation = (props, context) => {
  const { act, data } = useBackend<HelmData>(context);
  const { waypoints = [], maxX, maxY, name, setName, x, y, setX, setY } = props;
  const { viewing_silicon } = data;

  return (
    <Section title="Navigation Data">
      <LabeledList>
        <LabeledList.Item label="Location">{data.sector}</LabeledList.Item>
        <LabeledList.Item label="Coordinates">
          {data.ship_x} : {data.ship_y}
        </LabeledList.Item>
        <LabeledList.Item label="Scan Data">{data.sector_info}</LabeledList.Item>
        <LabeledList.Item label="Status">{data.landed}</LabeledList.Item>
      </LabeledList>
      {!viewing_silicon && (
        <>
          <Stack mt={1} align="center">
            <Stack.Item grow>
              <Input
                fluid
                maxLength={40}
                placeholder="Waypoint name"
                value={name}
                onInput={(e, value) => setName(value)}
                onChange={(e, value) => setName(value)}
              />
            </Stack.Item>
            <Stack.Item>
              <Button
                icon="save"
                onClick={() =>
                  act('add_waypoint', {
                    name,
                    x: data.ship_x,
                    y: data.ship_y,
                  })
                }
              >
                Save Current Position
              </Button>
            </Stack.Item>
          </Stack>
          <Stack mt={0.5} align="center">
            <Stack.Item>
              <NumberInput
                value={x}
                minValue={1}
                maxValue={maxX}
                width="70px"
                onChange={(e, value) => setX(value)}
              />
            </Stack.Item>
            <Stack.Item>:</Stack.Item>
            <Stack.Item>
              <NumberInput
                value={y}
                minValue={1}
                maxValue={maxY}
                width="70px"
                onChange={(e, value) => setY(value)}
              />
            </Stack.Item>
            <Stack.Item>
              <Button
                icon="plus"
                onClick={() => act('add_waypoint', { name, x, y })}
              >
                Add Coordinates
              </Button>
            </Stack.Item>
          </Stack>
        </>
      )}
      <Table mt={1}>
        <Table.Row header>
          <Table.Cell>Name</Table.Cell>
          <Table.Cell>Coordinates</Table.Cell>
          <Table.Cell collapsing>Actions</Table.Cell>
        </Table.Row>
        {waypoints.map((waypoint) => (
          <Table.Row key={waypoint.key}>
            <Table.Cell>{waypoint.name}</Table.Cell>
            <Table.Cell>
              {waypoint.x} : {waypoint.y}
            </Table.Cell>
            <Table.Cell collapsing>
              <Button
                icon="location-arrow"
                tooltip="Plot course"
                disabled={viewing_silicon}
                onClick={() => act('plot_waypoint', { key: waypoint.key })}
              />
              <Button
                icon="times"
                color="bad"
                tooltip="Remove waypoint"
                disabled={viewing_silicon}
                onClick={() => act('remove_waypoint', { key: waypoint.key })}
              />
            </Table.Cell>
          </Table.Row>
        ))}
      </Table>
      {waypoints.length === 0 && (
        <Box mt={1} color="label">
          No saved navigation entries.
        </Box>
      )}
    </Section>
  );
};
