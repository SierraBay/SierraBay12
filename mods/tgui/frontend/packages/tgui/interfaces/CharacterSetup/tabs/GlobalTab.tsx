import { useState } from 'react';
import { Input } from 'tgui-core/components';

import { useBackend } from '../../../backend';
import { CsButton, CsColorSwatch } from '../components/Common';
import type { CharacterSetupData, GlobalData } from '../types';

type GlobalSubTab =
  | 'ui_display'
  | 'audio_alerts'
  | 'chat_ghost'
  | 'gameplay_other'
  | 'staff'
  | 'prefixes'
  | 'pai'
  | 'ooc';

export const GlobalTab = (props: { data: GlobalData }) => {
  const { act } = useBackend<CharacterSetupData>();
  const { data } = props;
  const [subTab, setSubTab] = useState<GlobalSubTab>('ui_display');
  const [search, setSearch] = useState('');

  const hasStaff = data.preferences.some((p) => p.category === 'staff');
  const query = search.trim().toLowerCase();

  const subTabs: { id: GlobalSubTab; label: string }[] = [
    { id: 'ui_display', label: 'UI & Display' },
    { id: 'audio_alerts', label: 'Audio & Alerts' },
    { id: 'chat_ghost', label: 'Chat & Ghost' },
    { id: 'gameplay_other', label: 'Gameplay' },
    ...(hasStaff ? [{ id: 'staff' as const, label: 'Staff' }] : []),
    { id: 'prefixes', label: 'Prefixes' },
    { id: 'pai', label: 'pAI' },
    { id: 'ooc', label: 'OOC / Ignored' },
  ];

  const filteredPrefs = query
    ? data.preferences.filter(
        (p) =>
          p.desc.toLowerCase().includes(query) ||
          p.key.toLowerCase().includes(query),
      )
    : data.preferences.filter((p) => p.category === subTab);

  const renderPrefTable = (prefs: typeof data.preferences) => {
    if (!prefs.length) {
      return (
        <div className="CsMuted" style={{ padding: '8px 0' }}>
          No matching preferences.
        </div>
      );
    }
    return (
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <tbody>
          {prefs.map((pref) => (
            <tr
              key={pref.key}
              style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
            >
              <td style={{ padding: '4px 10px 4px 0', width: '48%' }}>
                {pref.desc}
              </td>
              <td style={{ padding: '4px 0' }}>
                <div className="CsRow" style={{ margin: 0, gap: '3px' }}>
                  {pref.options.map((opt) => (
                    <CsButton
                      key={opt}
                      compact
                      variant={pref.value === opt ? 'active' : 'default'}
                      onClick={() =>
                        act('set_pref', { key: pref.key, value: opt })
                      }
                    >
                      {opt}
                    </CsButton>
                  ))}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  };

  return (
    <div>
      {/* Sub-navigation + search bar */}
      <div
        className="CsCard"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '6px',
          marginBottom: '10px',
          padding: '6px 8px',
        }}
      >
        <div className="CsRow" style={{ margin: 0, gap: '3px' }}>
          {subTabs.map((tab) => (
            <CsButton
              key={tab.id}
              compact
              variant={!query && subTab === tab.id ? 'active' : 'default'}
              onClick={() => {
                setSearch('');
                setSubTab(tab.id);
              }}
            >
              {tab.label}
            </CsButton>
          ))}
        </div>
        <div className="CsRow" style={{ margin: 0 }}>
          <Input
            width="210px"
            placeholder="Search all preferences..."
            value={search}
            onInput={(_, value) => setSearch(value)}
          />
          {query ? (
            <CsButton compact onClick={() => setSearch('')}>
              Clear
            </CsButton>
          ) : null}
        </div>
      </div>

      {/* Live cross-category search view */}
      {query ? (
        <div className="CsCard">
          <div className="CsCard__title">
            <span>Search Results</span>
            <span className="CsMuted">{filteredPrefs.length}</span>
          </div>
          {renderPrefTable(filteredPrefs)}
        </div>
      ) : subTab === 'ui_display' ? (
        <div className="CsTwoCol">
          <div className="CsCard">
            <div className="CsCard__title">
              <span>UI Settings</span>
            </div>
            <div className="CsRow">
              <span className="CsLabel">UI Style:</span>
              <CsButton compact onClick={() => act('set_ui_style')}>
                {data.ui.style}
              </CsButton>
            </div>
            <div className="CsMuted" style={{ marginTop: '4px' }}>
              Custom UI (recommended for White UI):
            </div>
            <div className="CsRow">
              <span className="CsLabel">- Color:</span>
              <CsButton compact onClick={() => act('set_ui_color')}>
                {data.ui.color}
              </CsButton>
              <CsColorSwatch
                color={data.ui.color}
                onClick={() => act('set_ui_color')}
              />
              <CsButton
                compact
                onClick={() => act('reset_ui_setting', { key: 'ui' })}
              >
                reset
              </CsButton>
            </div>
            <div className="CsRow">
              <span className="CsLabel">- Alpha (50-255):</span>
              <CsButton compact onClick={() => act('set_ui_alpha')}>
                {data.ui.alpha}
              </CsButton>
              <CsButton
                compact
                onClick={() => act('reset_ui_setting', { key: 'alpha' })}
              >
                reset
              </CsButton>
            </div>
            <div className="CsRow">
              <span className="CsLabel">Tooltip Style:</span>
              <CsButton compact onClick={() => act('set_tooltip_style')}>
                {data.ui.tooltipStyle}
              </CsButton>
            </div>
            <div className="CsRow">
              <span className="CsLabel">Maptext Font:</span>
              <CsButton compact onClick={() => act('set_maptext_font')}>
                {data.ui.maptextFont || 'Default'}
              </CsButton>
            </div>

            <div className="CsHeading" style={{ marginTop: '10px' }}>
              Atom Hover Outlines
            </div>
            <div className="CsRow">
              <span className="CsLabel">- Enabled:</span>
              <CsButton
                compact
                variant={data.ui.outlinesEnabled ? 'active' : 'default'}
                onClick={() => act('toggle_outlines')}
              >
                {data.ui.outlinesEnabled ? 'Yes' : 'No'}
              </CsButton>
            </div>
            <div className="CsRow">
              <span className="CsLabel">- Reachable:</span>
              <CsColorSwatch
                color={data.ui.outlineReachable}
                onClick={() => act('set_outline_reachable')}
              />
              <span className="CsMuted">{data.ui.outlineReachable}</span>
            </div>
            <div className="CsRow">
              <span className="CsLabel">- Unreachable:</span>
              <CsColorSwatch
                color={data.ui.outlineUnreachable}
                onClick={() => act('set_outline_unreachable')}
              />
              <span className="CsMuted">{data.ui.outlineUnreachable}</span>
            </div>
            <div className="CsRow">
              <span className="CsLabel">- Alpha:</span>
              <CsButton compact onClick={() => act('set_outline_alpha')}>
                {data.ui.outlineAlpha}
              </CsButton>
            </div>

            {Boolean(data.ui.canSelectOocColor) && (
              <div className="CsRow" style={{ marginTop: '8px' }}>
                <span className="CsLabel">OOC Color:</span>
                <CsButton compact onClick={() => act('set_ooc_color')}>
                  {data.ui.oocIsDefault ? 'Using Default' : data.ui.oocColor}
                </CsButton>
                {!data.ui.oocIsDefault && (
                  <>
                    <CsColorSwatch
                      color={data.ui.oocColor}
                      onClick={() => act('set_ooc_color')}
                    />
                    <CsButton
                      compact
                      onClick={() => act('reset_ui_setting', { key: 'ooc' })}
                    >
                      reset
                    </CsButton>
                  </>
                )}
              </div>
            )}

            <div className="CsRow" style={{ marginTop: '8px' }}>
              <span className="CsLabel">Client FPS:</span>
              <CsButton compact onClick={() => act('set_fps')}>
                {data.ui.clientFps}
              </CsButton>
            </div>
            <div className="CsRow">
              <span className="CsLabel">UI Scale:</span>
              <CsButton compact onClick={() => act('set_ui_scale')}>
                {data.ui.uiScale}%
              </CsButton>
            </div>
            <div className="CsRow">
              <span className="CsLabel">Window Size:</span>
              <CsButton compact onClick={() => act('set_window_size')}>
                {data.ui.windowSize}%
              </CsButton>
            </div>
          </div>

          <div className="CsCard">
            <div className="CsCard__title">
              <span>Display Preferences</span>
            </div>
            {renderPrefTable(filteredPrefs)}
          </div>
        </div>
      ) : subTab === 'prefixes' ? (
        <div className="CsCard">
          <div className="CsCard__title">
            <span>Prefix Keys</span>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <tbody>
              {data.prefixes.map((pfx) => (
                <tr
                  key={pfx.name}
                  style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
                >
                  <td style={{ padding: '4px 8px 4px 0' }}>{pfx.name}</td>
                  <td
                    style={{
                      padding: '4px 8px',
                      fontFamily: 'Consolas, monospace',
                      color: '#e2edf8',
                    }}
                  >
                    {pfx.key}
                  </td>
                  <td style={{ padding: '4px 4px', width: '140px' }}>
                    <div className="CsRow" style={{ margin: 0 }}>
                      <CsButton
                        compact
                        disabled={Boolean(pfx.locked)}
                        onClick={() => act('set_prefix', { name: pfx.name })}
                      >
                        Change
                      </CsButton>
                      <CsButton
                        compact
                        disabled={Boolean(pfx.locked || pfx.isDefault)}
                        onClick={() => act('reset_prefix', { name: pfx.name })}
                      >
                        Reset
                      </CsButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : subTab === 'pai' && data.pai ? (
        <div className="CsCard">
          <div className="CsCard__title">
            <span>pAI Configuration</span>
          </div>
          <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
            <div style={{ flex: '1 1 auto' }}>
              <div className="CsRow">
                <span className="CsLabel">Name:</span>
                <CsButton
                  compact
                  onClick={() => act('set_pai', { field: 'name' })}
                >
                  {data.pai.name || 'None Set'}
                </CsButton>
              </div>
              <div className="CsRow">
                <span className="CsLabel">Description:</span>
                <CsButton
                  compact
                  onClick={() => act('set_pai', { field: 'description' })}
                >
                  {data.pai.description
                    ? `${data.pai.description.slice(0, 40)}${data.pai.description.length > 40 ? '...' : ''}`
                    : 'None Set'}
                </CsButton>
              </div>
              <div className="CsRow">
                <span className="CsLabel">Role:</span>
                <CsButton
                  compact
                  onClick={() => act('set_pai', { field: 'role' })}
                >
                  {data.pai.role || 'None Set'}
                </CsButton>
              </div>
              <div className="CsRow">
                <span className="CsLabel">OOC Comments:</span>
                <CsButton
                  compact
                  onClick={() => act('set_pai', { field: 'comments' })}
                >
                  {data.pai.comments
                    ? `${data.pai.comments.slice(0, 40)}${data.pai.comments.length > 40 ? '...' : ''}`
                    : 'None Set'}
                </CsButton>
              </div>
              <div className="CsRow">
                <span className="CsLabel">Chassis:</span>
                <CsButton
                  compact
                  onClick={() => act('set_pai', { field: 'chassis' })}
                >
                  {data.pai.chassis}
                </CsButton>
              </div>
              <div className="CsRow">
                <span className="CsLabel">Say Verb:</span>
                <CsButton
                  compact
                  onClick={() => act('set_pai', { field: 'sayVerb' })}
                >
                  {data.pai.sayVerb}
                </CsButton>
              </div>
            </div>
            <div className="CsCard" style={{ textAlign: 'center', width: '190px' }}>
              {data.pai.preview ? (
                <img
                  src={`data:image/png;base64,${data.pai.preview}`}
                  alt="pAI preview"
                  style={{ imageRendering: 'pixelated', marginBottom: '6px' }}
                />
              ) : null}
              <div>
                <CsButton
                  compact
                  onClick={() => act('set_pai', { field: 'cyclebg' })}
                >
                  Cycle Background
                </CsButton>
              </div>
            </div>
          </div>
        </div>
      ) : subTab === 'ooc' ? (
        <div className="CsCard">
          <div className="CsCard__title">
            <span>OOC - Ignored Players</span>
            <CsButton compact onClick={() => act('ignore_player')}>
              Ignore Player
            </CsButton>
          </div>
          {data.ignoredPlayers.length === 0 ? (
            <div className="CsMuted">No players ignored.</div>
          ) : (
            data.ignoredPlayers.map((ckey) => (
              <div className="CsRow" key={ckey}>
                <span>{ckey}</span>
                <CsButton
                  compact
                  onClick={() => act('unignore_player', { ckey })}
                >
                  Unignore
                </CsButton>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="CsCard">
          <div className="CsCard__title">
            <span>{subTabs.find((t) => t.id === subTab)?.label}</span>
          </div>
          {renderPrefTable(filteredPrefs)}
        </div>
      )}
    </div>
  );
};
