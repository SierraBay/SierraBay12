import { useState } from 'react';
import { classes } from 'tgui-core/react';

import { useBackend } from '../../../backend';
import { CsButton, TweakInlineButton } from '../components/Common';
import type { CharacterSetupData, CyberneticsData } from '../types';

const REGION_LABELS: Record<string, string> = {
  HEAD: 'Head',
  TORSO: 'Torso',
  ARM: 'Arms',
  HAND: 'Hands',
  GROIN: 'Groin',
  LEG: 'Legs',
  FOOT: 'Feet',
};

const stateClass = (state?: string) => {
  switch (state) {
    case 'amputated':
      return 'CsPartCell--amputated';
    case 'cyborg':
      return 'CsPartCell--cyborg';
    case 'assisted':
      return 'CsPartCell--assisted';
    case 'mechanical':
      return 'CsPartCell--mechanical';
    default:
      return '';
  }
};

const armorValueClass = (value: number) => {
  if (value <= 0) return 'CsStat--muted';
  if (value <= 25) return 'CsStat--average';
  if (value <= 50) return 'CsStat--good';
  return 'CsStat--info';
};

const formatPartsList = (parts: string) => {
  if (!parts) return '';
  return parts.charAt(0).toUpperCase() + parts.slice(1);
};

export const CyberneticsTab = (props: { data: CyberneticsData }) => {
  const { act, data: root } = useBackend<CharacterSetupData>();
  const { data } = props;
  const locked = Boolean(root.persistLocked);
  const [confirmReset, setConfirmReset] = useState(false);
  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null);

  const isFbp = data.parts.chest?.state === 'cyborg';
  const maxSlots = data.maxLoadoutSlots ?? root.maxLoadoutSlots ?? null;
  const selectedAugments = data.selectedAugments ?? [];
  const augCost =
    data.augCost ??
    selectedAugments.reduce((sum, entry) => sum + entry.cost, 0);
  const loadoutCost = data.loadoutCost ?? Math.max(0, data.totalCost - augCost);
  const remainingPts =
    data.maxCost !== null ? data.maxCost - data.totalCost : null;
  const costFull = data.maxCost !== null && data.totalCost >= data.maxCost;
  const costOver = data.maxCost !== null && data.totalCost > data.maxCost;

  const regionCounts: Record<string, number> = {};
  for (const aug of selectedAugments) {
    if (aug.region) {
      regionCounts[aug.region] = (regionCounts[aug.region] || 0) + 1;
    }
  }

  const renderPartCell = (partKey: string, label: string) => {
    const info = data.parts[partKey];
    const mfr = info?.mfr;
    const isGroin = partKey === 'groin';
    const isHeadLocked = partKey === 'head' && !isFbp;
    const disabled = locked || isGroin || isHeadLocked;

    let titleText = mfr ? `${label}: ${mfr}` : label;
    if (isGroin) {
      titleText = 'Linked to Torso (full body prosthesis).';
    } else if (isHeadLocked) {
      titleText = 'Head prosthetics require a full body prosthesis (Torso).';
    }

    return (
      <button
        type="button"
        disabled={disabled}
        className={classes([
          'CsPartCell',
          stateClass(info?.state),
          isGroin && 'CsPartCell--static',
          isHeadLocked && 'CsPartCell--locked',
        ])}
        onClick={() => {
          if (disabled) return;
          setConfirmReset(false);
          act('open_picker', { key: 'cyber_part', extra: partKey });
        }}
        title={titleText}
      >
        <span className="CsPartCell__label">
          {isHeadLocked ? `🔒 ${label}` : label}
        </span>
        {mfr ? <span className="CsPartCell__mfr">{mfr}</span> : null}
      </button>
    );
  };

  const renderAugCell = (regionKey: string, label: string) => {
    const hasAug = Boolean(data.regionHas[regionKey]);
    const selected = data.selectedRegion === regionKey;
    const pairHovered = hoveredRegion === regionKey && !selected;
    const count = regionCounts[regionKey] || 0;
    return (
      <button
        type="button"
        className={classes([
          'CsAugCell',
          hasAug && 'CsAugCell--has',
          selected && 'CsAugCell--selected',
          pairHovered && 'CsAugCell--pairHover',
        ])}
        onMouseEnter={() => setHoveredRegion(regionKey)}
        onMouseLeave={() => setHoveredRegion(null)}
        onClick={() => act('aug_select_region', { region: regionKey })}
        title={
          ['ARM', 'HAND', 'LEG', 'FOOT'].includes(regionKey)
            ? `Shared region: ${REGION_LABELS[regionKey] || regionKey}`
            : REGION_LABELS[regionKey] || regionKey
        }
      >
        <span>{label}</span>
        {count > 0 && <span className="CsAugCell__badge">{count}</span>}
      </button>
    );
  };

  const augPct =
    data.maxCost && data.maxCost > 0
      ? Math.min(100, (augCost / data.maxCost) * 100)
      : 0;
  const loadoutPct =
    data.maxCost && data.maxCost > 0
      ? Math.min(100 - augPct, (loadoutCost / data.maxCost) * 100)
      : 0;

  return (
    <div>
      {locked && (
        <div className="CsNotice CsNotice--warn">
          Cybernetics are locked by a saved persistence snapshot. Disable
          persistence to reset.
        </div>
      )}

      <div className="CsCyberGrid">
        {/* Left: Equipped Prosthetics cards */}
        <div className="CsCard">
          <div className="CsCard__title">
            <span>Equipped Prosthetics</span>
            {data.cards.length > 0 && (
              <span className="CsMuted" style={{ textTransform: 'none', letterSpacing: 0 }}>
                {data.cards.length}
              </span>
            )}
          </div>
          {data.cards.length === 0 ? (
            <div className="CsMuted" style={{ fontStyle: 'italic' }}>
              No prosthetics selected. Click a body part to configure it.
            </div>
          ) : (
            data.cards.map((card) => {
              const nonZeroArmor = card.armor.filter((a) => a.value > 0);
              const zeroArmor = card.armor
                .filter((a) => a.value <= 0)
                .map((a) => a.label);
              const features = [
                Boolean(card.noEyes) && {
                  label: 'Eye sockets',
                  value: 'No',
                  cls: 'CsStat--bad',
                },
                Boolean(card.canEat) && {
                  label: 'Can eat',
                  value: 'Yes',
                  cls: 'CsStat--good',
                },
                Boolean(card.synthSkin) && {
                  label: 'Skin tone',
                  value: 'Matches',
                  cls: 'CsStat--good',
                },
                Boolean(card.hasScreen) && {
                  label: 'Display',
                  value: 'Screen',
                  cls: 'CsStat--info',
                },
                Boolean(card.feelsPain) && {
                  label: 'Feels pain',
                  value: 'Yes',
                  cls: 'CsStat--average',
                },
              ].filter(Boolean) as { label: string; value: string; cls: string }[];

              return (
                <div className="CsProsCard" key={card.company}>
                  <div className="CsProsCard__head">{card.company}</div>
                  <div className="CsMuted" style={{ marginBottom: '3px' }}>
                    {formatPartsList(card.parts)}
                  </div>
                  {card.desc ? (
                    <div
                      className="CsMuted"
                      style={{ fontStyle: 'italic', marginBottom: '4px' }}
                    >
                      {card.desc}
                    </div>
                  ) : null}

                  <div className="CsProsCard__section">Armor</div>
                  {nonZeroArmor.length > 0 ? (
                    <div className="CsProsArmorGrid">
                      {nonZeroArmor.map((a) => (
                        <div className="CsProsArmorGrid__item" key={a.label}>
                          <span className="CsMuted">{a.label}:</span>
                          <span className={armorValueClass(a.value)}>
                            {a.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="CsMuted" style={{ fontSize: '10.5px' }}>
                      No armor protection
                    </div>
                  )}
                  {nonZeroArmor.length > 0 && zeroArmor.length > 0 && (
                    <div className="CsProsCard__zeroNote">
                      None: {zeroArmor.join(', ')}
                    </div>
                  )}

                  <div className="CsProsCard__section">Properties</div>
                  <table className="CsProsStats">
                    <tbody>
                      <tr>
                        <td className="CsMuted">Speed:</td>
                        <td>
                          {card.speedMod === 0
                            ? 'Standard'
                            : `${card.speedMod > 0 ? '+' : ''}${card.speedMod}`}
                        </td>
                      </tr>
                      <tr>
                        <td className="CsMuted">Cooling:</td>
                        <td
                          className={
                            card.coolingTone === 'good'
                              ? 'CsStat--good'
                              : card.coolingTone === 'average'
                                ? 'CsStat--average'
                                : 'CsStat--bad'
                          }
                        >
                          {card.coolingText}
                        </td>
                      </tr>
                      <tr>
                        <td className="CsMuted">Electricity:</td>
                        <td
                          className={
                            card.siemens && card.siemens < 1
                              ? 'CsStat--good'
                              : card.siemens > 1
                                ? 'CsStat--bad'
                                : undefined
                          }
                        >
                          {card.siemens
                            ? `${card.siemens < 1 ? 'Resistant' : 'Vulnerable'} (${card.siemens}x)`
                            : 'Standard'}
                        </td>
                      </tr>
                      {card.durability !== 0 && (
                        <tr>
                          <td className="CsMuted">Durability:</td>
                          <td
                            className={
                              card.durability > 0
                                ? 'CsStat--good'
                                : 'CsStat--bad'
                            }
                          >
                            {card.durability > 0 ? '+' : ''}
                            {card.durability} HP
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>

                  {features.length > 0 && (
                    <>
                      <div className="CsProsCard__section">Features</div>
                      <table className="CsProsStats">
                        <tbody>
                          {features.map((f) => (
                            <tr key={f.label}>
                              <td className="CsMuted">{f.label}:</td>
                              <td className={f.cls}>{f.value}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Center: Body Parts & Internal Organs diagrams */}
        <div className="CsCard">
          <div className="CsCard__title">
            <span>Body Parts</span>
            <div className="CsRow" style={{ margin: 0, gap: '3px' }}>
              {confirmReset ? (
                <>
                  <CsButton
                    compact
                    variant="bad"
                    disabled={locked}
                    onClick={() => {
                      setConfirmReset(false);
                      act('aug_reset');
                    }}
                  >
                    Confirm
                  </CsButton>
                  <CsButton
                    compact
                    onClick={() => setConfirmReset(false)}
                  >
                    Cancel
                  </CsButton>
                </>
              ) : (
                <CsButton
                  compact
                  disabled={locked}
                  onClick={() => setConfirmReset(true)}
                  title="Reset all prosthetics and internal organs to normal."
                >
                  Reset
                </CsButton>
              )}
            </div>
          </div>

          <div className="CsBodyDiagram">
            <div />
            {renderPartCell('head', 'Head')}
            <div />
            {renderPartCell('l_arm', 'L Arm')}
            {renderPartCell('chest', 'Torso')}
            {renderPartCell('r_arm', 'R Arm')}
            {renderPartCell('l_hand', 'L Hand')}
            <div />
            {renderPartCell('r_hand', 'R Hand')}
            <div />
            {renderPartCell('groin', 'Groin')}
            <div />
            {renderPartCell('l_leg', 'L Leg')}
            <div />
            {renderPartCell('r_leg', 'R Leg')}
            {renderPartCell('l_foot', 'L Foot')}
            <div />
            {renderPartCell('r_foot', 'R Foot')}
          </div>

          <div className="CsProsCard__section" style={{ marginTop: '12px' }}>
            Internal Organs
          </div>
          <div className="CsBodyDiagram">
            {renderPartCell('heart', 'Heart')}
            {renderPartCell('eyes', 'Eyes')}
            {renderPartCell('lungs', 'Lungs')}
            {renderPartCell('liver', 'Liver')}
            {renderPartCell('kidneys', 'Kidneys')}
            {renderPartCell('stomach', 'Stomach')}
          </div>

          <div className="CsLegend">
            <span className="CsLegend__item">
              <span className="CsLegend__swatch CsLegend__swatch--normal" />
              Normal
            </span>
            <span className="CsLegend__item">
              <span className="CsLegend__swatch CsLegend__swatch--amputated" />
              Amputated
            </span>
            <span className="CsLegend__item">
              <span className="CsLegend__swatch CsLegend__swatch--cyborg" />
              Prosthesis
            </span>
            <span className="CsLegend__item">
              <span className="CsLegend__swatch CsLegend__swatch--assisted" />
              Assisted
            </span>
            <span className="CsLegend__item">
              <span className="CsLegend__swatch CsLegend__swatch--mechanical" />
              Synthetic
            </span>
          </div>
        </div>

        {/* Right: Gear Augments */}
        <div className="CsCard">
          <div className="CsCard__title">
            <span>Gear Augments</span>
            <div className="CsRow" style={{ margin: 0, gap: '4px' }}>
              <span
                className="CsMuted"
                style={{ textTransform: 'none', letterSpacing: 0 }}
              >
                Slot
              </span>
              <CsButton
                compact
                onClick={() => act('aug_slot_step', { delta: -1 })}
              >
                &lt;
              </CsButton>
              <strong style={{ color: '#dce6f2', letterSpacing: 0 }}>
                {maxSlots ? `${data.loadoutSlot}/${maxSlots}` : data.loadoutSlot}
              </strong>
              <CsButton
                compact
                onClick={() => act('aug_slot_step', { delta: 1 })}
              >
                &gt;
              </CsButton>
            </div>
          </div>

          {data.maxCost !== null && (
            <div className="CsBudgetWrap">
              <div className="CsBudgetMeta">
                <span>
                  <strong
                    className={
                      costOver
                        ? 'CsStat--bad'
                        : costFull
                          ? 'CsStat--average'
                          : 'CsStat--bright'
                    }
                  >
                    {data.totalCost} / {data.maxCost} pts
                  </strong>
                  {remainingPts !== null && (
                    <span className="CsMuted" style={{ marginLeft: '6px' }}>
                      ({remainingPts >= 0 ? `${remainingPts} left` : `${-remainingPts} over`})
                    </span>
                  )}
                </span>
                <span className="CsBudgetLegend">
                  <span className="CsLegend__item">
                    <span className="CsLegend__swatch CsLegend__swatch--aug" />
                    Augments: {augCost}
                  </span>
                  <span className="CsLegend__item">
                    <span className="CsLegend__swatch CsLegend__swatch--loadout" />
                    Loadout: {loadoutCost}
                  </span>
                </span>
              </div>
              <div className="CsBudgetBar">
                {augPct > 0 && (
                  <div
                    className="CsBudgetBar__seg CsBudgetBar__seg--aug"
                    style={{ width: `${augPct}%` }}
                  />
                )}
                {loadoutPct > 0 && (
                  <div
                    className="CsBudgetBar__seg CsBudgetBar__seg--loadout"
                    style={{ width: `${loadoutPct}%` }}
                  />
                )}
              </div>
            </div>
          )}

          <div className="CsAugDiagramWrap">
            <div className="CsBodyDiagram">
              <div />
              {renderAugCell('HEAD', 'Head')}
              <div />
              {renderAugCell('ARM', 'L Arm')}
              {renderAugCell('TORSO', 'Torso')}
              {renderAugCell('ARM', 'R Arm')}
              {renderAugCell('HAND', 'L Hand')}
              <div />
              {renderAugCell('HAND', 'R Hand')}
              <div />
              {renderAugCell('GROIN', 'Groin')}
              <div />
              {renderAugCell('LEG', 'L Leg')}
              <div />
              {renderAugCell('LEG', 'R Leg')}
              {renderAugCell('FOOT', 'L Foot')}
              <div />
              {renderAugCell('FOOT', 'R Foot')}
            </div>
            <div className="CsMuted" style={{ fontSize: '10.5px' }}>
              {data.selectedRegion
                ? 'Left/right pairs share the same augment slot pool.'
                : 'Select a body region to browse available augments.'}
            </div>
          </div>

          {data.selectedRegion && (
            <div className="CsAugListCard">
              <div className="CsCard__title">
                <span>
                  {REGION_LABELS[data.selectedRegion] || data.selectedRegion}{' '}
                  Augments
                </span>
                <CsButton
                  compact
                  onClick={() =>
                    act('aug_select_region', { region: data.selectedRegion })
                  }
                >
                  Close
                </CsButton>
              </div>
              {data.regionAugments.length === 0 ? (
                <div className="CsMuted">None available.</div>
              ) : (
                data.regionAugments.map((aug) => {
                  const cannotAfford =
                    !aug.ticked &&
                    remainingPts !== null &&
                    aug.cost > remainingPts;
                  return (
                    <div className="CsAugRow" key={aug.name}>
                      <div className="CsAugRow__main">
                        <CsButton
                          compact
                          disabled={locked}
                          variant={aug.ticked ? 'bad' : 'good'}
                          onClick={() =>
                            act('aug_toggle', { name: aug.name })
                          }
                          title={
                            aug.ticked ? 'Remove augment' : 'Add augment'
                          }
                        >
                          {aug.ticked ? '×' : '+'}
                        </CsButton>
                        <strong
                          className={classes([
                            'CsAugRow__name',
                            aug.ticked
                              ? 'CsStat--good'
                              : aug.jobOk
                                ? 'CsStat--bright'
                                : 'CsStat--bad',
                          ])}
                        >
                          {aug.name}
                        </strong>
                        <span
                          className={classes([
                            'CsAugRow__price',
                            cannotAfford && 'CsStat--bad',
                          ])}
                          title={
                            cannotAfford
                              ? `Needs ${aug.cost} pts (${remainingPts} left)`
                              : undefined
                          }
                        >
                          {aug.cost} pt{aug.cost === 1 ? '' : 's'}
                        </span>
                      </div>
                      {aug.jobChecks.length > 0 && (
                        <div className="CsAugRow__sub">
                          {aug.jobChecks.map((jc, i) => (
                            <span key={jc.title}>
                              {i > 0 ? ', ' : ''}
                              <span
                                className={
                                  jc.ok === null
                                    ? 'CsMuted'
                                    : jc.ok
                                      ? 'CsStat--good'
                                      : 'CsStat--bad'
                                }
                              >
                                {jc.title}
                              </span>
                            </span>
                          ))}
                        </div>
                      )}
                      {aug.desc ? (
                        <div className="CsAugRow__sub CsMuted">{aug.desc}</div>
                      ) : null}
                      {Boolean(aug.ticked && aug.tweaks.length > 0) && (
                        <div className="CsAugRow__tweaks">
                          {aug.tweaks.map((tw) => (
                            <TweakInlineButton
                              key={tw.key}
                              tweak={tw}
                              disabled={locked}
                              onApply={() =>
                                act('aug_tweak', {
                                  name: aug.name,
                                  tweak: tw.ref,
                                })
                              }
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Compact summary of selected augments in current slot */}
          <div className="CsAugSummary">
            <div className="CsProsCard__section">Selected in slot</div>
            {selectedAugments.length === 0 ? (
              <div className="CsMuted" style={{ fontSize: '10.5px' }}>
                No augments selected in slot {data.loadoutSlot}.
                {loadoutCost > 0
                  ? ` ${loadoutCost} pt${loadoutCost === 1 ? '' : 's'} used in Loadout tab.`
                  : ''}
              </div>
            ) : (
              <div className="CsAugSummary__list">
                {selectedAugments.map((aug) => (
                  <div className="CsAugSummary__row" key={aug.name}>
                    <button
                      type="button"
                      className="CsAugSummary__link"
                      onClick={() => {
                        if (aug.region) {
                          act('aug_select_region', { region: aug.region });
                        }
                      }}
                      title={
                        aug.region
                          ? `Show ${REGION_LABELS[aug.region] || aug.region} augments`
                          : undefined
                      }
                    >
                      <span>{aug.name}</span>
                      {aug.region && (
                        <span className="CsMuted">
                          {' '}
                          ({REGION_LABELS[aug.region] || aug.region})
                        </span>
                      )}
                    </button>
                    <span className="CsAugRow__price">
                      {aug.cost} pt{aug.cost === 1 ? '' : 's'}
                    </span>
                    <CsButton
                      compact
                      variant="bad"
                      disabled={locked}
                      onClick={() => act('aug_toggle', { name: aug.name })}
                      title="Remove augment"
                    >
                      ×
                    </CsButton>
                  </div>
                ))}
                {loadoutCost > 0 && (
                  <div
                    className="CsMuted"
                    style={{ fontSize: '10.5px', marginTop: '3px' }}
                  >
                    + {loadoutCost} pt{loadoutCost === 1 ? '' : 's'} used in
                    Loadout tab
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
