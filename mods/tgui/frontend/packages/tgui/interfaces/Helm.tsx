import { useState } from 'react';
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
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts/Window';
import { HelmFlightReadouts, HelmThrustPad } from './common/HelmInstruments';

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

export const Helm = () => {
  const { act, data } = useBackend<HelmData>();
  const { connected, viewing_silicon, waypoints = [], max_x, max_y } = data;
  const [targetX, setTargetX] = useState(
    data.destination_x || data.ship_x || 1,
  );
  const [targetY, setTargetY] = useState(
    data.destination_y || data.ship_y || 1,
  );
  const [waypointName, setWaypointName] = useState('');
  const [waypointX, setWaypointX] = useState(data.ship_x || 1);
  const [waypointY, setWaypointY] = useState(data.ship_y || 1);
  const coordinateMaxX = Math.max(max_x || 1, 1);
  const coordinateMaxY = Math.max(max_y || 1, 1);

  return (
    <Window width={760} height={690}>
      <Window.Content className="BridgeConsole Helm" fitted scrollable>
        {!connected ? (
          <NoticeBox danger>
            Helm connection lost
            <Button ml={1} icon="sync" onClick={() => act('reconnect')}>
              Reconnect
            </Button>
          </NoticeBox>
        ) : (
          <>
            {Boolean(viewing_silicon) && (
              <NoticeBox danger>
                Remote AI control blocked by firewall
              </NoticeBox>
            )}
            <Stack className="Helm__sections" vertical>
              <Stack.Item>
                <Stack className="Helm__deck">
                  <Stack.Item>
                    <FlightData />
                  </Stack.Item>
                  <Stack.Item>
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

const FlightData = () => {
  const { act, data } = useBackend<HelmData>();
  const { acceleration_limit, max_speed_limit, viewing_silicon } = data;

  return (
    <Section title="Flight data">
      <HelmFlightReadouts {...data} />
      <LabeledList>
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
              width="96px"
              onChange={(value) => act('acceleration_limit', { value })}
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
              value={data.speed_limit || 0}
              minValue={0}
              maxValue={Math.max(max_speed_limit || 0, 1)}
              step={0.1}
              unit="Gm/h"
              width="96px"
              onChange={(value) => act('speed_limit', { value })}
            />
          )}
        </LabeledList.Item>
      </LabeledList>
    </Section>
  );
};

const ManualControls = () => {
  const { act, data } = useBackend<HelmData>();
  const { can_burn, manual_control, viewing_silicon } = data;

  return (
    <Section title="Manual control">
      <HelmThrustPad
        disabled={!can_burn || Boolean(viewing_silicon)}
        onDirection={(direction) =>
          direction ? act('move', { direction }) : act('brake')
        }
      />
      <Stack className="Helm__manualActions">
        <Stack.Item grow>
          <Button
            fluid
            selected={manual_control}
            disabled={viewing_silicon}
            onClick={() => act('manual_control')}
          >
            Direct control · {manual_control ? 'Engaged' : 'Disengaged'}
          </Button>
        </Stack.Item>
        <Stack.Item>
          <Button disabled={viewing_silicon} onClick={() => act('throw_off')}>
            Throw off
          </Button>
        </Stack.Item>
      </Stack>
    </Section>
  );
};

const Autopilot = (props) => {
  const { act, data } = useBackend<HelmData>();
  const { maxX, maxY, targetX, targetY, setTargetX, setTargetY } = props;
  const { has_destination, autopilot, viewing_silicon } = data;

  return (
    <Section title="Autopilot">
      <LabeledList>
        <LabeledList.Item label="Destination">
          {viewing_silicon ? (
            data.has_destination ? (
              `${data.destination_x} : ${data.destination_y}`
            ) : (
              'None'
            )
          ) : (
            <Stack className="Helm__formRow" align="center">
              <Stack.Item>
                <div
                  className="Helm__axis"
                  role="group"
                  aria-label="Destination X"
                >
                  <span>X</span>
                  <NumberInput
                    value={targetX}
                    minValue={1}
                    maxValue={maxX}
                    step={1}
                    width="60px"
                    onChange={(value) => setTargetX(value)}
                  />
                </div>
              </Stack.Item>
              <Stack.Item>
                <div
                  className="Helm__axis"
                  role="group"
                  aria-label="Destination Y"
                >
                  <span>Y</span>
                  <NumberInput
                    value={targetY}
                    minValue={1}
                    maxValue={maxY}
                    step={1}
                    width="60px"
                    onChange={(value) => setTargetY(value)}
                  />
                </div>
              </Stack.Item>
              <Stack.Item>
                <Button
                  className="Helm__setCourse"
                  icon="crosshairs"
                  onClick={() =>
                    act('set_destination', { x: targetX, y: targetY })
                  }
                >
                  Set course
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
        <LabeledList.Item label="Mode">
          <Button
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

const Navigation = (props) => {
  const { act, data } = useBackend<HelmData>();
  const { waypoints = [], maxX, maxY, name, setName, x, y, setX, setY } = props;
  const { viewing_silicon } = data;

  return (
    <Section title="Navigation data">
      <LabeledList>
        <LabeledList.Item label="Location">{data.sector}</LabeledList.Item>
        <LabeledList.Item label="Coordinates">
          {data.ship_x} : {data.ship_y}
        </LabeledList.Item>
        <LabeledList.Item label="Scan data">
          {data.sector_info}
        </LabeledList.Item>
        <LabeledList.Item label="Status">{data.landed}</LabeledList.Item>
      </LabeledList>
      {!viewing_silicon && (
        <>
          <Stack className="Helm__formRow Helm__waypointEditor" align="center">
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
                onClick={() =>
                  act('add_waypoint', {
                    name,
                    x: data.ship_x,
                    y: data.ship_y,
                  })
                }
              >
                Save current position
              </Button>
            </Stack.Item>
          </Stack>
          <Stack
            className="Helm__formRow Helm__waypointCoordinates"
            align="center"
          >
            <Stack.Item>
              <div className="Helm__axis" role="group" aria-label="Waypoint X">
                <span>X</span>
                <NumberInput
                  value={x}
                  minValue={1}
                  maxValue={maxX}
                  step={1}
                  width="60px"
                  onChange={(value) => setX(value)}
                />
              </div>
            </Stack.Item>
            <Stack.Item>
              <div className="Helm__axis" role="group" aria-label="Waypoint Y">
                <span>Y</span>
                <NumberInput
                  value={y}
                  minValue={1}
                  maxValue={maxY}
                  step={1}
                  width="60px"
                  onChange={(value) => setY(value)}
                />
              </div>
            </Stack.Item>
            <Stack.Item>
              <Button onClick={() => act('add_waypoint', { name, x, y })}>
                Add coordinates
              </Button>
            </Stack.Item>
          </Stack>
        </>
      )}
      <Table className="Helm__waypoints">
        <Table.Row header>
          <Table.Cell>Name</Table.Cell>
          <Table.Cell className="Helm__coordinates">Coordinates</Table.Cell>
          <Table.Cell collapsing>Actions</Table.Cell>
        </Table.Row>
        {waypoints.map((waypoint) => (
          <Table.Row key={waypoint.key}>
            <Table.Cell>{waypoint.name}</Table.Cell>
            <Table.Cell className="Helm__coordinates">
              {waypoint.x} : {waypoint.y}
            </Table.Cell>
            <Table.Cell collapsing>
              <div className="Helm__waypointActions">
                <Button
                  icon="location-arrow"
                  {...{ role: 'button' }}
                  aria-label="Plot course"
                  aria-disabled={Boolean(viewing_silicon)}
                  tooltip="Plot course"
                  disabled={viewing_silicon}
                  onClick={() => act('plot_waypoint', { key: waypoint.key })}
                />
                <Button
                  icon="times"
                  color="bad"
                  {...{ role: 'button' }}
                  aria-label="Remove waypoint"
                  aria-disabled={Boolean(viewing_silicon)}
                  tooltip="Remove waypoint"
                  disabled={viewing_silicon}
                  onClick={() => act('remove_waypoint', { key: waypoint.key })}
                />
              </div>
            </Table.Cell>
          </Table.Row>
        ))}
      </Table>
      {waypoints.length === 0 && (
        <Box className="Helm__empty">No saved waypoints</Box>
      )}
    </Section>
  );
};
