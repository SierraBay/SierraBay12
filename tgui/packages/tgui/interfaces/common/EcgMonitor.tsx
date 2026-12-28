import { useEffect, useRef } from 'react';

export type WaveformMode = 'ecg' | 'pleth' | 'resp';

const DEFAULT_WIDTH = 420;
const DEFAULT_HEIGHT = 82;
const SWEEP_PX_PER_SEC = 90;
const ERASE_GAP = 14;
const FADE_BANDS = 5;

type TraceState = {
  sweepX: number;
  history: (number | null)[];
  time: number;
  beatTime: number;
  skippedBeat: boolean;
  beatCount: number;
  lastFrameTime: number;
};

const computeEcgValue = (
  state: TraceState,
  rhythm: string,
  bpm: number,
  dt: number,
  infarct: number,
): number => {
  const noise = (Math.random() - 0.5) * 0.03;

  if (rhythm === 'Asystole' || bpm <= 0) {
    return noise * 0.4;
  }

  if (rhythm === 'Ventricular Fibrillation') {
    return (
      Math.sin(state.time * 35) * 0.25 +
      Math.sin(state.time * 63) * 0.15 +
      noise * 0.8
    );
  }

  const beatPeriod = 60 / bpm;
  state.beatTime += dt;

  if (state.beatTime >= beatPeriod) {
    state.beatTime %= beatPeriod;
    state.beatCount += 1;
    state.skippedBeat =
      rhythm === 'Heart Block' ? state.beatCount % 3 === 0 : false;
  }

  const t = state.beatTime;
  const stElev = infarct > 0 ? 0.45 * Math.min(infarct / 150, 1.2) : 0;
  let y = 0;

  if (t < 0.08) {
    y = 0.12 * Math.sin((Math.PI * t) / 0.08);
  } else if (t < 0.12) {
    y = 0;
  } else if (t < 0.14) {
    if (!state.skippedBeat) {
      y = -0.15 * Math.sin((Math.PI * (t - 0.12)) / 0.02);
    }
  } else if (t < 0.17) {
    if (!state.skippedBeat) {
      y = 1.0 * Math.sin((Math.PI * (t - 0.14)) / 0.03);
    }
  } else if (t < 0.2) {
    if (!state.skippedBeat) {
      y = -0.25 * Math.sin((Math.PI * (t - 0.17)) / 0.03);
    }
  } else if (t < 0.28) {
    if (stElev > 0 && !state.skippedBeat) {
      y = stElev * Math.sin((Math.PI * (t - 0.2)) / 0.23);
    }
  } else if (t < 0.43) {
    const tWave = 0.22 * Math.sin((Math.PI * (t - 0.28)) / 0.15);
    y =
      stElev > 0 && !state.skippedBeat
        ? stElev * Math.sin((Math.PI * (t - 0.2)) / 0.23) + tWave
        : tWave;
  }

  return y + noise * 0.2;
};

const computePlethValue = (
  state: TraceState,
  rhythm: string,
  bpm: number,
  oxygenation: number,
  dt: number,
): number => {
  if (
    bpm <= 0 ||
    rhythm === 'Asystole' ||
    rhythm === 'Ventricular Fibrillation' ||
    rhythm === 'Pulseless Electrical Activity'
  ) {
    return (Math.random() - 0.5) * 0.02;
  }

  const beatPeriod = 60 / bpm;
  state.beatTime = (state.beatTime + dt) % beatPeriod;
  const phase = state.beatTime / beatPeriod;
  const scale = Math.max(0.25, Math.min(1, oxygenation / 100));

  // Systolic peak + dicrotic notch
  let wave = 0;
  if (phase < 0.22) {
    wave = Math.sin((Math.PI * phase) / 0.22);
  } else if (phase < 0.55) {
    const p = (phase - 0.22) / 0.33;
    wave = 0.55 * (1 - p) + 0.18 * Math.sin(Math.PI * p);
  } else {
    wave = 0;
  }

  return (wave * 1.4 - 0.55) * scale;
};

