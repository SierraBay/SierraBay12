import { Box, Button } from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

const THRUST_DIRECTIONS = [
  { direction: 9, rotation: -45, label: 'Northwest' },
  { direction: 1, rotation: 0, label: 'North' },
  { direction: 5, rotation: 45, label: 'Northeast' },
  { direction: 8, rotation: -90, label: 'West' },
  { direction: 0, rotation: 0, label: 'Brake' },
  { direction: 4, rotation: 90, label: 'East' },
  { direction: 10, rotation: -135, label: 'Southwest' },
  { direction: 2, rotation: 180, label: 'South' },
  { direction: 6, rotation: 135, label: 'Southeast' },
];

type ThrustPadProps = {
  disabled: boolean;
  onDirection: (direction: number) => void;
};

export function HelmThrustPad({ disabled, onDirection }: ThrustPadProps) {
  return (
    <div className="Helm__thrustPad" role="group" aria-label="Thrust controls">
      {THRUST_DIRECTIONS.map(({ direction, rotation, label }) => (
        <Button
          key={direction}
          className={direction === 0 ? 'Helm__brake' : undefined}
          {...{ role: 'button' }}
          aria-label={label}
          aria-disabled={disabled}
          disabled={disabled}
          icon={direction === 0 ? 'hand-paper' : 'arrow-up'}
          iconRotation={rotation}
          tooltip={label}
          onClick={() => onDirection(direction)}
        />
      ))}
    </div>
  );
}

type FlightReadoutProps = {
  eta?: string;
  speed?: number;
  speed_slow?: BooleanLike;
  speed_fast?: BooleanLike;
  acceleration?: number;
  heading?: number;
};

export function HelmFlightReadouts({
  eta,
  speed,
  speed_slow,
  speed_fast,
  acceleration,
  heading,
}: FlightReadoutProps) {
  const speedColor = speed_slow ? 'good' : speed_fast ? 'average' : undefined;

  return (
    <dl className="Helm__readouts">
      <div>
        <dt>ETA to next grid</dt>
        <dd>{eta || '—'}</dd>
      </div>
      <div>
        <dt>Speed</dt>
        <Box as="dd" className="Helm__primaryReading" color={speedColor}>
          {typeof speed === 'number' ? `${speed} Gm/h` : '—'}
        </Box>
      </div>
      <div>
        <dt>Acceleration</dt>
        <dd>
          {typeof acceleration === 'number' ? `${acceleration} Gm/h` : '—'}
        </dd>
      </div>
      <div>
        <dt>Heading</dt>
        <dd className="Helm__primaryReading">
          {typeof heading === 'number' ? `${heading}°` : '—'}
        </dd>
      </div>
    </dl>
  );
}
