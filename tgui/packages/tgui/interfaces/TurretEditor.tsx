import { useState } from 'react';
import {
  Box,
  Button,
  Dropdown,
  LabeledList,
  NumberInput,
  Section,
  Stack,
  Tabs,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { AccessList } from './common/AccessList';

type WeaponEntry = {
  path: string;
  name: string;
};

type AccessEntry = {
  ref: number;
  desc: string;
};

type AccessRegion = {
  name: string;
  regid: number;
  accesses: AccessEntry[];
};

type SelectedAccessItem = {
  id: number;
  desc: string;
};

type Data = {
  health: number;
  repair: BooleanLike;
  weapon: string;
  check_weapons: BooleanLike;
  check_access: BooleanLike;
  check_synth: BooleanLike;
  lethal: BooleanLike;
  weapons: WeaponEntry[];
  regions: AccessRegion[];
  selected_access: number[];
  access_list: SelectedAccessItem[];
};

export const TurretEditor = () => {
  const { act, data } = useBackend<Data>();
  const {
    health = 100,
    repair,
    weapon = '',
    check_weapons,
    check_access,
    check_synth,
    lethal,
  } = data;

  const weapons = Array.isArray(data.weapons) ? data.weapons : [];
  const regions = Array.isArray(data.regions) ? data.regions : [];
  const selectedAccess = Array.isArray(data.selected_access)
    ? data.selected_access
    : [];
  const accessList = Array.isArray(data.access_list) ? data.access_list : [];

  const [tab, setTab] = useState<'settings' | 'access'>('settings');

  const isRepair = Boolean(repair);
  const isCheckWeapons = Boolean(check_weapons);
  const isCheckAccess = Boolean(check_access);
  const isCheckSynth = Boolean(check_synth);
  const isLethal = Boolean(lethal);

  const selectedWeapon = weapons.find((w) => w.path === weapon);

  return (
    <Window width={560} height={540}>
      <Window.Content>
        <Stack vertical fill>
          <Stack.Item>
            <Tabs>
              <Tabs.Tab
                icon="sliders-h"
                selected={tab === 'settings'}
                onClick={() => setTab('settings')}
              >
                Settings
              </Tabs.Tab>
              <Tabs.Tab
                icon="id-card"
                selected={tab === 'access'}
                onClick={() => setTab('access')}
              >
                Access List ({accessList.length})
              </Tabs.Tab>
            </Tabs>
          </Stack.Item>

          {tab === 'settings' && (
            <>
              <Stack.Item>
                <Section title="Turret Configuration">
                  <LabeledList>
                    <LabeledList.Item label="Health">
                      <NumberInput
                        value={health}
                        minValue={1}
                        maxValue={10000}
                        step={5}
                        width="110px"
                        onChange={(value) => act('health', { health: value })}
                      />
                    </LabeledList.Item>

                    <LabeledList.Item label="Auto Repair">
                      <Button
                        selected={isRepair}
                        icon={isRepair ? 'wrench' : 'times'}
                        onClick={() => act('repair')}
                      >
                        {isRepair ? 'Enabled' : 'Disabled'}
                      </Button>
                    </LabeledList.Item>

                    <LabeledList.Item label="Weapon Type">
                      <Dropdown
                        width="100%"
                        selected={weapon}
                        displayText={
                          selectedWeapon
                            ? `${selectedWeapon.name} (${selectedWeapon.path})`
                            : weapon || 'Select weapon'
                        }
                        options={weapons.map((w) => ({
                          value: w.path,
                          displayText: `${w.name} (${w.path})`,
                        }))}
                        onSelected={(val) => act('weapon', { weapon: val })}
                      />
                    </LabeledList.Item>

                    <LabeledList.Item label="Lethality">
                      <Stack g={0.5}>
                        <Stack.Item>
                          <Button
                            selected={!isLethal}
                            onClick={() => {
                              if (isLethal) {
                                act('lethal');
                              }
                            }}
                          >
                            Stun
                          </Button>
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            color={isLethal ? 'danger' : undefined}
                            selected={isLethal}
                            onClick={() => {
                              if (!isLethal) {
                                act('lethal');
                              }
                            }}
                          >
                            Lethal
                          </Button>
                        </Stack.Item>
                      </Stack>
                    </LabeledList.Item>
                  </LabeledList>
                </Section>
              </Stack.Item>

              <Stack.Item>
                <Section title="Targeting">
                  <LabeledList>
                    <LabeledList.Item label="Check Weapons">
                      <Button
                        selected={isCheckWeapons}
                        icon={isCheckWeapons ? 'check' : 'times'}
                        onClick={() => act('check_weapons')}
                      >
                        {isCheckWeapons ? 'Yes' : 'No'}
                      </Button>
                    </LabeledList.Item>

                    <LabeledList.Item label="Check Access">
                      <Button
                        selected={isCheckAccess}
                        icon={isCheckAccess ? 'check' : 'times'}
                        onClick={() => act('check_access')}
                      >
                        {isCheckAccess ? 'Yes' : 'No'}
                      </Button>
                    </LabeledList.Item>

                    <LabeledList.Item label="Check Synth">
                      <Button
                        selected={isCheckSynth}
                        icon={isCheckSynth ? 'check' : 'times'}
                        onClick={() => act('check_synth')}
                      >
                        {isCheckSynth ? 'Yes (organics only)' : 'No'}
                      </Button>
                    </LabeledList.Item>
                  </LabeledList>
                </Section>
              </Stack.Item>

              <Stack.Item grow minHeight={0}>
                <Section
                  fill
                  scrollable
                  title={`Required Access (${accessList.length})`}
                  buttons={
                    <Button
                      icon="edit"
                      onClick={() => setTab('access')}
                    >
                      Edit
                    </Button>
                  }
                >
                  {accessList.length === 0 ? (
                    <Box color="label">
                      No access restrictions configured.
                    </Box>
                  ) : (
                    <Stack wrap g={0.5}>
                      {accessList.map((entry) => (
                        <Stack.Item key={entry.id}>
                          <Button
                            icon="times"
                            color="bad"
                            onClick={() =>
                              act('remove_access', { id: entry.id })
                            }
                          >
                            {entry.desc}
                          </Button>
                        </Stack.Item>
                      ))}
                    </Stack>
                  )}
                </Section>
              </Stack.Item>
            </>
          )}

          {tab === 'access' && (
            <Stack.Item grow minHeight={0}>
              <AccessList
                accesses={regions}
                selectedList={selectedAccess}
                accessMod={(ref: number) => act('toggle_access', { id: ref })}
                grantAll={() => act('grant_all')}
                denyAll={() => act('deny_all')}
                grantDep={(regid: number) =>
                  act('grant_region', { region: regid })
                }
                denyDep={(regid: number) =>
                  act('deny_region', { region: regid })
                }
              />
            </Stack.Item>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};
