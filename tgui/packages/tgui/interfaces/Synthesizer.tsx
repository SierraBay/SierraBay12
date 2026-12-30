import { useState } from 'react';
import {
  Box,
  Button,
  Input,
  LabeledList,
  Modal,
  NumberInput,
  ProgressBar,
  Section,
  Slider,
  Stack,
  TextArea,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type InstrumentEntry = {
  key: string;
  name: string;
  category: string;
};

type SynthesizerBounds = {
  volume_max: number;
  min_transposition: number;
  max_transposition: number;
  min_octave: number;
  max_octave: number;
  max_sustain_timer: number;
  min_soft_coeff: number;
  max_soft_coeff: number;
  max_channels: number;
  max_events: number;
  max_lines: number;
  max_line_length: number;
  tick_lag: number;
};

type SynthesizerData = {
  instruments?: InstrumentEntry[];
  categories?: string[];
  all_environments?: string[];
  env_settings_available?: boolean;
  bounds?: SynthesizerBounds;
  playback?: {
    playing: boolean;
    autorepeat: boolean;
    wait: boolean;
    can_resume: boolean;
    has_song: boolean;
    line_count: number;
  };
  basic_options?: {
    cur_instrument: string;
    volume: number;
    bpm: number;
    transposition: number;
    octave_min: number;
    octave_max: number;
  };
  advanced_options?: {
    selected_env_id: number;
    selected_environment: string;
    custom_env_selected: boolean;
    apply_echo: boolean;
  };
  sustain?: {
    linear_decay: boolean;
    sustain_timer: number;
    soft_coeff: number;
  };
  status?: {
    channels: number;
    events: number;
  };
};

const DEFAULT_BOUNDS: SynthesizerBounds = {
  volume_max: 50,
  min_transposition: -4,
  max_transposition: 4,
  min_octave: 0,
  max_octave: 9,
  max_sustain_timer: 50,
  min_soft_coeff: 1.07,
  max_soft_coeff: 10.0,
  max_channels: 128,
  max_events: 2400,
  max_lines: 1000,
  max_line_length: 50,
  tick_lag: 0.5,
};

type OctaveStepperProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  onStep: (delta: number) => void;
};

const OctaveStepper = ({
  label,
  value,
  min,
  max,
  onStep,
}: OctaveStepperProps) => (
  <Stack align="center" g={0.4}>
    <Stack.Item>
      <Box color="label">{label}</Box>
    </Stack.Item>
    <Stack.Item>
      <Button content="-" disabled={value <= min} onClick={() => onStep(-1)} />
    </Stack.Item>
    <Stack.Item>
      <Box bold width="22px" textAlign="center">
        {value}
      </Box>
    </Stack.Item>
    <Stack.Item>
      <Button content="+" disabled={value >= max} onClick={() => onStep(1)} />
    </Stack.Item>
  </Stack>
);

