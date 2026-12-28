import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { type NTOSData, NtosWindow } from '../layouts/NtosWindow';

type VrOccupant = {
  name: string;
  mob_ref: string;
};

type VrActiveTemplate = {
  name: string;
  zone: string;
  template: string;
  selected: BooleanLike;
};

type VrTemplate = {
  name: string;
};

type VrControlData = NTOSData & {
  on_cooldown: BooleanLike;
  cooldown_remaining?: number;
  selected_zone?: string | null;
  occupants: VrOccupant[];
  active_templates: VrActiveTemplate[];
  templates: VrTemplate[];
  emag_templates?: VrTemplate[] | null;
};

export const VrControl = () => {
  const { act, data } = useBackend<VrControlData>();
  const {
    on_cooldown,
    cooldown_remaining = 0,
    selected_zone,
    occupants = [],
    active_templates = [],
    templates = [],
    emag_templates,
  } = data;

  const isOnCooldown = Boolean(on_cooldown);
  const hasSelectedZone = Boolean(selected_zone);
  const disableActivate = isOnCooldown || !hasSelectedZone;

  return (
    <NtosWindow width={520} height={640} title="VR Control">
      <NtosWindow.Content scrollable>
        <Stack vertical g={0.75}>
          <Stack.Item>
            <Section title="Active VR Zones">
              {active_templates.length === 0 ? (
                <Box color="label" italic>
                  No VR template loaded.
                </Box>
              ) : (
                <LabeledList>
                  {active_templates.map((zone) => {
                    const isSelected = Boolean(zone.selected);
                    return (
                      <LabeledList.Item key={zone.zone} label={zone.name}>
                        <Button
                          icon={isSelected ? 'check' : 'map-marker-alt'}
                          selected={isSelected}
                          onClick={() =>
                            act('select_zone', { zone: zone.zone })
                          }
                        >
                          {zone.template}
                        </Button>
                      </LabeledList.Item>
                    );
                  })}
                </LabeledList>
              )}
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section
              title={`Connected Occupants (${occupants.length})`}
              buttons={
                <Button
                  icon="broadcast-tower"
                  onClick={() => act('msg_all_occupants')}
                >
                  Message All
                </Button>
              }
            >
              {occupants.length === 0 ? (
                <Box color="label">None.</Box>
              ) : (
                <Table>
                  {occupants.map((occupant) => (
                    <Table.Row key={occupant.mob_ref} className="candystripe">
                      <Table.Cell collapsing>
                        <Button
                          icon="comment"
                          onClick={() =>
                            act('msg_occupant', { mob_ref: occupant.mob_ref })
                          }
                        >
                          Message
                        </Button>
                      </Table.Cell>
                      <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                        {occupant.name}
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table>
              )}
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section
              title="Available Areas"
              buttons={
                isOnCooldown && (
                  <Box color="average" bold>
                    Recalibrating ({cooldown_remaining}s)
                  </Box>
                )
              }
            >
              {!hasSelectedZone && (
                <NoticeBox info mb={0.75}>
                  Select an active VR zone above before loading an area
                  template.
                </NoticeBox>
              )}
              {templates.length === 0 ? (
                <Box color="label">None.</Box>
              ) : (
                <Table>
                  {templates.map((tpl) => (
                    <Table.Row key={tpl.name} className="candystripe">
                      <Table.Cell collapsing>
                        <Button
                          icon="play"
                          disabled={disableActivate}
                          tooltip={
                            isOnCooldown
                              ? 'VR program is recalibrating'
                              : !hasSelectedZone
                                ? 'Select a VR zone first'
                                : undefined
                          }
                          onClick={() =>
                            act('load_template', { template: tpl.name })
                          }
                        >
                          Activate
                        </Button>
                      </Table.Cell>
                      <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                        {tpl.name}
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table>
              )}
            </Section>
          </Stack.Item>

          {Array.isArray(emag_templates) && emag_templates.length > 0 && (
            <Stack.Item>
              <Section title={<Box color="bad">Nonstandard Areas</Box>}>
                <Table>
                  {emag_templates.map((tpl) => (
                    <Table.Row key={tpl.name} className="candystripe">
                      <Table.Cell collapsing>
                        <Button
                          icon="exclamation-triangle"
                          color="bad"
                          disabled={disableActivate}
                          tooltip={
                            isOnCooldown
                              ? 'VR program is recalibrating'
                              : !hasSelectedZone
                                ? 'Select a VR zone first'
                                : undefined
                          }
                          onClick={() =>
                            act('load_template', { template: tpl.name })
                          }
                        >
                          Activate
                        </Button>
                      </Table.Cell>
                      <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                        {tpl.name}
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table>
              </Section>
            </Stack.Item>
          )}
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
