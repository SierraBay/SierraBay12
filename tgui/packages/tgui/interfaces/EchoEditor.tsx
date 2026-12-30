import { useBackend } from '../backend';
import { Window } from '../layouts';
import {
  AudioParamEditor,
  AudioParamEditorData,
} from './common/synthesizedInstruments';

export const EchoEditor = () => {
  const { act, data } = useBackend<AudioParamEditorData>();
  const params = Array.isArray(data.params) ? data.params : [];
  const values = Array.isArray(data.values) ? data.values : [];

  return (
    <Window width={420} height={640}>
      <Window.Content>
        <AudioParamEditor
          title="Echo Parameters"
          params={params}
          values={values}
          onSet={(index, value) => act('set', { index, value })}
          onReset={(index) => act('reset', { index })}
          onResetAll={() => act('reset_all')}
          onDescribe={(index) => act('desc', { index })}
        />
      </Window.Content>
    </Window>
  );
};
