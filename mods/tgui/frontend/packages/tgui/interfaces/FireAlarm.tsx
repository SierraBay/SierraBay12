import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type FireAlarmData = {
  alarm: boolean;
  security_level: string;
  timing: boolean;
  time: number;
  detecting: boolean;
  working: boolean;
};

const formatTime = (totalSeconds: number): string => {
  const seconds = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export const FireAlarm = () => {
  const { act, data } = useBackend<FireAlarmData>();
  const { alarm, security_level, timing, time, detecting, working } = data;

  const noticeDanger = alarm || !working;
  const noticeText = !working
    ? alarm
      ? 'FIRE ALARM ACTIVE · Offline'
      : 'Alarm Unit Offline'
    : alarm
      ? 'FIRE ALARM ACTIVE'
      : 'No Fire Detected';

  return (
    <Window width={360} height={210}>
      <Window.Content>
        <Stack fill vertical>
          <Stack.Item>
            <NoticeBox {...(noticeDanger ? { danger: true } : { info: true })}>
              <Stack align="center" justify="space-between">
                <Stack.Item bold>{noticeText}</Stack.Item>
                <Stack.Item>
                  <Button
                    icon={alarm ? 'bell-slash' : 'bell'}
                    color={alarm ? 'good' : 'bad'}
                    disabled={!working}
                    tooltip={!working ? 'Alarm unit is offline' : undefined}
                    content={alarm ? 'Reset Lockdown' : 'Trigger Lockdown'}
                    onClick={() => act(alarm ? 'reset' : 'alarm')}
                  />
                </Stack.Item>
              </Stack>
            </NoticeBox>
          </Stack.Item>
          <Stack.Item grow>
            <Section fill title="Controls">
              <LabeledList>
                <LabeledList.Item label="Security Level">
                  <Box bold style={{ textTransform: 'capitalize' }}>
                    {security_level}
                  </Box>
                </LabeledList.Item>
                <LabeledList.Item label="Detector">
                  <Box color={detecting ? 'good' : 'bad'}>
                    {detecting ? 'Online' : 'Disconnected'}
                  </Box>
                </LabeledList.Item>
                <LabeledList.Item label="Timer System">
                  <Button
                    icon={timing ? 'stop' : 'play'}
                    color={timing ? 'bad' : 'default'}
                    disabled={!working}
                    content={timing ? 'Stop Time Lock' : 'Initiate Time Lock'}
                    onClick={() => act('toggle_time')}
                  />
                </LabeledList.Item>
                <LabeledList.Item label="Time Left">
                  <Stack align="center">
                    <Stack.Item
                      width="40px"
                      bold
                      style={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      {formatTime(time)}
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        content="-30s"
                        disabled={!working || time <= 0}
                        onClick={() => act('adjust_time', { delta: -30 })}
                      />
                      <Button
                        content="-1s"
                        disabled={!working || time <= 0}
                        onClick={() => act('adjust_time', { delta: -1 })}
                      />
                      <Button
                        content="+1s"
                        disabled={!working || time >= 120}
                        onClick={() => act('adjust_time', { delta: 1 })}
                      />
                      <Button
                        content="+30s"
                        disabled={!working || time >= 120}
                        onClick={() => act('adjust_time', { delta: 30 })}
                      />
                    </Stack.Item>
                  </Stack>
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