const computeRespValue = (state: TraceState, breathing: string): number => {
  if (breathing === 'none') {
    return (Math.random() - 0.5) * 0.02;
  }
  const amp = breathing === 'shallow' ? 0.35 : 0.72;
  // ~15 breaths/min (0.25 Hz)
  return Math.sin(state.time * Math.PI * 0.5) * amp;
};

const drawTrace = (
  ctx: CanvasRenderingContext2D,
  state: TraceState,
  width: number,
  height: number,
  rgb: string,
) => {
  ctx.clearRect(0, 0, width, height);

  const midY = height / 2;
  const amp = height * 0.38;

  ctx.lineWidth = 1.8;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const activeSpan = width - ERASE_GAP;
  const bandSize = Math.ceil(activeSpan / FADE_BANDS);

  for (let band = 0; band < FADE_BANDS; band++) {
    const alpha = 0.25 + (0.75 * (band + 1)) / FADE_BANDS;
    ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(2)})`;
    ctx.beginPath();

    const startAge = activeSpan - band * bandSize;
    const endAge = Math.max(1, activeSpan - (band + 1) * bandSize);
    let started = false;

    for (let age = startAge; age >= endAge; age--) {
      const x = (state.sweepX - age + width) % width;
      const prevX = (x - 1 + width) % width;
      const val = state.history[x];

      if (val === null) {
        started = false;
        continue;
      }

      const y = midY - val * amp;
      if (!started || x < prevX) {
        ctx.moveTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
    }

    ctx.stroke();
  }
};

export const EcgMonitor = (props: {
  mode?: WaveformMode;
  rhythm?: string;
  bpm?: number;
  infarctProgress?: number;
  oxygenation?: number;
  breathing?: string;
  rgb?: string;
  height?: number;
}) => {
  const {
    mode = 'ecg',
    rhythm = 'Asystole',
    bpm = 0,
    infarctProgress = 0,
    oxygenation = 100,
    breathing = 'normal',
    rgb = '0, 230, 118',
    height = DEFAULT_HEIGHT,
  } = props;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const liveRef = useRef({
    mode,
    rhythm,
    bpm,
    infarctProgress,
    oxygenation,
    breathing,
    rgb,
    height,
  });
  liveRef.current = {
    mode,
    rhythm,
    bpm,
    infarctProgress,
    oxygenation,
    breathing,
    rgb,
    height,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const state: TraceState = {
      sweepX: 0,
      history: new Array<number | null>(DEFAULT_WIDTH).fill(0),
      time: 0,
      beatTime: 0,
      skippedBeat: false,
      beatCount: 0,
      lastFrameTime: performance.now(),
    };

    let frameId = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - state.lastFrameTime) / 1000, 0.1);
      state.lastFrameTime = now;
      state.time += dt;

      const current = liveRef.current;
      const step = Math.max(1, Math.round(dt * SWEEP_PX_PER_SEC));

      for (let i = 0; i < ERASE_GAP; i++) {
        state.history[(state.sweepX + step + i) % DEFAULT_WIDTH] = null;
      }

      let val = 0;
      if (current.mode === 'pleth') {
        val = computePlethValue(
          state,
          current.rhythm,
          current.bpm,
          current.oxygenation,
          dt,
        );
      } else if (current.mode === 'resp') {
        val = computeRespValue(state, current.breathing);
      } else {
        val = computeEcgValue(
          state,
          current.rhythm,
          current.bpm,
          dt,
          current.infarctProgress,
        );
      }

      for (let s = 0; s < step; s++) {
        state.history[(state.sweepX + s) % DEFAULT_WIDTH] = val;
      }
      state.sweepX = (state.sweepX + step) % DEFAULT_WIDTH;

      drawTrace(ctx, state, DEFAULT_WIDTH, current.height, current.rgb);
      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={DEFAULT_WIDTH}
      height={height}
      style={{ display: 'block', width: '100%', height: `${height}px` }}
    />
  );
};
