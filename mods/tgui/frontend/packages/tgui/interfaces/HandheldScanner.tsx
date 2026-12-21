import { Button, NoticeBox, Section, Stack } from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { sanitizeText, SCAN_ALLOWED_TAGS } from '../sanitize';

type HandheldScannerData = {
  scanner_name: string;
  scan_title?: string | null;
  scan_data?: string | null;
  has_scan: boolean;
};

export const HandheldScanner = () => {
  const { act, data } = useBackend<HandheldScannerData>();
  const { scanner_name, scan_title, scan_data, has_scan } = data;

  return (
    <Window title={scan_title || scanner_name} width={440} height={480}>
      <Window.Content>
        <Stack fill vertical>
          <Stack.Item grow>
            <Section
              fill
              scrollable
              title="Scan Results"
              buttons={
                <>
                  <Button
                    icon="print"
                    content="Print Report"
                    disabled={!has_scan}
                    onClick={() => act('print')}
                  />
                  <Button
                    icon="trash"
                    color="bad"
                    content="Clear"
                    disabled={!has_scan}
                    onClick={() => act('clear')}
                  />
                </>
              }
            >
              {has_scan && scan_data ? (
                <div
                  className="ScanOutput"
                  // eslint-disable-next-line react/no-danger
                  dangerouslySetInnerHTML={{
                    __html: sanitizeText(scan_data, SCAN_ALLOWED_TAGS),
                  }}
                />
              ) : (
                <NoticeBox>
                  No scan data recorded. Use the scanner on a target to record
                  results.
                </NoticeBox>
              )}
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
