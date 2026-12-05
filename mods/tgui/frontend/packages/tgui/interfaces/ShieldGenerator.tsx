import { Component, createRef } from 'inferno';
import { useBackend } from '../backend';
import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
} from '../components';
import { Window } from '../layouts';

type ShieldMode = {
  name: string;
  desc: string;
  flag: number;
  status: number;
  hacked: number;
  multiplier: number;
};

type ShieldGeneratorData = {
  holomap?: string;
  crop_x: number;
  crop_y: number;
  map_width: number;
  map_height: number;
  world_maxx: number;
  gen_x: number;
  gen_y: number;
  gen_z: number;
  idle_valid_values: number[];
  running: number;
  modes: ShieldMode[];
  overloaded: boolean;
  mitigation_max: number;
  mitigation_physical: number;
  mitigation_em: number;
  mitigation_heat: number;
  field_integrity: number;
  max_energy: number;
  current_energy: number;
  percentage_energy: number;
  total_segments: number;
  functional_segments: number;
  field_radius: number;
  target_radius: number;
  input_cap_kw: number;
  upkeep_power_usage: number;
  power_usage: number;
  hacked: boolean;
  offline_for: number;
  idle_multiplier: number;
  spinup_counter: number;
  mode_changes_locked: boolean;
  input_cut: boolean;
  hull_mode: boolean;
  overcharged: boolean;
  photonic: boolean;
  shield_pts: number[];
  damaged_pts: number[];
};

const getStatusInfo = (
  running: number,
  overloaded: boolean
): { label: string; color: string } => {
  if (running === 2) {
    return overloaded
      ? { label: 'Recovering', color: 'average' }
      : { label: 'Active', color: 'good' };
  }
  if (running === 4) {
    return { label: 'Spinning Up', color: 'average' };
  }
  if (running === 3) {
    return { label: 'Standby', color: 'average' };
  }
  if (running === 1) {
    return { label: 'Shutting Down', color: 'bad' };
  }
  return { label: 'Offline', color: 'bad' };
};

type SierraMapProps = {
  holomap?: string;
  cropX: number;
  cropY: number;
  mapWidth: number;
  mapHeight: number;
  genX: number;
  genY: number;
  running: number;
  overloaded: boolean;
  hullMode: boolean;
  overcharged: boolean;
  fieldRadius: number;
  targetRadius: number;
  spinupCounter: number;
  shieldPts: number[];
  damagedPts: number[];
};

class SierraShieldMap extends Component<SierraMapProps> {
  canvasRef = createRef<HTMLCanvasElement>();

  componentDidMount() {
    this.drawOverlay();
  }

  componentDidUpdate() {
    this.drawOverlay();
  }

  drawOverlay() {
    const canvas = this.canvasRef.current;
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }
    const {
      cropX,
      cropY,
      mapWidth,
      mapHeight,
      genX,
      genY,
      running,
      overloaded,
      hullMode,
      overcharged,
      fieldRadius,
      targetRadius,
      spinupCounter,
      shieldPts = [],
      damagedPts = [],
    } = this.props;

    ctx.clearRect(0, 0, mapWidth, mapHeight);

    const gx = genX - cropX;
    const gy = mapHeight - 1 - (genY - cropY);

