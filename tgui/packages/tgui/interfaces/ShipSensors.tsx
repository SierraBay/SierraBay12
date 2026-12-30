import {
  Box,
  Button,
  NumberInput,
  ProgressBar,
  Section,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts/Window';
import { sanitizeText } from '../sanitize';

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

type LastScan = {
  name: string;
  location: string;
  data: string[];
};

type Data = {
  allowchange: BooleanLike;
  viewing: BooleanLike;
  muted: BooleanLike;
  sound_off: BooleanLike;
  status: string;
  range: string | number;
  max_range?: number;
  on: BooleanLike;
  heat?: number;
  critical_heat?: number;
  unknown_contacts?: UnknownContact[];
  known_contacts?: KnownContact[];
  last_scan?: LastScan;
};

const STATUS_LABELS: Record<string, string> = {
  OK: 'OK',
  MISSING: 'Not linked',
  DESTROYED: 'Destroyed',
  'NO POWER': 'No power',
  'VACUUM SEAL BROKEN': 'Vacuum seal broken',
};

function formatAngle(value: string | number) {
  return typeof value === 'number' ? `${value}°` : value;
}

export const ShipSensors = () => {
  const { act, data } = useBackend<Data>();
  const {
    allowchange,
    viewing,
    muted,
    sound_off,
    status,
    range,
    max_range = 7,
    on,
    heat = 0,
    critical_heat = 50,
    unknown_contacts = [],
    known_contacts = [],
    last_scan,
  } = data;
  const canAdjust = Boolean(allowchange);
  const isMissing = status === 'MISSING';
  const hasContacts = known_contacts.length > 0 || unknown_contacts.length > 0;
  const heatLimit = Math.max(1, critical_heat);
  const heatPercent = Math.round((100 * heat) / heatLimit);

  let heatStatus = 'Temperature low';
  let heatColor = 'var(--bridge-muted)';
  if (heat >= heatLimit * 0.75) {
    heatStatus = 'Critical temperature. Switch off sensors or reduce power';
    heatColor = 'bad';
  } else if (heat >= heatLimit * 0.5) {
    heatStatus = 'Temperature high';
    heatColor = 'average';
  }

  return (
    <Window width={420} height={530}>
      <Window.Content className="BridgeConsole ShipSensors" fitted scrollable>
        <div className="ShipSensors__sections">
          <Section title="Controls">
            <dl className="ShipSensors__controls">
              {canAdjust && (
                <>
                  <div>
                    <dt>Power</dt>
                    <dd>
                      <Button
                        selected={Boolean(on)}
                        disabled={isMissing}
                        onClick={() => act('toggle')}
                      >
                        {on ? 'On' : 'Off'}
                      </Button>
                    </dd>
                  </div>
                  <div>
                    <dt>Range</dt>
                    <dd>
                      {isMissing ? (
                        <span className="ShipSensors__muted">Unavailable</span>
                      ) : (
                        <NumberInput
                          value={Number(range) || 1}
                          minValue={1}
                          maxValue={Math.max(1, max_range)}
                          step={1}
                          width="64px"
                          onChange={(value) => act('range', { range: value })}
                        />
                      )}
                    </dd>
                  </div>
                </>
              )}
              <div>
                <dt>Sector map view</dt>
                <dd>
                  <Button
                    selected={Boolean(viewing)}
                    onClick={() => act('viewing')}
                  >
                    {viewing ? 'Engaged' : 'Disengaged'}
                  </Button>
                </dd>
              </div>
              <div>
                <dt>Contact readout</dt>
                <dd className="ShipSensors__readoutActions">
                  <Button onClick={() => act('mute')}>
                    {muted ? 'Disabled' : 'Enabled'}
                  </Button>
                  {canAdjust && (
                    <Button
                      {...{ role: 'button' }}
                      aria-label="Mute alert sound"
                      aria-pressed={Boolean(sound_off)}
                      icon={sound_off ? 'volume-off' : 'volume-up'}
                      selected={Boolean(sound_off)}
                      tooltip={
                        sound_off ? 'Enable alert sound' : 'Mute alert sound'
                      }
                      onClick={() => act('sound_off')}
                    />
                  )}
                </dd>
              </div>
            </dl>
          </Section>

          {canAdjust && (
            <Section title="Status">
              <div className="ShipSensors__statusLine">
                <span className="ShipSensors__muted">Sensor suite</span>
                <span>{STATUS_LABELS[status] ?? status}</span>
              </div>
              {isMissing ? (
                <div className="ShipSensors__muted">
                  Temperature unavailable
                </div>
              ) : (
                <div className="ShipSensors__temperature">
                  <div className="ShipSensors__statusLine">
                    <Box color={heatColor}>{heatStatus}</Box>
                    <span className="ShipSensors__reading">{heatPercent}%</span>
                  </div>
                  <ProgressBar
                    {...{ role: 'meter' }}
                    aria-label="Sensor temperature relative to limit"
                    aria-valuenow={Math.max(0, Math.min(heat, heatLimit))}
                    aria-valuemax={heatLimit}
                    aria-valuetext={`${heatPercent}% of temperature limit`}
                    className="ShipSensors__meter"
                    color={heatColor}
                    value={heat}
                    maxValue={heatLimit}
                    empty
                  />
                </div>
              )}
            </Section>
          )}

          <Section title="Contacts">
            {hasContacts ? (
              <ul className="ShipSensors__contacts">
                {known_contacts.map((contact) => (
                  <li key={contact.ref} className="ShipSensors__contact">
                    <div className="ShipSensors__contactDetails">
                      <div className="ShipSensors__contactName">
                        <span
                          aria-hidden="true"
                          className="ShipSensors__contactDot"
                          style={{ backgroundColor: contact.color }}
                        />
                        <span>{contact.name}</span>
                      </div>
                      <div className="ShipSensors__muted">
                        Bearing{' '}
                        <span className="ShipSensors__reading">
                          {formatAngle(contact.bearing)}
                        </span>
                      </div>
                    </div>
                    <Button
                      {...{ role: 'button' }}
                      aria-label={`Scan ${contact.name}`}
                      icon="search"
                      onClick={() => act('scan', { ref: contact.ref })}
                    >
                      Scan
                    </Button>
                  </li>
                ))}
                {unknown_contacts.map((contact, index) => (
                  <li
                    key={`${contact.name}-${index}`}
                    className="ShipSensors__contact"
                  >
                    <div className="ShipSensors__contactDetails">
                      <div className="ShipSensors__contactName">
                        <span
                          aria-hidden="true"
                          className="ShipSensors__contactDot"
                        />
                        <span>{contact.name}</span>
                      </div>
                      <div className="ShipSensors__muted">
                        Bearing{' '}
                        <span className="ShipSensors__reading">
                          {formatAngle(contact.bearing)} ±{' '}
                          {formatAngle(contact.variability)}
                        </span>
                      </div>
                    </div>
                    <span className="ShipSensors__trace">
                      Trace{' '}
                      <span className="ShipSensors__reading">
                        {contact.progress}%
                      </span>
                    </span>
                    <ProgressBar
                      {...{ role: 'progressbar' }}
                      aria-label={`Identification progress for ${contact.name}`}
                      aria-valuenow={Math.max(
                        0,
                        Math.min(100, contact.progress),
                      )}
                      className="ShipSensors__meter ShipSensors__traceMeter"
                      color="var(--bridge-accent)"
                      value={contact.progress}
                      maxValue={100}
                      empty
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="ShipSensors__muted">No contacts detected</div>
            )}
          </Section>

          <Section
            title="Scan data"
            buttons={
              last_scan && (
                <Button icon="print" onClick={() => act('print')}>
                  Print
                </Button>
              )
            }
          >
            {last_scan ? (
              <>
                <div className="ShipSensors__statusLine">
                  <span className="ShipSensors__scanName">
                    {last_scan.name}
                  </span>
                  <span className="ShipSensors__reading" title="Scan location">
                    {last_scan.location}
                  </span>
                </div>
                <div className="ShipSensors__scanData">
                  {last_scan.data.map((entry, index) => (
                    <Box
                      key={index}
                      dangerouslySetInnerHTML={{ __html: sanitizeText(entry) }}
                    />
                  ))}
                </div>
              </>
            ) : (
              <div className="ShipSensors__muted">No scan recorded</div>
            )}
          </Section>

          {isMissing && (
            <Button fluid onClick={() => act('link')}>
              Link sensor suite
            </Button>
          )}
        </div>
      </Window.Content>
    </Window>
  );
};
