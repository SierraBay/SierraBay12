import {
  Box,
  Button,
  Icon,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { type NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { sanitizePencodeHtml } from '../sanitize';

export type NtosScannerData = NTOSData & {
  scanner_name?: string | null;
  scanner_desc?: string | null;
  scanner_ref?: string | null;
  scanner_enabled?: BooleanLike;
  can_run_scan?: BooleanLike;
  can_view_scan?: BooleanLike;
  can_save_scan?: BooleanLike;
  using_scanner?: BooleanLike;
  check_scanning?: BooleanLike;
  has_data?: BooleanLike;
  is_rdf?: BooleanLike;
  data_buffer?: string | null;
};

const SCAN_ALLOWED_TAGS = [
  'b',
  'br',
  'center',
  'code',
  'div',
  'em',
  'font',
  'h1',
  'h2',
  'h3',
  'h4',
  'hr',
  'i',
  'li',
  'menu',
  'ol',
  'p',
  'pre',
  'small',
  'span',
  'strong',
  'table',
  'tbody',
  'td',
  'th',
  'thead',
  'tr',
  'u',
  'ul',
];

const NoScannerNotice = () => (
  <Stack.Item grow>
    <Section fill>
      <NoticeBox danger>
        <Stack align="center" g={1}>
          <Stack.Item>
            <Icon name="exclamation-triangle" size={1.5} />
          </Stack.Item>
          <Stack.Item>
            <Box bold>No scanner module attached</Box>
            <Box color="label" mt={0.25}>
              Install a compatible hardware scanner module into this device to
              use the Scanner utility.
            </Box>
          </Stack.Item>
        </Stack>
      </NoticeBox>
    </Section>
  </Stack.Item>
);

const ScannerControls = () => {
  const { act, data } = useBackend<NtosScannerData>();
  const {
    scanner_name,
    scanner_desc,
    scanner_ref,
    scanner_enabled,
    can_run_scan,
    can_save_scan,
    using_scanner,
    check_scanning,
    has_data,
  } = data;

  const canRunDirect = Boolean(check_scanning);
  const directScanTooltip = can_run_scan
    ? using_scanner
      ? scanner_enabled
        ? 'Run diagnostic scan'
        : 'Enable scanner module first'
      : 'Connect driver first'
    : 'This module scans targets directly in the world';

  return (
    <Stack.Item>
      <Section
        title={
          <Stack align="center" g={0.75}>
            <Stack.Item>
              <Icon name="rss" />
            </Stack.Item>
            <Stack.Item>{scanner_name}</Stack.Item>
          </Stack>
        }
      >
        {Boolean(scanner_desc) && (
          <Box color="label" mb={0.75}>
            {scanner_desc}
          </Box>
        )}
        <LabeledList>
          <LabeledList.Item label="Driver Link">
            <Button
              icon="link"
              selected={Boolean(using_scanner)}
              onClick={() => act('connect_scanner', { connect: 1 })}
            >
              Connected
            </Button>
            <Button
              icon="unlink"
              selected={!using_scanner}
              onClick={() => act('connect_scanner', { connect: 0 })}
            >
              Disconnected
            </Button>
          </LabeledList.Item>
          <LabeledList.Item label="Module Power">
            <Button
              icon="power-off"
              selected={Boolean(scanner_enabled)}
              onClick={() =>
                act('PC_enable_component', { ref: scanner_ref })
              }
            >
              Enabled
            </Button>
            <Button
              icon="ban"
              selected={!scanner_enabled}
              onClick={() =>
                act('PC_disable_component', { ref: scanner_ref })
              }
            >
              Disabled
            </Button>
          </LabeledList.Item>
          <LabeledList.Item label="Actions">
            <Button
              icon="search"
              color={canRunDirect ? 'good' : undefined}
              disabled={!canRunDirect}
              tooltip={directScanTooltip}
              onClick={() => act('scan')}
            >
              Perform Scan
            </Button>
            <Button
              icon="save"
              disabled={!can_save_scan}
              onClick={() => act('save')}
            >
              Save Scan
            </Button>
            <Button
              icon="trash"
              color="bad"
              disabled={!has_data}
              onClick={() => act('clear')}
            >
              Clear
            </Button>
          </LabeledList.Item>
        </LabeledList>
      </Section>
    </Stack.Item>
  );
};

const ScanPreview = () => {
  const { data } = useBackend<NtosScannerData>();
  const { can_view_scan, data_buffer, is_rdf } = data;

  if (!can_view_scan) {
    return null;
  }

  return (
    <Stack.Item grow basis={0} minHeight={0}>
      <Section
        fill
        scrollable
        title={is_rdf ? 'Scan Output (RDF Format)' : 'Scan Output'}
      >
        {data_buffer ? (
          <Box
            className="PencodeContent"
            dangerouslySetInnerHTML={{
              __html: sanitizePencodeHtml(data_buffer, SCAN_ALLOWED_TAGS, []),
            }}
          />
        ) : (
          <Box color="label" italic>
            No scan data recorded. Scan an object directly or trigger a scan
            from the controls above.
          </Box>
        )}
      </Section>
    </Stack.Item>
  );
};

export const NtosScanner = () => {
  const { data } = useBackend<NtosScannerData>();
  const { scanner_name } = data;

  return (
    <NtosWindow width={620} height={680}>
      <NtosWindow.Content>
        <Stack vertical fill g={1}>
          {scanner_name ? (
            <>
              <ScannerControls />
              <ScanPreview />
            </>
          ) : (
            <NoScannerNotice />
          )}
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
