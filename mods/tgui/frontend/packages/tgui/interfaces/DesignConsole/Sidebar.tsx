import { Box, Button, Icon, Section, Stack, Tabs } from 'tgui-core/components';

import { useBackend } from '../../backend';
import { sanitizeText } from '../../sanitize';
import type { NtosDesignConsoleData } from '../NtosDesignConsole';

const getNavItems = (lite: boolean, screen?: string) =>
  lite
    ? [
        {
          value: 'designs',
          label: 'Designs',
          icon: 'folder-open',
          active: screen === 'designs',
          disabled: false,
        },
        {
          value: 'corps',
          label: 'Corporations',
          icon: 'diagram-project',
          active: screen === 'corps',
          disabled: false,
        },
      ]
    : [
        {
          value: 'main',
          label: 'Lab',
          icon: 'flask',
          active: screen === 'main',
          disabled: false,
        },
        {
          value: 'tech_trees',
          label: 'Technology',
          icon: 'diagram-project',
          active: screen === 'tech_trees',
          disabled: false,
        },
        {
          value: 'corps',
          label: 'Corporations',
          icon: 'building',
          active: screen === 'corps',
          disabled: false,
        },
      ];

export const ConsoleTopBar = ({
  screen,
  onNavigate,
}: {
  screen?: string;
  onNavigate: (value: string) => void;
}) => {
  const { act, data } = useBackend<NtosDesignConsoleData>();
  const lite = !!data.lite;
  const hasServer = !!data.has_server;
  const hasAccount = !!(data.has_account ?? data.has_science_account);
  const balance = data.balance ?? data.science_balance ?? 0;
  const accountName = data.account_name ?? data.science_account_name ?? '';
  const canPurchase = !!(data.can_purchase_designs ?? data.can_switch_account);
  const currency = sanitizeText(data.currency_short);
  const hasDisk = !!data.has_disk;
  const diskSize = data.disk_size ?? 0;
  const diskUsed = data.disk_used ?? 0;
  const onMain = screen === 'main';

  const navItems = getNavItems(lite, screen);
  const stationItems = lite
    ? []
    : [
        {
          value: 'robotics_fabricator',
          label: 'Robofabricator',
          icon: 'robot',
          disabled:
            screen !== 'robotics_fabricator' &&
            onMain &&
            !data.has_robotics_fab,
        },
        {
          value: 'mech_fabricator',
          label: 'Mech fabricator',
          icon: 'cogs',
          disabled:
            screen !== 'mech_fabricator' && onMain && !data.has_mech_fab,
        },
        {
          value: 'circuit_imprinter',
          label: 'Circuit imprinter',
          icon: 'microchip',
          disabled:
            screen !== 'circuit_imprinter' &&
            onMain &&
            !data.has_circuit_imprinter,
        },
        {
          value: 'disk_management_designs',
          label: 'Disk',
          icon: 'compact-disc',
          disabled: screen !== 'disk_management_designs' && !hasDisk,
        },
      ];

  return (
    <Stack vertical g={0.5}>
      <Stack.Item>
        <Section className="DesignConsole__contextBar">
          <Stack
            align="center"
            justify="space-between"
            wrap
            g={1.25}
            fontSize="12px"
          >
            <Stack.Item minWidth={0}>
              <Stack align="center" g={0.5}>
                <Stack.Item>
                  <Icon
                    name="network-wired"
                    color={hasServer ? 'good' : 'bad'}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Box as="span" color="label">
                    Server:{' '}
                  </Box>
                  <Box
                    as="span"
                    color={hasServer ? 'good' : 'bad'}
                    bold={hasServer}
                  >
                    {hasServer ? sanitizeText(data.server_name) : 'Offline'}
                  </Box>
                </Stack.Item>
                {!!data.can_switch_server && (
                  <Stack.Item>
                    <Button onClick={() => act('togglesync')}>
                      {hasServer ? 'Disconnect' : 'Connect'}
                    </Button>
                  </Stack.Item>
                )}
              </Stack>
            </Stack.Item>

            <Stack.Item minWidth={0}>
              <Stack align="center" g={0.5} wrap>
                <Stack.Item>
                  <Icon name="id-card" color={hasAccount ? 'good' : 'label'} />
                </Stack.Item>
                <Stack.Item>
                  <Box as="span" color="label">
                    Account:{' '}
                  </Box>
                  {hasAccount ? (
                    <>
                      <Box as="span" bold>
                        {sanitizeText(accountName)}
                      </Box>
                      <Box as="span" color="label">
                        {' '}
                        ·{' '}
                      </Box>
                      <Box as="span" color="good" bold>
                        {balance} {currency}
                      </Box>
                    </>
                  ) : (
                    <Box as="span" color="label">
                      None
                    </Box>
                  )}
                </Stack.Item>
                {!!data.can_switch_account && (
                  <Stack.Item>
                    <Button onClick={() => act('link_account')}>
                      Link account
                    </Button>
                  </Stack.Item>
                )}
                {!!data.can_switch_account && !!data.linked_account_number && (
                  <Stack.Item>
                    <Button onClick={() => act('unlink_account')}>
                      Unlink
                    </Button>
                  </Stack.Item>
                )}
                {!lite && canPurchase && hasAccount && (
                  <Stack.Item>
                    <Button icon="print" onClick={() => act('print_invoice')}>
                      Print invoice
                    </Button>
                  </Stack.Item>
                )}
              </Stack>
            </Stack.Item>

            <Stack.Item minWidth={0}>
              <Stack align="center" g={0.5}>
                <Stack.Item>
                  <Icon
                    name="compact-disc"
                    color={
                      !hasDisk
                        ? 'label'
                        : data.disk_read_only
                          ? 'average'
                          : 'good'
                    }
                  />
                </Stack.Item>
                <Stack.Item>
                  <Box as="span" color="label">
                    Disk:{' '}
                  </Box>
                  {hasDisk ? (
                    <Box
                      as="span"
                      color={data.disk_read_only ? 'average' : undefined}
                    >
                      {diskSize > 0
                        ? `${diskUsed}/${diskSize} GQ`
                        : `${diskUsed} GQ`}
                      {data.disk_read_only ? ' (RO)' : ''}
                    </Box>
                  ) : (
                    <Box as="span" color="label">
                      Empty
                    </Box>
                  )}
                </Stack.Item>
                {hasDisk && (
                  <>
                    <Stack.Item>
                      <Button
                        icon="eject"
                        tooltip="Eject disk"
                        onClick={() => act('eject_disk')}
                      >
                        Eject
                      </Button>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="sync"
                        disabled={!hasServer}
                        tooltip={
                          hasServer
                            ? 'Sync disk to server'
                            : 'Connect to an R&D server first'
                        }
                        onClick={() => act('sync')}
                      >
                        Sync
                      </Button>
                    </Stack.Item>
                  </>
                )}
              </Stack>
            </Stack.Item>
          </Stack>
        </Section>
      </Stack.Item>

      <Stack.Item>
        <Tabs className="DesignConsole__tabs">
          {navItems.map((item) => (
            <Tabs.Tab
              key={item.value}
              icon={item.icon}
              selected={item.active}
              onClick={() => onNavigate(item.value)}
            >
              {item.label}
            </Tabs.Tab>
          ))}
          {stationItems.length > 0 && (
            <div className="DesignConsole__tabDivider" aria-hidden />
          )}
          {stationItems.map((item) => (
            <Tabs.Tab
              key={item.value}
              icon={item.icon}
              selected={screen === item.value}
              className={item.disabled ? 'is-disabled' : undefined}
              onClick={item.disabled ? undefined : () => onNavigate(item.value)}
            >
              {item.label}
            </Tabs.Tab>
          ))}
        </Tabs>
      </Stack.Item>
    </Stack>
  );
};
