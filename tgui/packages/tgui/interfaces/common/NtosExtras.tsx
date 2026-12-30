import { Box, Button, LabeledList, Section } from 'tgui-core/components';

import { useBackend } from '../../backend';
import { sanitizeText } from '../../sanitize';

export type FakeSkillEntry = {
  key: string;
  value: string | number;
};

export const NtosSkillFailSection = (props: { entries: FakeSkillEntry[] }) => {
  const { entries } = props;
  return (
    <Section title="System Diagnostics">
      <LabeledList>
        {entries.map((entry, index) => (
          <LabeledList.Item
            key={`${entry.key}-${index}`}
            label={sanitizeText(String(entry.key))}
          >
            {sanitizeText(String(entry.value))}
          </LabeledList.Item>
        ))}
      </LabeledList>
    </Section>
  );
};

export const NtosTerminalSection = () => {
  const { act } = useBackend();
  return (
    <Section title="Manual System Access">
      <Button icon="terminal" onClick={() => act('PC_terminal')}>
        Activate Terminal
      </Button>
    </Section>
  );
};

export const NtosBinaryStream = (props: { lines: string[] }) => {
  const { lines } = props;
  return (
    <Box p={0.75} backgroundColor="rgba(0, 0, 0, 0.35)" fontFamily="monospace">
      {lines.map((line, index) => (
        <Box key={index}>{line}</Box>
      ))}
    </Box>
  );
};
