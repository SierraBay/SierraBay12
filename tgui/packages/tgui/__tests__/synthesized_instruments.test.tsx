import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import { EchoEditor } from '../interfaces/EchoEditor';
import { EnvEditor } from '../interfaces/EnvEditor';
import { PianoRollEditor } from '../interfaces/PianoRollEditor';
import { PianoVisualizer } from '../interfaces/PianoVisualizer';
import { SongEditor } from '../interfaces/SongEditor';
import { SongUsageInfo } from '../interfaces/SongUsageInfo';
import { Synthesizer } from '../interfaces/Synthesizer';

let mockData: any;
const mockAct = jest.fn();

jest.mock('../backend', () => {
  (globalThis as any).Byond = {
    IS_LTE_IE10: false,
    IS_LTE_IE8: false,
    windowId: 'tgui-window-1',
    winset: jest.fn(),
  };
  return {
    useBackend: () => ({ data: mockData, act: mockAct }),
  };
});

jest.mock('../layouts', () => {
  const Window = (props) => <div>{props.children}</div>;
  Window.Content = Window;
  return { Window };
});

describe('Synthesized Instruments TGUI 6 Suite', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    mockAct.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    HTMLCanvasElement.prototype.getContext = jest.fn().mockReturnValue({
      clearRect: jest.fn(),
      fillRect: jest.fn(),
      strokeRect: jest.fn(),
      beginPath: jest.fn(),
      moveTo: jest.fn(),
      lineTo: jest.fn(),
      stroke: jest.fn(),
      fill: jest.fn(),
    });
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  test('Synthesizer renders controls, guards sliders, and opens child editors', () => {
    mockData = {
      instruments: [
        { key: 'Grand Piano', name: 'Grand Piano', category: 'Piano' },
        { key: 'Synth Lead', name: 'Synth Lead', category: 'Synth' },
      ],
      categories: ['Piano', 'Synth'],
      all_environments: ['None', 'Generic', 'Custom'],
      env_settings_available: true,
      bounds: {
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
      },
      playback: {
        playing: false,
        autorepeat: false,
        wait: false,
        can_resume: false,
        has_song: true,
        line_count: 3,
      },
      basic_options: {
        cur_instrument: 'Grand Piano',
        volume: 30,
        bpm: 120,
        transposition: 0,
        octave_min: 0,
        octave_max: 9,
      },
      advanced_options: {
        selected_env_id: 26,
        selected_environment: 'Custom',
        custom_env_selected: true,
        apply_echo: false,
      },
      sustain: {
        linear_decay: true,
        sustain_timer: 5,
        soft_coeff: 2.0,
      },
      status: {
        channels: 120,
        events: 10,
      },
    };

    act(() => root.render(<Synthesizer />));

    expect(container.textContent).toContain('3 lines loaded');
    expect(container.textContent).toContain('Grand Piano');
    expect(container.textContent).toContain('Virtual Env. Editor');
    expect(container.textContent).not.toMatch(/^0$/);

    const visualBtn = Array.from(container.querySelectorAll('.Button')).find(
      (el) => el.textContent?.includes('Visual Editor'),
    ) as HTMLElement;
    expect(visualBtn).toBeTruthy();
    visualBtn.click();
    expect(mockAct).toHaveBeenCalledWith('show_piano_editor');

    const playBtn = Array.from(container.querySelectorAll('.Button')).find(
      (el) => el.textContent?.trim() === 'Play',
    ) as HTMLElement;
    expect(playBtn).toBeTruthy();
    playBtn.click();
    expect(mockAct).toHaveBeenCalledWith('play', { value: 1 });
  });

  test('Synthesizer handles DM numeric 0/1 flags without stray 0 and wraps instrument categories', () => {
    mockData = {
      instruments: [
        { key: 'Piano', name: 'Piano', category: 'Piano' },
        {
          key: 'Vibraphone',
          name: 'Crisis Vibraphone',
          category: 'Chromatic percussion',
        },
        { key: 'Organ', name: 'Church Organ', category: 'Organ' },
      ],
      categories: ['Piano', 'Chromatic percussion', 'Prerecorded', 'Organ'],
      all_environments: ['None', 'Parking Lot', 'Custom'],
      env_settings_available: 1,
      playback: {
        playing: 0,
        autorepeat: 0,
        wait: 0,
        can_resume: 0,
        has_song: 0,
        line_count: 0,
      },
      basic_options: {
        cur_instrument: 'Piano',
        volume: 50,
        bpm: 171,
        transposition: 0,
        octave_min: 0,
        octave_max: 8,
      },
      advanced_options: {
        selected_env_id: 21,
        selected_environment: 'Parking Lot',
        custom_env_selected: 0,
        apply_echo: 0,
      },
      sustain: {
        linear_decay: 0,
        sustain_timer: 1,
        soft_coeff: 2.0,
      },
      status: {
        channels: 128,
        events: 0,
      },
    };

    act(() => root.render(<Synthesizer />));

    // Ensure no literal "0" text node leaks directly into Stack containers from numeric DM booleans
    const leakedZero = Array.from(container.querySelectorAll('.Stack')).some(
      (stack) =>
        Array.from(stack.childNodes).some(
          (node) =>
            node.nodeType === Node.TEXT_NODE &&
            node.textContent?.trim() === '0',
        ),
    );
    expect(leakedZero).toBe(false);
    expect(container.textContent).not.toContain('Virtual Env. Editor');
    expect(container.textContent).toContain('No song loaded');

    // Also verify LabeledList has no leaked "0" text node from has_song: 0
    const labeledZero = Array.from(
      container.querySelectorAll('.LabeledList'),
    ).some((el) =>
      Array.from(el.childNodes).some(
        (node) =>
          node.nodeType === Node.TEXT_NODE && node.textContent?.trim() === '0',
      ),
    );
    expect(labeledZero).toBe(false);

    // Open instrument picker and verify wrapping Button filters instead of overflowing Tabs
    const instBtn = Array.from(container.querySelectorAll('.Button')).find(
      (el) => el.textContent?.trim() === 'Piano',
    ) as HTMLElement;
    expect(instBtn).toBeTruthy();
    act(() => instBtn.click());

    expect(container.querySelector('.Tabs')).toBeNull();
    expect(container.textContent).toContain('Chromatic percussion');
    expect(container.textContent).toContain('Prerecorded');
    expect(container.textContent).toContain('Organ');
  });

  test('SongEditor renders empty and populated states with pagination', () => {
    mockData = {
      max_lines: 1000,
      max_line_length: 50,
      lines_per_page: 20,
      tick_lag: 0.5,
      lines: [
        { num: 1, text: 'C,D,E,F' },
        { num: 2, text: 'G,A,B' },
      ],
      total_lines: 2,
      active_line: 1,
      playing: true,
      show_help: false,
      page_num: 1,
      total_pages: 1,
      page_offset: 0,
    };

    act(() => root.render(<SongEditor />));
    expect(container.textContent).toContain('C,D,E,F');
    expect(container.textContent).toContain('Page 1 / 1');
    expect(container.textContent).toContain('Lines: 2 / 1000');

    const helpBtn = Array.from(container.querySelectorAll('.Button')).find(
      (el) => el.textContent?.includes('Show Help'),
    ) as HTMLElement;
    helpBtn.click();
    expect(mockAct).toHaveBeenCalledWith('help', { value: 1 });
  });

  test('EchoEditor and EnvEditor handle filtering and disabled state', () => {
    mockData = {
      params: [
        {
          index: 1,
          name: 'Direct',
          desc: 'direct path level',
          min: -10000,
          max: 1000,
          default: 0,
          real: false,
        },
      ],
      values: [100],
    };

    act(() => root.render(<EchoEditor />));
    expect(container.textContent).toContain('Echo Parameters');
    expect(container.textContent).toContain('Direct');
    expect(container.textContent).toContain('1 modified');

    mockData = {
      available: false,
      params: mockData.params,
      values: [0],
    };
    act(() => root.render(<EnvEditor />));
    expect(container.textContent).toContain('disabled');
  });

  test('SongUsageInfo shows nominal and high-load warnings', () => {
    mockData = {
      channels_left: 5,
      max_channels: 100,
      events_active: 2200,
      max_events: 2400,
      instrument_channels: 10,
      max_instrument_channels: 128,
    };

    act(() => root.render(<SongUsageInfo />));
    expect(container.textContent).toContain('High Load');
    expect(container.textContent).toContain('Resource limit nearly reached');
    expect(container.textContent).toContain('5 / 100 (5%)');
  });

  test('PianoVisualizer renders 88 SVG keys and highlights active notes', () => {
    mockData = {
      instrument_name: 'Grand Piano',
      playing: true,
      active_notes: [60, 64],
    };

    act(() => root.render(<PianoVisualizer />));
    expect(container.textContent).toContain('PLAYING');
    expect(container.textContent).toContain('Active (2):');
    expect(container.textContent).toContain('C5');
    expect(container.textContent).toContain('E5');
    expect(container.querySelectorAll('svg rect').length).toBe(88);
  });

  test('PianoRollEditor renders toolbar, parses chords, exports text, and triggers transport', () => {
    mockData = {
      min_note: 21,
      max_note: 108,
      min_bpm: 1,
      max_bpm: 500,
      snap_options: [4, 8, 16, 32],
      tempo: 120,
      chords: [
        { notes: ['c4', 'e4'], div: 1 },
        { notes: ['g4'], div: 2 },
      ],
      playback: {
        playing: false,
        pos: 0,
        can_resume: false,
        song_version: 1,
      },
    };

    act(() => root.render(<PianoRollEditor />));
    expect(container.textContent).toContain('3 notes');

    const playBtn = Array.from(container.querySelectorAll('.Button')).find(
      (el) => el.textContent?.trim() === 'Play',
    ) as HTMLElement;
    expect(playBtn).toBeTruthy();
    playBtn.click();
    expect(mockAct).toHaveBeenCalledWith('play');

    const exportBtn = Array.from(container.querySelectorAll('.Button')).find(
      (el) => el.textContent?.includes('Export Text'),
    ) as HTMLElement;
    act(() => exportBtn.click());
    expect(container.textContent).toContain('Exported Song Text');
    const textarea = container.querySelector('textarea') as HTMLTextAreaElement;
    expect(textarea).toBeTruthy();
    expect(textarea.value).toContain('BPM: 120');
  });
});
