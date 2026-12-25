import { useEffect, useState } from 'react';

import { useBackend } from '../../../backend';
import { CsButton } from '../components/Common';
import type { CharacterSetupData, ControlsData, FlavorEntry } from '../types';
import { OverlayModal } from './OverlayModal';

export const FlavorListModal = (props: {
  title: string;
  entries: FlavorEntry[];
  actionName: 'set_flavor' | 'set_robot_flavor';
  onClose: () => void;
}) => {
  const { act } = useBackend<CharacterSetupData>();
  const { title, entries, actionName, onClose } = props;

  return (
    <OverlayModal
      title={title}
      width="500px"
      height="460px"
      onClose={onClose}
      footer={<CsButton onClick={onClose}>Close</CsButton>}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        {entries.map((entry) => {
          const lbl = entry.label || entry.key;
          return (
            <div className="CsRow" key={entry.key}>
              <CsButton
                compact
                onClick={() => act(actionName, { key: entry.key })}
              >
                {lbl}
              </CsButton>
              <span className="CsMuted">
                {entry.value
                  ? entry.value.slice(0, 60) +
                    (entry.value.length > 60 ? '...' : '')
                  : '(empty)'}
              </span>
            </div>
          );
        })}
      </div>
    </OverlayModal>
  );
};

export const KeyCaptureModal = (props: {
  keybinding: string;
  fullName: string;
  desc: string;
  oldKey: string;
  controls?: ControlsData;
  onClose: () => void;
}) => {
  const { act } = useBackend<CharacterSetupData>();
  const { keybinding, fullName, desc, oldKey, controls, onClose } = props;
  const [warning, setWarning] = useState<string | null>(null);
  const [pending, setPending] = useState<Record<string, any> | null>(null);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.keyCode === 27) {
        act('keybinding_set', { keybinding, oldKey, clear: 1 });
        onClose();
        return;
      }
      const alt = e.altKey ? 1 : 0;
      const ctrl = e.ctrlKey ? 1 : 0;
      const shift = e.shiftKey ? 1 : 0;
      const numpad = e.keyCode > 95 && e.keyCode < 112 ? 1 : 0;
      let key = e.key;
      if (e.keyCode === 32) {
        key = 'Spacebar';
      } else if (e.keyCode > 47 && e.keyCode < 58) {
        key = String.fromCharCode(e.keyCode);
      } else if (e.keyCode > 64 && e.keyCode < 91) {
        key = String.fromCharCode(e.keyCode);
      }
      const payload = { keybinding, oldKey, key, alt, ctrl, shift, numpad };
      const combo = `${numpad ? 'Numpad' : ''}${key.toUpperCase()}`;
      if (controls?.blacklistedKeys?.[combo]) {
        setWarning(
          `${combo} cannot be rebound: ${controls.blacklistedKeys[combo]}`,
        );
        setPending(null);
        return;
      }
      if (controls?.warnKeys?.[combo]) {
        setWarning(`Warning for ${combo}: ${controls.warnKeys[combo]}`);
        setPending(payload);
        return;
      }
      act('keybinding_set', payload);
      onClose();
    };
    window.addEventListener('keyup', handler, true);
    return () => window.removeEventListener('keyup', handler, true);
  }, [act, controls, keybinding, oldKey, onClose]);

  return (
    <OverlayModal
      title="Capture Keybinding"
      width="380px"
      onClose={onClose}
      footer={
        <>
          {pending && (
            <CsButton
              variant="warn"
              onClick={() => {
                act('keybinding_set', pending);
                onClose();
              }}
            >
              Bind Anyway
            </CsButton>
          )}
          <CsButton onClick={onClose}>Cancel</CsButton>
        </>
      }
    >
      <div style={{ textAlign: 'center', padding: '8px 0' }}>
        <div style={{ fontWeight: 'bold', fontSize: '13px' }}>{fullName}</div>
        {desc ? (
          <div className="CsMuted" style={{ marginTop: '4px' }}>
            {desc}
          </div>
        ) : null}
        <div style={{ marginTop: '14px', color: '#8cc4ff' }}>
          Press any key to bind
        </div>
        <div className="CsMuted">Press ESC to clear</div>
        {warning && (
          <div className="CsNotice CsNotice--warn" style={{ marginTop: '10px' }}>
            {warning}
          </div>
        )}
      </div>
    </OverlayModal>
  );
};
