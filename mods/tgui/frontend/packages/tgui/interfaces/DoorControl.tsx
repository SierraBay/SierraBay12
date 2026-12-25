import {
  Box,
  Button,
  Divider,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type DoorCommand = {
  name: string;
  command: string;
  active: boolean;
  enabled: string;
  disabled: string;
  danger: boolean;
  act: number;
};

type DoorWires = {
  main_1?: boolean;
  main_2?: boolean;
  backup_1?: boolean;
  backup_2?: boolean;
  id_scan?: boolean;
  bolts?: boolean;
  electrify?: boolean;
  safety?: boolean;
  speed?: boolean;
  light?: boolean;
  open?: boolean;
};

type DoorControlData = {
  name?: string;
  main_power_loss?: number;
  backup_power_loss?: number;
  electrified?: number;
  open?: boolean;
  welded?: boolean;
  locked?: boolean;
  id_scanner?: boolean;
  lights?: boolean;
  safeties?: boolean;
  normalspeed?: boolean;
  wires?: DoorWires;
  airlock_ntnet_id?: string | null;
  commands?: DoorCommand[];
};

const DEFAULT_WIRES: Required<DoorWires> = {
  main_1: true,
  main_2: true,
  backup_1: true,
  backup_2: true,
  id_scan: true,
  bolts: true,
  electrify: true,
  safety: true,
  speed: true,
  light: true,
  open: true,
};

function truncateTitle(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen)}…`;
}

function getCommandActive(
  commands: DoorCommand[],
  key: string,
  fallback: boolean,
): boolean {
  const match = commands.find((entry) => entry.command === key);
  return match ? !!match.active : fallback;
}

const BUTTON_PROPS = {
  width: 6.7,
  textAlign: 'center' as const,
};

export const DoorControl = () => {
  const { data } = useBackend<DoorControlData>();
  const { name } = data;
  const title = name ? `Airlock - ${truncateTitle(name, 19)}` : undefined;

  return (
    <Window width={320} height={425} title={title}>
      <Window.Content>
        <PowerStatus />
        <AccessAndDoorControl />
        <Electrify />
      </Window.Content>
    </Window>
  );
};

const PowerStatus = () => {
  const { act, data } = useBackend<DoorControlData>();
  const {
    main_power_loss = 0,
    backup_power_loss = 0,
    airlock_ntnet_id,
    wires: rawWires,
  } = data;
  const wires = { ...DEFAULT_WIRES, ...rawWires };

  return (
    <Section title="Power Status">
      {airlock_ntnet_id && (
        <>
          <Box>
            {'Access sensor reports the net ID is: '}
            <code>{airlock_ntnet_id}</code>
          </Box>
          <Divider />
        </>
      )}
      <LabeledList>
        <LabeledList.Item
          label="Main"
          color={main_power_loss ? 'bad' : 'good'}
          buttons={
            <Button
              {...BUTTON_PROPS}
              color="bad"
              icon="plug"
              disabled={!!main_power_loss}
              onClick={() =>
                act('command', {
                  command: 'main_power',
                  activate: 1,
                })
              }
            >
              Disrupt
            </Button>
          }
        >
          {main_power_loss ? 'Offline' : 'Online'}
          {((!wires.main_1 || !wires.main_2) && ' [Wires cut!]') ||
            (main_power_loss > 0 && ` [${main_power_loss}s]`)}
        </LabeledList.Item>
        <LabeledList.Item
          label="Backup"
          color={backup_power_loss ? 'bad' : 'good'}
          buttons={
            <Button
              {...BUTTON_PROPS}
              mt={0.5}
              color="bad"
              icon="plug"
              disabled={!!backup_power_loss}
              onClick={() =>
                act('command', {
                  command: 'backup_power',
                  activate: 1,
                })
              }
            >
              Disrupt
            </Button>
          }
        >
          {backup_power_loss ? 'Offline' : 'Online'}
          {((!wires.backup_1 || !wires.backup_2) && ' [Wires cut!]') ||
            (backup_power_loss > 0 && ` [${backup_power_loss}s]`)}
        </LabeledList.Item>
      </LabeledList>
    </Section>
  );
};

const AccessAndDoorControl = () => {
  const { act, data } = useBackend<DoorControlData>();
  const {
    main_power_loss = 0,
    backup_power_loss = 0,
    open = false,
    welded = false,
    locked = false,
    commands = [],
    wires: rawWires,
  } = data;
  const wires = { ...DEFAULT_WIRES, ...rawWires };
  const allPowerLost = !!main_power_loss && !!backup_power_loss;

  const idScanner =
    data.id_scanner ?? getCommandActive(commands, 'idscan', true);
  const lights = data.lights ?? getCommandActive(commands, 'lights', true);
  const safeties =
    data.safeties ?? getCommandActive(commands, 'safeties', true);
  const normalspeed =
    data.normalspeed ?? getCommandActive(commands, 'timing', true);

  return (
    <Section title="Access and Door Control" pt={1}>
      <LabeledList>
        <LabeledList.Item
          label="ID Scan"
          color="bad"
          buttons={
            <Button
              {...BUTTON_PROPS}
              color={idScanner ? 'good' : 'bad'}
              icon={idScanner ? 'power-off' : 'times'}
              disabled={!wires.id_scan || allPowerLost}
              onClick={() =>
                act('command', {
                  command: 'idscan',
                  activate: idScanner ? 0 : 1,
                })
              }
            >
              {idScanner ? 'Enabled' : 'Disabled'}
            </Button>
          }
        >
          {!wires.id_scan && '[Wires cut!]'}
        </LabeledList.Item>
        <LabeledList.Item
          label="Door Bolts"
          color="bad"
          buttons={
            <Button
              {...BUTTON_PROPS}
              mt={0.5}
              color={locked ? 'bad' : 'good'}
              icon={locked ? 'unlock' : 'lock'}
              disabled={!wires.bolts || allPowerLost}
              onClick={() =>
                act('command', {
                  command: 'bolts',
                  activate: locked ? 0 : 1,
                })
              }
            >
              {locked ? 'Lowered' : 'Raised'}
            </Button>
          }
        >
          {!wires.bolts && '[Wires cut!]'}
        </LabeledList.Item>
        <LabeledList.Item
          label="Door Control"
          color="bad"
          buttons={
            <Button
              {...BUTTON_PROPS}
              mt={0.5}
              color={open ? 'bad' : 'good'}
              icon={open ? 'sign-out-alt' : 'sign-in-alt'}
              disabled={locked || welded || !wires.open || allPowerLost}
              onClick={() =>
                act('command', {
                  command: 'open',
                  activate: open ? 0 : 1,
                })
              }
            >
              {open ? 'Open' : 'Closed'}
            </Button>
          }
        >
          {!wires.open
            ? '[Wires cut!]'
            : (locked || welded) && (
                <span>
                  [{locked && 'Bolted'}
                  {locked && welded && ' & '}
                  {welded && 'Welded'}!]
                </span>
              )}
        </LabeledList.Item>
        <LabeledList.Item
          label="Lights"
          color="bad"
          buttons={
            <Button
              {...BUTTON_PROPS}
              mt={0.5}
              color={lights ? 'good' : 'bad'}
              icon={lights ? 'lightbulb' : 'times'}
              disabled={!wires.light || allPowerLost}
              onClick={() =>
                act('command', {
                  command: 'lights',
                  activate: lights ? 0 : 1,
                })
              }
            >
              {lights ? 'Enabled' : 'Disabled'}
            </Button>
          }
        >
          {!wires.light && '[Wires cut!]'}
        </LabeledList.Item>
        <LabeledList.Item
          label="Safeties"
          color="bad"
          buttons={
            <Button
              {...BUTTON_PROPS}
              mt={0.5}
              color={safeties ? 'good' : 'bad'}
              icon={safeties ? 'shield-alt' : 'exclamation-triangle'}
              disabled={!wires.safety || allPowerLost}
              onClick={() =>
                act('command', {
                  command: 'safeties',
                  activate: safeties ? 1 : 0,
                })
              }
            >
              {safeties ? 'Nominal' : 'Overridden'}
            </Button>
          }
        >
          {!wires.safety && '[Wires cut!]'}
        </LabeledList.Item>
        <LabeledList.Item
          label="Timing"
          color="bad"
          buttons={
            <Button
              {...BUTTON_PROPS}
              mt={0.5}
              color={normalspeed ? 'good' : 'bad'}
              icon={normalspeed ? 'clock' : 'tachometer-alt'}
              disabled={!wires.speed || allPowerLost}
              onClick={() =>
                act('command', {
                  command: 'timing',
                  activate: normalspeed ? 1 : 0,
                })
              }
            >
              {normalspeed ? 'Nominal' : 'Overridden'}
            </Button>
          }
        >
          {!wires.speed && '[Wires cut!]'}
        </LabeledList.Item>
      </LabeledList>
    </Section>
  );
};

const Electrify = () => {
  const { act, data } = useBackend<DoorControlData>();
  const {
    main_power_loss = 0,
    backup_power_loss = 0,
    electrified = 0,
    wires: rawWires,
  } = data;
  const wires = { ...DEFAULT_WIRES, ...rawWires };
  const allPowerLost = !!main_power_loss && !!backup_power_loss;

  return (
    <NoticeBox style={{ backgroundColor: '#601B1B' }}>
      <Box style={{ fontStyle: 'normal' }}>
        <LabeledList>
          <LabeledList.Item
            labelColor="white"
            color={electrified ? 'average' : 'good'}
            label="Electrify"
          >
            {!electrified ? 'Safe' : 'Electrified'}
            {(!wires.electrify && ' [Wires cut!]') ||
              (electrified > 0 && ` [${electrified}s]`) ||
              (electrified === -1 && ' [Permanent]')}
          </LabeledList.Item>
        </LabeledList>
        <Stack pt={1} justify="flex-end">
          {!electrified && (
            <Stack.Item>
              <Button.Confirm
                width={9}
                p={0.5}
                textAlign="center"
                color="average"
                confirmContent="Are you sure?"
                icon="bolt"
                disabled={!wires.electrify || allPowerLost}
                onClick={() =>
                  act('command', {
                    command: 'electrify_temporary',
                    activate: 1,
                  })
                }
              >
                Temporary
              </Button.Confirm>
            </Stack.Item>
          )}
          <Stack.Item>
            <Button.Confirm
              width={9}
              p={0.5}
              textAlign="center"
              color={electrified ? 'good' : 'bad'}
              icon="bolt"
              confirmContent="Are you sure?"
              disabled={!wires.electrify || allPowerLost}
              onClick={() =>
                act('command', {
                  command: 'electrify_permanently',
                  activate: electrified ? 0 : 1,
                })
              }
            >
              {electrified ? 'Restore' : 'Permanent'}
            </Button.Confirm>
          </Stack.Item>
        </Stack>
      </Box>
    </NoticeBox>
  );
};
