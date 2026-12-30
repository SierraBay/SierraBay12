import { useState } from 'react';
import { Input } from 'tgui-core/components';

import { useBackend } from '../../../backend';
import { CsButton, TweakInlineButton } from '../components/Common';
import type {
  CharacterSetupData,
  LoadoutData,
  LoadoutRestriction,
} from '../types';

const renderRestrictions = (label: string, items: LoadoutRestriction[]) => {
  if (!items.length) return null;
  return (
    <div style={{ marginTop: '5px', fontSize: '11px' }}>
      <strong>{label}:</strong>{' '}
      <span style={{ fontStyle: 'italic' }}>
        {items.map((item, i) => (
          <span key={item.name}>
            {i > 0 ? ', ' : ''}
            <span style={{ color: item.ok ? '#55cc55' : '#808080' }}>
              {item.name}
            </span>
          </span>
        ))}
      </span>
    </div>
  );
};

export const LoadoutTab = (props: { data: LoadoutData }) => {
  const { act, data: root } = useBackend<CharacterSetupData>();
  const { data } = props;
  const [search, setSearch] = useState('');
  const hasDon = Boolean(root.hasDonLoadout);

  const query = search.trim().toLowerCase();
  const visibleGears = data.gears
    .filter((g) => !query || g.name.toLowerCase().includes(query))
    .slice()
    .sort((a, b) => {
      const aRank =
        a.donationTier && a.canEquip ? 0 : a.donationTier ? 1 : 2;
      const bRank =
        b.donationTier && b.canEquip ? 0 : b.donationTier ? 1 : 2;
      if (aRank !== bRank) return aRank - bRank;
      return a.name.localeCompare(b.name);
    });

  const costColor =
    data.maxCost !== null && data.totalCost >= data.maxCost
      ? '#4d88ff'
      : '#e69030';
  const sel = data.selectedGear;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        flex: '1 1 auto',
        minHeight: 0,
        gap: '8px',
      }}
    >
      {/* Onyx-style top control bar without duplicate thumbnail */}
      <div
        className="CsCard"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '8px',
          padding: '6px 10px',
        }}
      >
        <div className="CsRow" style={{ margin: 0, gap: '6px' }}>
          <strong>Loadout Set:</strong>
          <CsButton
            compact
            onClick={() => act('loadout_slot_step', { delta: -1 })}
          >
            &lt;&lt;
          </CsButton>
          <strong style={{ color: costColor }}>[{data.slot}]</strong>
          <CsButton
            compact
            onClick={() => act('loadout_slot_step', { delta: 1 })}
          >
            &gt;&gt;
          </CsButton>
          {data.maxCost !== null && (
            <span style={{ marginLeft: '6px', color: costColor }}>
              {data.totalCost}/{data.maxCost} pts
            </span>
          )}
        </div>

        <div className="CsRow" style={{ margin: 0, gap: '4px' }}>
          <CsButton compact onClick={() => act('loadout_clear')}>
            Clear Loadout
          </CsButton>
          <CsButton compact onClick={() => act('loadout_random')}>
            Random Loadout
          </CsButton>
          <CsButton
            compact
            variant={data.hideUnavailable ? 'active' : 'default'}
            onClick={() => act('loadout_toggle_unavailable')}
          >
            {data.hideUnavailable ? 'Show Unavailable' : 'Hide Unavailable'}
          </CsButton>
          {hasDon && (
            <>
              <CsButton
                compact
                variant={data.hideDonate ? 'active' : 'default'}
                onClick={() => act('loadout_toggle_donate')}
              >
                {data.hideDonate ? 'Show Donate Gear' : 'Hide Donate Gear'}
              </CsButton>
              <span className="CsMuted" style={{ marginLeft: '4px' }}>
                Tier: {data.donationTier}
              </span>
              <CsButton
                compact
                variant="gold"
                onClick={() => act('loadout_donate')}
              >
                Support us!
              </CsButton>
            </>
          )}
        </div>
      </div>

      {/* 3-column Onyx layout: Categories | Gears | Selected Item */}
      <div className="CsLoadoutColumns">
        {/* Column 1: Categories */}
        <div className="CsLoadoutCol">
          <div
            className="CsCard__title"
            style={{ padding: '6px 8px 4px', margin: 0 }}
          >
            <span>Categories</span>
          </div>
          <div className="CsLoadoutCol__scroll">
            {data.categories.map((cat) => {
              const selected = cat.name === data.selectedCategory;
              return (
                <div key={cat.name} style={{ marginBottom: '2px' }}>
                  <CsButton
                    fluid
                    compact
                    variant={
                      selected
                        ? 'active'
                        : cat.cost > 0
                          ? 'good'
                          : 'default'
                    }
                    onClick={() =>
                      act('loadout_select_category', { category: cat.name })
                    }
                  >
                    <span
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        width: '100%',
                        gap: '6px',
                      }}
                    >
                      <span>{cat.name}</span>
                      <span className="CsMuted">{cat.cost || 0}</span>
                    </span>
                  </CsButton>
                </div>
              );
            })}
          </div>
        </div>

        {/* Column 2: Gears with search */}
        <div className="CsLoadoutCol">
          <div
            className="CsCard__title"
            style={{ padding: '6px 8px 4px', margin: 0 }}
          >
            <span>Gears</span>
            <span className="CsMuted">{visibleGears.length}</span>
          </div>
          <div style={{ padding: '4px 4px 2px' }}>
            <Input
              fluid
              value={search}
              placeholder="Search items..."
              onInput={(_, value) => setSearch(value)}
            />
          </div>
          <div className="CsLoadoutCol__scroll">
            {visibleGears.length === 0 ? (
              <div className="CsMuted" style={{ padding: '6px' }}>
                {query
                  ? 'No matching items in this category.'
                  : 'No items in this category.'}
                {query ? (
                  <div style={{ marginTop: '6px' }}>
                    <CsButton compact onClick={() => setSearch('')}>
                      Clear search
                    </CsButton>
                  </div>
                ) : null}
              </div>
            ) : (
              visibleGears.map((gear) => {
                const isSelected = sel?.name === gear.name;
                const variant = gear.ticked
                  ? gear.donationTier
                    ? 'gold'
                    : 'good'
                  : gear.donationTier && !gear.canEquip
                    ? 'gold'
                    : isSelected
                      ? 'active'
                      : 'default';
                return (
                  <div key={gear.name} style={{ marginBottom: '2px' }}>
                    <CsButton
                      fluid
                      compact
                      variant={variant}
                      className={
                        !gear.allowed && !gear.ticked ? 'CsMuted' : undefined
                      }
                      onClick={() =>
                        act('loadout_select_gear', { name: gear.name })
                      }
                    >
                      <span
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          width: '100%',
                          gap: '6px',
                          opacity: !gear.allowed && !gear.ticked ? 0.6 : 1,
                        }}
                      >
                        <span
                          style={{
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {gear.name}
                        </span>
                        <span className="CsMuted">{gear.cost}</span>
                      </span>
                    </CsButton>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Column 3: Selected Item Details */}
        <div className="CsLoadoutCol">
          <div
            className="CsCard__title"
            style={{ padding: '6px 8px 4px', margin: 0 }}
          >
            <span>Selected Item</span>
          </div>
          <div className="CsLoadoutCol__scroll" style={{ padding: '8px 10px' }}>
            {!sel ? (
              <div className="CsMuted" style={{ fontStyle: 'italic' }}>
                Select an item from the list to inspect its details,
                restrictions, and customization options.
              </div>
            ) : (
              <div>
                <div
                  style={{
                    display: 'flex',
                    gap: '10px',
                    alignItems: 'flex-start',
                    marginBottom: '8px',
                  }}
                >
                  {sel.icon ? (
                    <img
                      src={`data:image/png;base64,${sel.icon}`}
                      alt={sel.name}
                      style={{
                        width: '64px',
                        height: '64px',
                        imageRendering: 'pixelated',
                        background: '#0a0d14',
                        border: '1px solid #1e2838',
                        borderRadius: '2px',
                        flexShrink: 0,
                      }}
                    />
                  ) : null}
                  <div>
                    <div
                      style={{
                        fontWeight: 'bold',
                        fontSize: '13px',
                        color: '#e6effa',
                      }}
                    >
                      {sel.name}
                    </div>
                    {sel.desc ? (
                      <div
                        className="CsLabel"
                        style={{ marginTop: '3px', whiteSpace: 'pre-wrap' }}
                      >
                        {sel.desc}
                      </div>
                    ) : null}
                  </div>
                </div>

                {sel.slot ? (
                  <div>
                    <strong>Slot:</strong> {sel.slot}
                  </div>
                ) : null}
                <div>
                  <strong>Loadout Points:</strong> {sel.cost}
                </div>

                {renderRestrictions('Job Restrictions', sel.roleRestrictions)}
                {renderRestrictions(
                  'Branch Restrictions',
                  sel.branchRestrictions,
                )}
                {renderRestrictions(
                  'Skill Restrictions',
                  sel.skillRestrictions,
                )}
                {renderRestrictions(
                  'Faction Restrictions',
                  sel.factionRestrictions,
                )}
                {renderRestrictions(
                  'Species Restrictions',
                  sel.speciesRestrictions,
                )}

                {Boolean(sel.donationTier) && (
                  <div style={{ marginTop: '6px', color: '#ffd966' }}>
                    <strong>
                      Donation tier required: Tier {sel.donationTier}
                    </strong>
                  </div>
                )}

                {sel.tweaks.length > 0 && (
                  <div style={{ marginTop: '10px' }}>
                    <div className="CsHeading">Options:</div>
                    <div className="CsRow">
                      {sel.tweaks.map((tw) => (
                        <TweakInlineButton
                          key={tw.key}
                          tweak={tw}
                          onApply={() => act('loadout_tweak', { tweak: tw.ref })}
                        />
                      ))}
                    </div>
                  </div>
                )}

                <div style={{ marginTop: '12px' }}>
                  <div className="CsHeading">Actions:</div>
                  <div className="CsRow">
                    {sel.canEquip ? (
                      <CsButton
                        variant={sel.ticked ? 'bad' : 'good'}
                        onClick={() =>
                          act('loadout_toggle_gear', { name: sel.name })
                        }
                      >
                        {sel.ticked ? 'Drop' : 'Take'}
                      </CsButton>
                    ) : hasDon && sel.donationTier ? (
                      <CsButton
                        variant={sel.tryingOn ? 'active' : 'gold'}
                        onClick={() => act('loadout_try_on')}
                      >
                        {sel.tryingOn ? 'Stop Trying On' : 'Try On'}
                      </CsButton>
                    ) : null}
                  </div>
                  {!sel.canSee && (
                    <div
                      className="CsNotice CsNotice--warn"
                      style={{ marginTop: '8px' }}
                    >
                      This item will not spawn with your current character
                      preferences.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