    // Target radius preview when inactive or resizing
    if (running !== 2 || targetRadius !== fieldRadius) {
      ctx.save();
      ctx.strokeStyle =
        running === 0
          ? 'rgba(121, 255, 121, 0.3)'
          : 'rgba(255, 196, 61, 0.8)';
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 2]);
      ctx.strokeRect(
        gx - targetRadius + 0.5,
        gy - targetRadius + 0.5,
        targetRadius * 2,
        targetRadius * 2
      );
      ctx.restore();
    }

    // Active / Spinning-up / Discharging field
    if (running === 2) {
      const shieldColor = overloaded
        ? '#f2a93b'
        : overcharged
          ? '#c77dff'
          : '#4dc3ff';

      if (hullMode && shieldPts.length > 0) {
        ctx.fillStyle = shieldColor;
        for (let i = 0; i + 1 < shieldPts.length; i += 2) {
          const sx = shieldPts[i] - cropX;
          const sy = mapHeight - 1 - (shieldPts[i + 1] - cropY);
          ctx.fillRect(sx, sy, 1, 1);
        }
      } else if (!hullMode) {
        ctx.save();
        ctx.fillStyle = overcharged
          ? 'rgba(199, 125, 255, 0.08)'
          : 'rgba(77, 195, 255, 0.08)';
        ctx.fillRect(
          gx - fieldRadius,
          gy - fieldRadius,
          fieldRadius * 2 + 1,
          fieldRadius * 2 + 1
        );
        ctx.strokeStyle = shieldColor;
        ctx.lineWidth = 1;
        ctx.strokeRect(
          gx - fieldRadius + 0.5,
          gy - fieldRadius + 0.5,
          fieldRadius * 2,
          fieldRadius * 2
        );
        ctx.restore();
      }

      if (damagedPts.length > 0) {
        ctx.fillStyle = '#ff3b30';
        for (let i = 0; i + 1 < damagedPts.length; i += 2) {
          const dx = damagedPts[i] - cropX;
          const dy = mapHeight - 1 - (damagedPts[i + 1] - cropY);
          ctx.fillRect(dx, dy, 1, 1);
        }
      }
    } else if (running === 4) {
      const progress = Math.max(0.15, 1 - (spinupCounter % 10) / 10);
      ctx.save();
      ctx.strokeStyle = '#4dc3ff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(
        gx + 0.5,
        gy + 0.5,
        Math.max(4, fieldRadius * progress),
        0,
        Math.PI * 2
      );
      ctx.stroke();
      ctx.restore();
    } else if (running === 1) {
      ctx.save();
      ctx.strokeStyle = '#ff3b30';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 2]);
      ctx.strokeRect(
        gx - fieldRadius + 0.5,
        gy - fieldRadius + 0.5,
        fieldRadius * 2,
        fieldRadius * 2
      );
      ctx.restore();
    }

    // Crisp 1px SCADA crosshair at generator coordinates
    ctx.fillStyle = running >= 2 ? '#79ff79' : '#ff5555';
    ctx.fillRect(gx - 3, gy, 7, 1);
    ctx.fillRect(gx, gy - 3, 1, 7);
  }

  render() {
    const { holomap, mapWidth, mapHeight, running } = this.props;
    const aspectPct = mapWidth > 0 ? (mapHeight / mapWidth) * 100 : 100;

    return (
      <Box
        position="relative"
        width="100%"
        style={{
          'padding-bottom': `${aspectPct}%`,
          'background-color': '#05080b',
          border: '1px solid #2b3a4a',
          overflow: 'hidden',
        }}
      >
        {Boolean(holomap) && (
          <img
            src={`data:image/png;base64,${holomap}`}
            style={{
              position: 'absolute',
              top: '0',
              left: '0',
              width: '100%',
              height: '100%',
              '-ms-interpolation-mode': 'nearest-neighbor',
              'image-rendering': 'pixelated',
              opacity: running === 0 ? 0.55 : 0.9,
            }}
          />
        )}
        <canvas
          ref={this.canvasRef}
          width={mapWidth}
          height={mapHeight}
          style={{
            position: 'absolute',
            top: '0',
            left: '0',
            width: '100%',
            height: '100%',
            '-ms-interpolation-mode': 'nearest-neighbor',
            'image-rendering': 'pixelated',
          }}
        />
      </Box>
    );
  }
}

