import { useState } from 'react';
import {
  Box,
  Button,
  RestrictedInput,
  Section,
  Stack,
} from 'tgui-core/components';
import { KEY_ENTER, KEY_ESCAPE } from 'tgui-core/keycodes';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { InputButtons } from './common/InputButtons';
import { Loader } from './common/Loader';

type NumberInputData = {
  init_value: number;
  large_buttons: boolean;
  max_value: number | null;
  message: string;
  min_value: number | null;
  timeout: number;
  title: string;
  round_value: boolean;
};

export const NumberInputModal = () => {
  const { act, data } = useBackend<NumberInputData>();
  const { init_value, message = '', timeout, title } = data;
  const [input, setInput] = useState(init_value);
  const onChange = (value: number) => {
    if (value === input) {
      return;
    }
    setInput(value);
  };
  // Dynamically changes the window height based on the message.
  const windowHeight = Math.min(
    600,
    120 + (message.length > 30 ? Math.ceil(message.length / 3) : 0),
  );

  return (
    <Window title={title} width={270} height={windowHeight}>
      {!!timeout && <Loader value={timeout} />}
      <Window.Content
        onKeyDown={(event) => {
          const keyCode = event.keyCode;
          if (event.defaultPrevented && keyCode === KEY_ENTER) {
            return;
          }
          if (keyCode === KEY_ENTER) {
            act('submit', { entry: input });
          }
          if (keyCode === KEY_ESCAPE) {
            act('cancel');
          }
        }}
      >
        <Section fill>
          <Stack fill vertical>
            <Stack.Item grow minHeight={0} overflowY="auto">
              <Box
                color="label"
                preserveWhitespace
                style={{ overflowWrap: 'break-word' }}
              >
                {message}
              </Box>
            </Stack.Item>
            <Stack.Item>
              <InputArea input={input} onChange={onChange} />
            </Stack.Item>
            <Stack.Item>
              <InputButtons input={input} />
            </Stack.Item>
          </Stack>
        </Section>
      </Window.Content>
    </Window>
  );
};

/** Gets the user input and invalidates if there's a constraint. */
const InputArea = (props) => {
  const { act, data } = useBackend<NumberInputData>();
  const { min_value, max_value, init_value, round_value } = data;
  const { input, onChange } = props;
  const split = Math.min(
    max_value ?? 10000,
    Math.max(min_value ?? 0, input / 2),
  );
  const split_value = round_value ? Math.round(split) : split;
  const split_disabled = split_value === input;
  return (
    <Stack fill>
      <Stack.Item>
        <Button
          disabled={input === min_value}
          icon="angle-double-left"
          onClick={() => onChange(min_value)}
          tooltip={input === min_value ? 'Min' : `Min (${min_value})`}
        />
      </Stack.Item>
      <Stack.Item grow>
        <RestrictedInput
          autoFocus
          autoSelect
          fluid
          allowFloats={!round_value}
          minValue={min_value}
          maxValue={max_value}
          onBlur={(_, value) => onChange(value)}
          onEnter={(event, value) => {
            event.preventDefault();
            event.stopPropagation();
            act('submit', { entry: value });
          }}
          value={input}
        />
      </Stack.Item>
      <Stack.Item>
        <Button
          disabled={input === max_value}
          icon="angle-double-right"
          onClick={() => onChange(max_value)}
          tooltip={input === max_value ? 'Max' : `Max (${max_value})`}
        />
      </Stack.Item>
      <Stack.Item>
        <Button
          disabled={split_disabled}
          icon="divide"
          onClick={() => onChange(split_value)}
          tooltip={split_disabled ? 'Split' : `Split (${split_value})`}
        />
      </Stack.Item>
      <Stack.Item>
        <Button
          disabled={input === init_value}
          icon="redo"
          onClick={() => onChange(init_value)}
          tooltip={init_value ? `Reset (${init_value})` : 'Reset'}
        />
      </Stack.Item>
    </Stack>
  );
};
