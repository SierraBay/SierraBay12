import { Box, RoundGauge, Stack } from 'tgui-core/components';

export type DoorStatus = {
  state?: string;
  lock?: string;
};

export function getPressureColor(pressure: number): string {
  if (pressure >= 90 && pressure <= 112) {
    return 'good';
  }
  if (
    (pressure >= 80 && pressure < 90) ||
    (pressure > 112 && pressure <= 120)
  ) {
    return 'average';
  }
  return 'bad';
}

export function getDockingMeta(status?: string | null): {
  label: string;
  color: string;
} {
  switch (status) {
    case 'docked':
      return { label: 'Docked', color: 'good' };
    case 'docking':
      return { label: 'Docking', color: 'average' };
    case 'undocking':
      return { label: 'Undocking', color: 'average' };
    case 'undocked':
      return { label: 'Undocked', color: 'label' };
    default:
      return { label: 'No Link', color: 'bad' };
  }
}

export const PRESSURE_RANGES: Record<string, [number, number]> = {
  bad: [0, 80],
  average: [80, 90],
  good: [90, 112],
};

export const PRESSURE_FULL_RANGES: Record<string, [number, number]> = {
  bad: [0, 200],
  average: [80, 120],
  good: [90, 112],
};

export const GoonPressureDial = (props: {
  label?: string;
  pressure: number;
  size?: number;
}) => {
  const { label, pressure, size = 1.55 } = props;
  const rounded = Math.round(pressure);
  const color = getPressureColor(rounded);

  return (
    <Box textAlign="center">
      {label && (
        <Box fontSize={0.85} color="label" mb={0.25}>
          {label}
        </Box>
      )}
      <RoundGauge
        value={Math.max(0, Math.min(200, rounded))}
        minValue={0}
        maxValue={200}
        size={size}
        format={() => ''}
        ranges={PRESSURE_FULL_RANGES}
      />
      <Box fontFamily="monospace" bold color={color}>
        {rounded} kPa
      </Box>
    </Box>
  );
};

export const InlinePressureReadout = (props: {
  pressure: number;
  size?: number;
}) => {
  const { pressure, size = 1.45 } = props;
  const rounded = Math.round(pressure);
  const color = getPressureColor(rounded);

  return (
    <Stack align="center" g={0.75}>
      <Stack.Item>
        <RoundGauge
          value={Math.max(0, Math.min(200, rounded))}
          minValue={0}
          maxValue={200}
          size={size}
          format={() => ''}
          ranges={PRESSURE_FULL_RANGES}
        />
      </Stack.Item>
      <Stack.Item>
        <Box fontFamily="monospace" bold color={color}>
          {rounded} kPa
        </Box>
      </Stack.Item>
    </Stack>
  );
};

export const DoorStatusText = (props: { state?: string; lock?: string }) => {
  const { state, lock } = props;
  const isOpen = state === 'open';
  const isLocked = lock === 'locked';

  return (
    <>
      <Box inline color={isOpen ? 'average' : 'good'}>
        {isOpen ? 'Open' : state === 'closed' ? 'Closed' : 'Unknown'}
      </Box>
      {lock && (
        <Box inline color={isLocked ? 'bad' : 'label'} ml={0.5}>
          {isLocked ? '[Locked]' : '[Unlocked]'}
        </Box>
      )}
    </>
  );
};

export const HazardBox = (props: { children: React.ReactNode }) => (
  <Box
    className="GoonHazardBox"
    style={{
      backgroundColor: '#601B1B',
      borderRadius: 'var(--border-radius-small)',
      padding: '0.5em 0.65em',
      marginTop: '0.5em',
    }}
  >
    {props.children}
  </Box>
);
