import { useState } from 'react';
import { Input } from 'tgui-core/components';

import { useBackend } from '../../../backend';
import { CsButton } from '../components/Common';
import type { CharacterSetupData, PickerData } from '../types';
import { OverlayModal } from './OverlayModal';

type TraitOption = {
  type: string;
  name: string;
  desc: string;
  cost: number;
  prompt: string;
  levels: { value: number; label: string }[];
  metaoptions: { value: string; label: string; cost: number }[];
};

export const PickerModal = (props: { picker: PickerData }) => {
  const { act } = useBackend<CharacterSetupData>();
  const { picker } = props;
  const [search, setSearch] = useState('');
  const [markMode, setMarkMode] = useState<'flesh' | 'robotic'>('flesh');
  const [selectedTrait, setSelectedTrait] = useState<TraitOption | null>(null);
  const [traitLevel, setTraitLevel] = useState<number>(1);
  const [traitMeta, setTraitMeta] = useState<string>('');
  const [cyberState, setCyberState] = useState<string>('Prosthesis');

  const close = () => act('close_picker');
  const query = search.trim().toLowerCase();

  // Trait sub-step (level / metaoption selection)
  if (picker.key === 'trait' && selectedTrait) {
    return (
      <OverlayModal
        title={`Configure Trait: ${selectedTrait.name}`}
        width="460px"
        onClose={close}
        footer={
          <>
            <CsButton onClick={() => setSelectedTrait(null)}>Back</CsButton>
            <CsButton
              variant="good"
              disabled={
                selectedTrait.metaoptions.length > 0 && !traitMeta
              }
              onClick={() =>
                act('add_trait', {
                  type: selectedTrait.type,
                  level: traitLevel,
                  meta: traitMeta || undefined,
                })
              }
            >
              Add Trait
            </CsButton>
          </>
        }
      >
        {selectedTrait.desc ? (
          <div className="CsMuted" style={{ marginBottom: '8px' }}>
            {selectedTrait.desc}
          </div>
        ) : null}
        <div className="CsHeading">Level:</div>
        <div className="CsRow">
          {selectedTrait.levels.map((lvl) => (
            <CsButton
              key={lvl.value}
              compact
              variant={traitLevel === lvl.value ? 'active' : 'default'}
              onClick={() => setTraitLevel(lvl.value)}
            >
              {lvl.label}
            </CsButton>
          ))}
        </div>
        {selectedTrait.metaoptions.length > 0 && (
          <div style={{ marginTop: '10px' }}>
            <div className="CsHeading">{selectedTrait.prompt}</div>
            <div
              style={{
                maxHeight: '220px',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '2px',
              }}
            >
              {selectedTrait.metaoptions.map((mo) => (
                <CsButton
                  key={mo.value}
                  compact
                  fluid
                  variant={traitMeta === mo.value ? 'active' : 'default'}
                  onClick={() => setTraitMeta(mo.value)}
                >
                  {mo.label} ({mo.cost})
                </CsButton>
              ))}
            </div>
          </div>
        )}
      </OverlayModal>
    );
  }

  // Cybernetics part picker (organ or limb + manufacturer)
  if (picker.key === 'cyber_part') {
    const states = picker.states || [];
    const mfrs = picker.manufacturers || [];
    const filteredMfrs = query
      ? mfrs.filter(
          (m) =>
            m.company.toLowerCase().includes(query) ||
            m.desc.toLowerCase().includes(query),
        )
      : mfrs;

    return (
      <OverlayModal
        title={picker.title}
        width={picker.isOrgan ? '420px' : '560px'}
        height={picker.isOrgan ? 'auto' : '540px'}
        onClose={close}
        footer={<CsButton onClick={close}>Close</CsButton>}
      >
        {states.length === 0 ? (
          <div className="CsMuted">
            Head prosthetics require a full body prosthesis. Select the Torso
            first.
          </div>
        ) : picker.isOrgan ? (
          <div className="CsRow">
            {states.map((st) => (
              <CsButton
                key={st}
                variant={
                  (st === 'Normal' && picker.current === 'normal') ||
                  (st === 'Assisted' && picker.current === 'assisted') ||
                  (st === 'Synthetic' && picker.current === 'mechanical')
                    ? 'active'
                    : 'default'
                }
                onClick={() =>
                  act('aug_set_organ', { part: picker.extra, state: st })
                }
              >
                {st}
              </CsButton>
            ))}
          </div>
        ) : (
          <div>
            <div className="CsRow" style={{ marginBottom: '8px' }}>
              <span className="CsLabel">State:</span>
              {states.map((st) => {
                const isCurrentState =
                  (st === 'Normal' && picker.current === 'normal') ||
                  (st === 'Amputated' && picker.current === 'amputated') ||
                  (st === 'Prosthesis' && picker.current === 'cyborg');
                return (
                  <CsButton
                    key={st}
                    compact
                    variant={
                      st === 'Prosthesis' && cyberState === 'Prosthesis'
                        ? 'active'
                        : isCurrentState
                          ? 'good'
                          : 'default'
                    }
                    onClick={() => {
                      if (st === 'Prosthesis') {
                        setCyberState(st);
                      } else {
                        act('aug_set_limb', { part: picker.extra, state: st });
                      }
                    }}
                  >
                    {st}
                  </CsButton>
                );
              })}
              <span className="CsMuted" style={{ fontSize: '10.5px' }}>
                Normal / Amputated apply immediately
              </span>
            </div>
            {cyberState === 'Prosthesis' && states.includes('Prosthesis') && (
              <>
                <Input
                  fluid
                  mb={0.75}
                  placeholder="Search manufacturers..."
                  value={search}
                  onInput={(_, value) => setSearch(value)}
                />
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  {filteredMfrs.map((m) => {
                    const stats = m.stats;
                    const nonZeroArmor = stats
                      ? stats.armor.filter((a) => a.value > 0)
                      : [];
                    const tags: { text: string; cls?: string }[] = [];
                    if (stats) {
                      for (const a of nonZeroArmor) {
                        tags.push({
                          text: `${a.label} ${a.value}`,
                          cls:
                            a.value <= 25
                              ? 'CsStat--average'
                              : a.value <= 50
                                ? 'CsStat--good'
                                : 'CsStat--info',
                        });
                      }
                      if (stats.speedMod !== 0) {
                        tags.push({
                          text: `Spd ${stats.speedMod > 0 ? '+' : ''}${stats.speedMod}`,
                          cls:
                            stats.speedMod < 0
                              ? 'CsStat--good'
                              : 'CsStat--average',
                        });
                      }
                      tags.push({
                        text: `Cool: ${stats.coolingText}`,
                        cls:
                          stats.coolingTone === 'good'
                            ? 'CsStat--good'
                            : stats.coolingTone === 'average'
                              ? 'CsStat--average'
                              : 'CsStat--bad',
                      });
                      if (stats.siemens && stats.siemens !== 1) {
                        tags.push({
                          text: `Elec ${stats.siemens}x`,
                          cls:
                            stats.siemens < 1
                              ? 'CsStat--good'
                              : 'CsStat--bad',
                        });
                      }
                      if (stats.durability !== 0) {
                        tags.push({
                          text: `HP ${stats.durability > 0 ? '+' : ''}${stats.durability}`,
                          cls:
                            stats.durability > 0
                              ? 'CsStat--good'
                              : 'CsStat--bad',
                        });
                      }
                      if (stats.synthSkin) {
                        tags.push({ text: 'Synth skin', cls: 'CsStat--good' });
                      }
                      if (stats.hasScreen) {
                        tags.push({ text: 'Screen', cls: 'CsStat--info' });
                      }
                      if (stats.noEyes) {
                        tags.push({ text: 'No eyes', cls: 'CsStat--bad' });
                      }
                      if (stats.canEat) {
                        tags.push({ text: 'Can eat', cls: 'CsStat--good' });
                      }
                      if (stats.feelsPain) {
                        tags.push({
                          text: 'Feels pain',
                          cls: 'CsStat--average',
                        });
                      }
                    }

                    return (
                      <CsButton
                        key={m.company}
                        fluid
                        variant={
                          picker.currentMfr === m.company ? 'active' : 'default'
                        }
                        onClick={() =>
                          act('aug_set_limb', {
                            part: picker.extra,
                            state: 'Prosthesis',
                            manufacturer: m.company,
                          })
                        }
                      >
                        <div style={{ textAlign: 'left', width: '100%' }}>
                          <div className="CsProsMfrHead">
                            <strong>{m.company}</strong>
                            {picker.currentMfr === m.company && (
                              <span className="CsStat--good" style={{ fontSize: '10px' }}>
                                Equipped
                              </span>
                            )}
                          </div>
                          {m.desc ? (
                            <div className="CsMuted" style={{ fontSize: '10.5px' }}>
                              {m.desc}
                            </div>
                          ) : null}
                          {tags.length > 0 && (
                            <div className="CsProsMfrStats">
                              {tags.map((t) => (
                                <span
                                  key={t.text}
                                  className={`CsProsMfrTag ${t.cls || ''}`}
                                >
                                  {t.text}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </CsButton>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}
      </OverlayModal>
    );
  }

  // Body Marking picker (flesh / robotic)
  if (picker.key === 'marking') {
    const flesh = picker.flesh || [];
    const robo = picker.robotic || [];
    const showList = markMode === 'flesh' ? flesh : robo;
    const filtered = query
      ? showList.filter((item) =>
          (typeof item === 'string' ? item : item.label)
            .toLowerCase()
            .includes(query),
        )
      : showList;

    return (
      <OverlayModal
        title={picker.title}
        width="460px"
        height="480px"
        onClose={close}
        footer={<CsButton onClick={close}>Close</CsButton>}
      >
        {robo.length > 0 && (
          <div className="CsRow" style={{ marginBottom: '6px' }}>
            <CsButton
              compact
              variant={markMode === 'flesh' ? 'active' : 'default'}
              onClick={() => setMarkMode('flesh')}
            >
              Flesh ({flesh.length})
            </CsButton>
            <CsButton
              compact
              variant={markMode === 'robotic' ? 'active' : 'default'}
              onClick={() => setMarkMode('robotic')}
            >
              Robotic ({robo.length})
            </CsButton>
          </div>
        )}
        <Input
          fluid
          mb={0.75}
          placeholder="Search markings..."
          value={search}
          onInput={(_, value) => setSearch(value)}
        />
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          {filtered.map((item) => {
            const val = typeof item === 'string' ? item : item.value;
            const lbl = typeof item === 'string' ? item : item.label;
            return (
              <CsButton
                key={lbl}
                compact
                fluid
                onClick={() => act('add_marking', { name: val })}
              >
                {lbl}
              </CsButton>
            );
          })}
        </div>
      </OverlayModal>
    );
  }

  // Generic searchable picker for species, traits, culture, styles, equipment, occ
  const options = picker.options || [];
  const filtered = query
    ? options.filter((opt) => {
        const text =
          typeof opt === 'string'
            ? opt
            : `${opt.label || opt.name || ''} ${opt.desc || ''}`;
        return text.toLowerCase().includes(query);
      })
    : options;

  const isInfoOnly = picker.key === 'species' && picker.extra === 'info';

  const selectOption = (opt: any) => {
    switch (picker.key) {
      case 'species':
        if (isInfoOnly) return;
        act('set_species', { species: opt.value });
        break;
      case 'hair_style':
        act('set_hair_style', { value: opt });
        break;
      case 'facial_style':
        act('set_facial_style', { value: opt });
        break;
      case 'gender':
        act('set_gender', { value: opt });
        break;
      case 'pronouns':
        act('set_pronouns', { value: opt });
        break;
      case 'blood_type':
        act('set_blood_type', { value: opt });
        break;
      case 'base_skin':
        act('set_base_skin', { value: opt });
        break;
      case 'descriptor':
        act('set_descriptor', { id: picker.extra, value: opt.value });
        break;
      case 'trait':
        setSelectedTrait(opt as TraitOption);
        setTraitLevel(opt.levels?.[0]?.value ?? 1);
        setTraitMeta(opt.metaoptions?.[0]?.value ?? '');
        break;
      case 'race_trait':
        act('add_race_trait', { name: opt.name });
        break;
      case 'underwear':
        act('set_underwear', { category: picker.extra, value: opt });
        break;
      case 'backpack':
        act('set_backpack', { value: opt });
        break;
      case 'sensors':
        act('set_sensors', { value: opt });
        break;
      case 'culture':
        act('set_culture_token', { token: picker.extra, value: opt.value });
        break;
      case 'alt_title':
        act('set_alt_title', { job: picker.extra, value: opt });
        break;
      case 'branch':
        act('set_branch', { job: picker.extra, value: opt });
        break;
      case 'rank':
        act('set_rank', { job: picker.extra, value: opt });
        break;
    }
  };

  return (
    <OverlayModal
      title={picker.title}
      width={
        picker.key === 'species' || picker.key === 'culture' || picker.key === 'trait'
          ? '560px'
          : '400px'
      }
      height={options.length > 8 ? '500px' : 'auto'}
      onClose={close}
      footer={
        <>
          {picker.key === 'trait' && (
            <span className="CsMuted" style={{ marginRight: 'auto' }}>
              Remaining budget: {picker.remainingBudget ?? 0}
            </span>
          )}
          <CsButton onClick={close}>Close</CsButton>
        </>
      }
    >
      {options.length > 6 && (
        <Input
          fluid
          mb={1}
          placeholder="Search..."
          autoFocus
          value={search}
          onInput={(_, value) => setSearch(value)}
        />
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
        {filtered.length === 0 ? (
          <div className="CsMuted">No matching options.</div>
        ) : (
          filtered.map((opt, idx) => {
            const label =
              typeof opt === 'string' ? opt : opt.label || opt.name || String(opt.value);
            const key =
              typeof opt === 'string'
                ? opt
                : String(opt.type || opt.value || opt.name || idx);
            const selected =
              typeof opt === 'string'
                ? picker.current === opt
                : picker.current === opt.value;
            const desc = typeof opt === 'string' ? '' : opt.desc;

            if (isInfoOnly) {
              return (
                <div className="CsCard" key={key}>
                  <div className="CsRow">
                    <strong>{label}</strong>
                    {opt.whitelisted ? (
                      <span className="CsMuted">[Whitelist]</span>
                    ) : null}
                  </div>
                  {desc ? <div className="CsMuted">{desc}</div> : null}
                </div>
              );
            }

            return (
              <CsButton
                key={key}
                compact
                fluid
                variant={selected ? 'active' : 'default'}
                onClick={() => selectOption(opt)}
              >
                <div style={{ textAlign: 'left', width: '100%' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <strong>{label}</strong>
                    {typeof opt !== 'string' && typeof opt.cost === 'number' ? (
                      <span className="CsMuted">Cost: {opt.cost}</span>
                    ) : null}
                    {typeof opt !== 'string' && opt.whitelisted ? (
                      <span className="CsMuted">[Whitelist]</span>
                    ) : null}
                  </div>
                  {desc ? (
                    <div
                      className="CsMuted"
                      style={{ whiteSpace: 'pre-wrap', marginTop: '2px' }}
                    >
                      {desc}
                    </div>
                  ) : null}
                </div>
              </CsButton>
            );
          })
        )}
      </div>
    </OverlayModal>
  );
};
