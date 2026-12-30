import { Component, useEffect, useState } from 'react';
import { ByondUi } from 'tgui-core/components';

import { useBackend } from '../../backend';
import { Window } from '../../layouts';
import { CsButton } from './components/Common';
import { FlavorListModal, KeyCaptureModal } from './modals/EditorModals';
import { OverlayModal } from './modals/OverlayModal';
import { PickerModal } from './modals/PickerModal';
import { SkillModal } from './modals/SkillModal';
import { LoadSlotModal, SlotPriorityModal } from './modals/SlotModals';
import { StarMapModal } from './modals/StarMapModal';
import { BackgroundTab } from './tabs/BackgroundTab';
import { ControlsTab } from './tabs/ControlsTab';
import { CyberneticsTab } from './tabs/CyberneticsTab';
import { GlobalTab } from './tabs/GlobalTab';
import { LawsTab } from './tabs/LawsTab';
import { LoadoutTab } from './tabs/LoadoutTab';
import { OccupationTab } from './tabs/OccupationTab';
import { PhysicalTab } from './tabs/PhysicalTab';
import { PsionicsTab } from './tabs/PsionicsTab';
import { RolesTab } from './tabs/RolesTab';
import type { CharacterSetupData, LocalModal } from './types';

class PreviewSync extends Component<{
  mapRef: string;
  onReady: () => void;
}> {
  timerId: ReturnType<typeof setTimeout> | null = null;

  schedule() {
    if (this.timerId) {
      clearTimeout(this.timerId);
    }
    this.timerId = setTimeout(() => {
      this.timerId = null;
      this.props.onReady();
    }, 150);
  }

  componentDidMount() {
    if (this.props.mapRef) {
      this.schedule();
    }
  }

  componentDidUpdate(prevProps: { mapRef: string }) {
    if (this.props.mapRef && this.props.mapRef !== prevProps.mapRef) {
      this.schedule();
    }
  }

  componentWillUnmount() {
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  render() {
    return null;
  }
}

export const CharacterSetup = () => {
  const { act, data } = useBackend<CharacterSetupData>();
  const [localModal, setLocalModal] = useState<LocalModal>(null);

  // Block WebView2 page zoom (Ctrl/Meta + wheel or pinch) outside the Star Map.
  useEffect(() => {
    const onWindowWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
      }
    };
    const onWindowKeyDown = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        (e.key === '+' || e.key === '-' || e.key === '=' || e.key === '0')
      ) {
        e.preventDefault();
      }
    };
    window.addEventListener('wheel', onWindowWheel, { passive: false });
    window.addEventListener('keydown', onWindowKeyDown);
    return () => {
      window.removeEventListener('wheel', onWindowWheel);
      window.removeEventListener('keydown', onWindowKeyDown);
    };
  }, []);

  // Sync BYOND map control background-color separately so ByondUi's mount-time
  // resize closure never clobbers updated background colors.
  useEffect(() => {
    if (data.mapRef) {
      Byond.winset(data.mapRef, {
        'background-color': data.preview.bgColor || '#000000',
      });
    }
  }, [data.mapRef, data.preview.bgColor]);

  // Handle server-triggered modals (e.g., open_load_dialog / open_prefs_ordering_panel from lobby)
  useEffect(() => {
    if (data.initialModal === 'load_slot') {
      setLocalModal({ kind: 'load_slot' });
      act('clear_initial_modal');
    } else if (data.initialModal === 'slot_priority') {
      setLocalModal({ kind: 'slot_priority' });
      act('clear_initial_modal');
    }
  }, [act, data.initialModal, data.modalNonce]);

  const closeLocal = () => setLocalModal(null);
  const isLoadout = data.activeTab === 'loadout';

  const renderTabBody = () => {
    switch (data.activeTab) {
      case 'physical':
        return data.physical ? (
          <PhysicalTab data={data.physical} onOpenModal={setLocalModal} />
        ) : null;
      case 'background':
        return data.background ? (
          <BackgroundTab data={data.background} onOpenModal={setLocalModal} />
        ) : null;
      case 'occupation':
        return data.occupation ? (
          <OccupationTab data={data.occupation} onOpenModal={setLocalModal} />
        ) : null;
      case 'roles':
        return data.roles ? <RolesTab data={data.roles} /> : null;
      case 'cybernetics':
        return data.cybernetics ? (
          <CyberneticsTab data={data.cybernetics} />
        ) : null;
      case 'loadout':
        return data.loadout ? <LoadoutTab data={data.loadout} /> : null;
      case 'global':
        return data.global ? <GlobalTab data={data.global} /> : null;
      case 'laws':
        return data.laws ? <LawsTab data={data.laws} /> : null;
      case 'controls':
        return data.controls ? (
          <ControlsTab data={data.controls} onOpenModal={setLocalModal} />
        ) : null;
      case 'psionics':
        return data.psionics ? <PsionicsTab data={data.psionics} /> : null;
      default:
        return null;
    }
  };

  const renderLocalModal = () => {
    if (!localModal) return null;
    switch (localModal.kind) {
      case 'load_slot':
        return (
          <LoadSlotModal
            slots={data.slots}
            onClose={closeLocal}
            onOpenModal={setLocalModal}
          />
        );
      case 'slot_priority':
        return <SlotPriorityModal slots={data.slots} onClose={closeLocal} />;
      case 'starmap':
        return <StarMapModal onClose={closeLocal} />;
      case 'flavor_list':
        return data.physical ? (
          <FlavorListModal
            title="Set Flavor Text"
            entries={data.physical.flavor}
            actionName="set_flavor"
            onClose={closeLocal}
          />
        ) : null;
      case 'robot_flavor_list':
        return data.physical ? (
          <FlavorListModal
            title="Set Robot Flavor Text"
            entries={data.physical.robotFlavor}
            actionName="set_robot_flavor"
            onClose={closeLocal}
          />
        ) : null;
      case 'job_info':
        return (
          <OverlayModal
            title={localModal.title}
            width="480px"
            onClose={closeLocal}
            footer={<CsButton onClick={closeLocal}>Close</CsButton>}
          >
            <div
              style={{
                height: '8px',
                backgroundColor: localModal.color,
                borderRadius: '2px',
                marginBottom: '8px',
              }}
            />
            <div style={{ whiteSpace: 'pre-wrap' }}>
              {localModal.desc || 'No description available.'}
            </div>
          </OverlayModal>
        );
      case 'key_capture':
        return (
          <KeyCaptureModal
            keybinding={localModal.keybinding}
            fullName={localModal.fullName}
            desc={localModal.desc}
            oldKey={localModal.oldKey}
            controls={data.controls}
            onClose={closeLocal}
          />
        );
    }
  };

  return (
    <Window
      width={1360}
      height={800}
      title="Character Setup"
      theme="character_setup"
    >
      <Window.Content fitted className="CharacterSetup">
        <div className="CharacterSetup__shell">
            <PreviewSync
              mapRef={data.mapRef}
              onReady={() => act('refresh_preview')}
            />

            {/* Main left pane */}
            <div className="CharacterSetup__main">
              <div className="CharacterSetup__cmdBar">
                {data.isGuest ? (
                  <div className="CsMuted">
                    Please create an account to save your preferences.
                  </div>
                ) : data.loadFailed ? (
                  <div className="CsNotice CsNotice--warn" style={{ margin: 0 }}>
                    Loading your savefile failed. Please adminhelp for
                    assistance.
                  </div>
                ) : (
                  <div className="CharacterSetup__slotRow">
                    <span className="CsLabel">Slot</span>
                    <span className="CsMuted">-</span>
                    <CsButton
                      compact
                      onClick={() => setLocalModal({ kind: 'load_slot' })}
                    >
                      Load slot
                    </CsButton>
                    <span className="CsMuted">-</span>
                    <CsButton compact onClick={() => act('save_slot')}>
                      Save slot
                    </CsButton>
                    <span className="CsMuted">-</span>
                    <CsButton compact onClick={() => act('reset_slot')}>
                      Reset slot
                    </CsButton>
                    <span className="CsMuted">-</span>
                    <CsButton compact onClick={() => act('reload_slot')}>
                      Reload slot
                    </CsButton>
                  </div>
                )}

                <div className="CharacterSetup__tabRow">
                  {data.tabs.map((tab) => {
                    const active = tab.id === data.activeTab;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        className={`CsTabBarButton${active ? ' CsTabBarButton--active' : ''}`}
                        onClick={() => act('switch_tab', { tab: tab.id })}
                      >
                        {tab.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                className={`CharacterSetup__body${isLoadout ? ' CharacterSetup__body--flush' : ''}`}
              >
                {renderTabBody()}
              </div>
            </div>

            {/* Right 200px live BYOND MAP preview pane */}
            <div
              className="CharacterSetup__previewPane"
              style={{ backgroundColor: data.preview.bgColor || '#000000' }}
            >
              {Boolean(data.mapRef) && (
                <ByondUi
                  key={data.mapRef}
                  height="100%"
                  width="100%"
                  params={{
                    id: data.mapRef,
                    type: 'map',
                    zoom: 0,
                    'zoom-mode': 'normal',
                    letterbox: true,
                    'text-mode': false,
                    'right-click': false,
                    'saved-params': '',
                  }}
                />
              )}
            </div>

            {/* Modals scoped cleanly to the left area */}
            {data.skillModal && <SkillModal data={data.skillModal} />}
            {data.picker && <PickerModal picker={data.picker} />}
            {renderLocalModal()}
        </div>
      </Window.Content>
    </Window>
  );
};
