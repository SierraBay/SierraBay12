import { Fragment, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Collapsible,
  ColorBox,
  Icon,
  Input,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type GpsSignal = {
  gps_ref: string;
  gps_tag: string;
  is_special_gps_marker: boolean;
  being_tracked: boolean;
  showing_label: boolean;
  color: string;
  area_name: string;
  direction: string;
  degrees: number;
  distX: number;
  distY: number;
  distance: number;
  local: boolean;
  x: number;
  y: number;
  z: number;
};

type GpsData = {
  tracking?: boolean;
  emped?: boolean;
  gps_tag?: string;
  my_area_name?: string;
  hide_signal?: boolean;
  can_hide_signal?: boolean;
  has_location?: boolean;
  curr_x?: number;
  curr_y?: number;
  curr_z?: number;
  local_mode?: boolean;
  gps_list?: GpsSignal[];
};

const WAYPOINT_COLORS = ['#00ffff', '#79ff79', '#ffb759', '#ff5555', '#c77dff'];

function distanceOpacity(distance: number): number {
  return Math.max(0.4, Math.min(1, 1.2 / Math.log(Math.E + distance / 20)));
}

const SignalTable = (props: { signals: GpsSignal[] }) => {
  const { act } = useBackend<GpsData>();
  const { signals } = props;

  if (signals.length === 0) {
    return (
      <Box color="label" py={0.25}>
        None found.
      </Box>
    );
  }

  return (
    <Table>
      <Table.Row header>
        <Table.Cell>Tag / Area</Table.Cell>
        <Table.Cell width="78px">Dir</Table.Cell>
        <Table.Cell width="70px">Coords</Table.Cell>
        <Table.Cell width="74px" />
      </Table.Row>
      {signals.map((sig) => (
        <Fragment key={sig.gps_ref}>
          <Table.Row className="candystripe">
            <Table.Cell style={{ overflowWrap: 'anywhere' }}>
              {sig.being_tracked && <ColorBox color={sig.color} mr={0.5} />}
              <Box inline bold>
                {sig.gps_tag}
              </Box>{' '}
              <Box inline color="label" fontSize={0.9}>
                {sig.area_name}
              </Box>
            </Table.Cell>
            <Table.Cell
              width="78px"
              opacity={sig.local ? distanceOpacity(sig.distance) : 0.65}
            >
              {sig.local ? (
                <>
                  <Icon name="arrow-up" rotation={sig.degrees} mr={0.4} />
                  {sig.direction} {sig.distance}m
                </>
              ) : (
                `Z${sig.z}`
              )}
            </Table.Cell>
            <Table.Cell width="70px" fontFamily="monospace" fontSize={0.9}>
              {sig.is_special_gps_marker && !sig.local
                ? `Z-Lvl ${sig.z}`
                : `${sig.x}, ${sig.y}`}
            </Table.Cell>
            <Table.Cell width="74px" textAlign="right">
              <Button
                width="68px"
                textAlign="center"
                selected={sig.being_tracked}
                onClick={() =>
                  act(sig.being_tracked ? 'stop_track' : 'start_track', {
                    ref: sig.gps_ref,
                  })
                }
              >
                {sig.being_tracked ? 'Tracking' : 'Track'}
              </Button>
            </Table.Cell>
          </Table.Row>
          {sig.being_tracked && (
            <Table.Row>
              <Table.Cell colSpan={4}>
                <Stack align="center" g={0.35} py={0.2} wrap>
                  {WAYPOINT_COLORS.map((hex) => (
                    <Stack.Item key={hex}>
                      <Button
                        width="22px"
                        height="20px"
                        textAlign="center"
                        p={0}
                        tooltip={`Set color ${hex}`}
                        onClick={() =>
                          act('track_color', {
                            ref: sig.gps_ref,
                            color: hex,
                          })
                        }
                      >
                        <ColorBox
                          color={hex}
                          style={{ verticalAlign: 'middle' }}
                        />
                      </Button>
                    </Stack.Item>
                  ))}
                  <Stack.Item>
                    <Button
                      width="22px"
                      textAlign="center"
                      icon="palette"
                      tooltip="Pick custom color"
                      onClick={() => act('track_color', { ref: sig.gps_ref })}
                    />
                  </Stack.Item>
                  <Stack.Item>
                    <Button
                      selected={sig.showing_label}
                      onClick={() => act('track_label', { ref: sig.gps_ref })}
                    >
                      {sig.showing_label ? 'Label On' : 'Label Off'}
                    </Button>
                  </Stack.Item>
                </Stack>
              </Table.Cell>
            </Table.Row>
          )}
        </Fragment>
      ))}
    </Table>
  );
};

/**
 * Adapted from /tg/station Gps.tsx (Table + candystripe + rotated directional
 * arrow with distance-based opacity + search) and Goonstation GPS.tsx
 * (Collapsible signal groups).
 */
export const Gps = () => {
  const { act, data } = useBackend<GpsData>();
  const {
    tracking = false,
    emped = false,
    gps_tag = 'GEN0',
    my_area_name = 'Unknown Area',
    hide_signal = false,
    can_hide_signal = false,
    has_location = true,
    curr_x = 0,
    curr_y = 0,
    curr_z = 0,
    local_mode = false,
    gps_list = [],
  } = data;

  const [tagDraft, setTagDraft] = useState(gps_tag);
  const [query, setQuery] = useState('');

  useEffect(() => {
    setTagDraft(gps_tag);
  }, [gps_tag]);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredSignals = normalizedQuery
    ? gps_list.filter(
        (sig) =>
          sig.gps_tag.toLowerCase().includes(normalizedQuery) ||
          sig.area_name.toLowerCase().includes(normalizedQuery),
      )
    : gps_list;

  const sorted = [...filteredSignals].sort((a, b) => {
    if (a.local !== b.local) return a.local ? -1 : 1;
    if (a.local && a.distance !== b.distance) return a.distance - b.distance;
    return a.gps_tag.localeCompare(b.gps_tag);
  });

  const trackedSignals = sorted.filter((s) => s.being_tracked);
  const beaconSignals = sorted.filter(
    (s) => !s.being_tracked && s.is_special_gps_marker,
  );
  const deviceSignals = sorted.filter(
    (s) => !s.being_tracked && !s.is_special_gps_marker,
  );

  const activeHeight = can_hide_signal ? 520 : 490;

  return (
    <Window
      width={tracking && !emped ? 430 : 360}
      height={tracking && !emped ? activeHeight : 145}
    >
      <Window.Content>
        <Stack vertical fill>
          <Stack.Item>
            <Section
              title="Control"
              buttons={
                <Button
                  icon="power-off"
                  selected={tracking && !emped}
                  disabled={emped}
                  onClick={() => act('toggle_power')}
                >
                  {tracking && !emped ? 'On' : 'Off'}
                </Button>
              }
            >
              {emped ? (
                <NoticeBox danger>
                  Signal processor disrupted by electromagnetic pulse.
                </NoticeBox>
              ) : !tracking ? (
                <Box color="label">
                  GPS transponder offline. Switch on to scan and broadcast.
                </Box>
              ) : (
                <LabeledList>
                  <LabeledList.Item label="Location">
                    {has_location ? (
                      <>
                        {my_area_name}{' '}
                        <Box inline fontFamily="monospace" color="label">
                          ({curr_x}, {curr_y}, {curr_z})
                        </Box>
                      </>
                    ) : (
                      <Box inline color="average">
                        No signal lock
                      </Box>
                    )}
                  </LabeledList.Item>
                  <LabeledList.Item label="Tag">
                    <Stack g={0.4} align="center">
                      <Stack.Item grow minWidth={0}>
                        <Input
                          fluid
                          maxLength={10}
                          value={tagDraft}
                          onInput={(_, value) => setTagDraft(value)}
                          onEnter={(_, value) => act('tag', { tag: value })}
                        />
                      </Stack.Item>
                      <Stack.Item>
                        <Button
                          disabled={!tagDraft.trim()}
                          onClick={() => act('tag', { tag: tagDraft })}
                        >
                          Set
                        </Button>
                      </Stack.Item>
                      <Stack.Item>
                        <Box color="label" fontSize={0.85}>
                          {hide_signal ? 'Tagged' : 'Live'}
                        </Box>
                      </Stack.Item>
                    </Stack>
                  </LabeledList.Item>
                  <LabeledList.Item label="Range">
                    <Button
                      icon="broadcast-tower"
                      selected={!local_mode}
                      onClick={() => act('range')}
                    >
                      {local_mode ? 'Narrow Band' : 'Broad Band'}
                    </Button>
                    {can_hide_signal && (
                      <Button
                        ml={0.5}
                        icon={hide_signal ? 'eye-slash' : 'eye'}
                        selected={!hide_signal}
                        onClick={() => act('hide')}
                      >
                        {hide_signal ? 'Hidden' : 'Visible'}
                      </Button>
                    )}
                  </LabeledList.Item>
                </LabeledList>
              )}
            </Section>
          </Stack.Item>

          {tracking && !emped && (
            <Stack.Item grow minHeight={0}>
              <Section
                fill
                scrollable
                title={`Detected Signals (${filteredSignals.length})`}
                buttons={
                  <Input
                    width="150px"
                    placeholder="Search by tag/area..."
                    value={query}
                    onInput={(_, value) => setQuery(value)}
                  />
                }
              >
                {gps_list.length === 0 ? (
                  <Box color="label">No signals detected.</Box>
                ) : filteredSignals.length === 0 ? (
                  <Stack align="center" justify="space-between">
                    <Stack.Item>
                      <Box color="label">No signals match filter.</Box>
                    </Stack.Item>
                    <Stack.Item>
                      <Button onClick={() => setQuery('')}>Reset</Button>
                    </Stack.Item>
                  </Stack>
                ) : (
                  <Stack vertical g={0.5}>
                    {trackedSignals.length > 0 && (
                      <Stack.Item>
                        <Collapsible
                          open
                          color="green"
                          title={`Tracked Waypoints (${trackedSignals.length})`}
                        >
                          <SignalTable signals={trackedSignals} />
                        </Collapsible>
                      </Stack.Item>
                    )}
                    <Stack.Item>
                      <Collapsible
                        open
                        title={`GPS Devices (${deviceSignals.length})`}
                      >
                        <SignalTable signals={deviceSignals} />
                      </Collapsible>
                    </Stack.Item>
                    {beaconSignals.length > 0 && (
                      <Stack.Item>
                        <Collapsible
                          open
                          title={`Beacons & Markers (${beaconSignals.length})`}
                        >
                          <SignalTable signals={beaconSignals} />
                        </Collapsible>
                      </Stack.Item>
                    )}
                  </Stack>
                )}
              </Section>
            </Stack.Item>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};
