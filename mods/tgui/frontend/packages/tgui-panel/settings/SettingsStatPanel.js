/**
 * @file
 * @copyright 2024 ParadiseSS13 contributors
 * @license MIT
 */

import { toFixed } from 'common/math';
import { useDispatch, useSelector } from 'common/redux';
import { capitalize } from 'common/string';
import { useLocalState } from 'tgui/backend';
import {
  Button,
  Collapsible,
  Divider,
  Input,
  LabeledList,
  NoticeBox,
  Section,
  Slider,
  Stack,
} from 'tgui/components';
import { updateSettings } from './actions';
import { FONTS } from './constants';
import { selectSettings } from './selectors';

const TAB_VIEWS = [
  { id: 'default', label: 'Стандартный' },
  { id: 'classic', label: 'Классический' },
  { id: 'scrollable', label: 'Прокрутка' },
];

const LinkedToChatNotice = () => (
  <NoticeBox m={0} color="red" style={{ padding: '0.2em 0.5em' }}>
    Отвяжите стат-панель от чата!
  </NoticeBox>
);

export const SettingsStatPanel = (props, context) => {
  const { statLinked, statFontSize, statFontFamily, statTabsStyle } =
    useSelector(context, selectSettings);
  const dispatch = useDispatch(context);
  const [freeStatFont, setFreeStatFont] = useLocalState(
    context,
    'freeStatFont',
    false
  );

  return (
    <Section fill>
      <Stack fill vertical>
        <Stack.Item>
          <LabeledList>
            <LabeledList.Item label="Вкладки">
              {TAB_VIEWS.map((view) => (
                <Button
                  key={view.id}
                  color="transparent"
                  content={view.label || capitalize(view.id)}
                  selected={statTabsStyle === view.id}
                  onClick={() =>
                    dispatch(updateSettings({ statTabsStyle: view.id }))
                  }
                />
              ))}
            </LabeledList.Item>
            <LabeledList.Item label="Шрифт">
              {statLinked ? (
                <LinkedToChatNotice />
              ) : (
                <Stack.Item>
                  {!freeStatFont ? (
                    <Collapsible
                      title={statFontFamily}
                      width="100%"
                      buttons={
                        <Button
                          content="Свой шрифт"
                          icon={freeStatFont ? 'lock-open' : 'lock'}
                          color={freeStatFont ? 'good' : 'bad'}
                          onClick={() => setFreeStatFont(!freeStatFont)}
                        />
                      }
                    >
                      {FONTS.map((FONT) => (
                        <Button
                          key={FONT}
                          content={FONT}
                          fontFamily={FONT}
                          selected={statFontFamily === FONT}
                          color="transparent"
                          onClick={() =>
                            dispatch(
                              updateSettings({
                                statFontFamily: FONT,
                              })
                            )
                          }
                        />
                      ))}
                    </Collapsible>
                  ) : (
                    <Stack>
                      <Input
                        width="100%"
                        value={statFontFamily}
                        onChange={(e, value) =>
                          dispatch(
                            updateSettings({
                              statFontFamily: value,
                            })
                          )
                        }
                      />
                      <Button
                        ml={0.5}
                        content="Свой шрифт"
                        icon={freeStatFont ? 'lock-open' : 'lock'}
                        color={freeStatFont ? 'good' : 'bad'}
                        onClick={() => setFreeStatFont(!freeStatFont)}
                      />
                    </Stack>
                  )}
                </Stack.Item>
              )}
            </LabeledList.Item>
            <LabeledList.Item label="Размер шрифта">
              <Stack.Item grow>
                {statLinked ? (
                  <LinkedToChatNotice />
                ) : (
                  <Slider
                    width="100%"
                    step={1}
                    stepPixelSize={20}
                    minValue={8}
                    maxValue={32}
                    value={statFontSize}
                    unit="px"
                    format={(value) => toFixed(value)}
                    onChange={(e, value) =>
                      dispatch(updateSettings({ statFontSize: value }))
                    }
                  />
                )}
              </Stack.Item>
            </LabeledList.Item>
          </LabeledList>
        </Stack.Item>
        <Divider />
        <Stack.Item textAlign="center">
          <Button
            fluid
            icon={statLinked ? 'unlink' : 'link'}
            color={statLinked ? 'bad' : 'good'}
            content={statLinked ? 'Отвязать от чата' : 'Связать с чатом'}
            onClick={() => dispatch(updateSettings({ statLinked: !statLinked }))}
          />
        </Stack.Item>
      </Stack>
    </Section>
  );
};
