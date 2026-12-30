import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NTOSData, NtosWindow } from '../layouts/NtosWindow';

export type HardwareComponent = {
  critical: BooleanLike;
  desc: string;
  enabled: BooleanLike;
  name: string;
  powerusage: number;
  ref: string;
};

export type NtosConfigurationData = NTOSData & {
  battery_exists?: BooleanLike;
  battery_percent?: number | null;
  battery_rating?: number | null;
  disk_size?: number;
  disk_used?: number;
  hardware?: HardwareComponent[];
  power_usage?: number;
  print_language?: string | null;
  printer_exists?: BooleanLike;
  receives_updates?: BooleanLike;
};

const rowDivider =
  '1px solid color-mix(in srgb, currentColor 12%, transparent)';

function getBatteryColor(percent: number): string {
  if (percent <= 25) {
    return 'bad';
  }
  if (percent <= 50) {
    return 'average';
  }
  return 'good';
}

export const NtosConfiguration = () => {
  const { act, data } = useBackend<NtosConfigurationData>();
  const {
    battery_exists,
    battery_percent,
    battery_rating,
    disk_size = 0,
    disk_used = 0,
    hardware = [],
    power_usage = 0,
    print_language,
    printer_exists,
    receives_updates,
  } = data;

  const hasBattery = Boolean(battery_exists);
  const safeBatteryPercent = Math.min(
    100,
    Math.max(0, Number(battery_percent ?? 0)),
  );
  const hasDisk = disk_size > 0;
  const hasPrinter =
    printer_exists === undefined
      ? Boolean(print_language)
      : Boolean(printer_exists);
  const autoUpdatesEnabled = Boolean(receives_updates);

  return (
    <NtosWindow width={575} height={700} title="NTOS Configuration Utility">
      <NtosWindow.Content scrollable>
        <Stack vertical g={1}>
          <Stack.Item>
            <Section>
              <Box italic color="label">
                Welcome to computer configuration utility. Please consult your
                system administrator if you have any questions about your
                device.
              </Box>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title="Power Supply">
              <LabeledList>
                <LabeledList.Item
                  label="Battery Status"
                  color={hasBattery ? 'good' : 'label'}
                >
                  {hasBattery ? 'Active' : 'Not Available'}
                </LabeledList.Item>
                {hasBattery && (
                  <>
                    <LabeledList.Item label="Battery Rating">
                      {battery_rating ?? 'N/A'}
                    </LabeledList.Item>
                    <LabeledList.Item label="Battery Charge">
                      <ProgressBar
                        value={safeBatteryPercent}
                        minValue={0}
                        maxValue={100}
                        color={getBatteryColor(safeBatteryPercent)}
                      >
                        {safeBatteryPercent}%
                      </ProgressBar>
                    </LabeledList.Item>
                  </>
                )}
                <LabeledList.Item label="Power Usage">
                  {power_usage}W
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title="File System">
              <LabeledList>
                <LabeledList.Item label="Used Capacity">
                  {hasDisk ? (
                    <ProgressBar
                      value={disk_used}
                      minValue={0}
                      maxValue={disk_size}
                      color="good"
                    >
                      {disk_used} GQ / {disk_size} GQ
                    </ProgressBar>
                  ) : (
                    <Box color="bad">No storage capacity available</Box>
                  )}
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title="System Configuration">
              <LabeledList>
                <LabeledList.Item label="Print Language">
                  {hasPrinter ? (
                    <Button icon="print" onClick={() => act('edit_language')}>
                      {print_language || 'Select Language'}
                    </Button>
                  ) : (
                    <Box color="bad">No printer installed</Box>
                  )}
                </LabeledList.Item>
                <LabeledList.Item label="Auto-Updater">
                  <Stack align="center" g={1}>
                    <Stack.Item grow>
                      <Box color={autoUpdatesEnabled ? 'good' : 'bad'}>
                        {autoUpdatesEnabled ? 'Enabled' : 'Disabled'}
                      </Box>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        color={autoUpdatesEnabled ? 'good' : undefined}
                        disabled={autoUpdatesEnabled}
                        onClick={() => act('PC_enable_update')}
                      >
                        ON
                      </Button>
                      <Button
                        color={!autoUpdatesEnabled ? 'bad' : undefined}
                        disabled={!autoUpdatesEnabled}
                        onClick={() => act('PC_disable_update')}
                      >
                        OFF
                      </Button>
                    </Stack.Item>
                  </Stack>
                </LabeledList.Item>
              </LabeledList>
              <Box mt={0.75} italic color="label" fontSize={0.9}>
                Automatically downloads and installs critical OS upgrades if
                NTNet is reachable. Disabling voids warranty.
              </Box>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title={`Computer Components (${hardware.length})`}>
              {hardware.length === 0 ? (
                <NoticeBox info>No hardware components detected.</NoticeBox>
              ) : (
                hardware.map((part, index) => {
                  const isEnabled = Boolean(part.enabled);
                  const isCritical = Boolean(part.critical);

                  return (
                    <Box
                      key={part.ref}
                      py={0.75}
                      style={{ borderTop: index ? rowDivider : undefined }}
                    >
                      <Stack align="center" justify="space-between" g={1}>
                        <Stack.Item grow minWidth={0}>
                          <Box bold>{part.name}</Box>
                          <Box italic color="label" fontSize={0.9}>
                            {part.desc}
                          </Box>
                        </Stack.Item>
                        {!isCritical && (
                          <Stack.Item>
                            <Button
                              color={isEnabled ? 'good' : undefined}
                              disabled={isEnabled}
                              onClick={() =>
                                act('PC_enable_component', { ref: part.ref })
                              }
                            >
                              ON
                            </Button>
                            <Button
                              color={!isEnabled ? 'bad' : undefined}
                              disabled={!isEnabled}
                              onClick={() =>
                                act('PC_disable_component', { ref: part.ref })
                              }
                            >
                              OFF
                            </Button>
                          </Stack.Item>
                        )}
                      </Stack>
                      <Stack g={2} mt={0.5} fontSize={0.9}>
                        <Stack.Item>
                          <Box inline color="label">
                            State:{' '}
                          </Box>
                          <Box inline color={isEnabled ? 'good' : 'bad'}>
                            {isEnabled ? 'Enabled' : 'Disabled'}
                          </Box>
                        </Stack.Item>
                        <Stack.Item>
                          <Box inline color="label">
                            Power Usage:{' '}
                          </Box>
                          <Box inline>{part.powerusage}W</Box>
                        </Stack.Item>
                        {isCritical && (
                          <Stack.Item>
                            <Box inline color="label">
                              (Critical)
                            </Box>
                          </Stack.Item>
                        )}
                      </Stack>
                    </Box>
                  );
                })
              )}
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Box
              italic
              color="label"
              fontSize={0.85}
              textAlign="center"
              py={0.5}
            >
              NTOS v2.0.4b Copyright NanoTrasen
            </Box>
          </Stack.Item>
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
