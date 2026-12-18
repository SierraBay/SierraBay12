import { useState } from 'react';
import {
  Box,
  Button,
  Divider,
  Input,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
  Tabs,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { NtosBinaryStream } from './common/NtosExtras';

type DecrypterAccessEntry = {
  desc: string;
  ref: string;
  allowed: BooleanLike;
  blocked: BooleanLike;
};

type DecrypterRegion = {
  name: string;
  regid: number;
  accesses: DecrypterAccessEntry[];
};

export type NtosAccessDecrypterData = NTOSData & {
  message?: string | null;
  running?: BooleanLike;
  has_cpu?: BooleanLike;
  has_card_slot?: BooleanLike;
  has_card?: BooleanLike;
  rate?: number;
  progress?: number;
  target_progress?: number;
  target_access?: string | null;
  dos_strings?: string[];
  regions?: DecrypterRegion[];
};

export const NtosAccessDecrypter = () => {
  const { act, data } = useBackend<NtosAccessDecrypterData>();
  const {
    message,
    running,
    has_cpu,
    has_card_slot,
    has_card,
    rate = 0,
    progress = 0,
    target_progress = 300,
    target_access,
  } = data;
  const dos_strings = data.dos_strings ?? [];
  const regions = data.regions ?? [];

  const [selectedRegionName, setSelectedRegionName] = useState<string | null>(
    null,
  );
  const [searchQuery, setSearchQuery] = useState('');

  const activeRegion =
    regions.find((region) => region.name === selectedRegionName) || regions[0];

  const query = searchQuery.trim().toLowerCase();
  const visibleAccesses = (activeRegion?.accesses || []).filter(
    (entry) => !query || entry.desc.toLowerCase().includes(query),
  );

  return (
    <NtosWindow title="NTNet Access Decrypter" width={620} height={520}>
      <NtosWindow.Content scrollable>
        {message ? (
          <Section
            title="Decryption Status"
            buttons={
              <Button icon="redo" onClick={() => act('PRG_reset')}>
                Reset
              </Button>
            }
          >
            <NoticeBox info>{message}</NoticeBox>
          </Section>
        ) : running ? (
          <Section
            title="Decrypting Access Codes"
            buttons={
              <Button icon="stop" color="bad" onClick={() => act('PRG_reset')}>
                Abort
              </Button>
            }
          >
            <Stack vertical g={1}>
              <Stack.Item>
                <LabeledList>
                  {Boolean(target_access) && (
                    <LabeledList.Item label="Target Access">
                      <Box bold>{target_access}</Box>
                    </LabeledList.Item>
                  )}
                  <LabeledList.Item label="Hash Rate">
                    {rate} PHash/s
                  </LabeledList.Item>
                  <LabeledList.Item label="Progress">
                    <ProgressBar
                      value={progress}
                      minValue={0}
                      maxValue={Math.max(1, target_progress)}
                    />
                  </LabeledList.Item>
                </LabeledList>
              </Stack.Item>
              {dos_strings.length > 0 && (
                <Stack.Item>
                  <NtosBinaryStream lines={dos_strings} />
                </Stack.Item>
              )}
            </Stack>
          </Section>
        ) : !has_cpu || !has_card_slot ? (
          <NoticeBox danger>
            Hardware error: Functional processor unit and RFID card slot are
            required.
          </NoticeBox>
        ) : !has_card ? (
          <NoticeBox warning>
            No RFID card detected. Insert an ID card into the terminal slot to
            select access codes for decryption.
          </NoticeBox>
        ) : (
          <Section title="Select Access Code to Decrypt">
            <Stack>
              <Stack.Item basis="30%">
                <Tabs vertical>
                  {regions.map((region) => (
                    <Tabs.Tab
                      key={region.name}
                      selected={region === activeRegion}
                      onClick={() => setSelectedRegionName(region.name)}
                    >
                      {region.name}
                    </Tabs.Tab>
                  ))}
                </Tabs>
              </Stack.Item>
              <Stack.Item>
                <Divider vertical />
              </Stack.Item>
              <Stack.Item grow minWidth={0}>
                <Stack vertical g={0.75}>
                  <Stack.Item>
                    <Input
                      fluid
                      placeholder="Filter accesses..."
                      value={searchQuery}
                      onInput={(_, val) => setSearchQuery(val)}
                      onChange={(_, val) => setSearchQuery(val)}
                    />
                  </Stack.Item>
                  <Stack.Item>
                    {visibleAccesses.length === 0 ? (
                      <Box color="label">No accesses match filter.</Box>
                    ) : (
                      <Stack vertical g={0.5}>
                        {visibleAccesses.map((entry) => (
                          <Stack.Item key={entry.ref}>
                            <Button
                              fluid
                              icon={
                                entry.allowed
                                  ? 'check'
                                  : entry.blocked
                                    ? 'lock'
                                    : 'unlock'
                              }
                              color={entry.allowed ? 'transparent' : undefined}
                              disabled={
                                Boolean(entry.blocked) || Boolean(entry.allowed)
                              }
                              tooltip={
                                entry.allowed
                                  ? 'Already present on card'
                                  : entry.blocked
                                    ? 'Blocked or requires higher computer skill'
                                    : 'Start decrypting this access code'
                              }
                              onClick={() =>
                                act('PRG_execute', { access: entry.ref })
                              }
                            >
                              {entry.desc}
                            </Button>
                          </Stack.Item>
                        ))}
                      </Stack>
                    )}
                  </Stack.Item>
                </Stack>
              </Stack.Item>
            </Stack>
          </Section>
        )}
      </NtosWindow.Content>
    </NtosWindow>
  );
};
