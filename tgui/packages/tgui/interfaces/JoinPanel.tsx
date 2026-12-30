import { useState } from 'react';
import {
  Box,
  Button,
  Input,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type JobEntry = {
  title: string;
  job_key?: string;
  head?: BooleanLike;
  positions: number;
  total: number;
  active: number;
  canpick: BooleanLike;
};

type JobDepartment = {
  name: string;
  ref?: string;
  color?: string;
  colBreak?: BooleanLike;
  open?: number;
  jobs: JobEntry[];
};

type JoinPanelData = {
  jobs?: JobDepartment[];
  otherJobs?: JobDepartment[];
  code?: string | null;
  duration?: string;
};

const MAX_PIPS = 5;

function filterDepartmentJobs(
  depts: JobDepartment[],
  query: string,
): JobDepartment[] {
  if (!query) return depts;
  return depts
    .map((dept) => ({
      ...dept,
      jobs: (dept.jobs ?? []).filter(
        (j) =>
          j.title.toLowerCase().includes(query) ||
          dept.name.toLowerCase().includes(query),
      ),
    }))
    .filter((dept) => dept.jobs.length > 0);
}

const SlotPips = (props: {
  positions: number;
  total: number;
  disabled: boolean;
}) => {
  const { positions, total, disabled } = props;
  if (total <= 0 || total > MAX_PIPS) {
    return null;
  }
  return (
    <span className="JoinPanel__pips">
      {Array.from({ length: total }, (_, i) => {
        const filled = i < positions;
        return (
          <span
            key={i}
            className={[
              'JoinPanel__pip',
              filled ? 'JoinPanel__pip--filled' : '',
              disabled ? 'JoinPanel__pip--disabled' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          />
        );
      })}
    </span>
  );
};

const DepartmentCard = (props: {
  dept: JobDepartment;
  showOpenCount?: boolean;
  onPick: (job: JobEntry) => void;
}) => {
  const { dept, showOpenCount = true, onPick } = props;
  const bgColor = dept.color || '#cccccc';
  const jobs = dept.jobs ?? [];
  const openCount =
    typeof dept.open === 'number'
      ? dept.open
      : jobs.reduce((sum, j) => sum + Math.max(0, j.total - j.positions), 0);

  return (
    <div className="JoinPanel__card" style={{ backgroundColor: bgColor }}>
      <div className="JoinPanel__cardHeader">
        <span>{dept.name}</span>
        {showOpenCount && (
          <span className="JoinPanel__cardOpen">
            {openCount} {openCount === 1 ? 'position' : 'positions'} open!
          </span>
        )}
      </div>
      <div className="JoinPanel__cardBody">
        {jobs.map((job, idx) => {
          const canPick = Boolean(job.canpick);
          const isHead = Boolean(job.head);
          return (
            <div
              key={`${job.title}-${job.job_key ?? idx}`}
              className="JoinPanel__row"
            >
              <button
                type="button"
                className={[
                  'JoinPanel__jobBtn',
                  isHead ? 'JoinPanel__jobBtn--head' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                disabled={!canPick}
                title={
                  canPick
                    ? `Join as ${job.title} (${job.positions}/${job.total}, Active: ${job.active})`
                    : `${job.title} is unavailable`
                }
                onClick={() => canPick && onPick(job)}
              >
                <span className="JoinPanel__jobTitle">{job.title}</span>
                <SlotPips
                  positions={job.positions}
                  total={job.total}
                  disabled={!canPick}
                />
              </button>
              <div
                className={[
                  'JoinPanel__jobInfo',
                  isHead ? 'JoinPanel__jobInfo--head' : '',
                  !canPick ? 'JoinPanel__jobInfo--disabled' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {job.positions}/{job.total} (Active: {job.active})
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const JoinPanel = () => {
  const { act, data } = useBackend<JoinPanelData>();
  const { jobs = [], otherJobs = [], code, duration = '00:00' } = data;
  const [search, setSearch] = useState('');

  const query = search.trim().toLowerCase();
  const visibleDepts = filterDepartmentJobs(jobs, query);
  const visibleOther = filterDepartmentJobs(otherJobs, query);

  const hasExplicitBreaks =
    !query && visibleDepts.some((d) => Boolean(d.colBreak));
  const explicitColumns: JobDepartment[][] = [[], [], []];
  if (hasExplicitBreaks) {
    let colIdx = 0;
    for (const dept of visibleDepts) {
      if (dept.colBreak && colIdx < 2) {
        colIdx++;
      }
      explicitColumns[colIdx].push(dept);
    }
  }

  return (
    <Window width={960} height={680} title="Choose Profession">
      <Window.Content>
        <Stack vertical fill g={1}>
          <Stack.Item>
            <Section>
              <Stack align="center" g={1}>
                <Stack.Item>
                  <Box color="label">
                    Shift Duration:{' '}
                    <Box as="span" color="white" bold>
                      {duration}
                    </Box>
                  </Box>
                </Stack.Item>
                <Stack.Item grow>
                  <Input
                    fluid
                    placeholder="Filter positions or departments..."
                    value={search}
                    onInput={(_, val) => setSearch(val)}
                    onChange={(_, val) => setSearch(val)}
                  />
                </Stack.Item>
                {query && (
                  <Stack.Item>
                    <Button icon="times" onClick={() => setSearch('')}>
                      Reset
                    </Button>
                  </Stack.Item>
                )}
              </Stack>
              {code && (
                <NoticeBox danger mt={0.75} mb={0}>
                  {code}
                </NoticeBox>
              )}
            </Section>
          </Stack.Item>

          <Stack.Item grow minHeight={0}>
            <Box
              height="100%"
              style={{ overflowY: 'auto', paddingRight: '2px' }}
            >
              {visibleDepts.length === 0 && visibleOther.length === 0 ? (
                <NoticeBox info>
                  {jobs.length === 0 && otherJobs.length === 0
                    ? 'No positions are currently open for late join.'
                    : 'No positions match the current filter.'}
                </NoticeBox>
              ) : (
                <>
                  {visibleDepts.length > 0 &&
                    (hasExplicitBreaks ? (
                      <Stack g={1} align="flex-start">
                        {explicitColumns.map((col, colIdx) => (
                          <Stack.Item key={colIdx} grow basis={0} minWidth={0}>
                            {col.map((dept) => (
                              <DepartmentCard
                                key={dept.name}
                                dept={dept}
                                onPick={(job) =>
                                  act('select_job', { title: job.title })
                                }
                              />
                            ))}
                          </Stack.Item>
                        ))}
                      </Stack>
                    ) : (
                      <div className="JoinPanel__columns">
                        {visibleDepts.map((dept) => (
                          <DepartmentCard
                            key={dept.name}
                            dept={dept}
                            onPick={(job) =>
                              act('select_job', { title: job.title })
                            }
                          />
                        ))}
                      </div>
                    ))}

                  {visibleOther.length > 0 && (
                    <div className="JoinPanel__submaps">
                      {visibleOther.map((dept) => (
                        <DepartmentCard
                          key={dept.ref || dept.name}
                          dept={dept}
                          showOpenCount={false}
                          onPick={(job) =>
                            act('join_submap', {
                              submap_ref: dept.ref,
                              job_key: job.job_key,
                            })
                          }
                        />
                      ))}
                    </div>
                  )}
                </>
              )}
            </Box>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
