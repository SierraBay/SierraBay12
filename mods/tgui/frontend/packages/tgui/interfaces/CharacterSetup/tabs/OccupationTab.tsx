import { classes } from 'tgui-core/react';

import { useBackend } from '../../../backend';
import { CsButton } from '../components/Common';
import type {
  CharacterSetupData,
  LocalModal,
  OccupationData,
  OccupationJob,
} from '../types';

const LEVEL_HIGH = 1;
const LEVEL_MEDIUM = 2;
const LEVEL_LOW = 3;
const LEVEL_NEVER = 4;

const ALT_LABELS: Record<number, string> = {
  0: 'Get random job if preferences unavailable',
  1: 'Be assistant if preferences unavailable',
  2: 'Return to lobby if preferences unavailable',
};

const levelBadge = (level: number) => {
  switch (level) {
    case LEVEL_HIGH:
      return { text: 'High', variant: 'good' as const };
    case LEVEL_MEDIUM:
      return { text: 'Medium', variant: 'warn' as const };
    case LEVEL_LOW:
      return { text: 'Low', variant: 'bad' as const };
    default:
      return { text: 'Never', variant: 'default' as const };
  }
};

export const OccupationTab = (props: {
  data: OccupationData;
  onOpenModal: (modal: LocalModal) => void;
}) => {
  const { act } = useBackend<CharacterSetupData>();
  const { data, onOpenModal } = props;

  const renderJobRow = (job: OccupationJob) => {
    const badge = levelBadge(job.level);
    const unavailable = Boolean(job.badMessage);
    const dimmed = Boolean(job.assistantDimmed);

    return (
      <div
        key={job.title}
        className={classes([
          'CsOccRow',
          unavailable && 'CsOccRow--unavailable',
        ])}
        style={{ backgroundColor: job.color }}
      >
        <div className="CsOccCell">
          {job.branchEditable ? (
            <CsButton
              compact
              fluid
              onClick={() =>
                act('open_picker', { key: 'branch', extra: job.title })
              }
              title={job.branchFull}
            >
              {job.branch}
            </CsButton>
          ) : (
            <span
              className="CsOccText CsOccText--center"
              title={job.branchFull || undefined}
            >
              {job.branch}
            </span>
          )}
        </div>

        <div className="CsOccCell">
          {job.rankEditable ? (
            <CsButton
              compact
              fluid
              className="CsOccBtn--left"
              onClick={() =>
                act('open_picker', { key: 'rank', extra: job.title })
              }
              title={job.rankFull}
            >
              <span className="CsOccTitle">{job.rank}</span>
            </CsButton>
          ) : (
            <span className="CsOccText" title={job.rankFull || undefined}>
              {job.rank}
            </span>
          )}
        </div>

        <div className="CsOccCell">
          {job.hasAltTitles && !unavailable ? (
            <CsButton
              compact
              fluid
              className="CsOccBtn--left"
              onClick={() =>
                act('open_picker', { key: 'alt_title', extra: job.title })
              }
              title={job.displayTitle}
            >
              <span
                className={classes([
                  'CsOccTitle',
                  job.isHead && 'CsOccTitle--head',
                ])}
              >
                {job.displayTitle}
              </span>
            </CsButton>
          ) : (
            <span
              className={classes([
                'CsOccTitle',
                'CsOccTitle--static',
                job.isHead && 'CsOccTitle--head',
                unavailable && 'CsOccTitle--del',
              ])}
              style={{ color: dimmed ? '#9ca6b2' : undefined }}
              title={job.displayTitle}
            >
              {job.displayTitle}
            </span>
          )}
        </div>

        <CsButton
          compact
          fluid
          className="CsOccBtn--icon"
          title="Job Info"
          onClick={() =>
            onOpenModal({
              kind: 'job_info',
              title: job.title,
              color: job.color,
              desc: job.desc,
            })
          }
        >
          ?
        </CsButton>

        <CsButton
          compact
          fluid
          variant={job.needsSkills ? 'bad' : 'default'}
          onClick={() => act('open_skills', { title: job.title })}
        >
          {job.needsSkills ? 'Set Skills' : 'View Skills'}
        </CsButton>

        <div className="CsOccCell">
          {unavailable ? (
            <span className="CsOccBadBadge" title={job.badMessage}>
              {job.badMessage}
            </span>
          ) : dimmed ? (
            <span />
          ) : job.isAssistant ? (
            <div className="CsOccYesNo">
              <CsButton
                compact
                variant={job.level === LEVEL_LOW ? 'good' : 'default'}
                onClick={() =>
                  act('set_job', { title: job.title, level: LEVEL_LOW })
                }
              >
                Yes
              </CsButton>
              <CsButton
                compact
                variant={job.level === LEVEL_NEVER ? 'good' : 'default'}
                onClick={() =>
                  act('set_job', { title: job.title, level: LEVEL_NEVER })
                }
              >
                No
              </CsButton>
            </div>
          ) : !job.availableByDefault ? (
            <span className="CsOccLatejoin">Latejoin</span>
          ) : (
            <CsButton
              compact
              fluid
              variant={badge.variant}
              title="Left-click: raise priority | Right-click: lower priority"
              onClick={() =>
                act('set_job', { title: job.title, delta: -1 })
              }
              onContextMenu={(e) => {
                e.preventDefault();
                act('set_job', { title: job.title, delta: 1 });
              }}
            >
              {badge.text}
            </CsButton>
          )}
        </div>
      </div>
    );
  };

  return (
    <div>
      <div
        style={{
          textAlign: 'center',
          fontWeight: 'bold',
          marginBottom: '6px',
          color: '#dce6f2',
        }}
      >
        Select and configure your occupation preferences. Unavailable
        occupations are crossed out.
      </div>

      {data.maps.map((mapGroup) => {
        const half = Math.ceil(mapGroup.jobs.length / 2);
        const leftJobs = mapGroup.jobs.slice(0, half);
        const rightJobs = mapGroup.jobs.slice(half);
        return (
          <div key={mapGroup.name} style={{ marginBottom: '10px' }}>
            <div className="CsOccHeader">
              <strong style={{ fontSize: '13px', color: '#dce6f2' }}>
                {mapGroup.label}
              </strong>
              <CsButton
                compact
                onClick={() => act('toggle_occ_map', { map: mapGroup.name })}
              >
                {mapGroup.hidden ? 'Show' : 'Hide'}
              </CsButton>
            </div>
            {!mapGroup.hidden && (
              <div className="CsOccGrid">
                <div className="CsOccCol">{leftJobs.map(renderJobRow)}</div>
                <div className="CsOccCol">{rightJobs.map(renderJobRow)}</div>
              </div>
            )}
          </div>
        );
      })}

      <div className="CsOccFooter">
        <CsButton compact onClick={() => act('cycle_job_alt')}>
          {ALT_LABELS[data.alternateOption] || ALT_LABELS[2]}
        </CsButton>
        <CsButton compact onClick={() => act('reset_jobs')}>
          [Reset]
        </CsButton>
      </div>
    </div>
  );
};
