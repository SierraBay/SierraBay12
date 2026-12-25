import { useBackend } from '../../../backend';
import { CsButton } from '../components/Common';
import type { CharacterSetupData, RolesData } from '../types';

export const RolesTab = (props: { data: RolesData }) => {
  const { act } = useBackend<CharacterSetupData>();
  const { data } = props;

  return (
    <div className="CsTwoCol">
      {/* Left column: Special Role Availability */}
      <div>
        <div className="CsHeading">
          <span>Special Role Availability:</span>
        </div>
        <div className="CsRow" style={{ marginBottom: '6px' }}>
          <span className="CsMuted">Set all:</span>
          <CsButton compact onClick={() => act('set_all_roles', { level: 2 })}>
            High
          </CsButton>
          <CsButton compact onClick={() => act('set_all_roles', { level: 1 })}>
            Low
          </CsButton>
          <CsButton compact onClick={() => act('set_all_roles', { level: 0 })}>
            Never
          </CsButton>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            {data.roles.map((role) => (
              <tr key={role.id}>
                <td style={{ padding: '2px 8px 2px 0' }}>{role.name}:</td>
                <td style={{ padding: '2px 0' }}>
                  {role.banned ? (
                    <span style={{ color: '#e06060', fontWeight: 'bold' }}>
                      [BANNED]
                    </span>
                  ) : (
                    <div className="CsRow" style={{ margin: 0, gap: '2px' }}>
                      <CsButton
                        compact
                        variant={role.level === 'high' ? 'good' : 'default'}
                        onClick={() =>
                          act('set_role', { id: role.id, level: 'high' })
                        }
                      >
                        High
                      </CsButton>
                      <CsButton
                        compact
                        variant={role.level === 'low' ? 'warn' : 'default'}
                        onClick={() =>
                          act('set_role', { id: role.id, level: 'low' })
                        }
                      >
                        Low
                      </CsButton>
                      <CsButton
                        compact
                        variant={role.level === 'never' ? 'active' : 'default'}
                        onClick={() =>
                          act('set_role', { id: role.id, level: 'never' })
                        }
                      >
                        Never
                      </CsButton>
                    </div>
                  )}
                </td>
              </tr>
            ))}
            <tr>
              <td style={{ padding: '6px 8px 2px 0' }}>pAI:</td>
              <td style={{ padding: '6px 0 2px' }}>
                <div className="CsRow" style={{ margin: 0, gap: '2px' }}>
                  <CsButton
                    compact
                    variant={data.pai ? 'good' : 'default'}
                    onClick={() => act('set_role', { id: 'pAI', level: 'high' })}
                  >
                    Yes
                  </CsButton>
                  <CsButton
                    compact
                    variant={!data.pai ? 'active' : 'default'}
                    onClick={() =>
                      act('set_role', { id: 'pAI', level: 'never' })
                    }
                  >
                    No
                  </CsButton>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Right column: Antag Setup */}
      <div>
        <div className="CsHeading">Antag Setup:</div>
        <div className="CsRow" style={{ marginBottom: '6px' }}>
          <span className="CsLabel">Uplink Source Priority:</span>
          <CsButton
            compact
            disabled={data.availableSources.length === 0}
            onClick={() => act('add_uplink_source')}
          >
            Add
          </CsButton>
        </div>

        {data.uplinkSources.length === 0 && (
          <div className="CsNotice CsNotice--warn">
            You will not receive an uplink unless you add an uplink source!
          </div>
        )}

        {data.uplinkSources.map((src, idx) => (
          <div key={src.name} style={{ marginBottom: '6px' }}>
            <div className="CsRow">
              <strong>{src.name}</strong>
              <CsButton
                compact
                disabled={idx === 0}
                onClick={() =>
                  act('move_uplink_source', { name: src.name, delta: -1 })
                }
              >
                Move Up
              </CsButton>
              <CsButton
                compact
                disabled={idx === data.uplinkSources.length - 1}
                onClick={() =>
                  act('move_uplink_source', { name: src.name, delta: 1 })
                }
              >
                Move Down
              </CsButton>
              <CsButton
                compact
                onClick={() => act('remove_uplink_source', { name: src.name })}
              >
                Remove
              </CsButton>
            </div>
            {src.desc ? <div className="CsMuted">{src.desc}</div> : null}
          </div>
        ))}

        <div className="CsHeading" style={{ marginTop: '14px' }}>
          Exploitable information:
        </div>
        {data.recordsBanned ? (
          <div className="CsNotice CsNotice--warn">
            You are banned from using character records.
          </div>
        ) : (
          <CsButton compact onClick={() => act('set_exploitable')}>
            {data.exploitable
              ? data.exploitable.slice(0, 48) +
                (data.exploitable.length > 48 ? '...' : '')
              : '[...]'}
          </CsButton>
        )}
      </div>
    </div>
  );
};
