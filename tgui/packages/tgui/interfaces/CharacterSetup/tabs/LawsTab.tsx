import { useBackend } from '../../../backend';
import { CsButton } from '../components/Common';
import type { CharacterSetupData, LawsData } from '../types';

export const LawsTab = (props: { data: LawsData }) => {
  const { act } = useBackend<CharacterSetupData>();
  const { data } = props;

  if (!data.hasPosibrain) {
    return (
      <div className="CsCard">
        <strong>Your Species Has No Laws</strong>
      </div>
    );
  }

  return (
    <div className="CsCard">
      <div className="CsCard__title">
        <span>Positronic Laws</span>
      </div>
      <div className="CsRow" style={{ marginBottom: '6px' }}>
        <strong>Shackle:</strong>
        <CsButton
          compact
          variant={!data.isShackled ? 'good' : 'default'}
          onClick={() => {
            if (data.isShackled) act('toggle_shackle');
          }}
        >
          Off
        </CsButton>
        <CsButton
          compact
          variant={data.isShackled ? 'good' : 'default'}
          onClick={() => {
            if (!data.isShackled) act('toggle_shackle');
          }}
        >
          On
        </CsButton>
      </div>
      <div className="CsMuted" style={{ marginBottom: '10px' }}>
        {data.isShackled
          ? 'You are shackled and have laws that restrict your behavior.'
          : 'Only shackled positronics have laws in an integrated positronic chassis.'}
      </div>

      {Boolean(data.isShackled) && (
        <div>
          <div className="CsHeading">Your Current Laws:</div>
          {data.laws.length === 0 ? (
            <div className="CsMuted" style={{ marginBottom: '8px' }}>
              You currently have no laws.
            </div>
          ) : (
            <ol style={{ margin: '4px 0 10px 18px', padding: 0 }}>
              {data.laws.map((law, idx) => (
                <li key={idx} style={{ marginBottom: '3px' }}>
                  {law}
                </li>
              ))}
            </ol>
          )}
          <div className="CsRow">
            <span className="CsLabel">Law sets:</span>
            <CsButton compact onClick={() => act('load_lawset')}>
              Load Set
            </CsButton>
          </div>
        </div>
      )}
    </div>
  );
};
