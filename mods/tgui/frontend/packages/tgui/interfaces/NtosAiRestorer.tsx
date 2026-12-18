import { useState } from 'react';
import {
  Box,
  Button,
  Input,
  LabeledList,
  NoticeBox,
  NumberInput,
  ProgressBar,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NTOSData, NtosWindow } from '../layouts/NtosWindow';
import {
  FakeSkillEntry,
  NtosSkillFailSection,
  NtosTerminalSection,
} from './common/NtosExtras';

type AiLawEntry = {
  index: number | string;
  text: string;
};

export type NtosAiRestorerData = NTOSData & {
  terminal?: BooleanLike;
  is_silicon?: BooleanLike;
  skill_fail?: FakeSkillEntry[] | null;
  error?: string | null;
  restoring?: BooleanLike;
  ai_name?: string;
  ai_integrity?: number;
  ai_capacitor?: number;
  ai_isdamaged?: BooleanLike;
  ai_isdead?: BooleanLike;
  ai_laws?: AiLawEntry[];
  min_law_sector?: number;
  max_law_sector?: number;
};

function getHealthRange(value: number) {
  return {
    good: [100, 100] as [number, number],
    average: [50, 99] as [number, number],
    bad: [0, 49] as [number, number],
  };
}

export const NtosAiRestorer = () => {
  const { act, data } = useBackend<NtosAiRestorerData>();
  const {
    terminal,
    is_silicon,
    skill_fail,
    error,
    restoring,
    ai_name = 'Unknown',
    ai_integrity = 0,
    ai_capacitor = 0,
    ai_isdamaged,
    ai_isdead,
    min_law_sector = 15,
    max_law_sector = 50,
  } = data;
  const ai_laws = data.ai_laws ?? [];

  const [newLawText, setNewLawText] = useState('');
  const [newLawSector, setNewLawSector] = useState(min_law_sector);

  const clampedSector = Math.min(
    max_law_sector,
    Math.max(min_law_sector, newLawSector),
  );

  const handleSubmitLaw = () => {
    const trimmed = newLawText.trim();
    if (!trimmed) {
      return;
    }
    act('PRG_addCustomSuppliedLaw', {
      law: trimmed,
      sector: clampedSector,
    });
    setNewLawText('');
  };

  return (
    <NtosWindow title="AI Maintenance Utility" width={600} height={635}>
      <NtosWindow.Content scrollable>
        <Stack vertical g={1}>
          {Array.isArray(skill_fail) && skill_fail.length > 0 ? (
            <Stack.Item>
              <NtosSkillFailSection entries={skill_fail} />
            </Stack.Item>
          ) : error ? (
            <Stack.Item>
              <NoticeBox danger>ERROR: {error}</NoticeBox>
            </Stack.Item>
          ) : (
            <>
              <Stack.Item>
                <Section
                  title="System Status"
                  buttons={
                    <Button
                      icon="tools"
                      selected={Boolean(restoring)}
                      disabled={!ai_isdamaged}
                      onClick={() => act('PRG_beginReconstruction')}
                    >
                      {restoring ? 'Reconstructing...' : 'Reconstruct'}
                    </Button>
                  }
                >
                  <LabeledList>
                    <LabeledList.Item label="Current AI">
                      <Box bold>{ai_name}</Box>
                    </LabeledList.Item>
                    <LabeledList.Item label="Status">
                      <Box bold color={ai_isdead ? 'bad' : 'good'}>
                        {ai_isdead ? 'Nonfunctional' : 'Functional'}
                      </Box>
                    </LabeledList.Item>
                    <LabeledList.Item label="System Integrity">
                      <ProgressBar
                        value={ai_integrity}
                        minValue={0}
                        maxValue={100}
                        ranges={getHealthRange(ai_integrity)}
                      >
                        {ai_integrity}%
                      </ProgressBar>
                    </LabeledList.Item>
                    <LabeledList.Item label="Capacitor Status">
                      <ProgressBar
                        value={ai_capacitor}
                        minValue={0}
                        maxValue={100}
                        ranges={getHealthRange(ai_capacitor)}
                      >
                        {ai_capacitor}%
                      </ProgressBar>
                    </LabeledList.Item>
                  </LabeledList>
                </Section>
              </Stack.Item>

              <Stack.Item>
                <Section title={`Active Laws (${ai_laws.length})`}>
                  {ai_laws.length === 0 ? (
                    <Box color="label">No laws uploaded.</Box>
                  ) : (
                    <Box style={{ maxHeight: '200px', overflowY: 'auto' }}>
                      <Table>
                        {ai_laws.map((law, index) => (
                          <Table.Row
                            key={`${law.index}-${index}`}
                            className="candystripe"
                          >
                            <Table.Cell collapsing bold color="label">
                              {law.index}:
                            </Table.Cell>
                            <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                              {law.text}
                            </Table.Cell>
                          </Table.Row>
                        ))}
                      </Table>
                    </Box>
                  )}
                </Section>
              </Stack.Item>

              <Stack.Item>
                <Section title="Law Operations">
                  {Boolean(is_silicon) && (
                    <NoticeBox info>
                      Law modification controls are restricted to non-silicon
                      operators.
                    </NoticeBox>
                  )}
                  <Stack vertical g={1}>
                    <Stack.Item>
                      <Stack wrap g={0.5}>
                        <Stack.Item>
                          <Button.Confirm
                            icon="undo"
                            confirmContent="Confirm Reset?"
                            disabled={Boolean(is_silicon)}
                            onClick={() => act('PRG_resetLaws')}
                          >
                            Reset Non-Core
                          </Button.Confirm>
                        </Stack.Item>
                        <Stack.Item>
                          <Button.Confirm
                            icon="file-upload"
                            confirmContent="Confirm Default?"
                            disabled={Boolean(is_silicon)}
                            onClick={() => act('PRG_uploadDefault')}
                          >
                            Upload Default
                          </Button.Confirm>
                        </Stack.Item>
                        <Stack.Item>
                          <Button.Confirm
                            icon="trash"
                            color="bad"
                            confirmContent="Confirm Purge?"
                            disabled={Boolean(is_silicon)}
                            onClick={() => act('PRG_purgeAiLaws')}
                          >
                            Purge All Laws
                          </Button.Confirm>
                        </Stack.Item>
                      </Stack>
                    </Stack.Item>

                    <Stack.Item>
                      <Stack g={0.5} align="center">
                        <Stack.Item>
                          <NumberInput
                            value={clampedSector}
                            minValue={min_law_sector}
                            maxValue={max_law_sector}
                            step={1}
                            width="60px"
                            unit="Sector"
                            disabled={Boolean(is_silicon)}
                            onChange={(val) => setNewLawSector(val)}
                          />
                        </Stack.Item>
                        <Stack.Item grow>
                          <Input
                            fluid
                            placeholder="Enter freeform supplied law..."
                            value={newLawText}
                            disabled={Boolean(is_silicon)}
                            onInput={(_, val) => setNewLawText(val)}
                            onChange={(_, val) => setNewLawText(val)}
                            onEnter={handleSubmitLaw}
                          />
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            icon="plus"
                            disabled={Boolean(is_silicon) || !newLawText.trim()}
                            onClick={handleSubmitLaw}
                          >
                            Add Freeform Law
                          </Button>
                        </Stack.Item>
                      </Stack>
                    </Stack.Item>
                  </Stack>
                </Section>
              </Stack.Item>
            </>
          )}

          {Boolean(terminal) && (
            <Stack.Item>
              <NtosTerminalSection />
            </Stack.Item>
          )}
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
