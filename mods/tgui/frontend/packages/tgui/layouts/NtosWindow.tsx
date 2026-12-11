/**
 * @file
 * @copyright 2020 Aleksej Komarov
 * @license MIT
 */

import { ComponentProps, PropsWithChildren } from 'react';
import { Box, Button } from 'tgui-core/components';
import { BooleanLike, classes } from 'tgui-core/react';

import { resolveAsset } from '../assets';
import { useBackend } from '../backend';
import { Window } from './Window';

export type NTOSProgramHeader = {
  icon: string;
};

export type NTOSProgram = {
  alert?: BooleanLike;
  autorun?: BooleanLike;
  category?: string | null;
  desc: string;
  extended_desc?: string | null;
  extra_window?: BooleanLike;
  header_program?: BooleanLike;
  icon: string | null;
  name: string;
  requires_ntnet?: BooleanLike;
  running?: BooleanLike;
};

export type NTOSLogin = {
  IDInserted?: BooleanLike;
  IDJob: string | null;
  IDName: string | null;
};

export type NTOSData = {
  authenticatedUser?: string | null;
  authIDName?: string;
  comp_light_color?: string;
  has_id?: BooleanLike;
  has_light?: BooleanLike;
  id_name?: string;
  in_camera_mode?: BooleanLike;
  login?: NTOSLogin;
  pai?: string | null;
  alert_style?: number;
  alert_color?: string;
  alert_name?: string;
  PC_activeprogram?: string | null;
  PC_apclinkicon?: string | null;
  PC_batteryicon?: string | null;
  PC_batterypercent?: string | null;
  PC_device_theme?: string | null;
  PC_hascamera?: BooleanLike;
  PC_hasheader?: BooleanLike;
  PC_lowpower_mode?: BooleanLike;
  PC_ntneticon?: string | null;
  PC_programheaders?: NTOSProgramHeader[];
  PC_showbatteryicon?: BooleanLike;
  PC_showexitprogram?: BooleanLike;
  PC_showshutdown?: BooleanLike;
  PC_stationdate?: string | null;
  PC_stationtime?: string | null;
  programs?: NTOSProgram[];
  proposed_login?: NTOSLogin;
  removable_media?: string[];
  show_imprint?: BooleanLike;
};

type NtosWindowProps = Partial<{
  height: number;
  title: string;
  width: number;
}> &
  PropsWithChildren;

export const NtosWindow = (props: NtosWindowProps) => {
  const { title, width = 575, height = 700, children } = props;
  const { act, data } = useBackend<NTOSData>();
  const {
    in_camera_mode,
    PC_activeprogram,
    PC_apclinkicon,
    PC_batteryicon,
    PC_batterypercent,
    PC_device_theme,
    PC_hascamera,
    PC_hasheader,
    PC_lowpower_mode,
    PC_ntneticon,
    PC_programheaders = [],
    PC_showbatteryicon,
    PC_showexitprogram,
    PC_showshutdown,
    PC_stationdate,
    PC_stationtime,
  } = data;

  const showHeader = PC_hasheader === undefined ? true : Boolean(PC_hasheader);
  const showBattery =
    Boolean(PC_batteryicon) &&
    (PC_showbatteryicon === undefined ? true : Boolean(PC_showbatteryicon));
  const showShutdown =
    PC_showshutdown === undefined
      ? !PC_showexitprogram
      : Boolean(PC_showshutdown);

  const programActionParams = PC_activeprogram
    ? { name: PC_activeprogram }
    : undefined;

  return (
    <Window
      title={title}
      width={width}
      height={height}
      theme={PC_device_theme || 'ntos'}
    >
      <div className="NtosWindow">
        {showHeader && (
          <div className="NtosWindow__header NtosHeader">
            <div className="NtosHeader__left">
              <Box className="NtosHeader__clock" bold>
                <Button
                  tooltip={PC_stationdate || undefined}
                  color="transparent"
                  icon="calendar"
                  tooltipPosition="bottom"
                />
                {PC_stationtime}
              </Box>
              <Box className="NtosHeader__label" italic opacity={0.33}>
                {(PC_device_theme === 'syndicate' && 'Syndix') || 'NtOS'}
                {!!PC_lowpower_mode && ' - RUNNING ON LOW POWER MODE'}
              </Box>
            </div>
            <div className="NtosHeader__status">
              {PC_programheaders.map((header, index) => (
                <img
                  key={`${header.icon}-${index}`}
                  className="NtosHeader__icon"
                  src={resolveAsset(header.icon)}
                />
              ))}
              {Boolean(PC_ntneticon) && (
                <img
                  className="NtosHeader__icon"
                  src={resolveAsset(PC_ntneticon!)}
                />
              )}
              {Boolean(PC_apclinkicon) && (
                <img
                  className="NtosHeader__icon"
                  src={resolveAsset(PC_apclinkicon!)}
                />
              )}
              {showBattery && (
                <div className="NtosHeader__battery">
                  <img
                    className="NtosHeader__icon"
                    src={resolveAsset(PC_batteryicon!)}
                  />
                  {PC_batterypercent}
                </div>
              )}
            </div>
            <div className="NtosHeader__right">
              {Boolean(PC_hascamera) && (
                <Button
                  color={in_camera_mode ? 'average' : 'transparent'}
                  selected={Boolean(in_camera_mode)}
                  icon="camera"
                  tooltip={
                    in_camera_mode
                      ? 'Disable Camera Mode'
                      : 'Enable Camera Mode'
                  }
                  tooltipPosition="bottom"
                  onClick={() => act('PC_camera')}
                />
              )}
              {Boolean(PC_showexitprogram) && (
                <Button
                  color="transparent"
                  icon="window-minimize"
                  tooltip="Minimize"
                  tooltipPosition="bottom"
                  onClick={() => act('PC_minimize', programActionParams)}
                />
              )}
              {Boolean(PC_showexitprogram) && (
                <Button
                  color="transparent"
                  icon="window-close"
                  tooltip="Close"
                  tooltipPosition="bottom-start"
                  onClick={() => act('PC_exit', programActionParams)}
                />
              )}
              {showShutdown && (
                <Button
                  textAlign="center"
                  color="transparent"
                  icon="power-off"
                  tooltip="Power off"
                  tooltipPosition="bottom-start"
                  onClick={() => act('PC_shutdown')}
                />
              )}
            </div>
          </div>
        )}
        {children}
      </div>
    </Window>
  );
};

type NtosWindowContentProps = ComponentProps<typeof Window.Content>;

const NtosWindowContent = (props: NtosWindowContentProps) => {
  const { data } = useBackend<NTOSData>();
  const showHeader =
    data?.PC_hasheader === undefined ? true : Boolean(data.PC_hasheader);

  return (
    <div
      className={classes([
        'NtosWindow__content',
        !showHeader && 'NtosWindow__content--noHeader',
      ])}
    >
      <Window.Content {...props} />
    </div>
  );
};

NtosWindow.Content = NtosWindowContent;
