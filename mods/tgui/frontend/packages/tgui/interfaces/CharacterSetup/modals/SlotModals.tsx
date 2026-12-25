import { useState } from 'react';
import { Input } from 'tgui-core/components';

import { useBackend } from '../../../backend';
import { CsButton } from '../components/Common';
import type { CharacterSetupData, LocalModal, SlotsData } from '../types';
import { OverlayModal } from './OverlayModal';

export const LoadSlotModal = (props: {
  slots: SlotsData;
  onClose: () => void;
  onOpenModal: (modal: LocalModal) => void;
}) => {
  const { act } = useBackend<CharacterSetupData>();
  const { slots, onClose, onOpenModal } = props;
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();

  const items = slots.slots.filter(
    (s) =>
      !query ||
      s.name.toLowerCase().includes(query) ||
      String(s.index).includes(query),
  );

  return (
    <OverlayModal
      title="Select a Character Slot to Load"
      width="380px"
      height="460px"
      onClose={onClose}
      footer={
        <>
          <CsButton onClick={() => onOpenModal({ kind: 'slot_priority' })}>
            Character Priorities
          </CsButton>
          <CsButton onClick={onClose}>Close</CsButton>
        </>
      }
    >
      <Input
        fluid
        mb={1}
        placeholder="Search slots..."
        value={search}
        onInput={(_, value) => setSearch(value)}
      />
      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
        {items.map((slot) => (
          <CsButton
            key={slot.index}
            fluid
            variant={slot.current ? 'active' : 'default'}
            onClick={() => {
              act('change_slot', { slot: slot.index });
              onClose();
            }}
          >
            <span
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                width: '100%',
              }}
            >
              <span>
                #{slot.index} {slot.name}
              </span>
              {slot.current ? (
                <span className="CsMuted">(current)</span>
              ) : slot.active ? (
                <span style={{ color: '#66c484', fontSize: '10.5px' }}>
                  active
                </span>
              ) : null}
            </span>
          </CsButton>
        ))}
      </div>
    </OverlayModal>
  );
};

export const SlotPriorityModal = (props: {
  slots: SlotsData;
  onClose: () => void;
}) => {
  const { act } = useBackend<CharacterSetupData>();
  const { slots, onClose } = props;
  const inactive = slots.slots.filter((s) => !s.active);

  return (
    <OverlayModal
      title={`Character Priorities (up to ${slots.maxQueued})`}
      width="500px"
      height="440px"
      onClose={onClose}
      footer={<CsButton onClick={onClose}>Close</CsButton>}
    >
      <div className="CsTwoCol">
        <div>
          <div className="CsHeading">Inactive</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            {inactive.map((s) => (
              <div className="CsRow" key={s.index} style={{ margin: 0 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <CsButton
                    compact
                    fluid
                    onClick={() => act('change_slot', { slot: s.index })}
                  >
                    {s.name}
                  </CsButton>
                </div>
                <CsButton
                  compact
                  disabled={slots.priority.length >= slots.maxQueued}
                  onClick={() => act('add_priority_slot', { slot: s.index })}
                >
                  &gt;
                </CsButton>
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="CsHeading">Active Queue</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            {slots.priority.map((p, idx) => (
              <div className="CsRow" key={p.slot} style={{ margin: 0 }}>
                <CsButton
                  compact
                  disabled={slots.priority.length <= 1}
                  onClick={() =>
                    act('remove_priority_slot', { slot: p.slot })
                  }
                >
                  &lt;
                </CsButton>
                <CsButton
                  compact
                  onClick={() => act('change_slot', { slot: p.slot })}
                >
                  {p.name}
                </CsButton>
                <CsButton
                  compact
                  disabled={idx === 0}
                  onClick={() =>
                    act('move_priority_slot', { pos: p.pos, delta: -1 })
                  }
                >
                  ↑
                </CsButton>
                <CsButton
                  compact
                  disabled={idx === slots.priority.length - 1}
                  onClick={() =>
                    act('move_priority_slot', { pos: p.pos, delta: 1 })
                  }
                >
                  ↓
                </CsButton>
              </div>
            ))}
          </div>
        </div>
      </div>
    </OverlayModal>
  );
};
