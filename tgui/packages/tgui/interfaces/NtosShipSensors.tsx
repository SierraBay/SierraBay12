import { Fragment, type ReactNode, useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  Divider,
  Icon,
  LabeledList,
  NoticeBox,
  NumberInput,
  ProgressBar,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { type NTOSData, NtosWindow } from '../layouts/NtosWindow';

type KnownContact = {
  name: string;
  color: string;
  ref: string;
  bearing: string | number;
};

type UnknownContact = {
  name: string;
  progress: number;
  bearing: string | number;
  variability: string | number;
};

type StructuredScanData = {
  contact_name?: string;
  contact_type?: string;
  registration?: string;
  transponder?: string;
  classification?: string;
  mass?: number;
  moving?: BooleanLike;
  heading?: number | null;
  speed?: number;
  distress?: BooleanLike;
  life_signs?: number;
  notes?: string[];
};

type LastScan = {
  name: string;
  location: string;
  ref?: string;
  timestamp?: string;
  data: string[];
  structured?: StructuredScanData;
};

export type NtosShipSensorsData = NTOSData & {
  synced?: BooleanLike;
  viewing_silicon?: BooleanLike;
  allowchange: BooleanLike;
  viewing: BooleanLike;
  muted: BooleanLike;
  sound_off: BooleanLike;
  status: string;
  range: string | number;
  max_range?: number;
  on: BooleanLike;
  health?: number;
  max_health?: number;
  heat?: number;
  critical_heat?: number;
  unknown_contacts?: UnknownContact[];
  known_contacts?: KnownContact[];
  last_scan?: LastScan;
};

type ContactEntry = {
  key: string;
  kind: 'known' | 'unknown';
  name: string;
  bearing: number | null;
  rawBearing: string | number;
  variability: number | null;
  progress: number;
  color?: string;
  ref?: string;
};

type SortColumn = 'status' | 'name' | 'bearing';
type SortDirection = 'asc' | 'desc';

const CARDINAL_POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;

const STATUS_LABELS: Record<string, string> = {
  OK: 'Online',
  MISSING: 'Not linked',
  DESTROYED: 'Destroyed',
  'NO POWER': 'No power',
  'VACUUM SEAL BROKEN': 'Vacuum seal broken',
};

const MONO_STYLE = {
  fontFamily: 'monospace',
  fontVariantNumeric: 'tabular-nums',
} as const;

function parseNumericAngle(value: string | number | undefined): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string') {
    const parsed = Number.parseFloat(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return null;
}

function normalizeAngle(angle: number): number {
  return ((Math.round(angle) % 360) + 360) % 360;
}

function angleToCardinal(angle: number): string {
  const normalized = normalizeAngle(angle);
  return CARDINAL_POINTS[Math.round(normalized / 45) % 8];
}

function formatBearing(value: string | number): string {
  const numeric = parseNumericAngle(value);
  if (numeric === null) {
    return String(value);
  }
  const normalized = normalizeAngle(numeric);
  return `${String(normalized).padStart(3, '0')}\u00B0 ${angleToCardinal(normalized)}`;
}

function formatAngle(value: string | number): string {
  const numeric = parseNumericAngle(value);
  if (numeric === null) {
    return String(value);
  }
  return `${String(normalizeAngle(numeric)).padStart(3, '0')}\u00B0`;
}

function angularDistance(a: number, b: number): number {
  const diff = Math.abs(normalizeAngle(a) - normalizeAngle(b));
  return Math.min(diff, 360 - diff);
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeBearingArc(
  cx: number,
  cy: number,
  r: number,
  centerAngle: number,
  spread: number,
): string {
  const clampedSpread = Math.min(Math.max(spread, 2), 179);
  const start = polarToCartesian(cx, cy, r, centerAngle - clampedSpread);
  const end = polarToCartesian(cx, cy, r, centerAngle + clampedSpread);
  const largeArc = clampedSpread * 2 > 180 ? 1 : 0;
  return `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
}

function getStatusColor(status: string): string | undefined {
  switch (status) {
    case 'NO POWER':
    case 'VACUUM SEAL BROKEN':
      return 'average';
    case 'DESTROYED':
    case 'MISSING':
      return 'bad';
    default:
      return undefined;
  }
}

function renderSafeFormattedLine(input: string): ReactNode[] {
  const normalized = input
    .replace(/<\s*br\s*\/?\s*>/gi, '\n')
    .replace(/<\s*\/\s*br\s*>/gi, '\n');

  const tokenRegex =
    /(\[i\]|\[\/i\]|\[b\]|\[\/b\]|\[u\]|\[\/u\]|<\/?(?:i|b|u|em|strong)>|<[^>]+>)/gi;

  const nodes: ReactNode[] = [];
  let bold = false;
  let italic = false;
  let underline = false;
  let lastIndex = 0;
  let keyCounter = 0;

  const pushText = (text: string) => {
    if (!text) {
      return;
    }
    const lines = text.split('\n');
    lines.forEach((segment, idx) => {
      if (idx > 0) {
        nodes.push(<br key={`br-${keyCounter++}`} />);
      }
      if (!segment) {
        return;
      }
      let content: ReactNode = segment;
      if (underline) {
        content = <u>{content}</u>;
      }
      if (italic) {
        content = <em>{content}</em>;
      }
      if (bold) {
        content = <strong>{content}</strong>;
      }
      nodes.push(<Fragment key={`tx-${keyCounter++}`}>{content}</Fragment>);
    });
  };

  let match: RegExpExecArray | null = tokenRegex.exec(normalized);
  while (match !== null) {
    if (match.index > lastIndex) {
      pushText(normalized.slice(lastIndex, match.index));
    }
    const token = match[0].toLowerCase();
    if (token === '[i]' || token === '<i>' || token === '<em>') {
      italic = true;
    } else if (token === '[/i]' || token === '</i>' || token === '</em>') {
      italic = false;
    } else if (token === '[b]' || token === '<b>' || token === '<strong>') {
      bold = true;
    } else if (token === '[/b]' || token === '</b>' || token === '</strong>') {
      bold = false;
    } else if (token === '[u]' || token === '<u>') {
      underline = true;
    } else if (token === '[/u]' || token === '</u>') {
      underline = false;
    }
    lastIndex = tokenRegex.lastIndex;
    match = tokenRegex.exec(normalized);
  }

  if (lastIndex < normalized.length) {
    pushText(normalized.slice(lastIndex));
  }

  return nodes;
}

export const NtosShipSensors = () => {
  const { act, data } = useBackend<NtosShipSensorsData>();
  const {
    synced = true,
    viewing_silicon,
    allowchange,
    status,
    unknown_contacts = [],
    known_contacts = [],
    last_scan,
  } = data;

  const isSynced = Boolean(synced);
  const isSiliconRestricted = Boolean(viewing_silicon);
  const canAdjust = Boolean(allowchange) && !isSiliconRestricted;
  const isMissing = status === 'MISSING';

  const contacts = useMemo<ContactEntry[]>(() => {
    const knownEntries: ContactEntry[] = known_contacts.map((contact) => ({
      key: `known:${contact.ref}`,
      kind: 'known',
      name: contact.name,
      bearing: parseNumericAngle(contact.bearing),
      rawBearing: contact.bearing,
      variability: null,
      progress: 100,
      color: contact.color,
      ref: contact.ref,
    }));

    const unknownEntries: ContactEntry[] = unknown_contacts.map((contact) => ({
      key: `unknown:${contact.name}`,
      kind: 'unknown',
      name: contact.name,
      bearing: parseNumericAngle(contact.bearing),
      rawBearing: contact.bearing,
      variability: parseNumericAngle(contact.variability),
      progress: contact.progress,
    }));

    return [...knownEntries, ...unknownEntries];
  }, [known_contacts, unknown_contacts]);

  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [lostContactName, setLostContactName] = useState<string | null>(null);
  const [lastSelectedName, setLastSelectedName] = useState<string | null>(null);
  const [sortColumn, setSortColumn] = useState<SortColumn>('status');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const selectedContact = useMemo(
    () => contacts.find((contact) => contact.key === selectedKey) || null,
    [contacts, selectedKey],
  );

  useEffect(() => {
    if (selectedContact) {
      setLastSelectedName(selectedContact.name);
      setLostContactName(null);
    } else if (selectedKey !== null && lastSelectedName) {
      setLostContactName(lastSelectedName);
      setSelectedKey(null);
    }
  }, [selectedContact, selectedKey, lastSelectedName]);

  const handleSelectContact = (contact: ContactEntry) => {
    setLostContactName(null);
    if (selectedKey === contact.key) {
      setSelectedKey(null);
      setLastSelectedName(null);
    } else {
      setSelectedKey(contact.key);
      setLastSelectedName(contact.name);
    }
  };

  const handleSort = (column: SortColumn) => {
    if (sortColumn === column) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const sortedContacts = useMemo(() => {
    const copy = [...contacts];
    const dir = sortDirection === 'asc' ? 1 : -1;
    copy.sort((a, b) => {
      if (sortColumn === 'status') {
        if (a.kind !== b.kind) {
          return (a.kind === 'known' ? -1 : 1) * dir;
        }
        return a.name.localeCompare(b.name) * dir;
      }
      if (sortColumn === 'name') {
        return a.name.localeCompare(b.name) * dir;
      }
      const bearingA = a.bearing ?? 999;
      const bearingB = b.bearing ?? 999;
      if (bearingA !== bearingB) {
        return (bearingA - bearingB) * dir;
      }
      return a.name.localeCompare(b.name);
    });
    return copy;
  }, [contacts, sortColumn, sortDirection]);

  return (
    <NtosWindow title="Sensors Control" width={760} height={640}>
      <NtosWindow.Content scrollable className="NtosShipSensors">
        <Stack vertical g={0.75}>
          {!isSynced ? (
            <Stack.Item>
              <NoticeBox danger mb={0}>
                Connection to vessel lost.
                <Button ml={1} icon="sync" onClick={() => act('sync')}>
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
                <SensorSuitePanel
                  isMissing={isMissing}
                  canAdjust={canAdjust}
                  showHardwareControls={Boolean(allowchange)}
                />
              </Stack.Item>

              <Stack.Item>
                <Stack align="stretch" g={0.75}>
                  <Stack.Item width="260px">
                    <BearingPlotPanel
                      contacts={contacts}
                      selectedKey={selectedKey}
                      onSelectContact={handleSelectContact}
                    />
                  </Stack.Item>
                  <Stack.Item grow basis={0}>
                    <ContactsPanel
                      contacts={sortedContacts}
                      selectedKey={selectedKey}
                      lostContactName={lostContactName}
                      sortColumn={sortColumn}
                      sortDirection={sortDirection}
                      onSort={handleSort}
                      onSelectContact={handleSelectContact}
                      onDismissLost={() => {
                        setLostContactName(null);
                        setLastSelectedName(null);
                      }}
                    />
                  </Stack.Item>
                </Stack>
              </Stack.Item>

              <Stack.Item>
                <ScanDataPanel
                  lastScan={last_scan}
                  selectedContact={selectedContact}
                />
              </Stack.Item>
            </>
          )}
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};

type SensorSuitePanelProps = {
  isMissing: boolean;
  canAdjust: boolean;
  showHardwareControls: boolean;
};

const SensorSuitePanel = (props: SensorSuitePanelProps) => {
  const { isMissing, canAdjust, showHardwareControls } = props;
  const { act, data } = useBackend<NtosShipSensorsData>();
  const {
    status,
    on,
    range,
    max_range = 7,
    heat = 0,
    critical_heat = 50,
    health,
    max_health,
    viewing,
    muted,
    sound_off,
  } = data;

  const heatLimit = Math.max(1, critical_heat);
  const heatPercent = Math.max(0, Math.round((100 * heat) / heatLimit));
  // Matches sensors.dm overheat mechanics: trip occurs when heat > critical_heat.
  const heatColor =
    heat >= heatLimit * 0.75
      ? 'bad'
      : heat >= heatLimit * 0.5
        ? 'average'
        : undefined;

  const hasHealth =
    !isMissing &&
    typeof health === 'number' &&
    typeof max_health === 'number' &&
    max_health > 0;
  const healthPercent = hasHealth
    ? Math.max(0, Math.min(100, Math.round((100 * health) / max_health)))
    : null;
  const healthColor =
    healthPercent === null
      ? 'label'
      : healthPercent < 30
        ? 'bad'
        : healthPercent < 70
          ? 'average'
          : undefined;

  const powerUnavailable =
    !canAdjust ||
    isMissing ||
    status === 'DESTROYED' ||
    status === 'VACUUM SEAL BROKEN';

  return (
    <Section
      title="Sensor Suite"
      buttons={
        isMissing &&
        canAdjust && (
          <Button icon="link" onClick={() => act('link')}>
            Link Sensor Suite
          </Button>
        )
      }
    >
      <Stack vertical g={0.6}>
        <Stack.Item>
          <Stack align="center" justify="space-between" g={1}>
            <Stack.Item>
              <Box color="label" fontSize={0.85}>
                Status
              </Box>
              <Box bold fontSize={1.1} color={getStatusColor(status)}>
                {STATUS_LABELS[status] ?? status}
              </Box>
            </Stack.Item>

            <Stack.Item align="stretch">
              <Divider vertical />
            </Stack.Item>

            <Stack.Item>
              <Box color="label" fontSize={0.85}>
                Power
              </Box>
              <Box bold fontSize={1.1} color={isMissing ? 'label' : undefined}>
                {isMissing ? 'Offline' : on ? 'Active' : 'Standby'}
              </Box>
            </Stack.Item>

            <Stack.Item align="stretch">
              <Divider vertical />
            </Stack.Item>

            <Stack.Item>
              <Box color="label" fontSize={0.85}>
                Range
              </Box>
              <Box
                bold
                fontSize={1.1}
                color={isMissing ? 'label' : undefined}
                style={MONO_STYLE}
              >
                {isMissing ? 'N/A' : range}
              </Box>
            </Stack.Item>

            <Stack.Item align="stretch">
              <Divider vertical />
            </Stack.Item>

            <Stack.Item grow basis="180px">
              <Box color="label" fontSize={0.85} mb={0.25}>
                Thermal Load
              </Box>
              {isMissing ? (
                <Box color="label" style={MONO_STYLE}>
                  N/A
                </Box>
              ) : (
                <ProgressBar
                  value={heat}
                  minValue={0}
                  maxValue={heatLimit}
                  color={heatColor}
                >
                  <Box style={MONO_STYLE} fontSize={0.85}>
                    {Math.round(heat)}/{heatLimit} ({heatPercent}%)
                  </Box>
                </ProgressBar>
              )}
            </Stack.Item>

            {healthPercent !== null && (
              <>
                <Stack.Item align="stretch">
                  <Divider vertical />
                </Stack.Item>
                <Stack.Item>
                  <Box color="label" fontSize={0.85}>
                    Integrity
                  </Box>
                  <Box
                    bold
                    fontSize={1.1}
                    color={healthColor}
                    style={MONO_STYLE}
                  >
                    {healthPercent}%
                  </Box>
                </Stack.Item>
              </>
            )}
          </Stack>
        </Stack.Item>

        <Stack.Item>
          <Divider />
        </Stack.Item>

        <Stack.Item>
          <Stack align="center" justify="space-between" wrap g={0.75}>
            <Stack.Item>
              <Stack align="center" g={0.75}>
                {showHardwareControls && (
                  <>
                    <Stack.Item>
                      <Button
                        icon="power-off"
                        color={!on && !isMissing ? 'average' : undefined}
                        disabled={powerUnavailable}
                        onClick={() => act('toggle')}
                      >
                        {on ? 'Power: On' : 'Power: Off'}
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Stack align="center" g={0.4}>
                        <Stack.Item>
                          <Box color="label" fontSize={0.9}>
                            Range:
                          </Box>
                        </Stack.Item>
                        <Stack.Item>
                          {isMissing ? (
                            <Box color="label" style={MONO_STYLE}>
                              N/A
                            </Box>
                          ) : canAdjust ? (
                            <NumberInput
                              value={Number(range) || 1}
                              minValue={1}
                              maxValue={Math.max(1, max_range)}
                              step={1}
                              width="56px"
                              onChange={(value) =>
                                act('range', { range: value })
                              }
                            />
                          ) : (
                            <Box style={MONO_STYLE}>{range}</Box>
                          )}
                        </Stack.Item>
                      </Stack>
                    </Stack.Item>
                  </>
                )}
              </Stack>
            </Stack.Item>

            <Stack.Item>
              <Stack align="center" g={0.5}>
                <Stack.Item>
                  <Button icon="map" onClick={() => act('viewing')}>
                    Sector Map: {viewing ? 'On' : 'Off'}
                  </Button>
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon={muted ? 'comment-slash' : 'comment'}
                    color={muted ? 'average' : undefined}
                    onClick={() => act('mute')}
                  >
                    Readout: {muted ? 'Muted' : 'Active'}
                  </Button>
                </Stack.Item>
                {showHardwareControls && (
                  <Stack.Item>
                    <Button
                      icon={sound_off ? 'volume-off' : 'volume-up'}
                      color={sound_off ? 'average' : undefined}
                      tooltip={
                        sound_off ? 'Enable alert audio' : 'Mute alert audio'
                      }
                      onClick={() => act('sound_off')}
                    />
                  </Stack.Item>
                )}
              </Stack>
            </Stack.Item>
          </Stack>
        </Stack.Item>
      </Stack>
    </Section>
  );
};

type BearingPlotPanelProps = {
  contacts: ContactEntry[];
  selectedKey: string | null;
  onSelectContact: (contact: ContactEntry) => void;
};

const BearingPlotPanel = (props: BearingPlotPanelProps) => {
  const { contacts, selectedKey, onSelectContact } = props;
  const { data } = useBackend<NtosShipSensorsData>();
  const { on, status } = data;
  const sensorsActive = Boolean(on) && status !== 'MISSING';

  const size = 232;
  const center = size / 2;
  const outerRadius = 90;

  const knownPlots = useMemo(() => {
    const known = contacts.filter(
      (c) => c.kind === 'known' && c.bearing !== null,
    );
    const items = known.map((contact) => ({
      contact,
      bearing: contact.bearing as number,
    }));
    items.sort((a, b) => {
      if (a.contact.key === selectedKey) return 1;
      if (b.contact.key === selectedKey) return -1;
      return 0;
    });
    return items;
  }, [contacts, selectedKey]);

  const bearingClusters = useMemo(() => {
    const clusters: { bearing: number; count: number }[] = [];
    for (const item of knownPlots) {
      const existing = clusters.find(
        (c) => angularDistance(c.bearing, item.bearing) < 8,
      );
      if (existing) {
        existing.count += 1;
      } else {
        clusters.push({ bearing: item.bearing, count: 1 });
      }
    }
    return clusters.filter((c) => c.count > 1);
  }, [knownPlots]);

  const unknownPlots = useMemo(
    () => contacts.filter((c) => c.kind === 'unknown' && c.bearing !== null),
    [contacts],
  );

  const selectedContact = contacts.find((c) => c.key === selectedKey) || null;
  const knownCount = contacts.filter((c) => c.kind === 'known').length;
  const unknownCount = contacts.length - knownCount;

  return (
    <Section title="Bearing Plot" fill>
      <Stack vertical align="center" g={0.4}>
        <Stack.Item>
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            aria-label={`Bearing plot with ${contacts.length} contacts`}
            style={{ display: 'block', userSelect: 'none' }}
          >
            {/* Crosshairs */}
            <line
              x1={center}
              y1={center - outerRadius}
              x2={center}
              y2={center + outerRadius}
              stroke="currentColor"
              strokeOpacity={0.14}
              strokeWidth={1}
            />
            <line
              x1={center - outerRadius}
              y1={center}
              x2={center + outerRadius}
              y2={center}
              stroke="currentColor"
              strokeOpacity={0.14}
              strokeWidth={1}
            />

            {/* Outer azimuth ring (bearing only, no range rings) */}
            <circle
              cx={center}
              cy={center}
              r={outerRadius}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.35}
              strokeWidth={1.2}
            />

            {/* Degree ticks every 15 degrees */}
            {Array.from({ length: 24 }, (_, idx) => idx * 15).map((deg) => {
              const isCardinal = deg % 90 === 0;
              const isMajor = deg % 45 === 0;
              const tickLen = isCardinal ? 8 : isMajor ? 5 : 3;
              return (
                <line
                  key={deg}
                  x1={center}
                  y1={center - outerRadius}
                  x2={center}
                  y2={center - outerRadius + tickLen}
                  stroke="currentColor"
                  strokeOpacity={isCardinal ? 0.65 : isMajor ? 0.45 : 0.22}
                  strokeWidth={isCardinal ? 1.4 : 1}
                  transform={`rotate(${deg} ${center} ${center})`}
                />
              );
            })}

            {/* Cardinal labels */}
            <text
              x={center}
              y={14}
              textAnchor="middle"
              fontSize="10"
              fontWeight="bold"
              fontFamily="monospace"
              fill="currentColor"
              fillOpacity={0.9}
            >
              N
            </text>
            <text
              x={size - 12}
              y={center + 3.5}
              textAnchor="middle"
              fontSize="10"
              fontWeight="bold"
              fontFamily="monospace"
              fill="currentColor"
              fillOpacity={0.75}
            >
              E
            </text>
            <text
              x={center}
              y={size - 7}
              textAnchor="middle"
              fontSize="10"
              fontWeight="bold"
              fontFamily="monospace"
              fill="currentColor"
              fillOpacity={0.75}
            >
              S
            </text>
            <text
              x={12}
              y={center + 3.5}
              textAnchor="middle"
              fontSize="10"
              fontWeight="bold"
              fontFamily="monospace"
              fill="currentColor"
              fillOpacity={0.75}
            >
              W
            </text>

            {/* Intercardinal degree markers */}
            {[
              { deg: 45, label: '045' },
              { deg: 135, label: '135' },
              { deg: 225, label: '225' },
              { deg: 315, label: '315' },
            ].map((item) => {
              const pt = polarToCartesian(
                center,
                center,
                outerRadius + 13,
                item.deg,
              );
              return (
                <text
                  key={item.deg}
                  x={pt.x}
                  y={pt.y + 3}
                  textAnchor="middle"
                  fontSize="8"
                  fontFamily="monospace"
                  fill="currentColor"
                  fillOpacity={0.45}
                >
                  {item.label}
                </text>
              );
            })}

            {/* Own ship origin */}
            <circle
              cx={center}
              cy={center}
              r={2.5}
              fill="currentColor"
              fillOpacity={0.65}
            />

            {!sensorsActive && (
              <text
                x={center}
                y={center + 18}
                textAnchor="middle"
                fontSize="9"
                fontFamily="monospace"
                fill="currentColor"
                fillOpacity={0.55}
              >
                {status === 'MISSING' ? 'NO LINK' : 'OFFLINE'}
              </text>
            )}

            {/* Unknown contacts: angular uncertainty sectors */}
            {unknownPlots.map((contact) => {
              const bearing = contact.bearing as number;
              const spread = contact.variability ?? 10;
              const isSelected = contact.key === selectedKey;
              const centerTickStart = polarToCartesian(
                center,
                center,
                outerRadius - 8,
                bearing,
              );
              const centerTickEnd = polarToCartesian(
                center,
                center,
                outerRadius - 1,
                bearing,
              );

              return (
                <g
                  key={contact.key}
                  className="NtosShipSensors__plotTarget"
                  onClick={() => onSelectContact(contact)}
                >
                  <title>
                    {`${contact.name} (${formatAngle(bearing)} \u00B1 ${formatAngle(spread)})`}
                  </title>
                  {isSelected && (
                    <line
                      x1={center}
                      y1={center}
                      x2={centerTickStart.x}
                      y2={centerTickStart.y}
                      stroke="currentColor"
                      strokeOpacity={0.45}
                      strokeWidth={1}
                      strokeDasharray="2 2"
                    />
                  )}
                  <path
                    d={describeBearingArc(
                      center,
                      center,
                      outerRadius - 4,
                      bearing,
                      spread,
                    )}
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity={isSelected ? 1 : 0.7}
                    strokeWidth={isSelected ? 4 : 2.5}
                    strokeDasharray={isSelected ? undefined : '4 2'}
                  />
                  <line
                    x1={centerTickStart.x}
                    y1={centerTickStart.y}
                    x2={centerTickEnd.x}
                    y2={centerTickEnd.y}
                    stroke="currentColor"
                    strokeOpacity={isSelected ? 1 : 0.75}
                    strokeWidth={isSelected ? 2 : 1.2}
                  />
                </g>
              );
            })}

            {/* Known contacts: true bearing markers on azimuth ring */}
            {knownPlots.map(({ contact, bearing }) => {
              const isSelected = contact.key === selectedKey;
              const markerRadius = outerRadius - 10;
              const pt = polarToCartesian(
                center,
                center,
                markerRadius,
                bearing,
              );
              const ringPt = polarToCartesian(
                center,
                center,
                outerRadius - 1,
                bearing,
              );

              return (
                <g
                  key={contact.key}
                  className="NtosShipSensors__plotTarget"
                  onClick={() => onSelectContact(contact)}
                >
                  <title>{`${contact.name} (${formatBearing(bearing)})`}</title>
                  {isSelected && (
                    <line
                      x1={center}
                      y1={center}
                      x2={pt.x}
                      y2={pt.y}
                      stroke="currentColor"
                      strokeOpacity={0.45}
                      strokeWidth={1}
                    />
                  )}
                  <line
                    x1={pt.x}
                    y1={pt.y}
                    x2={ringPt.x}
                    y2={ringPt.y}
                    stroke="currentColor"
                    strokeOpacity={isSelected ? 0.75 : 0.3}
                    strokeWidth={1}
                  />
                  {isSelected && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={7}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.5}
                    />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={4}
                    fill={contact.color || 'currentColor'}
                    stroke="currentColor"
                    strokeOpacity={0.6}
                    strokeWidth={0.8}
                  />
                </g>
              );
            })}

            {bearingClusters.map((cluster) => {
              const labelPt = polarToCartesian(
                center,
                center,
                outerRadius + 11,
                cluster.bearing,
              );
              return (
                <text
                  key={`cluster-${cluster.bearing}`}
                  x={labelPt.x}
                  y={labelPt.y + 3}
                  textAnchor="middle"
                  fontSize="8"
                  fontWeight="bold"
                  fontFamily="monospace"
                  fill="currentColor"
                  fillOpacity={0.8}
                >
                  &times;{cluster.count}
                </text>
              );
            })}
          </svg>
        </Stack.Item>

        <Stack.Item width="100%">
          <Stack align="center" justify="space-between" g={0.5}>
            <Stack.Item>
              <Box color="label" fontSize={0.85} style={MONO_STYLE}>
                {contacts.length}{' '}
                {contacts.length === 1 ? 'contact' : 'contacts'}
                {contacts.length > 0 &&
                  ` (${knownCount} id / ${unknownCount} tr)`}
              </Box>
            </Stack.Item>
            {selectedContact && (
              <Stack.Item>
                <Box fontSize={0.85} style={MONO_STYLE}>
                  {selectedContact.kind === 'known'
                    ? formatBearing(selectedContact.rawBearing)
                    : `${formatAngle(selectedContact.rawBearing)} \u00B1 ${formatAngle(selectedContact.variability ?? 0)}`}
                </Box>
              </Stack.Item>
            )}
          </Stack>
        </Stack.Item>
      </Stack>
    </Section>
  );
};

type ContactsPanelProps = {
  contacts: ContactEntry[];
  selectedKey: string | null;
  lostContactName: string | null;
  sortColumn: SortColumn;
  sortDirection: SortDirection;
  onSort: (column: SortColumn) => void;
  onSelectContact: (contact: ContactEntry) => void;
  onDismissLost: () => void;
};

const ContactsPanel = (props: ContactsPanelProps) => {
  const {
    contacts,
    selectedKey,
    lostContactName,
    sortColumn,
    sortDirection,
    onSort,
    onSelectContact,
    onDismissLost,
  } = props;
  const { act } = useBackend<NtosShipSensorsData>();

  const renderSortIcon = (column: SortColumn) => {
    if (sortColumn !== column) {
      return null;
    }
    return (
      <Icon
        name={sortDirection === 'asc' ? 'caret-up' : 'caret-down'}
        size={0.85}
      />
    );
  };

  return (
    <Section title="Contacts" fill scrollable>
      {lostContactName && (
        <NoticeBox mb={0.75}>
          <Stack align="center" justify="space-between" g={0.5}>
            <Stack.Item>
              Contact lost: <strong>{lostContactName}</strong>
            </Stack.Item>
            <Stack.Item>
              <Button icon="times" onClick={onDismissLost} />
            </Stack.Item>
          </Stack>
        </NoticeBox>
      )}

      {contacts.length > 0 ? (
        <Table>
          <Table.Row header>
            <Table.Cell>
              <button
                type="button"
                className="NtosShipSensors__sortButton"
                onClick={() => onSort('name')}
              >
                Designation {renderSortIcon('name')}
              </button>
            </Table.Cell>
            <Table.Cell collapsing>
              <button
                type="button"
                className="NtosShipSensors__sortButton"
                onClick={() => onSort('bearing')}
              >
                Bearing {renderSortIcon('bearing')}
              </button>
            </Table.Cell>
            <Table.Cell collapsing>
              <button
                type="button"
                className="NtosShipSensors__sortButton"
                onClick={() => onSort('status')}
              >
                Status {renderSortIcon('status')}
              </button>
            </Table.Cell>
            <Table.Cell collapsing>Trace</Table.Cell>
            <Table.Cell collapsing textAlign="right">
              Action
            </Table.Cell>
          </Table.Row>

          {contacts.map((contact) => {
            const isSelected = contact.key === selectedKey;
            const isKnown = contact.kind === 'known';

            return (
              <Table.Row
                key={contact.key}
                className={[
                  'NtosShipSensors__contactRow',
                  isSelected && 'NtosShipSensors__contactRow--selected',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => onSelectContact(contact)}
              >
                <Table.Cell>
                  <Box
                    inline
                    mr={0.75}
                    style={{
                      width: '8px',
                      height: '8px',
                      verticalAlign: 'middle',
                      backgroundColor: isKnown
                        ? contact.color || 'currentColor'
                        : 'transparent',
                      border: isKnown ? 'none' : '1px solid currentColor',
                      opacity: isKnown ? 1 : 0.7,
                    }}
                  />
                  <span
                    className="NtosShipSensors__truncate"
                    title={contact.name}
                  >
                    {contact.name}
                  </span>
                </Table.Cell>

                <Table.Cell collapsing style={MONO_STYLE}>
                  {isKnown
                    ? formatBearing(contact.rawBearing)
                    : `${formatAngle(contact.rawBearing)} \u00B1 ${formatAngle(contact.variability ?? 0)}`}
                </Table.Cell>

                <Table.Cell collapsing>
                  <Box color={isKnown ? undefined : 'label'} fontSize={0.9}>
                    {isKnown ? 'Identified' : 'Tracing'}
                  </Box>
                </Table.Cell>

                <Table.Cell collapsing width="72px">
                  {isKnown ? (
                    <Box color="label" fontSize={0.85} style={MONO_STYLE}>
                      &mdash;
                    </Box>
                  ) : (
                    <ProgressBar
                      value={contact.progress}
                      minValue={0}
                      maxValue={100}
                    />
                  )}
                </Table.Cell>

                <Table.Cell collapsing textAlign="right">
                  {isKnown && contact.ref ? (
                    <Button
                      icon="search"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectContact(contact);
                        act('scan', { ref: contact.ref });
                      }}
                    >
                      Scan
                    </Button>
                  ) : (
                    <Box color="label" fontSize={0.85} style={MONO_STYLE}>
                      &mdash;
                    </Box>
                  )}
                </Table.Cell>
              </Table.Row>
            );
          })}
        </Table>
      ) : (
        <Box color="label">No contacts detected.</Box>
      )}
    </Section>
  );
};

type ScanDataPanelProps = {
  lastScan?: LastScan;
  selectedContact: ContactEntry | null;
};

const ScanDataPanel = (props: ScanDataPanelProps) => {
  const { lastScan, selectedContact } = props;
  const { act } = useBackend<NtosShipSensorsData>();

  const scanMatchesSelection =
    !selectedContact ||
    !lastScan ||
    (lastScan.ref && selectedContact.ref
      ? lastScan.ref === selectedContact.ref
      : lastScan.name === selectedContact.name);

  const structured = lastScan?.structured;

  return (
    <Section
      title="Scan Data"
      fill
      buttons={
        lastScan && (
          <Button icon="print" onClick={() => act('print')}>
            Print
          </Button>
        )
      }
    >
      {selectedContact && !scanMatchesSelection && (
        <NoticeBox mb={0.75}>
          Selected contact <strong>{selectedContact.name}</strong> has not been
          scanned.
          {lastScan ? ` Showing last recorded scan: ${lastScan.name}.` : ''}
        </NoticeBox>
      )}

      {lastScan ? (
        <Stack vertical g={0.6}>
          <Stack.Item>
            <Stack align="center" justify="space-between" wrap g={1}>
              <Stack.Item>
                {structured ? (
                  <Box color="label" fontSize={0.85}>
                    {structured.contact_type || 'Contact Report'}
                  </Box>
                ) : (
                  <Box bold>{lastScan.name}</Box>
                )}
              </Stack.Item>
              <Stack.Item>
                <Stack align="center" g={1.25}>
                  {Boolean(lastScan.timestamp) && (
                    <Stack.Item>
                      <Box color="label" fontSize={0.85} style={MONO_STYLE}>
                        {lastScan.timestamp}
                      </Box>
                    </Stack.Item>
                  )}
                  <Stack.Item>
                    <Box color="label" fontSize={0.85} style={MONO_STYLE}>
                      Grid: {lastScan.location}
                    </Box>
                  </Stack.Item>
                </Stack>
              </Stack.Item>
            </Stack>
          </Stack.Item>

          <Stack.Item>
            <Divider />
          </Stack.Item>

          {structured ? (
            <Stack.Item>
              <LabeledList>
                <LabeledList.Item label="Contact identification">
                  {structured.contact_type
                    ? `${structured.contact_name || lastScan.name} (${structured.contact_type})`
                    : structured.contact_name || lastScan.name}
                </LabeledList.Item>

                {Boolean(structured.registration) && (
                  <LabeledList.Item label="Registration">
                    {structured.registration}
                  </LabeledList.Item>
                )}

                {Boolean(structured.transponder) && (
                  <LabeledList.Item label="Transponder">
                    {structured.transponder}
                  </LabeledList.Item>
                )}

                {Boolean(structured.classification) && (
                  <LabeledList.Item label="Vessel classification">
                    {structured.classification}
                  </LabeledList.Item>
                )}

                {typeof structured.mass === 'number' && (
                  <LabeledList.Item label="Mass">
                    <Box style={MONO_STYLE}>{structured.mass} tons</Box>
                  </LabeledList.Item>
                )}

                {structured.moving !== undefined && (
                  <LabeledList.Item label="Movement">
                    {structured.moving ? (
                      <Box style={MONO_STYLE}>
                        {structured.heading !== null &&
                        structured.heading !== undefined
                          ? `Heading ${formatAngle(structured.heading)}`
                          : 'Moving'}
                        {typeof structured.speed === 'number'
                          ? `, speed ${structured.speed}`
                          : ''}
                      </Box>
                    ) : (
                      'Stationary at time of scan'
                    )}
                  </LabeledList.Item>
                )}

                {typeof structured.life_signs === 'number' && (
                  <LabeledList.Item label="Life signs">
                    <Box style={MONO_STYLE}>
                      {structured.life_signs > 0
                        ? structured.life_signs
                        : 'None'}
                    </Box>
                  </LabeledList.Item>
                )}

                {(Boolean(structured.distress) ||
                  (structured.notes && structured.notes.length > 0)) && (
                  <LabeledList.Item label="Additional notes">
                    <Stack vertical g={0.25}>
                      {Boolean(structured.distress) && (
                        <Stack.Item>
                          <Box bold color="average">
                            Broadcasting distress signal.
                          </Box>
                        </Stack.Item>
                      )}
                      {structured.notes?.map((note, idx) => (
                        <Stack.Item key={idx}>
                          <Box>{note}</Box>
                        </Stack.Item>
                      ))}
                    </Stack>
                  </LabeledList.Item>
                )}
              </LabeledList>
            </Stack.Item>
          ) : (
            lastScan.data.map((entry, idx) => (
              <Stack.Item key={idx}>
                <Box>{renderSafeFormattedLine(entry)}</Box>
              </Stack.Item>
            ))
          )}
        </Stack>
      ) : (
        <Box color="label">No scan recorded.</Box>
      )}
    </Section>
  );
};
