import { Box, Button, Icon, Stack } from 'tgui-core/components';
import { classes } from 'tgui-core/react';

import { useBackend } from '../../backend';
import { sanitizeText } from '../../sanitize';
import type { NtosDesignConsoleData } from '../NtosDesignConsole';
import { DiskBayGauge, StatusPill } from './primitives';

type DeviceNavEntry = {
  value: string;
  label: string;
  icon: string;
  enabled: boolean | undefined;
};

const getModeBadge = (title: string, lite: boolean) => {
  if (lite) return 'Portable Terminal';
  const lower = title.toLowerCase();
  if (lower.includes('augmentation') || lower.includes('biomech')) {
    return 'Augmentation';
  }
  if (lower.includes('common') || lower.includes('public')) {
    return 'Public Domain';
  }
  return 'Robotics Lab';
};

export const ConsoleSidebar = ({
  title,
  screen,
  onNavigate,
}: {
  title: string;
  screen?: string;
  onNavigate: (value: string) => void;
}) => {
  const { act, data } = useBackend<NtosDesignConsoleData>();
  const lite = !!data.lite;
  const hasAccount = data.has_account ?? data.has_science_account;
  const balance = data.balance ?? data.science_balance ?? 0;
  const accountName = data.account_name ?? data.science_account_name ?? '';
  const canPurchase = !!(data.can_purchase_designs ?? data.can_switch_account);
  const currency = sanitizeText(data.currency_short);

  const navItems = lite
    ? [
        {
          value: 'designs',
          label: 'Designs',
          icon: 'folder-open',
          active: screen === 'designs',
        },
        {
          value: 'corps',
          label: 'Corporations',
          icon: 'diagram-project',
          active: screen === 'corps',
        },
      ]
    : [
        {
          value: 'main',
          label: 'Lab',
          icon: 'flask',
          active: screen === 'main',
        },
        {
          value: 'tech_trees',
          label: 'Technology',
          icon: 'diagram-project',
          active: screen === 'tech_trees',
        },
        {
          value: 'corps',
          label: 'Corporations',
          icon: 'building',
          active: screen === 'corps',
        },
      ];

  const onMain = screen === 'main';
  const equipmentItems: DeviceNavEntry[] = [
    {
      value: 'robotics_fabricator',
      label: 'Robofabricator',
      icon: 'robot',
      enabled: onMain ? !!data.has_robotics_fab : undefined,
    },
    {
      value: 'mech_fabricator',
      label: 'Mech fabricator',
      icon: 'cogs',
      enabled: onMain ? !!data.has_mech_fab : undefined,
    },
    {
      value: 'circuit_imprinter',
      label: 'Circuit imprinter',
      icon: 'microchip',
      enabled: onMain ? !!data.has_circuit_imprinter : undefined,
    },
    {
      value: 'disk_management_designs',
      label: 'Disk designs',
      icon: 'compact-disc',
      enabled: !!data.has_disk,
    },
  ];

  return (
    <aside className="DesignConsole__sidebar">
      <div className="DesignConsole__brand">
        <div className="DesignConsole__brandIcon">
          <Icon name={lite ? 'laptop-code' : 'robot'} />
        </div>
        <Stack vertical g={0} minWidth={0}>
          <Stack.Item>
            <span className="DesignConsole__brandMode">
              {getModeBadge(title, lite)}
            </span>
          </Stack.Item>
          <Stack.Item>
            <span className="DesignConsole__brandSub">
              {data.has_server ? 'NET ONLINE' : 'NO SERVER'}
            </span>
          </Stack.Item>
        </Stack>
      </div>

      <div className="DesignConsole__railGroup">
        <div className="DesignConsole__microLabel">Navigation</div>
        <Stack vertical g={0.4}>
          {navItems.map((item) => (
            <Stack.Item key={item.value}>
              <Button
                fluid
                className="DesignConsole__navBtn"
                icon={item.icon}
                selected={item.active}
                onClick={() => onNavigate(item.value)}
              >
                {item.label}
              </Button>
            </Stack.Item>
          ))}
        </Stack>
      </div>

      {!lite && (
        <div className="DesignConsole__railGroup">
          <div className="DesignConsole__microLabel">Stations</div>
          <Stack vertical g={0.4}>
            {equipmentItems.map((item) => {
              const isActive = screen === item.value;
              const isDisabled = !isActive && item.enabled === false;
              const statusTone = isActive
                ? 'info'
                : item.enabled === true
                  ? 'good'
                  : item.enabled === false
                    ? 'muted'
                    : 'muted';
              const statusText = isActive
                ? 'OPEN'
                : item.enabled === true
                  ? 'ON'
                  : item.enabled === false
                    ? 'OFF'
                    : '—';

              return (
                <Stack.Item key={item.value}>
                  <Button
                    fluid
                    className={classes([
                      'DesignConsole__navBtn',
                      'DesignConsole__deviceBtn',
                    ])}
                    icon={item.icon}
                    selected={isActive}
                    disabled={isDisabled}
                    tooltip={
                      item.enabled === undefined && !isActive
                        ? 'Live link status is reported on the Lab tab'
                        : undefined
                    }
                    onClick={() => onNavigate(item.value)}
                  >
                    <span className="DesignConsole__deviceBtnLabel">
                      {item.label}
                    </span>
                    <span
                      className={classes([
                        'DesignConsole__deviceState',
                        `is-${statusTone}`,
                      ])}
                    >
                      {statusText}
                    </span>
                  </Button>
                </Stack.Item>
              );
            })}
          </Stack>
        </div>
      )}

      <div className="DesignConsole__railGroup DesignConsole__connectionCard">
        <div className="DesignConsole__microLabel">R&D connection</div>

        <div className="DesignConsole__readout">
          <Stack align="center" justify="space-between" g={0.5}>
            <Stack.Item>
              <span className="DesignConsole__key">Server</span>
            </Stack.Item>
            <Stack.Item>
              <StatusPill
                tone={data.has_server ? 'good' : 'bad'}
                label={data.has_server ? 'Linked' : 'Offline'}
              />
            </Stack.Item>
          </Stack>
          <Box
            className="DesignConsole__value"
            style={{ overflowWrap: 'anywhere' }}
          >
            {data.has_server
              ? sanitizeText(data.server_name)
              : 'No R&D server connected'}
          </Box>
          {!!data.can_switch_server && (
            <Button
              fluid
              mt={0.5}
              icon="network-wired"
              onClick={() => act('togglesync')}
            >
              {data.has_server ? 'Disconnect' : 'Connect'}
            </Button>
          )}
        </div>

        <div className="DesignConsole__readout">
          <Stack align="center" justify="space-between" g={0.5}>
            <Stack.Item>
              <span className="DesignConsole__key">Account</span>
            </Stack.Item>
            <Stack.Item>
              <StatusPill
                tone={hasAccount ? 'good' : 'muted'}
                label={hasAccount ? 'Linked' : 'None'}
              />
            </Stack.Item>
          </Stack>
          {hasAccount ? (
            <>
              <Box
                className="DesignConsole__value"
                style={{ overflowWrap: 'anywhere' }}
              >
                {sanitizeText(accountName)}
              </Box>
              <div className="DesignConsole__balance DesignConsole__num">
                {balance} {currency}
              </div>
            </>
          ) : (
            <Box color="label" mt={0.25}>
              No billing account
            </Box>
          )}
          {(!!data.can_switch_account ||
            (!lite && canPurchase && !!hasAccount)) && (
            <Stack vertical g={0.4} mt={0.5}>
              {!!data.can_switch_account && (
                <Stack.Item>
                  <Button
                    fluid
                    icon="id-card"
                    onClick={() => act('link_account')}
                  >
                    Link account
                  </Button>
                </Stack.Item>
              )}
              {!!data.can_switch_account && !!data.linked_account_number && (
                <Stack.Item>
                  <Button
                    fluid
                    icon="unlink"
                    onClick={() => act('unlink_account')}
                  >
                    Unlink
                  </Button>
                </Stack.Item>
              )}
              {!lite && canPurchase && !!hasAccount && (
                <Stack.Item>
                  <Button
                    fluid
                    icon="print"
                    onClick={() => act('print_invoice')}
                  >
                    Print invoice
                  </Button>
                </Stack.Item>
              )}
            </Stack>
          )}
        </div>

        <DiskBayGauge compact />
      </div>
    </aside>
  );
};
