import { useState } from 'react';
import { Input } from 'tgui-core/components';

import { useBackend } from '../../../backend';
import { CsButton } from '../components/Common';
import type { CharacterSetupData, ControlsData, LocalModal } from '../types';

export const ControlsTab = (props: {
  data: ControlsData;
  onOpenModal: (modal: LocalModal) => void;
}) => {
  const { act } = useBackend<CharacterSetupData>();
  const { data, onOpenModal } = props;
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();

  return (
    <div>
      <div
        className="CsCard"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '8px',
          marginBottom: '10px',
        }}
      >
        <div className="CsRow" style={{ margin: 0, gap: '10px' }}>
          <div className="CsRow" style={{ margin: 0 }}>
            <strong>Hotkey Mode:</strong>
            <CsButton compact onClick={() => act('toggle_hotkeys')}>
              {data.hotkeys ? 'Hotkeys' : 'Focus Chat'}
            </CsButton>
          </div>
          <div className="CsRow" style={{ margin: 0 }}>
            <strong>Masked Hotkey Warning:</strong>
            <CsButton compact onClick={() => act('toggle_hotkey_nag')}>
              {data.focusChatNag ? 'Enabled' : 'Disabled'}
            </CsButton>
          </div>
        </div>
        <div className="CsRow" style={{ margin: 0 }}>
          <Input
            placeholder="Search keybindings..."
            value={search}
            onInput={(_, value) => setSearch(value)}
          />
          <CsButton compact onClick={() => act('keybindings_reset_all')}>
            Reset All to Default
          </CsButton>
        </div>
      </div>

      {data.categories.map((cat) => {
        const rows = query
          ? cat.bindings.filter(
              (b) =>
                b.fullName.toLowerCase().includes(query) ||
                cat.name.toLowerCase().includes(query),
            )
          : cat.bindings;
        if (!rows.length) return null;
        return (
          <div
            className="CsCard"
            key={cat.name}
            style={{ marginBottom: '8px' }}
          >
            <div className="CsCard__title">
              <span>{cat.name}</span>
            </div>
            {rows.map((kb) => {
              const slot1 = kb.keys[0];
              const slot2 = kb.keys[1];
              return (
                <div className="CsBindRow" key={kb.name}>
                  <span title={kb.desc}>{kb.fullName}</span>
                  <CsButton
                    compact
                    fluid
                    onClick={() =>
                      onOpenModal({
                        kind: 'key_capture',
                        keybinding: kb.name,
                        fullName: kb.fullName,
                        desc: kb.desc,
                        oldKey: slot1?.raw || 'None',
                      })
                    }
                  >
                    {slot1 ? slot1.label : 'None'}
                  </CsButton>
                  {slot1 || kb.keys.length > 0 ? (
                    <CsButton
                      compact
                      fluid
                      onClick={() =>
                        onOpenModal({
                          kind: 'key_capture',
                          keybinding: kb.name,
                          fullName: kb.fullName,
                          desc: kb.desc,
                          oldKey: slot2?.raw || '',
                        })
                      }
                    >
                      {slot2 ? slot2.label : 'None'}
                    </CsButton>
                  ) : (
                    <div />
                  )}
                  <CsButton
                    compact
                    fluid
                    disabled={Boolean(kb.isDefault)}
                    onClick={() =>
                      act('keybinding_reset', { keybinding: kb.name })
                    }
                  >
                    Reset
                  </CsButton>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};