export const ShieldGenerator = (props, context) => {
  const { act, data } = useBackend<ShieldGeneratorData>(context);
  const {
    holomap,
    crop_x = 1,
    crop_y = 1,
    map_width = 200,
    map_height = 200,
    world_maxx = 200,
    gen_x = 100,
    gen_y = 100,
    gen_z = 2,
    idle_valid_values = [1, 2, 5, 10],
    running = 0,
    modes = [],
    overloaded = false,
    mitigation_max = 50,
    mitigation_physical = 0,
    mitigation_em = 0,
    mitigation_heat = 0,
    field_integrity = 0,
    max_energy = 0,
    current_energy = 0,
    percentage_energy = 0,
    total_segments = 0,
    functional_segments = 0,
    field_radius = 1,
    target_radius = 1,
    input_cap_kw = 0,
    upkeep_power_usage = 0,
    power_usage = 0,
    hacked = false,
    offline_for = 0,
    idle_multiplier = 1,
    spinup_counter = 0,
    mode_changes_locked = false,
    input_cut = false,
    hull_mode = false,
    overcharged = false,
    shield_pts = [],
    damaged_pts = [],
  } = data;

  const statusInfo = getStatusInfo(running, overloaded);

  return (
    <Window width={780} height={600}>
      <Window.Content>
        {offline_for > 0 ? (
          <Section fill title="Emergency Shutdown">
            <NoticeBox danger>
              An emergency shutdown has been initiated — generator cooling down.
              Estimated time remaining: {offline_for} seconds.
            </NoticeBox>
          </Section>
        ) : (
          <Stack fill>
            <Stack.Item width="340px">
              <Stack fill vertical>
                <Stack.Item>
                  <Section
                    title="Field Telemetry"
                    buttons={
                      <Stack align="center">
                        <Stack.Item>
                          <Box
                            inline
                            bold
                            color={hull_mode ? 'teal' : 'blue'}
                            mr={1}
                          >
                            {hull_mode ? 'HULL' : 'BUBBLE'}
                          </Box>
                        </Stack.Item>
                        <Stack.Item>
                          <Box inline bold color={statusInfo.color}>
                            {statusInfo.label.toUpperCase()}
                          </Box>
                        </Stack.Item>
                      </Stack>
                    }
                  >
                    <SierraShieldMap
                      holomap={holomap}
                      cropX={crop_x}
                      cropY={crop_y}
                      mapWidth={map_width}
                      mapHeight={map_height}
                      genX={gen_x}
                      genY={gen_y}
                      running={running}
                      overloaded={Boolean(overloaded)}
                      hullMode={Boolean(hull_mode)}
                      overcharged={Boolean(overcharged)}
                      fieldRadius={field_radius}
                      targetRadius={target_radius}
                      spinupCounter={spinup_counter}
                      shieldPts={shield_pts}
                      damagedPts={damaged_pts}
                    />
                    <Stack
                      mt={0.75}
                      justify="space-between"
                      color="label"
                      fontSize="0.85em"
                    >
                      <Stack.Item>
                        RADIUS: {field_radius}m
                        {target_radius !== field_radius
                          ? ` -> ${target_radius}m`
                          : ''}
                      </Stack.Item>
                      <Stack.Item>
                        SEG: {functional_segments}/{total_segments}
                      </Stack.Item>
                    </Stack>
                  </Section>
                </Stack.Item>

                <Stack.Item grow>
                  <Section fill title="Controls">
                    {Boolean(mode_changes_locked) && (
                      <NoticeBox danger>
                        Control wire cut — configuration locked.
                      </NoticeBox>
                    )}
                    {Boolean(input_cut) && (
                      <NoticeBox warning>
                        Power input wire cut — running on internal battery.
                      </NoticeBox>
                    )}
                    <Stack vertical>
                      <Stack.Item>
                        <Stack>
                          {running >= 2 ? (
                            <>
                              <Stack.Item grow>
                                {running === 3 ? (
                                  <Button
                                    fluid
                                    icon="shield-alt"
                                    color="good"
                                    content="Raise Shields"
                                    onClick={() =>
                                      act('toggle_idle', { idle: 0 })
                                    }
                                  />
                                ) : (
                                  <Button
                                    fluid
                                    icon="pause"
                                    color="average"
                                    content="Standby"
                                    onClick={() =>
                                      act('toggle_idle', { idle: 1 })
                                    }
                                  />
                                )}
                              </Stack.Item>
                              <Stack.Item grow>
                                <Button.Confirm
                                  fluid
                                  icon="power-off"
                                  color="bad"
                                  content="Turn Off"
                                  confirmContent="Confirm Drain?"
                                  confirmColor="bad"
                                  onClick={() => act('begin_shutdown')}
                                />
                              </Stack.Item>
                            </>
                          ) : (
                            <Stack.Item grow>
                              <Button
                                fluid
                                icon="power-off"
                                color="good"
                                content="Turn On (Standby)"
                                onClick={() => act('start_generator')}
                              />
                            </Stack.Item>
                          )}
                        </Stack>
                      </Stack.Item>

                      {Boolean(running) && Boolean(hacked) && (
                        <Stack.Item>
                          <Button.Confirm
                            fluid
                            icon="exclamation-triangle"
                            color="bad"
                            content="EMERGENCY SHUTDOWN"
                            confirmContent="CONFIRM EMP SHUTDOWN?"
                            confirmColor="bad"
                            onClick={() => act('emergency_shutdown')}
                          />
                        </Stack.Item>
                      )}

                      <Stack.Item>
                        <LabeledList>
                          <LabeledList.Item label="Field Range">
                            <Button
                              icon="angle-double-left"
                              disabled={
                                Boolean(mode_changes_locked) ||
                                target_radius <= 1
                              }
                              onClick={() =>
                                act('set_range', {
                                  range: Math.max(1, target_radius - 10),
                                })
                              }
                            />
                            <Button
                              icon="angle-left"
                              disabled={
                                Boolean(mode_changes_locked) ||
                                target_radius <= 1
                              }
                              onClick={() =>
                                act('set_range', {
                                  range: Math.max(1, target_radius - 1),
                                })
                              }
                            />
                            <Button.Input
                              minWidth="52px"
                              textAlign="center"
                              content={`${target_radius}m`}
                              currentValue={String(target_radius)}
                              disabled={Boolean(mode_changes_locked)}
                              onCommit={(_, val) => {
                                const parsed = parseInt(val, 10);
                                if (!Number.isNaN(parsed)) {
                                  act('set_range', {
                                    range: Math.min(
                                      world_maxx,
                                      Math.max(1, parsed)
                                    ),
                                  });
                                }
                              }}
                            />
                            <Button
                              icon="angle-right"
                              disabled={
                                Boolean(mode_changes_locked) ||
                                target_radius >= world_maxx
                              }
                              onClick={() =>
                                act('set_range', {
                                  range: Math.min(
                                    world_maxx,
                                    target_radius + 1
                                  ),
                                })
                              }
                            />
                            <Button
                              icon="angle-double-right"
                              disabled={
                                Boolean(mode_changes_locked) ||
                                target_radius >= world_maxx
                              }
                              onClick={() =>
                                act('set_range', {
                                  range: Math.min(
                                    world_maxx,
                                    target_radius + 10
                                  ),
                                })
                              }
                            />
                          </LabeledList.Item>
                          <LabeledList.Item label="Input Cap">
                            <Button.Input
                              minWidth="80px"
                              textAlign="center"
                              content={
                                input_cap_kw > 0
                                  ? `${input_cap_kw} kW`
                                  : 'No Limit'
                              }
                              currentValue={String(input_cap_kw)}
                              disabled={Boolean(mode_changes_locked)}
                              onCommit={(_, val) => {
                                const parsed = parseInt(val, 10);
                                if (!Number.isNaN(parsed)) {
                                  act('set_input_cap', {
                                    cap: Math.max(0, parsed),
                                  });
                                }
                              }}
                            />
                            {input_cap_kw > 0 && (
                              <Button
                                content="Unlimited"
                                disabled={Boolean(mode_changes_locked)}
                                onClick={() =>
                                  act('set_input_cap', { cap: 0 })
                                }
                              />
                            )}
                          </LabeledList.Item>
                          <LabeledList.Item label="Idle Power">
                            {idle_valid_values.map((val) => (
                              <Button
                                key={val}
                                content={`${val}x`}
                                selected={val === idle_multiplier}
                                disabled={
                                  running === 4 || Boolean(mode_changes_locked)
                                }
                                onClick={() =>
                                  act('switch_idle', { idle: val })
                                }
                              />
                            ))}
                          </LabeledList.Item>
                        </LabeledList>
                      </Stack.Item>
                    </Stack>
                  </Section>
                </Stack.Item>
              </Stack>
            </Stack.Item>

            <Stack.Item grow>
              <Stack fill vertical>
                <Stack.Item>
                  <Section title="System Status">
                    <LabeledList>
                      <LabeledList.Item label="Status">
                        <Box bold color={statusInfo.color}>
                          {statusInfo.label}
                          {running === 4 ? ` (${spinup_counter})` : ''}
                        </Box>
                      </LabeledList.Item>
                      <LabeledList.Item label="Energy Storage">
                        <ProgressBar
                          value={percentage_energy / 100}
                          ranges={{
                            good: [0.5, Infinity],
                            average: [0.2, 0.5],
                            bad: [-Infinity, 0.2],
                          }}
                        >
                          {current_energy} / {max_energy} MJ ({percentage_energy}
                          %)
                        </ProgressBar>
                      </LabeledList.Item>
                      <LabeledList.Item label="Field Integrity">
                        <ProgressBar
                          value={field_integrity / 100}
                          ranges={{
                            good: [0.5, Infinity],
                            average: [0.25, 0.5],
                            bad: [-Infinity, 0.25],
                          }}
                        >
                          {field_integrity}% ({functional_segments} /{' '}
                          {total_segments} m²)
                        </ProgressBar>
                      </LabeledList.Item>
                      <LabeledList.Item label="Power Draw">
                        Upkeep: <Box inline bold>{upkeep_power_usage} kW</Box> |
                        Input:{' '}
                        <Box inline bold>
                          {input_cap_kw > 0
                            ? `${power_usage} / ${input_cap_kw} kW`
                            : `${power_usage} kW`}
                        </Box>
                      </LabeledList.Item>
                      <LabeledList.Item label="Mitigation">
                        <Stack>
                          <Stack.Item grow>
                            <ProgressBar
                              value={
                                mitigation_max > 0
                                  ? mitigation_em / mitigation_max
                                  : 0
                              }
                            >
                              EM {mitigation_em}%
                            </ProgressBar>
                          </Stack.Item>
                          <Stack.Item grow>
                            <ProgressBar
                              value={
                                mitigation_max > 0
                                  ? mitigation_physical / mitigation_max
                                  : 0
                              }
                            >
                              PH {mitigation_physical}%
                            </ProgressBar>
                          </Stack.Item>
                          <Stack.Item grow>
                            <ProgressBar
                              value={
                                mitigation_max > 0
                                  ? mitigation_heat / mitigation_max
                                  : 0
                              }
                            >
                              HE {mitigation_heat}%
                            </ProgressBar>
                          </Stack.Item>
                        </Stack>
                      </LabeledList.Item>
                    </LabeledList>
                  </Section>
                </Stack.Item>

                <Stack.Item grow>
                  <Section fill scrollable title="Field Calibration">
                    <Stack vertical>
                      {modes.map((m) => (
                        <Stack.Item key={m.flag}>
                          <Section
                            title={m.name}
                            buttons={
                              <Stack align="center">
                                <Stack.Item>
                                  <Box color="label" fontSize="0.9em" mr={1}>
                                    ×{m.multiplier}
                                  </Box>
                                </Stack.Item>
                                <Stack.Item>
                                  <Button
                                    icon="power-off"
                                    selected={Boolean(m.status)}
                                    color={
                                      m.status
                                        ? m.hacked
                                          ? 'bad'
                                          : 'good'
                                        : 'default'
                                    }
                                    disabled={Boolean(mode_changes_locked)}
                                    content={m.status ? 'Enabled' : 'Disabled'}
                                    onClick={() =>
                                      act('toggle_mode', { flag: m.flag })
                                    }
                                  />
                                </Stack.Item>
                              </Stack>
                            }
                          >
                            <Box fontSize="0.9em" color="label">
                              {m.desc}
                            </Box>
                          </Section>
                        </Stack.Item>
                      ))}
                    </Stack>
                  </Section>
                </Stack.Item>
              </Stack>
            </Stack.Item>
          </Stack>
        )}
      </Window.Content>
    </Window>
  );
};
