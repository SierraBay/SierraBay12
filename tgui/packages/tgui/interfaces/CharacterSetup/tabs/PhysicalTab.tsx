import { useBackend } from '../../../backend';
import {
  CsButton,
  CsColorSwatch,
  TweakInlineButton,
} from '../components/Common';
import type { CharacterSetupData, LocalModal, PhysicalData } from '../types';

export const PhysicalTab = (props: {
  data: PhysicalData;
  onOpenModal: (modal: LocalModal) => void;
}) => {
  const { act, data: root } = useBackend<CharacterSetupData>();
  const { data, onOpenModal } = props;
  const locked = Boolean(data.persistLocked);
  const preview = root.preview;

  return (
    <div className="CsTwoCol">
      {/* Left column: Identity, Body, Appearance, Markings, Parts, Traits */}
      <div>
        {locked && (
          <div className="CsNotice CsNotice--warn">
            Appearance and cybernetics are locked by a saved persistence
            snapshot. Disable persistence to reset.
          </div>
        )}

        <div className="CsRow">
          <span className="CsLabel">Name:</span>
          <CsButton onClick={() => act('set_name')}>{data.name}</CsButton>
          <CsButton onClick={() => act('random_name')}>Randomize</CsButton>
        </div>

        <div className="CsHeading">
          <span>Species</span>
          <CsButton
            compact
            onClick={() =>
              act('open_picker', { key: 'species', extra: 'info' })
            }
          >
            Info
          </CsButton>
        </div>
        <div className="CsRow">
          <span className="CsLabel">Selected:</span>
          <CsButton
            disabled={locked}
            onClick={() => act('open_picker', { key: 'species' })}
          >
            {data.species}
          </CsButton>
        </div>

        <div className="CsHeading">
          <span>Body</span>
          <CsButton
            compact
            disabled={locked}
            onClick={() => act('random_body')}
          >
            Randomize
          </CsButton>
        </div>

        <div className="CsRow">
          <span className="CsLabel">Bodytype:</span>
          <CsButton
            compact
            disabled={locked}
            onClick={() => act('open_picker', { key: 'gender' })}
          >
            {data.gender}
          </CsButton>
        </div>

        <div className="CsRow">
          <span className="CsLabel">Pronouns:</span>
          <CsButton
            compact
            disabled={locked}
            onClick={() => act('open_picker', { key: 'pronouns' })}
          >
            {data.pronouns}
          </CsButton>
        </div>

        <div className="CsRow">
          <span className="CsLabel">Age:</span>
          <CsButton
            compact
            disabled={locked}
            onClick={() => act('set_age')}
          >
            {data.age}
          </CsButton>
        </div>

        <div className="CsRow">
          <span className="CsLabel">Blood Type:</span>
          <CsButton
            compact
            disabled={locked}
            onClick={() => act('open_picker', { key: 'blood_type' })}
          >
            {data.bloodType}
          </CsButton>
        </div>

        <div className="CsRow">
          <span className="CsLabel">Glasses:</span>
          <CsButton
            compact
            disabled={locked}
            variant={data.glasses ? 'active' : 'default'}
            onClick={() => act('toggle_glasses')}
          >
            {data.glasses ? 'Yes' : 'No'}
          </CsButton>
        </div>

        {data.descriptors.map((desc) => (
          <div className="CsRow" key={desc.id}>
            <CsButton
              compact
              disabled={locked}
              onClick={() =>
                act('open_picker', { key: 'descriptor', extra: desc.id })
              }
            >
              {desc.label}
            </CsButton>
            <span className="CsLabel">- {desc.display}</span>
          </div>
        ))}

        {Boolean(data.hasEyeColor) && (
          <div className="CsRow" style={{ marginTop: '6px' }}>
            <span className="CsLabel">Eyes:</span>
            <CsButton
              compact
              disabled={locked}
              onClick={() => act('set_eye_color')}
            >
              Color
            </CsButton>
            <CsColorSwatch
              color={data.eyeColor}
              onClick={() => {
                if (!locked) act('set_eye_color');
              }}
            />
          </div>
        )}

        {Boolean(data.hasHair) && (
          <div className="CsRow">
            <span className="CsLabel">Hair</span>
            {Boolean(data.hasHairColor) && (
              <>
                <CsButton
                  compact
                  disabled={locked}
                  onClick={() => act('set_hair_color')}
                >
                  Color
                </CsButton>
                <CsColorSwatch
                  color={data.hairColor}
                  onClick={() => {
                    if (!locked) act('set_hair_color');
                  }}
                />
              </>
            )}
            <CsButton
              compact
              disabled={locked}
              onClick={() => act('set_hair_style', { delta: -1 })}
            >
              &lt;
            </CsButton>
            <CsButton
              compact
              disabled={locked}
              onClick={() => act('set_hair_style', { delta: 1 })}
            >
              &gt;
            </CsButton>
            <CsButton
              compact
              disabled={locked}
              onClick={() => act('open_picker', { key: 'hair_style' })}
            >
              {data.hairStyle}
            </CsButton>
          </div>
        )}

        {Boolean(data.hasFacialHair) && (
          <div className="CsRow">
            <span className="CsLabel">Facial Hair</span>
            {Boolean(data.hasHairColor) && (
              <>
                <CsButton
                  compact
                  disabled={locked}
                  onClick={() => act('set_facial_color')}
                >
                  Color
                </CsButton>
                <CsColorSwatch
                  color={data.facialColor}
                  onClick={() => {
                    if (!locked) act('set_facial_color');
                  }}
                />
              </>
            )}
            <CsButton
              compact
              disabled={locked}
              onClick={() => act('set_facial_style', { delta: -1 })}
            >
              &lt;
            </CsButton>
            <CsButton
              compact
              disabled={locked}
              onClick={() => act('set_facial_style', { delta: 1 })}
            >
              &gt;
            </CsButton>
            <CsButton
              compact
              disabled={locked}
              onClick={() => act('open_picker', { key: 'facial_style' })}
            >
              {data.facialStyle}
            </CsButton>
          </div>
        )}

        {Boolean(data.hasBaseSkin) && (
          <div className="CsRow">
            <span className="CsLabel">Base Skin:</span>
            <CsButton
              compact
              disabled={locked}
              onClick={() => act('open_picker', { key: 'base_skin' })}
            >
              {data.baseSkin || 'Default'}
            </CsButton>
          </div>
        )}

        {data.hasSkinColor ? (
          <div className="CsRow">
            <span className="CsLabel">Skin Color:</span>
            <CsButton
              compact
              disabled={locked}
              onClick={() => act('set_skin_color')}
            >
              Color
            </CsButton>
            <CsColorSwatch
              color={data.skinColor}
              onClick={() => {
                if (!locked) act('set_skin_color');
              }}
            />
          </div>
        ) : (
          Boolean(data.hasSkinTone) && (
            <div className="CsRow">
              <span className="CsLabel">Skin Tone:</span>
              <CsButton
                compact
                disabled={locked}
                onClick={() => act('set_skin_tone')}
              >
                {data.skinTone}/{data.maxSkinTone}
              </CsButton>
            </div>
          )
        )}

        <div className="CsRow" style={{ marginTop: '4px' }}>
          <CsButton
            compact
            disabled={locked}
            onClick={() => act('open_picker', { key: 'marking' })}
          >
            + Body Marking
          </CsButton>
        </div>
        {data.markings.map((mark) => (
          <div className="CsRow" key={mark.name}>
            <span className="CsLabel">{mark.name}:</span>
            <CsButton
              compact
              disabled={locked}
              onClick={() => act('remove_marking', { name: mark.name })}
            >
              -
            </CsButton>
            {Boolean(mark.canColor) && (
              <>
                <CsButton
                  compact
                  disabled={locked}
                  onClick={() => act('color_marking', { name: mark.name })}
                >
                  Color
                </CsButton>
                <CsColorSwatch
                  color={mark.color}
                  onClick={() => {
                    if (!locked) act('color_marking', { name: mark.name });
                  }}
                />
              </>
            )}
          </div>
        ))}

        <div className="CsRow" style={{ marginTop: '6px' }}>
          <span className="CsLabel">Body Parts:</span>
          <CsButton
            compact
            disabled={locked}
            onClick={() => act('reset_limbs')}
          >
            Reset
          </CsButton>
          <CsButton
            compact
            disabled={locked}
            onClick={() => act('switch_tab', { tab: 'cybernetics' })}
          >
            Adjust Limbs
          </CsButton>
          <CsButton
            compact
            disabled={locked}
            onClick={() => act('switch_tab', { tab: 'cybernetics' })}
          >
            Adjust Organs
          </CsButton>
        </div>
        <div className="CsMuted" style={{ marginTop: '2px' }}>
          {data.altOrgans.length > 0
            ? data.altOrgans.join(', ')
            : '(No differences from baseline)'}
        </div>

        <div className="CsRow" style={{ marginTop: '6px' }}>
          <span className="CsLabel">Traits:</span>
          <CsButton
            compact
            disabled={locked}
            onClick={() => act('reset_traits')}
          >
            Reset Traits
          </CsButton>
          <CsButton
            compact
            disabled={locked}
            onClick={() => act('open_picker', { key: 'trait' })}
          >
            Add Trait
          </CsButton>
        </div>
        <div className="CsMuted" style={{ marginTop: '2px' }}>
          {data.traits.length > 0
            ? data.traits.map((tr) => tr.label).join('; ')
            : 'No traits selected.'}
        </div>

        <div className="CsRow" style={{ marginTop: '6px' }}>
          <CsButton
            compact
            disabled={locked}
            onClick={() => act('open_picker', { key: 'race_trait' })}
          >
            + Add Race-Specific Trait
          </CsButton>
        </div>
        {data.raceTraits.map((rt) => (
          <div className="CsRow" key={rt.name}>
            <CsButton
              compact
              disabled={locked}
              onClick={() => act('remove_race_trait', { name: rt.name })}
            >
              -
            </CsButton>
            <strong>{rt.name}</strong>
            {rt.desc ? <span className="CsMuted">{rt.desc}</span> : null}
          </div>
        ))}
      </div>

      {/* Right column: Equipment, Flavor, Preview, Persistence, Runechat */}
      <div>
        <div className="CsHeading">Equipment:</div>
        {data.underwear.map((uw) => (
          <div className="CsRow" key={uw.category}>
            <span className="CsLabel">{uw.category}:</span>
            <CsButton
              compact
              onClick={() =>
                act('open_picker', { key: 'underwear', extra: uw.category })
              }
            >
              <strong>{uw.value}</strong>
            </CsButton>
            {uw.tweaks.map((tw) => (
              <TweakInlineButton
                key={tw.key}
                tweak={tw}
                onApply={() =>
                  act('set_underwear_tweak', {
                    category: uw.category,
                    tweak: tw.ref,
                  })
                }
              />
            ))}
          </div>
        ))}

        <div className="CsRow">
          <span className="CsLabel">Backpack Type:</span>
          <CsButton
            compact
            onClick={() => act('open_picker', { key: 'backpack' })}
          >
            <strong>{data.backpack}</strong>
          </CsButton>
          {data.backpackTweaks.map((bt) => (
            <CsButton
              key={bt.ref}
              compact
              onClick={() => act('set_backpack_tweak', { tweak: bt.ref })}
            >
              {bt.display}
            </CsButton>
          ))}
        </div>

        <div className="CsRow">
          <span className="CsLabel">Default Suit Sensor Setting:</span>
          <CsButton
            compact
            onClick={() => act('open_picker', { key: 'sensors' })}
          >
            {data.sensorSetting}
          </CsButton>
        </div>

        <div className="CsRow">
          <span className="CsLabel">Suit Sensors Locked:</span>
          <CsButton
            compact
            variant={data.sensorsLocked ? 'active' : 'default'}
            onClick={() => act('toggle_sensors_locked')}
          >
            {data.sensorsLocked ? 'Locked' : 'Unlocked'}
          </CsButton>
        </div>

        <div className="CsHeading" style={{ marginTop: '14px' }}>
          Flavor:
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: '4px',
          }}
        >
          <CsButton onClick={() => onOpenModal({ kind: 'flavor_list' })}>
            Set Flavor Text
          </CsButton>
          <CsButton onClick={() => onOpenModal({ kind: 'robot_flavor_list' })}>
            Set Robot Flavor Text
          </CsButton>
          <CsButton onClick={() => act('set_ooc_notes')}>
            Set OOC Notes
          </CsButton>
        </div>

        <div className="CsHeading" style={{ marginTop: '14px' }}>
          <span>Preview:</span>
          <span className="CsMuted">(shown on the right panel)</span>
        </div>
        <div className="CsRow">
          <CsButton compact onClick={() => act('cycle_bg')}>
            Cycle Background
          </CsButton>
          <span className="CsMuted">-</span>
          <CsButton
            compact
            variant={preview.showGear ? 'active' : 'default'}
            onClick={() => act('toggle_preview_gear')}
          >
            {preview.showGear ? 'Hide Loadout' : 'Show Loadout'}
          </CsButton>
          <span className="CsMuted">-</span>
          <CsButton
            compact
            variant={preview.showJob ? 'active' : 'default'}
            onClick={() => act('toggle_preview_job')}
          >
            {preview.showJob ? 'Hide Uniform' : 'Show Uniform'}
          </CsButton>
        </div>

        <div className="CsRow" style={{ marginTop: '8px' }}>
          <strong>Persistence:</strong>
          <CsButton
            compact
            variant={data.persistEnabled ? 'good' : 'default'}
            onClick={() => act('toggle_persist')}
          >
            {data.persistEnabled ? 'Enabled' : 'Disabled'}
          </CsButton>
          <CsButton compact onClick={() => act('toggle_persist_help')}>
            {data.persistHelp ? 'Hide' : 'Details'}
          </CsButton>
        </div>
        {Boolean(data.persistHelp) && (
          <div className="CsNotice" style={{ marginTop: '4px' }}>
            At shift end your body state is saved if alive aboard Sierra (or
            evacuation vessels during evac). Cryo storage also saves state.
            Death or disabling this option resets it. Each survived shift adds
            500 thalers payout. Off-ship roles do not overwrite the crew
            snapshot.
          </div>
        )}

        <div className="CsRow">
          <strong>Medical Records Autofill:</strong>
          <CsButton
            compact
            variant={data.persistMedAutofill ? 'good' : 'default'}
            onClick={() => act('toggle_persist_med')}
          >
            {data.persistMedAutofill ? 'Enabled' : 'Disabled'}
          </CsButton>
          <CsButton compact onClick={() => act('toggle_med_help')}>
            {data.medHelp ? 'Hide' : 'Details'}
          </CsButton>
        </div>
        {Boolean(data.medHelp) && (
          <div className="CsNotice" style={{ marginTop: '4px' }}>
            At shift end an examination summary (injuries, fractures,
            amputations, prosthetics, synthetic organs) is appended to medical
            records. Player-written text and doctor edits are preserved.
          </div>
        )}

        {Boolean(data.persistLocked) && (
          <div className="CsNotice CsNotice--warn" style={{ marginTop: '6px' }}>
            Saved snapshot active
            {data.persistSavedAt ? ` (${data.persistSavedAt})` : ''}. Shifts
            survived: {data.persistShifts}
            {data.persistPay > 0 ? ` · Pending pay: ${data.persistPay}` : ''}
          </div>
        )}

        <div className="CsRow" style={{ marginTop: '12px' }}>
          <span className="CsLabel">Runechat color:</span>
          <CsButton compact onClick={() => act('set_chat_color')}>
            {data.chatColor || 'Random'}
          </CsButton>
          <CsColorSwatch
            color={data.chatColor || '#101010'}
            title={data.chatColor || 'Random'}
            onClick={() => act('set_chat_color')}
          />
          {data.chatColor ? (
            <CsButton
              compact
              onClick={() => act('set_chat_color', { reset: 1 })}
            >
              Reset
            </CsButton>
          ) : null}
        </div>
      </div>
    </div>
  );
};
