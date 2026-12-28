import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Button,
  Modal,
  NumberInput,
  Section,
  Stack,
  TextArea,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import {
  isBlackKey,
  MIDI_MAX,
  MIDI_MIN,
  midiToNote,
} from './common/synthesizedInstruments';

type ChordEntry = {
  notes?: string[];
  div?: number;
};

type PianoRollNote = {
  pitch: number;
  time: number;
  duration: number;
};

type PianoRollData = {
  min_note?: number;
  max_note?: number;
  min_bpm?: number;
  max_bpm?: number;
  snap_options?: number[];
  tempo?: number;
  chords?: ChordEntry[];
  playback?: {
    playing?: boolean;
    pos?: number;
    can_resume?: boolean;
    song_version?: number;
  };
};

type SelectionBox = {
  left: number;
  top: number;
  width: number;
  height: number;
};

const CELL_HEIGHT = 20;
const CELL_WIDTH = 40;
const RESIZE_EDGE_WIDTH = 8;
const CHUNK_SIZE = 1800;

const NOTE_MAP: Record<string, number> = {
  c: 0,
  d: 2,
  e: 4,
  f: 5,
  g: 7,
  a: 9,
  b: 11,
};

const ACCIDENTAL_MAP: Record<string, number> = {
  '#': 1,
  b: -1,
  n: 0,
  s: 1,
};

const parseChordsToNotes = (
  chords: ChordEntry[],
  minNote: number,
  maxNote: number,
): PianoRollNote[] => {
  const lastOctaves: Record<string, number> = {
    c: 3,
    d: 3,
    e: 3,
    f: 3,
    g: 3,
    a: 3,
    b: 3,
  };
  let time = 0;
  const parsed: PianoRollNote[] = [];

  for (const chord of chords) {
    const div = chord.div && chord.div > 0 ? chord.div : 1;
    const duration = 1 / div;
    if (Array.isArray(chord.notes)) {
      const uniquePitches = new Set<number>();
      for (const raw of chord.notes) {
        if (!raw) {
          continue;
        }
        const lower = raw.toLowerCase();
        const name = lower.charAt(0);
        if (!(name in NOTE_MAP)) {
          continue;
        }
        let accidental = 0;
        let octIdx = 1;
        const ch2 = lower.charAt(1);
        if (ch2 in ACCIDENTAL_MAP) {
          accidental = ACCIDENTAL_MAP[ch2];
          octIdx = 2;
        }
        const octStr = lower.substring(octIdx);
        let octave = lastOctaves[name];
        const octNum = parseInt(octStr, 10);
        if (octStr && Number.isFinite(octNum)) {
          octave = octNum;
          lastOctaves[name] = octNum;
        }
        const pitch = octave * 12 + NOTE_MAP[name] + accidental;
        if (pitch >= minNote && pitch <= maxNote) {
          uniquePitches.add(pitch);
        }
      }
      uniquePitches.forEach((pitch) => {
        parsed.push({ pitch, time, duration });
      });
    }
    time += duration;
  }

  return parsed;
};

const generateSongText = (notes: PianoRollNote[], tempo: number): string => {
  const timePointSet = new Set<string>();
  for (const n of notes) {
    timePointSet.add(n.time.toFixed(3));
    timePointSet.add((n.time + n.duration).toFixed(3));
  }
  const sortedTimes = Array.from(timePointSet)
    .map(parseFloat)
    .sort((a, b) => a - b);

  let fullText = `BPM: ${tempo}\n`;
  let currentLine = '';

  for (let i = 0; i < sortedTimes.length - 1; i++) {
    const start = sortedTimes[i];
    const end = sortedTimes[i + 1];
    const dur = end - start;
    if (dur < 0.001) {
      continue;
    }
    const activeNotes: string[] = [];
    const seen = new Set<string>();
    for (const n of notes) {
      if (start >= n.time - 0.005 && start < n.time + n.duration - 0.005) {
        const noteStr = midiToNote(n.pitch);
        if (!seen.has(noteStr)) {
          activeNotes.push(noteStr);
          seen.add(noteStr);
        }
      }
    }
    activeNotes.sort();
    const currCh = activeNotes.join('-');
    const divisor = 1 / dur;
    const divisorText =
      Math.abs(divisor - 1) > 0.01
        ? `/${divisor.toFixed(2).replace(/\.00$/, '')}`
        : '';
    const sliceText = `${currCh}${divisorText}`;
    const extraChar = currentLine === '' ? 0 : 1;
    if (currentLine.length + sliceText.length + extraChar > 49) {
      fullText += `${currentLine}\n`;
      currentLine = sliceText;
    } else {
      currentLine += (currentLine === '' ? '' : ',') + sliceText;
    }
  }
  fullText += currentLine;
  return fullText;
};

