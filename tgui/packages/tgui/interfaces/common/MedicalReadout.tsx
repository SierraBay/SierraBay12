import { Box, Button, ProgressBar, Section } from 'tgui-core/components';

import { sanitizeText } from '../../sanitize';

const tags = [
  'div',
  'span',
  'b',
  'strong',
  'br',
  'i',
  'u',
  'font',
  'center',
  'table',
  'tr',
  'td',
  'th',
  'thead',
  'tbody',
  'hr',
  'h2',
  'small',
  'ul',
  'li',
  'p',
];
export function MedicalReadout({ html }: { html: string }) {
  return (
    <Box
      className="MedicalReadout"
      dangerouslySetInnerHTML={{
        __html: sanitizeText(html, tags, ['style', 'background']),
      }}
    />
  );
}

export function Patient({ scan, eject }: { scan?: string; eject: () => void }) {
  return (
    <Section
      title="Patient"
      buttons={
        <Button icon="eject" disabled={!scan} onClick={eject}>
          Eject occupant
        </Button>
      }
    >
      {scan ? (
        <MedicalReadout html={scan} />
      ) : (
        <Box color="label">Chamber empty</Box>
      )}
    </Section>
  );
}

export function CollectionBeaker({
  volume,
  capacity,
  label,
  eject,
}: {
  volume: number;
  capacity?: number;
  label?: string;
  eject: () => void;
}) {
  return (
    <Section
      title="Beaker"
      buttons={
        <Button icon="eject" disabled={!capacity} onClick={eject}>
          Eject
        </Button>
      }
    >
      <ProgressBar value={volume} maxValue={capacity || 1} color="blue">
        {capacity
          ? [label, +volume.toFixed(2) + ' / ' + capacity + ' u']
              .filter(Boolean)
              .join(' · ')
          : 'No beaker loaded'}
      </ProgressBar>
    </Section>
  );
}
