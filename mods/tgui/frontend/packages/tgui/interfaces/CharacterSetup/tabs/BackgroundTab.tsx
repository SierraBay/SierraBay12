import { useState } from 'react';

import { useBackend } from '../../../backend';
import { CsButton } from '../components/Common';
import type { BackgroundData, CharacterSetupData, LocalModal } from '../types';

const RECORD_FIELDS: {
  key: 'public' | 'medical' | 'employment' | 'security' | 'memory';
  label: string;
}[] = [
  { key: 'public', label: 'Public Records' },
  { key: 'medical', label: 'Medical Records' },
  { key: 'employment', label: 'Employment Records' },
  { key: 'security', label: 'Security Records' },
  { key: 'memory', label: 'Memories' },
];

const previewText = (text: string, limit = 48) => {
  if (!text) return '[...]';
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length > limit ? `${flat.slice(0, limit)}...` : flat;
};

export const BackgroundTab = (props: {
  data: BackgroundData;
  onOpenModal: (modal: LocalModal) => void;
}) => {
  const { act, data: root } = useBackend<CharacterSetupData>();
  const { data, onOpenModal } = props;
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const tokenByTag = (tag: string) =>
    data.tokens.find((t) => t.tag === tag)?.value || 'Unset';

  return (
    <div>
      <div className="CsStarMapStrip">
        <div className="CsCard__title">
          <span>Star Map</span>
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: '8px',
            marginBottom: '8px',
          }}
        >
          <div>
            <div className="CsMuted" style={{ textTransform: 'uppercase' }}>
              Homeworld
            </div>
            <strong>{tokenByTag('home_system')}</strong>
          </div>
          <div>
            <div className="CsMuted" style={{ textTransform: 'uppercase' }}>
              Faction
            </div>
            <strong>{tokenByTag('faction')}</strong>
          </div>
          <div>
            <div className="CsMuted" style={{ textTransform: 'uppercase' }}>
              Culture
            </div>
            <strong>{tokenByTag('culture')}</strong>
          </div>
        </div>
        <CsButton
          variant="blue"
          onClick={() => onOpenModal({ kind: 'starmap' })}
        >
          Open Star Map
        </CsButton>
      </div>

      {data.tokens.map((tok) => {
        const isOpen = Boolean(expanded[tok.tag]);
        return (
          <div className="CsCultureRow" key={tok.tag}>
            <div className="CsCultureRow__top">
              <div>
                <span
                  className="CsMuted"
                  style={{
                    textTransform: 'uppercase',
                    marginRight: '8px',
                    letterSpacing: '0.5px',
                  }}
                >
                  {tok.label}
                </span>
                <strong style={{ color: '#e2ebf6' }}>{tok.value}</strong>
              </div>
              <div className="CsRow" style={{ margin: 0 }}>
                <CsButton
                  compact
                  variant="blue"
                  onClick={() =>
                    setExpanded((prev) => ({ ...prev, [tok.tag]: !isOpen }))
                  }
                >
                  {isOpen ? '▲ Description' : '▼ Description'}
                </CsButton>
                <CsButton
                  compact
                  variant="amber"
                  onClick={() =>
                    act('open_picker', { key: 'culture', extra: tok.tag })
                  }
                >
                  Edit
                </CsButton>
              </div>
            </div>
            {isOpen && (
              <div className="CsCultureRow__desc">
                {tok.description || 'No description available.'}
              </div>
            )}
          </div>
        );
      })}

      <div style={{ marginTop: '12px' }}>
        <div className="CsHeading">Languages</div>
        {data.languages.length === 0 ? (
          <div className="CsMuted">
            Your current species, faction, or home system does not allow
            additional languages.
          </div>
        ) : (
          <div>
            {data.languages.map((lang) => (
              <div className="CsRow" key={`${lang.index}-${lang.name}`}>
                <span>- {lang.name}</span>
                {lang.required ? (
                  <span className="CsMuted">(required)</span>
                ) : (
                  <CsButton
                    compact
                    onClick={() =>
                      act('remove_language', { index: lang.index })
                    }
                  >
                    Remove
                  </CsButton>
                )}
                {lang.warning ? (
                  <span
                    style={{
                      color: '#e06666',
                      fontStyle: 'italic',
                      fontSize: '11px',
                    }}
                  >
                    {lang.warning}
                  </span>
                ) : null}
              </div>
            ))}
          </div>
        )}
        {data.remainingLanguages > 0 && (
          <div className="CsRow" style={{ marginTop: '4px' }}>
            <CsButton compact onClick={() => act('add_language')}>
              Add
            </CsButton>
            <span className="CsMuted">
              ({data.remainingLanguages} remaining)
            </span>
          </div>
        )}
      </div>

      <div style={{ marginTop: '12px' }}>
        <div className="CsHeading">Records:</div>
        {data.recordsBanned ? (
          <div className="CsNotice CsNotice--warn">
            You are banned from using character records.
          </div>
        ) : (
          RECORD_FIELDS.map((field) => {
            const isMedLocked =
              field.key === 'medical' && Boolean(root.persistMedLocked);
            return (
              <div key={field.key}>
                <div className="CsRow">
                  <span className="CsLabel">{field.label}:</span>
                  <CsButton
                    compact
                    disabled={isMedLocked}
                    onClick={() => act('set_record', { key: field.key })}
                  >
                    {previewText(data.records[field.key] || '')}
                  </CsButton>
                  {field.key === 'medical' && Boolean(data.persistMedSnapshot) && (
                    <CsButton
                      compact
                      onClick={() => act('toggle_persist_med_record')}
                    >
                      {data.showPersistMed
                        ? 'Hide Snapshot'
                        : 'View Snapshot'}
                    </CsButton>
                  )}
                </div>
                {field.key === 'medical' &&
                  Boolean(data.showPersistMed && data.persistMedSnapshot) && (
                    <div
                      className="CsNotice"
                      style={{ marginLeft: '14px', whiteSpace: 'pre-wrap' }}
                    >
                      <strong>Saved Medical Record Snapshot:</strong>
                      <div>{data.persistMedSnapshot}</div>
                    </div>
                  )}
              </div>
            );
          })
        )}
      </div>

      <div style={{ marginTop: '12px' }}>
        <div className="CsHeading">Other:</div>
        <div className="CsRow">
          <span className="CsLabel">Email address:</span>
          <CsButton compact onClick={() => act('set_email_addr')}>
            {data.emailAddr || '(default)'}
          </CsButton>
          {data.emailBranches.map((br) => (
            <span
              key={br.name}
              style={{
                fontSize: '11px',
                color: br.allowed ? '#50c878' : '#d05555',
              }}
            >
              {br.name}
            </span>
          ))}
        </div>
        <div className="CsRow">
          <span className="CsLabel">Email password:</span>
          <CsButton compact onClick={() => act('set_email_pass')}>
            {data.emailPass || '(random)'}
          </CsButton>
        </div>
      </div>
    </div>
  );
};