export const PianoRollEditor = () => {
  const { act, data } = useBackend<PianoRollData>();

  const minNote = data.min_note ?? MIDI_MIN;
  const maxNote = data.max_note ?? MIDI_MAX;
  const minBpm = data.min_bpm ?? 1;
  const maxBpm = data.max_bpm ?? 500;
  const totalNotes = Math.max(1, maxNote - minNote + 1);
  const snapOptions =
    Array.isArray(data.snap_options) && data.snap_options.length > 0
      ? data.snap_options
      : [4, 8, 16, 32];

  const [snap, setSnap] = useState(16);
  const [tempo, setTempo] = useState<number>(data.tempo ?? 120);
  const [selectedCount, setSelectedCount] = useState(0);
  const [noteCount, setNoteCount] = useState(0);
  const [historyCount, setHistoryCount] = useState(0);
  const [saveProgress, setSaveProgress] = useState<string | null>(null);
  const [exportText, setExportText] = useState<string | null>(null);
  const [selectionBox, setSelectionBox] = useState<SelectionBox | null>(null);
  const [cursorStyle, setCursorStyle] = useState('default');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const sidebarInnerRef = useRef<HTMLDivElement | null>(null);

  const notesRef = useRef<PianoRollNote[]>([]);
  const selectedRef = useRef<number[]>([]);
  const historyRef = useRef<PianoRollNote[][]>([]);
  const songVersionRef = useRef<number>(-1);
  const initializedRef = useRef(false);
  const tempoRef = useRef(tempo);
  const snapRef = useRef(snap);

  const playingRef = useRef(false);
  const playbackPosRef = useRef(0);
  const lastFrameTimeRef = useRef(0);

  const interactionRef = useRef<{
    mode: 'none' | 'drag' | 'resize' | 'select';
    startPitch: number;
    startTime: number;
    pivotIndex: number;
    offsets: Array<{ pitch: number; time: number }>;
    selX1: number;
    selY1: number;
  }>({
    mode: 'none',
    startPitch: 0,
    startTime: 0,
    pivotIndex: -1,
    offsets: [],
    selX1: 0,
    selY1: 0,
  });

  const saveTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  tempoRef.current = tempo;
  snapRef.current = snap;

  const sidebarKeys = useMemo(() => {
    const keys: Array<{ pitch: number; isBlack: boolean; name: string }> = [];
    for (let i = maxNote; i >= minNote; i--) {
      keys.push({
        pitch: i,
        isBlack: isBlackKey(i),
        name: midiToNote(i),
      });
    }
    return keys;
  }, [minNote, maxNote]);

  const updateCanvasSize = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    let maxT = 200;
    for (const n of notesRef.current) {
      const nEnd = n.time + n.duration;
      if (nEnd > maxT) {
        maxT = nEnd;
      }
    }
    const targetWidth = (maxT + 16) * CELL_WIDTH;
    const targetHeight = totalNotes * CELL_HEIGHT;
    if (canvas.width !== targetWidth) {
      canvas.width = targetWidth;
    }
    if (canvas.height !== targetHeight) {
      canvas.height = targetHeight;
    }
  }, [totalNotes]);

  const pushHistory = useCallback(() => {
    const clone = notesRef.current.map((n) => ({ ...n }));
    historyRef.current.push(clone);
    if (historyRef.current.length > 50) {
      historyRef.current.shift();
    }
    setHistoryCount(historyRef.current.length);
  }, []);

  const handleUndo = useCallback(() => {
    const prev = historyRef.current.pop();
    if (!prev) {
      return;
    }
    notesRef.current = prev;
    selectedRef.current = [];
    setSelectedCount(0);
    setNoteCount(prev.length);
    setHistoryCount(historyRef.current.length);
    updateCanvasSize();
  }, [updateCanvasSize]);

  const handleDeleteSelected = useCallback(() => {
    if (selectedRef.current.length === 0) {
      return;
    }
    pushHistory();
    const toRemove = new Set(selectedRef.current);
    notesRef.current = notesRef.current.filter((_, idx) => !toRemove.has(idx));
    selectedRef.current = [];
    setSelectedCount(0);
    setNoteCount(notesRef.current.length);
    updateCanvasSize();
  }, [pushHistory, updateCanvasSize]);

  const handleSave = useCallback(() => {
    const fullText = generateSongText(notesRef.current, tempoRef.current);
    saveTimersRef.current.forEach((t) => clearTimeout(t));
    saveTimersRef.current = [];

    if (fullText.length <= CHUNK_SIZE) {
      setSaveProgress('SAVING...');
      act('save', { text: fullText, tempo: tempoRef.current });
      const doneTimer = setTimeout(() => setSaveProgress(null), 500);
      saveTimersRef.current.push(doneTimer);
      return;
    }

    const chunks: string[] = [];
    for (let i = 0; i < fullText.length; i += CHUNK_SIZE) {
      chunks.push(fullText.substring(i, i + CHUNK_SIZE));
    }

    const sendChunk = (idx: number) => {
      if (idx >= chunks.length) {
        setSaveProgress('COMMITTING...');
        const commitTimer = setTimeout(() => {
          act('save_commit', { tempo: tempoRef.current });
          setSaveProgress(null);
        }, 300);
        saveTimersRef.current.push(commitTimer);
        return;
      }
      setSaveProgress(`${Math.round((idx / chunks.length) * 100)}%`);
      act('save_chunk', {
        idx,
        total: chunks.length,
        data: chunks[idx],
      });
      const nextTimer = setTimeout(() => sendChunk(idx + 1), 150);
      saveTimersRef.current.push(nextTimer);
    };

    sendChunk(0);
  }, [act]);

  const handleExport = useCallback(() => {
    setExportText(generateSongText(notesRef.current, tempoRef.current));
  }, []);

  // Sync incoming chords on initial mount or remote song_version change
  useEffect(() => {
    const incomingVersion = data.playback?.song_version ?? 0;
    const incomingChords = Array.isArray(data.chords) ? data.chords : null;

    if (
      incomingChords &&
      (!initializedRef.current || incomingVersion > songVersionRef.current)
    ) {
      initializedRef.current = true;
      songVersionRef.current = incomingVersion;
      notesRef.current = parseChordsToNotes(incomingChords, minNote, maxNote);
      selectedRef.current = [];
      setSelectedCount(0);
      setNoteCount(notesRef.current.length);
      if (typeof data.tempo === 'number' && data.tempo > 0) {
        setTempo(data.tempo);
      }
      updateCanvasSize();
    }
  }, [
    data.chords,
    data.playback?.song_version,
    data.tempo,
    minNote,
    maxNote,
    updateCanvasSize,
  ]);

  // Sync authoritative server playback state
  useEffect(() => {
    const pb = data.playback;
    if (!pb) {
      return;
    }
    const serverPlaying = Boolean(pb.playing);
    const serverPos = typeof pb.pos === 'number' ? pb.pos : 0;

    if (!playingRef.current && serverPlaying) {
      playbackPosRef.current = serverPos;
    } else if (serverPlaying) {
      const diff = playbackPosRef.current - serverPos;
      if (Math.abs(diff) > 2.0) {
        playbackPosRef.current = serverPos;
      } else if (diff > 0.1) {
        playbackPosRef.current -= diff * 0.2;
      }
    } else {
      const wasNonZero = playbackPosRef.current !== 0;
      playbackPosRef.current = serverPos;
      if (serverPos === 0 && wasNonZero && gridRef.current) {
        gridRef.current.scrollLeft = 0;
      }
    }
    playingRef.current = serverPlaying;
  }, [data.playback]);

  // Cleanup pending chunk save timers on unmount
  useEffect(() => {
    return () => {
      saveTimersRef.current.forEach((t) => clearTimeout(t));
      saveTimersRef.current = [];
    };
  }, []);

  // High-frequency canvas render loop
  useEffect(() => {
    let frameId = 0;

    const renderFrame = (now: number) => {
      const canvas = canvasRef.current;
      const grid = gridRef.current;
      const ctx = canvas?.getContext('2d');

      if (canvas && grid && ctx) {
        if (lastFrameTimeRef.current === 0) {
          lastFrameTimeRef.current = now;
        }
        const dt = (now - lastFrameTimeRef.current) / 1000;
        lastFrameTimeRef.current = now;

        if (playingRef.current) {
          playbackPosRef.current += dt * (tempoRef.current / 60);
        }

        let viewL = grid.scrollLeft;
        let viewR = viewL + grid.clientWidth;
        const viewT = grid.scrollTop;
        const viewB = viewT + grid.clientHeight;

        ctx.clearRect(viewL, viewT, grid.clientWidth, grid.clientHeight);

        // Background pitch rows shading (black keys darker)
        for (let row = 0; row < totalNotes; row++) {
          const y = row * CELL_HEIGHT;
          if (y + CELL_HEIGHT < viewT || y > viewB) {
            continue;
          }
          const pitch = maxNote - row;
          ctx.fillStyle = isBlackKey(pitch) ? '#151921' : '#1d222c';
          ctx.fillRect(viewL, y, grid.clientWidth, CELL_HEIGHT);
        }

        // Horizontal grid lines
        ctx.strokeStyle = '#2d3544';
        ctx.lineWidth = 1;
        for (let i = 0; i <= totalNotes; i++) {
          const y = i * CELL_HEIGHT;
          if (y >= viewT && y <= viewB) {
            ctx.beginPath();
            ctx.moveTo(viewL, y);
            ctx.lineTo(viewR, y);
            ctx.stroke();
          }
        }

        // Vertical grid lines
        const startBeat = Math.floor(viewL / CELL_WIDTH);
        const endBeat = Math.ceil(viewR / CELL_WIDTH);
        for (let i = startBeat; i <= endBeat; i++) {
          const x = i * CELL_WIDTH;
          ctx.strokeStyle = i % 4 === 0 ? '#4d5b73' : '#2f3747';
          ctx.beginPath();
          ctx.moveTo(x, viewT);
          ctx.lineTo(x, viewB);
          ctx.stroke();

          ctx.strokeStyle = '#232936';
          for (let sub = 1; sub < 4; sub++) {
            const sx = x + sub * (CELL_WIDTH / 4);
            if (sx >= viewL && sx <= viewR) {
              ctx.beginPath();
              ctx.moveTo(sx, viewT);
              ctx.lineTo(sx, viewB);
              ctx.stroke();
            }
          }
        }

        // Notes
        const selectedSet = new Set(selectedRef.current);
        const isDragging = interactionRef.current.mode === 'drag';
        for (let i = 0; i < notesRef.current.length; i++) {
          const n = notesRef.current[i];
          const x = n.time * CELL_WIDTH;
          const w = Math.max(4, n.duration * CELL_WIDTH);
          if (x + w < viewL || x > viewR) {
            continue;
          }
          const y = (maxNote - n.pitch) * CELL_HEIGHT;
          if (y + CELL_HEIGHT < viewT || y > viewB) {
            continue;
          }
          const isSelected = selectedSet.has(i);
          ctx.fillStyle = isSelected ? '#ffaa00' : '#00aaff';
          ctx.strokeStyle = isSelected ? '#ffe599' : '#d8f3ff';
          ctx.fillRect(x + 1, y + 1, w - 2, CELL_HEIGHT - 2);
          ctx.strokeRect(x + 1, y + 1, w - 2, CELL_HEIGHT - 2);
          if (!isDragging) {
            ctx.fillStyle = 'rgba(255,255,255,0.35)';
            ctx.fillRect(x + w - 4, y + 1, 3, CELL_HEIGHT - 2);
          }
        }

        // Playhead
        if (playingRef.current || playbackPosRef.current >= 0) {
          const phX = playbackPosRef.current * CELL_WIDTH;
          if (playingRef.current) {
            const rightMargin = 80;
            if (phX > viewL + grid.clientWidth - rightMargin || phX < viewL) {
              grid.scrollLeft = Math.max(0, phX - grid.clientWidth * 0.2);
              viewL = grid.scrollLeft;
              viewR = viewL + grid.clientWidth;
            }
          }
          if (phX >= viewL && phX <= viewR) {
            ctx.strokeStyle = '#ff2a55';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(phX, viewT);
            ctx.lineTo(phX, viewB);
            ctx.stroke();

            ctx.fillStyle = '#ff2a55';
            ctx.beginPath();
            ctx.moveTo(phX - 6, viewT);
            ctx.lineTo(phX + 6, viewT);
            ctx.lineTo(phX, viewT + 8);
            ctx.fill();
            ctx.lineWidth = 1;
          }
        }
      }

      frameId = requestAnimationFrame(renderFrame);
    };

    updateCanvasSize();
    frameId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(frameId);
  }, [maxNote, totalNotes, updateCanvasSize]);

  const getNoteAt = useCallback(
    (x: number, y: number): { index: number; onEdge: boolean } | null => {
      for (let i = notesRef.current.length - 1; i >= 0; i--) {
        const n = notesRef.current[i];
        const nx = n.time * CELL_WIDTH;
        const ny = (maxNote - n.pitch) * CELL_HEIGHT;
        const nw = n.duration * CELL_WIDTH;
        if (x >= nx && x <= nx + nw && y >= ny && y <= ny + CELL_HEIGHT) {
          return {
            index: i,
            onEdge: x >= nx + nw - RESIZE_EDGE_WIDTH,
          };
        }
      }
      return null;
    },
    [maxNote],
  );

  // Global mouse move/up & keyboard shortcuts
  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      const canvas = canvasRef.current;
      const grid = gridRef.current;
      if (!canvas || !grid) {
        return;
      }
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const inter = interactionRef.current;

      if (inter.mode === 'resize') {
        const pivot = notesRef.current[inter.pivotIndex];
        if (!pivot) {
          return;
        }
        const time = x / CELL_WIDTH;
        const snapDiv = snapRef.current / 4;
        const newDuration = Math.max(
          1 / snapDiv,
          Math.ceil((time - pivot.time) * snapDiv) / snapDiv,
        );
        const delta = newDuration - pivot.duration;
        if (Math.abs(delta) > 0.001) {
          for (const idx of selectedRef.current) {
            const n = notesRef.current[idx];
            if (n) {
              n.duration = Math.max(1 / snapDiv, n.duration + delta);
            }
          }
          updateCanvasSize();
        }
      } else if (inter.mode === 'drag') {
        const pitch = maxNote - Math.floor(y / CELL_HEIGHT);
        const time = x / CELL_WIDTH;
        const snapDiv = snapRef.current / 4;
        const deltaP = pitch - inter.startPitch;
        const deltaT = Math.floor((time - inter.startTime) * snapDiv) / snapDiv;
        for (let i = 0; i < selectedRef.current.length; i++) {
          const idx = selectedRef.current[i];
          const sn = notesRef.current[idx];
          const off = inter.offsets[i];
          if (sn && off) {
            sn.pitch = Math.max(
              minNote,
              Math.min(maxNote, inter.startPitch + deltaP + off.pitch),
            );
            sn.time = Math.max(0, inter.startTime + deltaT + off.time);
          }
        }
        updateCanvasSize();
      } else if (inter.mode === 'select') {
        const gRect = grid.getBoundingClientRect();
        const x2 = e.clientX - gRect.left + grid.scrollLeft;
        const y2 = e.clientY - gRect.top + grid.scrollTop;
        const left = Math.min(inter.selX1, x2);
        const top = Math.min(inter.selY1, y2);
        const width = Math.abs(inter.selX1 - x2);
        const height = Math.abs(inter.selY1 - y2);
        setSelectionBox({ left, top, width, height });

        const picked: number[] = [];
        for (let i = 0; i < notesRef.current.length; i++) {
          const n = notesRef.current[i];
          const nx = n.time * CELL_WIDTH;
          const ny = (maxNote - n.pitch) * CELL_HEIGHT;
          if (
            nx >= left &&
            nx <= left + width &&
            ny >= top &&
            ny <= top + height
          ) {
            picked.push(i);
          }
        }
        selectedRef.current = picked;
        setSelectedCount(picked.length);
      } else {
        const hit = getNoteAt(x, y);
        setCursorStyle(
          hit && hit.onEdge ? 'ew-resize' : hit ? 'pointer' : 'default',
        );
      }
    };

    const onMouseUp = () => {
      if (interactionRef.current.mode !== 'none') {
        interactionRef.current.mode = 'none';
        setSelectionBox(null);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (e.ctrlKey && e.key.toLowerCase() === 'z') {
        if (!isTyping) {
          e.preventDefault();
          handleUndo();
        }
        return;
      }
      if (e.ctrlKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
        return;
      }
      if (!isTyping && (e.key === 'Delete' || e.key === 'Backspace')) {
        if (selectedRef.current.length > 0) {
          e.preventDefault();
          handleDeleteSelected();
        }
      }
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [
    getNoteAt,
    handleDeleteSelected,
    handleSave,
    handleUndo,
    maxNote,
    minNote,
    updateCanvasSize,
  ]);

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const grid = gridRef.current;
    if (!canvas || !grid) {
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const pitch = Math.max(
      minNote,
      Math.min(maxNote, maxNote - Math.floor(y / CELL_HEIGHT)),
    );
    const time = Math.max(0, x / CELL_WIDTH);
    const hit = getNoteAt(x, y);

    if (e.shiftKey) {
      const gRect = grid.getBoundingClientRect();
      interactionRef.current = {
        mode: 'select',
        startPitch: pitch,
        startTime: time,
        pivotIndex: -1,
        offsets: [],
        selX1: e.clientX - gRect.left + grid.scrollLeft,
        selY1: e.clientY - gRect.top + grid.scrollTop,
      };
      selectedRef.current = [];
      setSelectedCount(0);
    } else if (hit) {
      const alreadySelected = selectedRef.current.includes(hit.index);
      if (!alreadySelected) {
        if (!e.ctrlKey) {
          selectedRef.current = [hit.index];
        } else {
          selectedRef.current = [...selectedRef.current, hit.index];
        }
        setSelectedCount(selectedRef.current.length);
      }
      pushHistory();
      if (hit.onEdge) {
        interactionRef.current = {
          mode: 'resize',
          startPitch: pitch,
          startTime: time,
          pivotIndex: hit.index,
          offsets: [],
          selX1: 0,
          selY1: 0,
        };
      } else {
        const offsets = selectedRef.current.map((idx) => ({
          pitch: notesRef.current[idx].pitch - pitch,
          time: notesRef.current[idx].time - time,
        }));
        interactionRef.current = {
          mode: 'drag',
          startPitch: pitch,
          startTime: time,
          pivotIndex: -1,
          offsets,
          selX1: 0,
          selY1: 0,
        };
      }
    } else {
      pushHistory();
      const snapDiv = snapRef.current / 4;
      const snappedTime = Math.floor(time * snapDiv) / snapDiv;
      const defaultDur = snapRef.current === 4 ? 1 : 1 / snapDiv;
      notesRef.current.push({ pitch, time: snappedTime, duration: defaultDur });
      selectedRef.current = [notesRef.current.length - 1];
      setSelectedCount(1);
      setNoteCount(notesRef.current.length);
      updateCanvasSize();
    }
  };

  const handleGridScroll = () => {
    if (gridRef.current && sidebarInnerRef.current) {
      sidebarInnerRef.current.style.marginTop = `${-gridRef.current.scrollTop}px`;
    }
  };

  const playing = Boolean(data.playback?.playing);

  return (
    <Window width={1160} height={700}>
      <Window.Content>
        {saveProgress !== null && (
          <Modal width="320px" style={{ padding: '20px', textAlign: 'center' }}>
            <Box bold fontSize="16px" color="blue" mb={1}>
              SAVING COMPOSITION...
            </Box>
            <Box fontSize="13px">{saveProgress}</Box>
          </Modal>
        )}

        {exportText !== null && (
          <Modal width="580px" style={{ padding: '12px' }}>
            <Section
              title="Exported Song Text"
              buttons={
                <Button
                  icon="times"
                  content="Close"
                  onClick={() => setExportText(null)}
                />
              }
            >
              <Stack vertical g={0.8}>
                <Stack.Item>
                  <TextArea
                    fluid
                    height="300px"
                    value={exportText}
                    style={{ fontFamily: 'Consolas, monospace' }}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Stack justify="flex-end">
                    <Stack.Item>
                      <Button
                        content="Close"
                        onClick={() => setExportText(null)}
                      />
                    </Stack.Item>
                  </Stack>
                </Stack.Item>
              </Stack>
            </Section>
          </Modal>
        )}

        <Stack vertical fill g={0.4}>
          <Stack.Item>
            <Section>
              <Stack align="center" wrap g={0.6}>
                <Stack.Item>
                  <Button
                    icon="save"
                    color="good"
                    content="Save"
                    tooltip="Save composition (Ctrl+S)"
                    onClick={handleSave}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="undo"
                    disabled={historyCount === 0}
                    content="Undo"
                    tooltip="Undo last edit (Ctrl+Z)"
                    onClick={handleUndo}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="trash"
                    color="bad"
                    disabled={selectedCount === 0}
                    content={
                      selectedCount > 0
                        ? `Delete (${selectedCount})`
                        : 'Delete Selected'
                    }
                    onClick={handleDeleteSelected}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="file-export"
                    content="Export Text"
                    onClick={handleExport}
                  />
                </Stack.Item>

                <Stack.Item>
                  <Stack align="center" g={0.3}>
                    <Stack.Item>
                      <Box color="label" fontSize="11px" ml={0.6}>
                        Snap:
                      </Box>
                    </Stack.Item>
                    {snapOptions.map((opt) => (
                      <Stack.Item key={opt}>
                        <Button
                          compact
                          selected={snap === opt}
                          content={`1/${opt}`}
                          onClick={() => setSnap(opt)}
                        />
                      </Stack.Item>
                    ))}
                  </Stack>
                </Stack.Item>

                <Stack.Item>
                  <Stack align="center" g={0.3}>
                    <Stack.Item>
                      <Box color="label" fontSize="11px" ml={0.6}>
                        BPM:
                      </Box>
                    </Stack.Item>
                    <Stack.Item>
                      <NumberInput
                        width="62px"
                        value={tempo}
                        minValue={minBpm}
                        maxValue={maxBpm}
                        step={1}
                        onChange={(val) => {
                          if (Number.isFinite(val) && val >= minBpm) {
                            setTempo(Math.min(maxBpm, Math.round(val)));
                          }
                        }}
                      />
                    </Stack.Item>
                  </Stack>
                </Stack.Item>

                <Stack.Item grow />

                <Stack.Item>
                  <Stack align="center" g={0.4}>
                    <Stack.Item>
                      <Box color="label" fontSize="11px" mr={0.4}>
                        {noteCount} notes
                      </Box>
                    </Stack.Item>
                    <Stack.Item>
                      {playing ? (
                        <Button
                          icon="pause"
                          color="average"
                          content="Pause"
                          onClick={() => act('pause')}
                        />
                      ) : (
                        <Button
                          icon="play"
                          color="good"
                          content={
                            data.playback?.can_resume ? 'Resume' : 'Play'
                          }
                          onClick={() => act('play')}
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
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          <Stack.Item grow minHeight={0}>
            <Box
              style={{
                display: 'flex',
                width: '100%',
                height: '100%',
                background: '#171b22',
                border: '1px solid #303948',
                overflow: 'hidden',
                userSelect: 'none',
              }}
            >
              <Box
                style={{
                  width: '72px',
                  background: '#222730',
                  borderRight: '2px solid #3c4657',
                  overflow: 'hidden',
                  flexShrink: 0,
                  position: 'relative',
                }}
              >
                <div ref={sidebarInnerRef}>
                  {sidebarKeys.map((key) => (
                    <div
                      key={key.pitch}
                      style={{
                        height: `${CELL_HEIGHT}px`,
                        display: 'flex',
                        alignItems: 'center',
                        paddingLeft: '6px',
                        boxSizing: 'border-box',
                        fontSize: '10px',
                        fontFamily: 'Consolas, monospace',
                        fontWeight: key.pitch % 12 === 0 ? 700 : 400,
                        background: key.isBlack ? '#323844' : '#e8edf2',
                        color: key.isBlack ? '#d0d7e2' : '#24292f',
                        borderBottom: '1px solid #444d5d',
                      }}
                    >
                      {key.name}
                    </div>
                  ))}
                </div>
              </Box>

              <div
                ref={gridRef}
                onScroll={handleGridScroll}
                style={{
                  flex: 1,
                  overflow: 'auto',
                  background: '#141820',
                  position: 'relative',
                }}
              >
                {selectionBox && (
                  <div
                    style={{
                      position: 'absolute',
                      left: `${selectionBox.left}px`,
                      top: `${selectionBox.top}px`,
                      width: `${selectionBox.width}px`,
                      height: `${selectionBox.height}px`,
                      border: '1px dashed #00aaff',
                      background: 'rgba(0, 170, 255, 0.2)',
                      pointerEvents: 'none',
                      zIndex: 10,
                    }}
                  />
                )}
                <canvas
                  ref={canvasRef}
                  style={{ display: 'block', cursor: cursorStyle }}
                  onMouseDown={handleCanvasMouseDown}
                />
              </div>
            </Box>
          </Stack.Item>

          <Stack.Item>
            <Box color="label" fontSize="10px" px={0.4}>
              Click empty cell to add note | Drag to move | Drag right edge to
              resize | Ctrl+Click multi-select | Shift+Drag box-select | Ctrl+Z
              undo | Ctrl+S save | Del delete
            </Box>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
