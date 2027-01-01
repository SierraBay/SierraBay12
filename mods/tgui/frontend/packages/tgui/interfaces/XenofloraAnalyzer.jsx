import { useBackend } from '../backend';
import { Button, NoticeBox, Section } from '../components';
import { Window } from '../layouts';
import { XenofloraSample } from './common/XenofloraSample';

export const XenofloraAnalyzer = (props, context) => {
  const { act, data } = useBackend(context);
  const {
    analyzing,
    authorized,
    connected,
    known_planet,
    operational,
    planet,
    recorded,
    report,
    sample,
  } = data;

  return (
    <Window width={440} height={375}>
      <Window.Content scrollable>
        <Section
          title="Sample"
          buttons={
            !!sample && (
              <Button
                icon="eject"
                content={recorded ? 'Eject Empty Vial' : 'Eject Vial'}
                disabled={!!analyzing}
                onClick={() => act('eject')}
              />
            )
          }
        >
          {sample ? (
            <XenofloraSample sample={report || sample} planet={planet} />
          ) : (
            <NoticeBox info>
              Use a sealed xenoflora vial on the analyzer.
            </NoticeBox>
          )}
        </Section>
        {!!sample && (
          <Section title="Analysis">
            {!operational && (
              <NoticeBox warning>The analyzer is offline.</NoticeBox>
            )}
            {!authorized && (
              <NoticeBox warning>
                Xenobiology access is required to analyze and publish samples.
              </NoticeBox>
            )}
            {recorded ? (
              <NoticeBox success>
                Planetary Survey already contains a report for this species and
                terrain.
              </NoticeBox>
            ) : analyzing ? (
              <NoticeBox info>
                Analyzing the sample. Stay near the analyzer.
              </NoticeBox>
            ) : report ? (
              <>
                {!connected && (
                  <NoticeBox warning>
                    The report is saved in the vial. Connect to NTNet to publish
                    it.
                  </NoticeBox>
                )}
                {!known_planet && (
                  <NoticeBox warning>
                    The source planet must be in the survey log before
                    publication.
                  </NoticeBox>
                )}
                <Button
                  icon="upload"
                  content="Publish Report"
                  disabled={
                    !operational || !authorized || !connected || !known_planet
                  }
                  onClick={() => act('publish')}
                />
              </>
            ) : (
              <Button
                icon="search"
                content="Analyze Sample"
                disabled={!operational || !authorized}
                onClick={() => act('analyze')}
              />
            )}
          </Section>
        )}
      </Window.Content>
    </Window>
  );
};
