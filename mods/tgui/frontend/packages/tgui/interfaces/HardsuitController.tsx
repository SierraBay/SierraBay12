import {
  Box,
  Button,
  Collapsible,
  LabeledList,
  NumberInput,
  ProgressBar,
  RoundGauge,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { HazardBox } from './common/AirlockInstruments';

type RigCharge = {
  caption: string;
  index: string;
};

type RigModule = {
  index: number;
  name: string;
  desc: string;
  can_use: boolean;
  can_select: boolean;
  can_toggle: boolean;
  is_active: boolean;
  is_primary: boolean;
  engagecost: number;
  activecost: number;
  passivecost: number;
  engagestring: string;
  activatestring: string;
  deactivatestring: string;
  damage: number;
  charges?: RigCharge[];
  chargetype?: string | null;
};

type HardsuitControllerData = {
  primarysystem?: string | null;
  ai?: boolean;
  unsealed?: boolean;
  sealing?: boolean;
  helmet?: string | null;
  helmet_deployed?: boolean;
  gauntlets?: string | null;
  gauntlets_deployed?: boolean;
  boots?: string | null;
  boots_deployed?: boolean;
  chest?: string | null;
  chest_deployed?: boolean;
  charge?: number;
  maxcharge?: number;
  chargestatus?: number;
  emagged?: boolean;
  coverlock?: boolean;
  interfacelock?: boolean;
  aicontrol?: boolean;
  aioverride?: boolean;
  securitycheck?: boolean;
  malf?: number;
  valveOpen?: boolean;
  maskConnected?: boolean;
  tank?: boolean;
  tankPressure?: number;
  releasePressure?: number;
  defaultReleasePressure?: number;
  maxReleasePressure?: number;
  modules?: RigModule[];
};

function getDamageBadge(
  damage: number,
): { label: string; color: string } | null {
  if (damage === 1) {
    return { label: 'Damaged', color: 'average' };
  }
  if (damage >= 2) {
    return { label: 'Destroyed', color: 'bad' };
  }
  return null;
}

/**
 * Adapted from /tg/station MODsuit.tsx (two-column Suit Status + Life Support,
 * compact Hardware piece rows, and Table-based Modules list with cost columns)
 * with Goonstation borderless RoundGauge and HazardBox states.
 */
export const HardsuitController = () => {
  const { act, data } = useBackend<HardsuitControllerData>();
  const {
    primarysystem = null,
    ai = false,
    unsealed = true,
    sealing = false,
    helmet = null,
    helmet_deployed = false,
    gauntlets = null,
    gauntlets_deployed = false,
    boots = null,
    boots_deployed = false,
    chest = null,
    chest_deployed = false,
    charge = 0,
    maxcharge = 0,
    emagged = false,
    coverlock = true,
    interfacelock = false,
    aicontrol = false,
    aioverride = false,
    securitycheck = true,
    malf = 0,
    valveOpen = false,
    maskConnected = false,
    tank = false,
    tankPressure = 0,
    releasePressure = 0,
    defaultReleasePressure = 0,
    maxReleasePressure = 1,
    modules = [],
  } = data;

  if (interfacelock || malf > 0) {
    return (
      <Window width={360} height={110}>
        <Window.Content>
          <HazardBox>
            <Box textAlign="center" bold color="white">
              Hardsuit Interface Offline
            </Box>
          </HazardBox>
        </Window.Content>
      </Window>
    );
  }

  if (aicontrol && !ai) {
    return (
      <Window width={360} height={110}>
        <Window.Content>
          <HazardBox>
            <Box textAlign="center" bold color="white">
              Hardsuit Control Overridden by AI
            </Box>
          </HazardBox>
        </Window.Content>
      </Window>
    );
  }

  const systemsOnline = !unsealed && !sealing;
  const chargeRatio = maxcharge > 0 ? charge / maxcharge : 0;
  const tankMax = Math.max(1013, tankPressure);
  const tankColor =
    tankPressure > 200 ? 'good' : tankPressure > 100 ? 'average' : 'bad';
  const coverOffline = emagged || !securitycheck;

  const pieces = [
    { key: 'helmet', label: 'Helmet', name: helmet, deployed: helmet_deployed },
    {
      key: 'gauntlets',
      label: 'Gauntlets',
      name: gauntlets,
      deployed: gauntlets_deployed,
    },
    { key: 'boots', label: 'Boots', name: boots, deployed: boots_deployed },
    {
      key: 'chest',
      label: 'Chest',
      name: chest,
      deployed: chest_deployed,
    },
  ];

  const windowHeight = Math.min(580, Math.max(430, 360 + modules.length * 44));

  return (
    <Window width={560} height={windowHeight}>
      <Window.Content scrollable>
        <Stack vertical g={0.75}>
          <Stack.Item>
            <Stack g={0.75}>
              <Stack.Item grow basis={0} minWidth={0}>
                <Section
                  fill
                  title="Suit Status"
                  buttons={
                    <Button
                      icon="power-off"
                      selected={systemsOnline}
                      disabled={sealing || maxcharge <= 0}
                      onClick={() => act('toggle_seals')}
                    >
                      {sealing ? 'Busy' : unsealed ? 'Seal' : 'Active'}
                    </Button>
                  }
                >
                  <LabeledList>
                    <LabeledList.Item label="Charge">
                      <ProgressBar
                        value={chargeRatio}
                        ranges={{
                          good: [0.7, Infinity],
                          average: [0.3, 0.7],
                          bad: [-Infinity, 0.3],
                        }}
                      >
                        {maxcharge > 0 ? `${charge} / ${maxcharge}` : 'No cell'}
                      </ProgressBar>
                    </LabeledList.Item>
                    <LabeledList.Item label="Cover">
                      <Button
                        icon={coverlock ? 'lock' : 'lock-open'}
                        selected={!coverOffline && coverlock}
                        disabled={coverOffline}
                        onClick={() => act('toggle_suit_lock')}
                      >
                        {coverOffline
                          ? 'Offline'
                          : coverlock
                            ? 'Locked'
                            : 'Unlocked'}
                      </Button>
                    </LabeledList.Item>
                    <LabeledList.Item label="AI Link">
                      <Button
                        icon="wifi"
                        selected={aioverride}
                        onClick={() => act('toggle_ai_control')}
                      >
                        {aioverride ? 'Enabled' : 'Disabled'}
                      </Button>
                    </LabeledList.Item>
                  </LabeledList>
                </Section>
              </Stack.Item>

              <Stack.Item grow basis={0} minWidth={0}>
                <Section
                  fill
                  title="Life Support"
                  buttons={
                    systemsOnline &&
                    tank && (
                      <Button
                        selected={valveOpen}
                        icon={valveOpen ? 'unlock' : 'lock'}
                        disabled={!maskConnected && !valveOpen}
                        tooltip={
                          maskConnected || valveOpen
                            ? 'Toggle air supply valve'
                            : 'Airtight mask or helmet required'
                        }
                        onClick={() => act('toggle_valve')}
                      >
                        {valveOpen ? 'Valve Open' : 'Valve Shut'}
                      </Button>
                    )
                  }
                >
                  {!systemsOnline ? (
                    <Box color="bad">Suit seals inactive.</Box>
                  ) : !tank ? (
                    <Box color="bad">Internal tank not found.</Box>
                  ) : (
                    <LabeledList>
                      <LabeledList.Item label="Tank">
                        <Stack align="center" g={0.6}>
                          <Stack.Item>
                            <RoundGauge
                              value={Math.max(
                                0,
                                Math.min(tankMax, tankPressure),
                              )}
                              minValue={0}
                              maxValue={tankMax}
                              size={1.35}
                              format={() => ''}
                              ranges={{
                                bad: [0, 100],
                                average: [100, 200],
                                good: [200, tankMax],
                              }}
                            />
                          </Stack.Item>
                          <Stack.Item>
                            <Box fontFamily="monospace" bold color={tankColor}>
                              {tankPressure} kPa
                            </Box>
                            <Box color="label" fontSize={0.85}>
                              {maskConnected
                                ? valveOpen
                                  ? 'Breathing'
                                  : 'Seal ready'
                                : 'No mask'}
                            </Box>
                          </Stack.Item>
                        </Stack>
                      </LabeledList.Item>
                      <LabeledList.Item label="Release">
                        <Stack align="center" g={0.35}>
                          <Stack.Item>
                            <NumberInput
                              animated
                              value={releasePressure}
                              unit="kPa"
                              width="68px"
                              minValue={0}
                              maxValue={Math.max(maxReleasePressure, 1)}
                              step={1}
                              onChange={(value) =>
                                act('set_release_pressure', { pressure: value })
                              }
                            />
                          </Stack.Item>
                          <Stack.Item>
                            <Button
                              width="22px"
                              textAlign="center"
                              icon="undo"
                              tooltip={`Reset to ${defaultReleasePressure} kPa`}
                              disabled={
                                releasePressure === defaultReleasePressure
                              }
                              onClick={() =>
                                act('set_release_pressure', {
                                  pressure: 'reset',
                                })
                              }
                            />
                          </Stack.Item>
                          <Stack.Item>
                            <Button
                              disabled={releasePressure >= maxReleasePressure}
                              onClick={() =>
                                act('set_release_pressure', { pressure: 'max' })
                              }
                            >
                              Max
                            </Button>
                          </Stack.Item>
                        </Stack>
                      </LabeledList.Item>
                    </LabeledList>
                  )}
                </Section>
              </Stack.Item>
            </Stack>
          </Stack.Item>

          <Stack.Item>
            <Section title="Hardware">
              <LabeledList>
                {pieces.map((piece) => {
                  const cannotRetract =
                    piece.key !== 'helmet' && piece.deployed && systemsOnline;
                  return (
                    <LabeledList.Item
                      key={piece.key}
                      label={piece.label}
                      buttons={
                        <Button
                          width={6.6}
                          textAlign="center"
                          selected={piece.deployed}
                          icon={piece.deployed ? 'arrow-down' : 'arrow-up'}
                          disabled={
                            sealing ||
                            !piece.name ||
                            cannotRetract ||
                            maxcharge <= 0
                          }
                          tooltip={
                            cannotRetract
                              ? 'Deactivate suit seals before retracting this piece'
                              : undefined
                          }
                          onClick={() =>
                            act('toggle_piece', { piece: piece.key })
                          }
                        >
                          {piece.deployed ? 'Retract' : 'Deploy'}
                        </Button>
                      }
                    >
                      {piece.name ? (
                        piece.name
                      ) : (
                        <Box inline color="label">
                          None
                        </Box>
                      )}
                    </LabeledList.Item>
                  );
                })}
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section
              title="Modules"
              buttons={
                <Box color="label" fontSize={0.9}>
                  Primary:{' '}
                  <Box inline bold color={primarysystem ? 'good' : 'label'}>
                    {primarysystem || 'None'}
                  </Box>
                </Box>
              }
            >
              {!systemsOnline ? (
                <Box color="bad">Hardsuit systems offline.</Box>
              ) : modules.length === 0 ? (
                <Box color="label">No modules installed.</Box>
              ) : (
                <Table>
                  <Table.Row header>
                    <Table.Cell collapsing>Actions</Table.Cell>
                    <Table.Cell>Module</Table.Cell>
                    <Table.Cell collapsing textAlign="center">
                      <span title="Engage Cost">E</span>
                    </Table.Cell>
                    <Table.Cell collapsing textAlign="center">
                      <span title="Active Cost">A</span>
                    </Table.Cell>
                    <Table.Cell collapsing textAlign="center">
                      <span title="Passive Cost">P</span>
                    </Table.Cell>
                  </Table.Row>
                  {modules.map((mod) => {
                    const dmg = getDamageBadge(mod.damage);
                    return (
                      <Table.Row key={mod.index} className="candystripe">
                        <Table.Cell collapsing style={{ verticalAlign: 'top' }}>
                          <Stack g={0.3} wrap={false}>
                            {mod.can_use && (
                              <Stack.Item>
                                <Button
                                  disabled={mod.damage >= 2}
                                  onClick={() =>
                                    act('interact_module', {
                                      index: mod.index,
                                      mode: 'engage',
                                    })
                                  }
                                >
                                  {mod.engagestring}
                                </Button>
                              </Stack.Item>
                            )}
                            {mod.can_select && (
                              <Stack.Item>
                                <Button
                                  selected={mod.is_primary}
                                  disabled={mod.damage >= 2}
                                  onClick={() =>
                                    act('interact_module', {
                                      index: mod.index,
                                      mode: 'select',
                                    })
                                  }
                                >
                                  {mod.is_primary ? 'Selected' : 'Select'}
                                </Button>
                              </Stack.Item>
                            )}
                            {mod.can_toggle && (
                              <Stack.Item>
                                <Button
                                  selected={mod.is_active}
                                  disabled={!mod.is_active && mod.damage >= 2}
                                  onClick={() =>
                                    act('interact_module', {
                                      index: mod.index,
                                      mode: mod.is_active
                                        ? 'deactivate'
                                        : 'activate',
                                    })
                                  }
                                >
                                  {mod.is_active
                                    ? mod.deactivatestring
                                    : mod.activatestring}
                                </Button>
                              </Stack.Item>
                            )}
                          </Stack>
                        </Table.Cell>
                        <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                          <Collapsible
                            title={
                              dmg ? `${mod.name} (${dmg.label})` : mod.name
                            }
                            color={
                              dmg
                                ? dmg.color === 'bad'
                                  ? 'red'
                                  : 'yellow'
                                : mod.is_active
                                  ? 'green'
                                  : 'default'
                            }
                          >
                            <Box color="label" fontSize={0.9}>
                              {mod.desc}
                            </Box>
                          </Collapsible>
                          {mod.charges && mod.charges.length > 0 && (
                            <Stack wrap g={0.3} mt={0.25}>
                              {mod.charges.map((entry) => (
                                <Stack.Item key={entry.index}>
                                  <Button
                                    selected={entry.index === mod.chargetype}
                                    onClick={() =>
                                      act('interact_module', {
                                        index: mod.index,
                                        mode: 'select_charge_type',
                                        charge_type: entry.index,
                                      })
                                    }
                                  >
                                    {entry.caption}
                                  </Button>
                                </Stack.Item>
                              ))}
                            </Stack>
                          )}
                        </Table.Cell>
                        <Table.Cell
                          collapsing
                          textAlign="center"
                          color="label"
                          style={{ verticalAlign: 'top' }}
                        >
                          {mod.engagecost}
                        </Table.Cell>
                        <Table.Cell
                          collapsing
                          textAlign="center"
                          color="label"
                          style={{ verticalAlign: 'top' }}
                        >
                          {mod.activecost}
                        </Table.Cell>
                        <Table.Cell
                          collapsing
                          textAlign="center"
                          color="label"
                          style={{ verticalAlign: 'top' }}
                        >
                          {mod.passivecost}
                        </Table.Cell>
                      </Table.Row>
                    );
                  })}
                </Table>
              )}
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
