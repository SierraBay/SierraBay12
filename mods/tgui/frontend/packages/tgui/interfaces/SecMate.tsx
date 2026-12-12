import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  NoticeBox,
  Section,
  Stack,
  Tabs,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { NtosWindow } from '../layouts/NtosWindow';
import { ArchiveTab } from './SecMate/ArchiveTab';
import { CasesTab } from './SecMate/CasesTab';
import { ForceAuthTab } from './SecMate/ForceAuthTab';
import { OverviewTab } from './SecMate/OverviewTab';
import { PersonnelTab } from './SecMate/PersonnelTab';
import { PunishmentsTab } from './SecMate/PunishmentsTab';
import { SecMateData, SecMateTab } from './SecMate/types';
import { WarrantsTab } from './SecMate/WarrantsTab';

export const SecMate = () => {
  const { act, data } = useBackend<SecMateData>();
  const { permissions, active_tab, feedback_message, feedback_type } = data;

  const [compactNav, setCompactNav] = useState(
    typeof window !== 'undefined' && window.innerWidth < 680,
  );
  const [forceNewCase, setForceNewCase] = useState(false);
  const [warrantDraft, setWarrantDraft] = useState<{
    wtype: 'arrest' | 'search';
    caseUid?: number;
  } | null>(null);
  const [punishmentDraftCaseUid, setPunishmentDraftCaseUid] = useState<
    number | null
  >(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => setCompactNav(window.innerWidth < 680);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const canViewCases = Boolean(permissions?.can_view_cases);
  const canViewPersonnel = Boolean(permissions?.can_view_personnel);
  const canForceAuth = Boolean(permissions?.can_manage_force_auth);

  const navItems: { id: SecMateTab; label: string; icon: string }[] = [
    { id: 'overview', label: 'Overview', icon: 'home' },
    ...(canViewCases
      ? [{ id: 'cases' as SecMateTab, label: 'Cases', icon: 'folder-open' }]
      : []),
    { id: 'warrants', label: 'Warrants', icon: 'gavel' },
    { id: 'punishments', label: 'Punishments', icon: 'balance-scale' },
    ...(canViewPersonnel
      ? [{ id: 'personnel' as SecMateTab, label: 'Personnel', icon: 'users' }]
      : []),
    ...(canForceAuth
      ? [
          {
            id: 'force_auth' as SecMateTab,
            label: 'Force Auth',
            icon: 'shield-alt',
          },
        ]
      : []),
    { id: 'archive', label: 'Archive', icon: 'archive' },
  ];

  const switchTab = (tab: SecMateTab) => {
    act('set_tab', { tab });
  };

  const renderContent = () => {
    switch (active_tab) {
      case 'cases':
        return canViewCases ? (
          <CasesTab
            forceNewCase={forceNewCase}
            onClearForceNew={() => setForceNewCase(false)}
            onCreateLinkedWarrant={(caseUid) => {
              setWarrantDraft({ wtype: 'arrest', caseUid });
              switchTab('warrants');
            }}
            onCreateLinkedPunishment={(caseUid) => {
              setPunishmentDraftCaseUid(caseUid);
              switchTab('punishments');
            }}
          />
        ) : (
          <NoticeBox danger>
            Access Denied: Security records required.
          </NoticeBox>
        );
      case 'warrants':
        return (
          <WarrantsTab
            draftRequest={warrantDraft}
            onClearDraftRequest={() => setWarrantDraft(null)}
          />
        );
      case 'punishments':
        return (
          <PunishmentsTab
            draftCaseUid={punishmentDraftCaseUid}
            onClearDraft={() => setPunishmentDraftCaseUid(null)}
          />
        );
      case 'personnel':
        return <PersonnelTab />;
      case 'force_auth':
        return <ForceAuthTab />;
      case 'archive':
        return <ArchiveTab />;
      default:
        return (
          <OverviewTab
            onQuickCreateCase={() => {
              setForceNewCase(true);
              switchTab('cases');
            }}
            onQuickCreateWarrant={(wtype) => {
              setWarrantDraft({ wtype });
              switchTab('warrants');
            }}
            onQuickCreatePunishment={() => {
              setPunishmentDraftCaseUid(0);
              switchTab('punishments');
            }}
            onNavigate={switchTab}
          />
        );
    }
  };

  return (
    <NtosWindow title="SecMate" width={1040} height={740}>
      <NtosWindow.Content>
        <Stack vertical={compactNav} fill g={1}>
          <Stack.Item width={compactNav ? undefined : '165px'}>
            <Section fill={!compactNav}>
              <Tabs vertical={!compactNav} fluid={compactNav}>
                {navItems.map((item) => (
                  <Tabs.Tab
                    key={item.id}
                    icon={item.icon}
                    selected={active_tab === item.id}
                    onClick={() => switchTab(item.id)}
                  >
                    {item.label}
                  </Tabs.Tab>
                ))}
              </Tabs>
              {!compactNav && (
                <Box mt={1.5} pt={1} color="label" fontSize={0.85}>
                  <Box bold>Operator</Box>
                  <Box>
                    {permissions?.has_id
                      ? permissions.operator_name
                      : 'Read-Only (No ID)'}
                  </Box>
                  {Boolean(permissions?.has_id) && (
                    <Box>{permissions.operator_job}</Box>
                  )}
                </Box>
              )}
            </Section>
          </Stack.Item>

          <Stack.Item grow style={{ minHeight: 0, overflowY: 'auto' }}>
            <Stack vertical fill g={0.75}>
              {Boolean(feedback_message) && (
                <Stack.Item>
                  {(() => {
                    const inner = (
                      <Stack align="center" justify="space-between">
                        <Stack.Item>{feedback_message}</Stack.Item>
                        <Stack.Item>
                          <Button
                            compact
                            icon="times"
                            onClick={() => act('clear_feedback')}
                          />
                        </Stack.Item>
                      </Stack>
                    );
                    if (feedback_type === 'good') {
                      return <NoticeBox success>{inner}</NoticeBox>;
                    }
                    if (feedback_type === 'bad') {
                      return <NoticeBox danger>{inner}</NoticeBox>;
                    }
                    return <NoticeBox info>{inner}</NoticeBox>;
                  })()}
                </Stack.Item>
              )}
              <Stack.Item grow>{renderContent()}</Stack.Item>
            </Stack>
          </Stack.Item>
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
