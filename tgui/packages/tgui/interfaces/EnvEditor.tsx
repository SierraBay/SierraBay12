import { useBackend } from '../backend';
import { Window } from '../layouts';
import {
  AudioParamEditor,
  AudioParamEditorData,
} from './common/synthesizedInstruments';

export const EnvEditor = () => {
  const { act, data } = useBackend<AudioParamEditorData>();
  const available = Boolean(data.available);
  const params = Array.isArray(data.params) ? data.params : [];
  const values = Array.isArray(data.values) ? data.values : [];

  return (
    <Window width={440} height={700}>
      <Window.Content>
        <AudioParamEditor
          title="Virtual Environment"
          params={params}
          values={values}
          disabled={!available}
          disabledMessage="Virtual environment settings are currently disabled."
          onSet={(index, value) => act('set', { index, value })}
          onReset={(index) => act('reset', { index })}
          onResetAll={() => act('reset_all')}
          onDescribe={(index) => act('desc', { index })}
        />
      </Window.Content>
    </Window>
  );
};
