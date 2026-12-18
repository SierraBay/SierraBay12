import { useId } from 'react';
import { Box, Button, Icon, NoticeBox } from 'tgui-core/components';

import { useBackend } from '../../backend';
import { sanitizeText } from '../../sanitize';
import type { NtosDesignConsoleData } from '../NtosDesignConsole';

export const CorporationMark = ({ className }: { className: string }) => {
  const { data } = useBackend<NtosDesignConsoleData>();
  const logo = data.selected_corp_logo?.replace(/\.png$/, '');
  return logo ? (
    <div aria-hidden className={`${className} RndTree__logo--${logo}`} />
  ) : null;
};

export const TechnologyTree = () => {
  const { act, data } = useBackend<NtosDesignConsoleData>();
  const gridId = useId();
  if (!data.corp_nodes?.length) {
    return <NoticeBox>No unlocks in this category.</NoticeBox>;
  }
  return (
    <Box mx={2} my={2}>
      <div className="RndTree">
        <svg aria-hidden className="RndTree__grid">
          <defs>
            <pattern
              id={gridId}
              width="96"
              height="96"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M0 24H96 M0 48H96 M0 72H96 M24 0V96 M48 0V96 M72 0V96"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.065"
              />
              <path
                d="M0 0H96 M0 0V96"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.18"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={'url(#' + gridId + ')'} />
        </svg>
        <CorporationMark className="RndTree__watermark" />
        {data.corp_lines?.map((line, index) => (
          <div
            key={index}
            aria-hidden
            style={{
              position: 'absolute',
              left: `${line.line_x}%`,
              bottom: `${line.line_y}%`,
              width: `${line.width}%`,
              height: `${line.height}%`,
              borderStyle: 'solid',
              borderWidth: 0,
              [line.istop ? 'borderTopWidth' : 'borderBottomWidth']: 1,
              [line.isright ? 'borderRightWidth' : 'borderLeftWidth']: 1,
              opacity: 0.4,
            }}
          />
        ))}
        {data.corp_nodes.map((entry) => (
          <div
            key={entry.id}
            style={{
              position: 'absolute',
              left: `${entry.x}%`,
              bottom: `${entry.y}%`,
              transform: 'translate(-50%, 50%)',
            }}
          >
            <Button
              aria-label={sanitizeText(entry.name)}
              tooltip={sanitizeText(entry.name)}
              selected={entry.id === data.selected_node_id}
              color={
                entry.isresearched ? 'good' : entry.canunlock ? 'blue' : 'bad'
              }
              onClick={() => act('select_corp_node', { value: entry.id })}
            >
              <span
                aria-hidden
                className={`RndTree__sprite RndTree__sprite--${entry.icon}`}
              />
              <span aria-hidden className="RndTree__fallback">
                <Icon
                  name={
                    entry.isresearched
                      ? 'check'
                      : entry.canunlock
                        ? 'lock-open'
                        : 'lock'
                  }
                />
              </span>
            </Button>
          </div>
        ))}
      </div>
    </Box>
  );
};
