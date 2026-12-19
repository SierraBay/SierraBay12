import { useState } from 'react';
import {
  Box,
  Button,
  Input,
  NoticeBox,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';

import { useBackend } from '../../backend';
import { SecMateData, SecureGun } from './types';

export const ForceAuthTab = () => {
  const { act, data } = useBackend<SecMateData>();
  const { permissions, force_auth, force_auth_log = [] } = data;
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<
    'all' | 'registered' | 'unregistered'
  >('all');

  if (!permissions?.can_manage_force_auth || !force_auth) {
    return (
      <Section title="Use of Force Authorization">
        <NoticeBox danger>
          Access Denied: Armory access on a console or laptop is required to
          manage weapon firemode authorizations.
        </NoticeBox>
      </Section>
    );
  }

  const query = search.trim().toLowerCase();
  const matches = (gun: SecureGun) => {
    if (!query) return true;
    return (
      gun.name.toLowerCase().includes(query) ||
      gun.area.toLowerCase().includes(query) ||
      (gun.owner || '').toLowerCase().includes(query)
    );
  };

  const registered = force_auth.registered_guns.filter(matches);
  const unregistered = force_auth.unregistered_guns.filter(matches);

  const renderGunTable = (guns: SecureGun[], showOwner: boolean) => {
    if (guns.length === 0) {
      return <Box color="label">No matching weapons.</Box>;
    }
    return (
      <Table>
        <Table.Row header>
          <Table.Cell>Weapon</Table.Cell>
          {showOwner && <Table.Cell>Owner</Table.Cell>}
          <Table.Cell>Location</Table.Cell>
          <Table.Cell>Firemodes</Table.Cell>
        </Table.Row>
        {guns.map((gun) => (
          <Table.Row key={gun.ref}>
            <Table.Cell bold py={0.5} pr={1}>
              {gun.name}
            </Table.Cell>
            {showOwner && (
              <Table.Cell py={0.5} pr={1}>
                {gun.owner || 'Unregistered'}
              </Table.Cell>
            )}
            <Table.Cell
              py={0.5}
              pr={1}
              color={gun.out_of_range ? 'bad' : 'label'}
            >
              {gun.area.replace(/&#39;/g, "'")}
            </Table.Cell>
            <Table.Cell py={0.5} collapsing>
              <Stack g={0.5}>
                {gun.modes.map((mode) => (
                  <Stack.Item key={mode.index}>
                    {mode.always_authorized ? (
                      <Button compact disabled color="good">
                        {mode.mode_name} (Always)
                      </Button>
                    ) : (
                      <Button
                        compact
                        disabled={Boolean(gun.out_of_range)}
                        color={mode.authorized ? 'good' : 'default'}
                        onClick={() =>
                          act('authorize_weapon', {
                            gun: gun.ref,
                            mode: mode.index,
                            authorize: mode.authorized ? 0 : 1,
                          })
                        }
                      >
                        {mode.mode_name}:{' '}
                        {mode.authorized ? 'Authorized' : 'Locked'}
                      </Button>
                    )}
                  </Stack.Item>
                ))}
              </Stack>
            </Table.Cell>
          </Table.Row>
        ))}
      </Table>
    );
  };

  return (
    <Stack vertical g={1}>
      <Stack.Item>
        <Section>
          <Stack align="center" g={1}>
            <Stack.Item grow>
              <Input
                fluid
                placeholder="Filter by weapon, owner, or location..."
                value={search}
                onChange={(_, value) => setSearch(value)}
              />
            </Stack.Item>
            <Stack.Item>
              <Button
                compact
                selected={filterMode === 'all'}
                onClick={() => setFilterMode('all')}
              >
                All ({force_auth.registered_guns.length + force_auth.unregistered_guns.length})
              </Button>
              <Button
                compact
                selected={filterMode === 'registered'}
                onClick={() => setFilterMode('registered')}
              >
                Registered ({force_auth.registered_guns.length})
              </Button>
              <Button
                compact
                selected={filterMode === 'unregistered'}
                onClick={() => setFilterMode('unregistered')}
              >
                Unregistered ({force_auth.unregistered_guns.length})
              </Button>
            </Stack.Item>
          </Stack>
        </Section>
      </Stack.Item>

      {filterMode !== 'unregistered' && (
        <Stack.Item>
          <Section title={`Registered Weapons (${registered.length})`}>
            {renderGunTable(registered, true)}
          </Section>
        </Stack.Item>
      )}

      {filterMode !== 'registered' && (
        <Stack.Item>
          <Section title={`Unregistered Weapons (${unregistered.length})`}>
            {renderGunTable(unregistered, false)}
          </Section>
        </Stack.Item>
      )}

      <Stack.Item>
        <Section title="Authorization Log">
          {!force_auth_log || force_auth_log.length === 0 ? (
            <Box color="label">No weapon authorization changes recorded.</Box>
          ) : (
            <Table>
              {force_auth_log.map((entry, idx) => (
                <Table.Row key={idx}>
                  <Table.Cell color="label" collapsing>
                    {entry.timestamp}
                  </Table.Cell>
                  <Table.Cell bold>{entry.weapon}</Table.Cell>
                  <Table.Cell>{entry.mode}</Table.Cell>
                  <Table.Cell
                    color={entry.action === 'Authorized' ? 'good' : 'average'}
                  >
                    {entry.action}
                  </Table.Cell>
                  <Table.Cell color="label" textAlign="right">
                    {entry.operator}
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table>
          )}
        </Section>
      </Stack.Item>
    </Stack>
  );
};
