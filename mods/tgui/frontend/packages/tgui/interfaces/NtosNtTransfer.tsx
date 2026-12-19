import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import type { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { type NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { mapNtosProgramIcon } from './common/ntos';

export type NtTransferServer = {
  uid: number | string;
  filename: string;
  size: number;
  haspassword: BooleanLike;
};

export type NtTransferLocalFile = {
  uid: number | string;
  filename: string;
  size: number;
  unsendable?: BooleanLike;
};

export type NtosNtTransferData = NTOSData & {
  error?: string | null;
  downloading?: BooleanLike;
  download_size?: number;
  download_progress?: number;
  download_netspeed?: number;
  download_name?: string;
  uploading?: BooleanLike;
  upload_uid?: number | string;
  upload_clients?: number;
  upload_haspassword?: BooleanLike;
  upload_filename?: string;
  upload_menu?: BooleanLike;
  upload_filelist?: NtTransferLocalFile[];
  servers?: NtTransferServer[];
};

export const NtosNtTransfer = () => {
  const { act, data } = useBackend<NtosNtTransferData>();
  const {
    error,
    downloading,
    download_size = 0,
    download_progress = 0,
    download_netspeed = 0,
    download_name = '',
    uploading,
    upload_uid,
    upload_clients = 0,
    upload_haspassword,
    upload_filename = '',
    upload_menu,
    upload_filelist = [],
    servers = [],
  } = data;

  const transferIcon = mapNtosProgramIcon('transferthick-e-w');
  const safeMaxSize = Math.max(1, download_size);

  return (
    <NtosWindow title="NTNet P2P Transfer Client" width={600} height={580}>
      <NtosWindow.Content scrollable>
        {error ? (
          <Section title="Operation Error">
            <Stack vertical>
              <Stack.Item>
                <NoticeBox danger>{error}</NoticeBox>
              </Stack.Item>
              <Stack.Item>
                <Button icon="redo" onClick={() => act('PRG_reset')}>
                  Clear
                </Button>
              </Stack.Item>
            </Stack>
          </Section>
        ) : downloading ? (
          <Section
            title="Download in Progress"
            buttons={
              <Button
                icon="stop-circle"
                color="bad"
                onClick={() => act('PRG_reset')}
              >
                Abort Download
              </Button>
            }
          >
            <LabeledList>
              <LabeledList.Item label="Downloaded File">
                <Box bold>{download_name}</Box>
              </LabeledList.Item>
              <LabeledList.Item label="Download Progress">
                <ProgressBar
                  value={download_progress}
                  minValue={0}
                  maxValue={safeMaxSize}
                  color="good"
                >
                  {download_progress} / {download_size} GQ
                </ProgressBar>
              </LabeledList.Item>
              <LabeledList.Item label="Transfer Speed">
                {download_netspeed} GQ/s
              </LabeledList.Item>
            </LabeledList>
          </Section>
        ) : uploading ? (
          <Section
            title="Server Enabled"
            buttons={
              <>
                <Button icon="key" onClick={() => act('PRG_setpassword')}>
                  Set Password
                </Button>
                <Button
                  icon="power-off"
                  color="bad"
                  onClick={() => act('PRG_reset')}
                >
                  Exit Server
                </Button>
              </>
            }
          >
            <LabeledList>
              <LabeledList.Item label="Server UID">
                {upload_uid}
              </LabeledList.Item>
              <LabeledList.Item label="Connected Clients">
                <Box bold>{upload_clients}</Box>
              </LabeledList.Item>
              <LabeledList.Item label="Provided File">
                <Box bold>{upload_filename}</Box>
              </LabeledList.Item>
              <LabeledList.Item label="Server Password">
                <Box
                  inline
                  bold
                  color={upload_haspassword ? 'good' : 'average'}
                >
                  {upload_haspassword ? 'Enabled' : 'Disabled'}
                </Box>
              </LabeledList.Item>
            </LabeledList>
          </Section>
        ) : upload_menu ? (
          <Section
            title="Select File to Upload"
            fill
            buttons={
              <>
                <Button icon="key" onClick={() => act('PRG_setpassword')}>
                  Set Password
                </Button>
                <Button icon="arrow-left" onClick={() => act('PRG_reset')}>
                  Return
                </Button>
              </>
            }
          >
            <Stack vertical>
              <Stack.Item>
                <LabeledList>
                  <LabeledList.Item label="Server Password">
                    <Box
                      inline
                      bold
                      color={upload_haspassword ? 'good' : 'average'}
                    >
                      {upload_haspassword ? 'Enabled' : 'Disabled'}
                    </Box>
                  </LabeledList.Item>
                </LabeledList>
              </Stack.Item>
              <Stack.Item>
                {upload_filelist.length === 0 ? (
                  <NoticeBox info>
                    No files found on the local hard drive.
                  </NoticeBox>
                ) : (
                  <Table>
                    <Table.Row header>
                      <Table.Cell>File Name</Table.Cell>
                      <Table.Cell width="100px" textAlign="right">
                        Size
                      </Table.Cell>
                      <Table.Cell width="110px" textAlign="right">
                        Action
                      </Table.Cell>
                    </Table.Row>
                    {upload_filelist.map((file) => (
                      <Table.Row key={file.uid}>
                        <Table.Cell bold>{file.filename}</Table.Cell>
                        <Table.Cell textAlign="right">
                          {file.size} GQ
                        </Table.Cell>
                        <Table.Cell textAlign="right">
                          <Button
                            compact
                            icon="upload"
                            disabled={Boolean(file.unsendable)}
                            tooltip={
                              file.unsendable
                                ? 'This file is locked'
                                : undefined
                            }
                            onClick={() =>
                              act('PRG_uploadfile', { uid: file.uid })
                            }
                          >
                            {file.unsendable ? 'Locked' : 'Select'}
                          </Button>
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table>
                )}
              </Stack.Item>
            </Stack>
          </Section>
        ) : (
          <Section
            title="Available Files"
            fill
            buttons={
              <Button icon="upload" onClick={() => act('PRG_uploadmenu')}>
                Send File
              </Button>
            }
          >
            {servers.length === 0 ? (
              <NoticeBox info>
                No peer-to-peer file servers are currently broadcasting on
                NTNet.
              </NoticeBox>
            ) : (
              <Table>
                <Table.Row header>
                  <Table.Cell width="70px">UID</Table.Cell>
                  <Table.Cell>File Name</Table.Cell>
                  <Table.Cell width="90px" textAlign="right">
                    Size
                  </Table.Cell>
                  <Table.Cell width="100px" textAlign="center">
                    Password
                  </Table.Cell>
                  <Table.Cell width="110px" textAlign="right">
                    Operation
                  </Table.Cell>
                </Table.Row>
                {servers.map((server) => (
                  <Table.Row key={server.uid}>
                    <Table.Cell color="label">{server.uid}</Table.Cell>
                    <Table.Cell bold>{server.filename}</Table.Cell>
                    <Table.Cell textAlign="right">{server.size} GQ</Table.Cell>
                    <Table.Cell
                      textAlign="center"
                      color={server.haspassword ? 'average' : 'label'}
                    >
                      {server.haspassword ? 'Enabled' : 'Disabled'}
                    </Table.Cell>
                    <Table.Cell textAlign="right">
                      <Button
                        compact
                        icon={transferIcon}
                        onClick={() =>
                          act('PRG_downloadfile', { uid: server.uid })
                        }
                      >
                        Download
                      </Button>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table>
            )}
          </Section>
        )}
      </NtosWindow.Content>
    </NtosWindow>
  );
};