export const Synthesizer = () => {
  const { act, data } = useBackend<SynthesizerData>();
  const [showInstrumentModal, setShowInstrumentModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [instrumentSearch, setInstrumentSearch] = useState('');
  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState('');

  const bounds = data.bounds || DEFAULT_BOUNDS;
  const instruments = Array.isArray(data.instruments) ? data.instruments : [];
  const categories = Array.isArray(data.categories) ? data.categories : [];
  const allEnvironments = Array.isArray(data.all_environments)
    ? data.all_environments
    : [];
  const envAvailable = Boolean(data.env_settings_available);

  const playback = data.playback || {
    playing: false,
    autorepeat: false,
    wait: false,
    can_resume: false,
    has_song: false,
    line_count: 0,
  };
  const basic = data.basic_options || {
    cur_instrument: 'None',
    volume: 0,
    bpm: 120,
    transposition: 0,
    octave_min: 0,
    octave_max: 9,
  };
  const adv = data.advanced_options || {
    selected_env_id: 0,
    selected_environment: 'None',
    custom_env_selected: false,
    apply_echo: false,
  };
  const sustain = data.sustain || {
    linear_decay: true,
    sustain_timer: 1,
    soft_coeff: 2.0,
  };
  const status = data.status || {
    channels: bounds.max_channels,
    events: 0,
  };

  // DM encodes booleans as numeric 0/1; coerce before JSX && checks to avoid rendering literal "0"
  const hasSong = Boolean(playback.has_song);
  const isPlaying = Boolean(playback.playing);
  const isAutorepeat = Boolean(playback.autorepeat);
  const isWait = Boolean(playback.wait);
  const canResume = Boolean(playback.can_resume);
  const customEnvSelected = Boolean(adv.custom_env_selected);
  const applyEcho = Boolean(adv.apply_echo);
  const linearDecay = Boolean(sustain.linear_decay);

  const volumeMax = Math.max(1, bounds.volume_max);
  const transMax = Math.max(
    bounds.min_transposition + 1,
    bounds.max_transposition,
  );
  const sustainMax = Math.max(2, bounds.max_sustain_timer);
  const softMax = Math.max(bounds.min_soft_coeff + 0.1, bounds.max_soft_coeff);
  const maxChannels = Math.max(1, bounds.max_channels);
  const maxEvents = Math.max(1, bounds.max_events);

  const searchNorm = instrumentSearch.trim().toLowerCase();
  const filteredInstruments = instruments.filter((inst) => {
    if (selectedCategory !== 'ALL' && inst.category !== selectedCategory) {
      return false;
    }
    if (!searchNorm) {
      return true;
    }
    return (
      inst.name.toLowerCase().includes(searchNorm) ||
      inst.category.toLowerCase().includes(searchNorm)
    );
  });

  const channelRatio = status.channels / maxChannels;
  const eventRatio = status.events / maxEvents;

  return (
    <Window width={580} height={760}>
      <Window.Content scrollable>
        {showInstrumentModal && (
          <Modal
            width="540px"
            height="480px"
            style={{
              padding: '12px',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <Stack vertical fill g={0.6}>
              <Stack.Item>
                <Section
                  title="Select Instrument"
                  buttons={
                    <Button
                      icon="times"
                      content="Close"
                      onClick={() => setShowInstrumentModal(false)}
                    />
                  }
                >
                  <Stack align="center">
                    <Stack.Item grow>
                      <Input
                        fluid
                        placeholder="Search instruments..."
                        value={instrumentSearch}
                        onInput={(_, val) => setInstrumentSearch(val)}
                        onChange={(_, val) => setInstrumentSearch(val)}
                      />
                    </Stack.Item>
                    {instrumentSearch.length > 0 && (
                      <Stack.Item>
                        <Button
                          icon="times"
                          tooltip="Clear search"
                          onClick={() => setInstrumentSearch('')}
                        />
                      </Stack.Item>
                    )}
                  </Stack>
                </Section>
              </Stack.Item>

              {categories.length > 1 && (
                <Stack.Item>
                  <Stack wrap g={0.4}>
                    <Stack.Item>
                      <Button
                        compact
                        selected={selectedCategory === 'ALL'}
                        content="All"
                        onClick={() => setSelectedCategory('ALL')}
                      />
                    </Stack.Item>
                    {categories.map((cat) => (
                      <Stack.Item key={cat}>
                        <Button
                          compact
                          selected={selectedCategory === cat}
                          content={cat}
                          onClick={() => setSelectedCategory(cat)}
                        />
                      </Stack.Item>
                    ))}
                  </Stack>
                </Stack.Item>
              )}

              <Stack.Item grow minHeight={0}>
                <Section fill scrollable>
                  {filteredInstruments.length === 0 ? (
                    <Box color="label">No instruments match your filter.</Box>
                  ) : (
                    <Stack vertical g={0.4}>
                      {filteredInstruments.map((inst) => (
                        <Stack.Item key={inst.key}>
                          <Button
                            fluid
                            textAlign="left"
                            selected={inst.name === basic.cur_instrument}
                            onClick={() => {
                              act('instrument', { name: inst.key });
                              setShowInstrumentModal(false);
                            }}
                          >
                            <Stack justify="space-between" align="center">
                              <Stack.Item>{inst.name}</Stack.Item>
                              <Stack.Item>
                                <Box
                                  fontSize="11px"
                                  style={{ color: 'rgba(255, 255, 255, 0.78)' }}
                                >
                                  {inst.category}
                                </Box>
                              </Stack.Item>
                            </Stack>
                          </Button>
                        </Stack.Item>
                      ))}
                    </Stack>
                  )}
                </Section>
              </Stack.Item>
            </Stack>
          </Modal>
        )}

        {showImportModal && (
          <Modal width="500px" style={{ padding: '12px' }}>
            <Section
              title="Import Song"
              buttons={
                <Button
                  icon="times"
                  content="Cancel"
                  onClick={() => setShowImportModal(false)}
                />
              }
            >
              <Stack vertical g={0.8}>
                <Stack.Item>
                  <Box color="label" fontSize="11px">
                    Paste formatted song text (optional first line:{' '}
                    <code>BPM: 120</code>). Limits: {bounds.max_lines} lines,{' '}
                    {bounds.max_line_length} chars/line.
                  </Box>
                </Stack.Item>
                <Stack.Item>
                  <TextArea
                    fluid
                    height="220px"
                    placeholder={'BPM: 120\nC,D,E,F,G,A,B'}
                    value={importText}
                    onInput={(_, val) => setImportText(val)}
                    onChange={(_, val) => setImportText(val)}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Stack justify="flex-end" g={0.6}>
                    <Stack.Item>
                      <Button
                        content="Cancel"
                        onClick={() => setShowImportModal(false)}
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="file-import"
                        color="good"
                        content="Import"
                        disabled={importText.trim().length === 0}
                        onClick={() => {
                          act('import', { text: importText });
                          setImportText('');
                          setShowImportModal(false);
                        }}
                      />
                    </Stack.Item>
                  </Stack>
                </Stack.Item>
              </Stack>
            </Section>
          </Modal>
        )}

        <Stack vertical g={0.8}>
          <Stack.Item>
            <Section
              title="Composition"
              buttons={
                <Stack g={0.5}>
                  <Stack.Item>
                    <Button.Confirm
                      icon="file"
                      content="New Song"
                      onClick={() => act('newsong')}
                    />
                  </Stack.Item>
                  <Stack.Item>
                    <Button
                      icon="file-import"
                      content="Import Song"
                      onClick={() => setShowImportModal(true)}
                    />
                  </Stack.Item>
                </Stack>
              }
            >
              <LabeledList>
                <LabeledList.Item label="Status">
                  <Box color={hasSong ? 'good' : 'label'}>
                    {hasSong
                      ? `${playback.line_count} line${playback.line_count === 1 ? '' : 's'} loaded${isPlaying ? ' (Playing)' : canResume ? ' (Paused)' : ''}`
                      : 'No song loaded'}
                  </Box>
                </LabeledList.Item>
                {hasSong && (
                  <>
                    <LabeledList.Item label="Playback">
                      <Stack g={0.5}>
                        <Stack.Item>
                          {isPlaying ? (
                            <Button
                              icon="pause"
                              color="average"
                              content="Pause"
                              onClick={() => act('play', { value: 0 })}
                            />
                          ) : (
                            <Button
                              icon="play"
                              color="good"
                              content={canResume ? 'Resume' : 'Play'}
                              onClick={() => act('play', { value: 1 })}
                            />
                          )}
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            icon="stop"
                            color="bad"
                            content="Stop"
                            onClick={() => act('stop')}
                          />
                        </Stack.Item>
                      </Stack>
                    </LabeledList.Item>
                    <LabeledList.Item label="Autorepeat">
                      <Button
                        icon="redo"
                        selected={isAutorepeat}
                        content="On"
                        onClick={() => act('autorepeat', { value: 1 })}
                      />
                      <Button
                        selected={!isAutorepeat}
                        content="Off"
                        onClick={() => act('autorepeat', { value: 0 })}
                      />
                    </LabeledList.Item>
                    <LabeledList.Item label="Sync Wait">
                      <Button
                        icon="clock"
                        selected={isWait}
                        content="On"
                        onClick={() => act('wait', { value: 1 })}
                      />
                      <Button
                        selected={!isWait}
                        content="Off"
                        onClick={() => act('wait', { value: 0 })}
                      />
                    </LabeledList.Item>
                  </>
                )}
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title="Basic Options">
              <LabeledList>
                <LabeledList.Item label="Instrument">
                  <Button
                    icon="music"
                    content={basic.cur_instrument}
                    onClick={() => {
                      setSelectedCategory('ALL');
                      setInstrumentSearch('');
                      setShowInstrumentModal(true);
                    }}
                  />
                </LabeledList.Item>
                <LabeledList.Item label="Volume">
                  <Stack align="center" g={0.6}>
                    <Stack.Item>
                      <Button
                        content="--"
                        onClick={() => act('volume', { value: -10 })}
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        content="-"
                        onClick={() => act('volume', { value: -1 })}
                      />
                    </Stack.Item>
                    <Stack.Item grow>
                      <Slider
                        value={Math.min(Math.max(basic.volume, 0), volumeMax)}
                        minValue={0}
                        maxValue={volumeMax}
                        step={1}
                        disabled={bounds.volume_max <= 0}
                        onChange={(_, val) => act('set_volume', { value: val })}
                      >
                        {`${basic.volume} / ${bounds.volume_max}`}
                      </Slider>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        content="+"
                        onClick={() => act('volume', { value: 1 })}
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        content="++"
                        onClick={() => act('volume', { value: 10 })}
                      />
                    </Stack.Item>
                  </Stack>
                </LabeledList.Item>
                <LabeledList.Item label="BPM">
                  <Stack align="center" g={0.4}>
                    <Stack.Item>
                      <Button
                        content="-"
                        onClick={() => act('tempo', { value: 1 })}
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <NumberInput
                        width="72px"
                        value={basic.bpm}
                        minValue={1}
                        maxValue={500}
                        step={1}
                        onChange={(val) => act('set_bpm', { value: val })}
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        content="+"
                        onClick={() => act('tempo', { value: -1 })}
                      />
                    </Stack.Item>
                  </Stack>
                </LabeledList.Item>
                <LabeledList.Item label="Transposition">
                  <Stack align="center" g={0.4}>
                    <Stack.Item>
                      <Button
                        content="-"
                        onClick={() => act('transposition', { value: -1 })}
                      />
                    </Stack.Item>
                    <Stack.Item grow>
                      <Slider
                        value={basic.transposition}
                        minValue={bounds.min_transposition}
                        maxValue={transMax}
                        step={1}
                        disabled={
                          bounds.max_transposition <= bounds.min_transposition
                        }
                        onChange={(_, val) =>
                          act('set_transposition', { value: val })
                        }
                      >
                        {basic.transposition > 0
                          ? `+${basic.transposition}`
                          : String(basic.transposition)}
                      </Slider>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        content="+"
                        onClick={() => act('transposition', { value: 1 })}
                      />
                    </Stack.Item>
                  </Stack>
                </LabeledList.Item>
                <LabeledList.Item label="Octave Range">
                  <Stack align="center" g={1.2} wrap>
                    <Stack.Item>
                      <OctaveStepper
                        label="MIN"
                        value={basic.octave_min}
                        min={bounds.min_octave}
                        max={bounds.max_octave}
                        onStep={(delta) => act('min_octave', { value: delta })}
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <OctaveStepper
                        label="MAX"
                        value={basic.octave_max}
                        min={bounds.min_octave}
                        max={bounds.max_octave}
                        onStep={(delta) => act('max_octave', { value: delta })}
                      />
                    </Stack.Item>
                  </Stack>
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section title="Sustain">
              <LabeledList>
                <LabeledList.Item label="Exponential Decay">
                  <Button
                    selected={!linearDecay}
                    content="On"
                    onClick={() => act('decay', { value: 0 })}
                  />
                  <Button
                    selected={linearDecay}
                    content="Off"
                    onClick={() => act('decay', { value: 1 })}
                  />
                </LabeledList.Item>
                {linearDecay ? (
                  <LabeledList.Item label="Sustain Timer">
                    <Stack align="center" g={0.4}>
                      <Stack.Item>
                        <Button
                          content="--"
                          onClick={() => act('sustain_timer', { value: -10 })}
                        />
                      </Stack.Item>
                      <Stack.Item>
                        <Button
                          content="-"
                          onClick={() => act('sustain_timer', { value: -1 })}
                        />
                      </Stack.Item>
                      <Stack.Item grow>
                        <Slider
                          value={Math.min(
                            Math.max(sustain.sustain_timer, 1),
                            sustainMax,
                          )}
                          minValue={1}
                          maxValue={sustainMax}
                          step={1}
                          disabled={bounds.max_sustain_timer <= 1}
                          onChange={(_, val) =>
                            act('set_sustain_timer', { value: val })
                          }
                        >
                          {sustain.sustain_timer}
                        </Slider>
                      </Stack.Item>
                      <Stack.Item>
                        <Button
                          content="+"
                          onClick={() => act('sustain_timer', { value: 1 })}
                        />
                      </Stack.Item>
                      <Stack.Item>
                        <Button
                          content="++"
                          onClick={() => act('sustain_timer', { value: 10 })}
                        />
                      </Stack.Item>
                    </Stack>
                  </LabeledList.Item>
                ) : (
                  <LabeledList.Item label="Exponential Value">
                    <Stack align="center" g={0.6}>
                      <Stack.Item grow>
                        <Slider
                          value={Math.min(
                            Math.max(sustain.soft_coeff, bounds.min_soft_coeff),
                            softMax,
                          )}
                          minValue={bounds.min_soft_coeff}
                          maxValue={softMax}
                          step={0.01}
                          stepPixelSize={1}
                          disabled={
                            bounds.max_soft_coeff <= bounds.min_soft_coeff
                          }
                          onChange={(_, val) =>
                            act('soft_coeff', { value: val })
                          }
                        >
                          {sustain.soft_coeff.toFixed(3)}
                        </Slider>
                      </Stack.Item>
                      <Stack.Item>
                        <NumberInput
                          width="72px"
                          value={sustain.soft_coeff}
                          minValue={bounds.min_soft_coeff}
                          maxValue={softMax}
                          step={0.01}
                          onChange={(val) => act('soft_coeff', { value: val })}
                        />
                      </Stack.Item>
                    </Stack>
                  </LabeledList.Item>
                )}
              </LabeledList>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section
              title="Advanced Options"
              buttons={
                <Button
                  icon="wave-square"
                  selected={applyEcho}
                  content={applyEcho ? 'Echo: On' : 'Echo: Off'}
                  onClick={() => act('echo', { value: applyEcho ? 0 : 1 })}
                />
              }
            >
              <Stack vertical g={0.8}>
                <Stack.Item>
                  <Stack wrap g={0.5}>
                    <Stack.Item>
                      <Button
                        icon="th-list"
                        content="Visual Editor"
                        onClick={() => act('show_piano_editor')}
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="edit"
                        content="Legacy Editor"
                        onClick={() => act('show_song_editor')}
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="keyboard"
                        content="Visualizer"
                        onClick={() => act('show_visualizer')}
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="sliders-h"
                        content="Echo Editor"
                        onClick={() => act('show_echo_editor')}
                      />
                    </Stack.Item>
                    {customEnvSelected && envAvailable && (
                      <Stack.Item>
                        <Button
                          icon="globe"
                          content="Virtual Env. Editor"
                          onClick={() => act('show_env_editor')}
                        />
                      </Stack.Item>
                    )}
                  </Stack>
                </Stack.Item>

                {envAvailable && allEnvironments.length > 0 && (
                  <Stack.Item>
                    <Box color="label" mb={0.5}>
                      Virtual Environment:{' '}
                      <Box inline color="default" bold>
                        {adv.selected_environment}
                      </Box>
                    </Box>
                    <Stack wrap g={0.4}>
                      {allEnvironments.map((envName, idx) => {
                        const envId = idx - 1;
                        const isSelected = adv.selected_environment === envName;
                        const isCustom = envName === 'Custom';
                        return (
                          <Stack.Item key={envName}>
                            <Button
                              compact
                              selected={isSelected}
                              disabled={isCustom && !isSelected}
                              content={envName}
                              onClick={() =>
                                act('select_env', { value: envId })
                              }
                            />
                          </Stack.Item>
                        );
                      })}
                    </Stack>
                  </Stack.Item>
                )}
              </Stack>
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section
              title="Status"
              buttons={
                <Button
                  icon="chart-bar"
                  content="Open Usage Info"
                  onClick={() => act('show_usage')}
                />
              }
            >
              <LabeledList>
                <LabeledList.Item label="Channels Free">
                  <ProgressBar
                    value={status.channels}
                    maxValue={maxChannels}
                    ranges={{
                      bad: [0, maxChannels * 0.15],
                      average: [maxChannels * 0.15, maxChannels * 0.4],
                      good: [maxChannels * 0.4, maxChannels],
                    }}
                  >
                    {`${status.channels} / ${bounds.max_channels} (${Math.round(channelRatio * 100)}%)`}
                  </ProgressBar>
                </LabeledList.Item>
                <LabeledList.Item label="Active Events">
                  <ProgressBar
                    value={status.events}
                    maxValue={maxEvents}
                    ranges={{
                      good: [0, maxEvents * 0.5],
                      average: [maxEvents * 0.5, maxEvents * 0.8],
                      bad: [maxEvents * 0.8, maxEvents],
                    }}
                  >
                    {`${status.events} / ${bounds.max_events} (${Math.round(eventRatio * 100)}%)`}
                  </ProgressBar>
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
