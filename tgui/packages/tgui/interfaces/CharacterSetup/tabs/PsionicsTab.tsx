import { useBackend } from '../../../backend';
import { CsButton } from '../components/Common';
import type { CharacterSetupData, PsiData } from '../types';

export const PsionicsTab = (props: { data: PsiData }) => {
  const { act } = useBackend<CharacterSetupData>();
  const { data } = props;

  if (!data.whitelisted) {
    return (
      <div className="CsCard">
        <strong>You are not permitted to be Psionic</strong>
        <div className="CsMuted" style={{ marginTop: '4px' }}>
          Apply for a whitelist in the Discord server.
        </div>
      </div>
    );
  }

  const threat = data.threatLevel || 0;

  return (
    <div>
      <div className="CsCard" style={{ marginBottom: '10px' }}>
        <div className="CsRow">
          <strong>Threat Level:</strong>
          {[0, 1, 2, 3, 4].map((lvl) => (
            <CsButton
              key={lvl}
              compact
              variant={threat === lvl ? 'active' : 'default'}
              onClick={() => act('set_psi_threat', { level: lvl })}
            >
              {lvl}
            </CsButton>
          ))}
        </div>
        {threat > 0 && (
          <>
            <div className="CsRow" style={{ marginTop: '6px' }}>
              <strong>Implant:</strong>
              <CsButton
                compact
                variant={data.openness ? 'good' : 'default'}
                onClick={() => act('toggle_psi_openness')}
              >
                {data.openness ? 'Yes' : 'No'}
              </CsButton>
              <span className="CsMuted">
                Applies only to occupations where the implant is optional.
              </span>
            </div>
            <div style={{ marginTop: '6px' }}>
              <strong>Free Points:</strong> {data.freePoints ?? 0}
            </div>
          </>
        )}
      </div>

      {threat > 0 && !data.speciesAllowed && (
        <div className="CsNotice CsNotice--warn">
          Your current species does not have selectable psionic faculties.
        </div>
      )}

      {Boolean(threat > 0 && data.speciesAllowed && data.faculties?.length) && (
        <div className="CsCard" style={{ marginBottom: '10px' }}>
          <div className="CsCard__title">
            <span>Abilities</span>
          </div>
          {data.faculties!.map((fac) => (
            <div
              key={fac.id}
              style={{
                padding: '6px 0',
                borderBottom: '1px solid #1a2230',
              }}
            >
              <div className="CsRow">
                <strong style={{ color: fac.color, minWidth: '80px' }}>
                  {fac.name}:
                </strong>
                {fac.levels.map((lvl) => (
                  <CsButton
                    key={lvl.index}
                    compact
                    disabled={!lvl.current && !lvl.selectable}
                    variant={
                      lvl.current
                        ? 'good'
                        : lvl.selectable
                          ? 'blue'
                          : 'default'
                    }
                    onClick={() => {
                      if (!lvl.current && lvl.selectable) {
                        act('set_psi_ability', {
                          faculty: fac.id,
                          level: lvl.index,
                        });
                      }
                    }}
                  >
                    {lvl.name} ({lvl.cost})
                  </CsButton>
                ))}
              </div>
              <div className="CsMuted" style={{ marginTop: '4px' }}>
                Powers ({fac.slotsUsed}/{fac.slotsMax}):
              </div>
              <div className="CsRow" style={{ marginTop: '2px' }}>
                {fac.powers.map((pow) => (
                  <CsButton
                    key={pow.id}
                    compact
                    disabled={!pow.selectable}
                    variant={pow.chosen ? 'good' : 'blue'}
                    title={
                      pow.selectable
                        ? pow.desc
                        : `Requires level ${pow.required}. ${pow.desc}`
                    }
                    onClick={() =>
                      act('toggle_psi_power', {
                        faculty: fac.id,
                        powerId: pow.id,
                      })
                    }
                  >
                    {pow.name}
                  </CsButton>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {Boolean(threat > 0 && data.disorderGroups?.length) && (
        <div className="CsCard">
          <div className="CsCard__title">
            <span>Disorders</span>
          </div>
          {data.disorderGroups!.map((grp) => {
            const selectedOpt = grp.options.find((o) => o.id === grp.current);
            return (
              <div
                key={grp.id}
                style={{
                  padding: '6px 0',
                  borderBottom: '1px solid #1a2230',
                }}
              >
                <div style={{ color: grp.color, fontWeight: 'bold' }}>
                  {grp.name}
                </div>
                <div className="CsRow" style={{ marginTop: '3px' }}>
                  <CsButton
                    compact
                    variant={grp.current === 'none' ? 'active' : 'blue'}
                    onClick={() =>
                      act('set_psi_disorder', { group: grp.id, id: 'none' })
                    }
                  >
                    None
                  </CsButton>
                  {grp.options.map((opt) => (
                    <CsButton
                      key={opt.id}
                      compact
                      variant={grp.current === opt.id ? 'active' : 'blue'}
                      title={opt.desc}
                      onClick={() =>
                        act('set_psi_disorder', { group: grp.id, id: opt.id })
                      }
                    >
                      {opt.name}
                    </CsButton>
                  ))}
                  <CsButton
                    compact
                    variant={grp.current === 'custom' ? 'active' : 'blue'}
                    onClick={() =>
                      act('set_psi_disorder', { group: grp.id, id: 'custom' })
                    }
                  >
                    Custom
                  </CsButton>
                </div>
                {grp.current === 'custom' && data.customName ? (
                  <div className="CsMuted" style={{ marginTop: '3px' }}>
                    <em>{data.customName}</em>: {data.customDesc}
                  </div>
                ) : selectedOpt ? (
                  <div className="CsMuted" style={{ marginTop: '3px' }}>
                    <em>{selectedOpt.desc}</em>
                  </div>
                ) : null}
              </div>
            );
          })}
          <div style={{ marginTop: '8px' }}>
            <div className="CsHeading">Custom Disorder:</div>
            <div className="CsRow">
              <span className="CsLabel">Name:</span>
              <CsButton
                compact
                onClick={() => act('set_psi_custom', { field: 'name' })}
              >
                {data.customName || 'Set name'}
              </CsButton>
            </div>
            <div className="CsRow">
              <span className="CsLabel">Description:</span>
              <CsButton
                compact
                onClick={() => act('set_psi_custom', { field: 'desc' })}
              >
                {data.customDesc || 'Set description'}
              </CsButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
