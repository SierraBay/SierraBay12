import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Input } from 'tgui-core/components';

import { useBackend } from '../../../backend';
import { CsButton } from '../components/Common';
import type { CharacterSetupData } from '../types';
import { OverlayModal } from './OverlayModal';
import {
  STARMAP_BORDERS,
  STARMAP_EXTRA_STARS,
  STARMAP_FACTION_META,
  STARMAP_GATEWAYS_ACTIVE,
  STARMAP_GATEWAYS_CLOSED,
  STARMAP_RANGE_RINGS,
  STARMAP_SECTOR_LABELS,
  STARMAP_SOL_ORIGIN,
  STARMAP_SYSTEMS,
  STARMAP_TERRITORIES,
  STARMAP_VIEWBOX,
  type StarMapFactionId,
  type StarMapNode,
  type StarMapNodeKind,
} from './starmapData';

type ViewBox = { x: number; y: number; w: number; h: number };
type FactionFilter = 'all' | Exclude<StarMapFactionId, 'forbidden' | 'neutral'>;

type LayerState = {
  grid: boolean;
  borders: boolean;
  gateways: boolean;
  minor: boolean;
  labels: boolean;
};

const MIN_ZOOM = 0.9;
const MAX_ZOOM = 6;
const LY_PER_UNIT = 0.1;

const FACTION_KEYS = Object.keys(STARMAP_FACTION_META) as Exclude<
  StarMapFactionId,
  'forbidden' | 'neutral'
>[];

const FACTION_COLOR: Record<StarMapFactionId, string> = {
  scg: STARMAP_FACTION_META.scg.color,
  gcc: STARMAP_FACTION_META.gcc.color,
  frontier: STARMAP_FACTION_META.frontier.color,
  tajara: STARMAP_FACTION_META.tajara.color,
  skrell: STARMAP_FACTION_META.skrell.color,
  resomi: STARMAP_FACTION_META.resomi.color,
  pu: STARMAP_FACTION_META.pu.color,
  vox: STARMAP_FACTION_META.vox.color,
  unathi: STARMAP_FACTION_META.unathi.color,
  forbidden: '#8e3b3b',
  neutral: '#707d8c',
};

const NODE_DOT_COLOR: Record<StarMapNodeKind, string> = {
  hub: '#dce6f2',
  colony: '#a6bad0',
  frontier: '#759d84',
  hazard: '#b87f4f',
  special: '#b45a5a',
  minor: '#7f8fa3',
};

const GRID_COORDS: number[] = [];
for (let c = 0; c <= 1200; c += 100) {
  GRID_COORDS.push(c);
}

const formatLy = (node: { x: number; y: number }) => {
  const dist = Math.hypot(
    node.x - STARMAP_SOL_ORIGIN.x,
    node.y - STARMAP_SOL_ORIGIN.y,
  );
  return dist < 2 ? '0.0 LY' : `${(dist * LY_PER_UNIT).toFixed(1)} LY`;
};

const nodeMatchesFaction = (
  node: StarMapNode,
  filter: FactionFilter,
  infoFaction?: string,
) => {
  if (filter === 'all') return true;
  if (infoFaction) {
    const allowed = STARMAP_FACTION_META[filter].match;
    if (allowed.includes(infoFaction)) return true;
    return false;
  }
  return node.group === filter;
};

const computeFitViewBox = (aspect: number): ViewBox => {
  const pad = 28;
  const baseW = STARMAP_VIEWBOX.width + pad * 2;
  const baseH = STARMAP_VIEWBOX.height + pad * 2;
  const baseAspect = baseW / baseH;
  const safeAspect = Number.isFinite(aspect) && aspect > 0.2 ? aspect : baseAspect;
  if (safeAspect >= baseAspect) {
    const w = baseH * safeAspect;
    return {
      x: STARMAP_VIEWBOX.x - pad - (w - baseW) / 2,
      y: STARMAP_VIEWBOX.y - pad,
      w,
      h: baseH,
    };
  }
  const h = baseW / safeAspect;
  return {
    x: STARMAP_VIEWBOX.x - pad,
    y: STARMAP_VIEWBOX.y - pad - (h - baseH) / 2,
    w: baseW,
    h,
  };
};

const clampViewBox = (vb: ViewBox, fit: ViewBox): ViewBox => {
  const minW = fit.w / MAX_ZOOM;
  const maxW = fit.w / MIN_ZOOM;
  const w = Math.max(minW, Math.min(maxW, vb.w));
  const h = w * (fit.h / fit.w);
  const cxMin = STARMAP_VIEWBOX.x - 160;
  const cxMax = STARMAP_VIEWBOX.x + STARMAP_VIEWBOX.width + 160;
  const cyMin = STARMAP_VIEWBOX.y - 160;
  const cyMax = STARMAP_VIEWBOX.y + STARMAP_VIEWBOX.height + 160;
  const cx = Math.max(cxMin, Math.min(cxMax, vb.x + w / 2));
  const cy = Math.max(cyMin, Math.min(cyMax, vb.y + h / 2));
  return { x: cx - w / 2, y: cy - h / 2, w, h };
};

export const StarMapModal = (props: { onClose: () => void }) => {
  const { act, data } = useBackend<CharacterSetupData>();
  const { onClose } = props;

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const sizeRef = useRef({ w: 860, h: 640 });
  const fitRef = useRef<ViewBox>(computeFitViewBox(860 / 640));
  const vbRef = useRef<ViewBox>(fitRef.current);
  const dragRef = useRef({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    startVbX: 0,
    startVbY: 0,
  });

  const curSys = data.starmap?.currentSystem || '';
  const curHome = data.starmap?.currentHomeworld || '';
  const availSystems = data.starmap?.availableSystems || {};
  const planetsBySystem = data.starmap?.planetsBySystem || {};
  const starmapInfo = data.starmapInfo || {};

  const [zoom, setZoom] = useState(1);
  const [dragging, setDragging] = useState(false);
  const [pinnedKey, setPinnedKey] = useState<string>(curSys || 'Sol');
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [factionFilter, setFactionFilter] = useState<FactionFilter>('all');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [panelTab, setPanelTab] = useState<'dossier' | 'list'>('dossier');
  const [layers, setLayers] = useState<LayerState>({
    grid: true,
    borders: true,
    gateways: true,
    minor: true,
    labels: true,
  });

  const applyViewBox = useCallback((next: ViewBox, forceZoomSync = false) => {
    const clamped = clampViewBox(next, fitRef.current);
    vbRef.current = clamped;
    const svg = svgRef.current;
    if (svg) {
      svg.setAttribute(
        'viewBox',
        `${clamped.x.toFixed(1)} ${clamped.y.toFixed(1)} ${clamped.w.toFixed(1)} ${clamped.h.toFixed(1)}`,
      );
    }
    const nextZoom = fitRef.current.w / clamped.w;
    setZoom((prev) =>
      forceZoomSync || Math.abs(prev - nextZoom) > 0.04 ? nextZoom : prev,
    );
  }, []);

  const centerOn = useCallback(
    (x: number, y: number, targetZoom = 2.0) => {
      const fit = fitRef.current;
      const clampedZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, targetZoom));
      const w = fit.w / clampedZoom;
      const h = fit.h / clampedZoom;
      applyViewBox({ x: x - w / 2, y: y - h / 2, w, h }, true);
    },
    [applyViewBox],
  );

  const fitMap = useCallback(() => {
    applyViewBox(fitRef.current, true);
  }, [applyViewBox]);

  const zoomBy = useCallback(
    (factor: number, clientX?: number, clientY?: number) => {
      const vp = viewportRef.current;
      const vb = vbRef.current;
      const fit = fitRef.current;
      const rect = vp?.getBoundingClientRect();
      const fx =
        clientX !== undefined && rect && rect.width > 0
          ? (clientX - rect.left) / rect.width
          : 0.5;
      const fy =
        clientY !== undefined && rect && rect.height > 0
          ? (clientY - rect.top) / rect.height
          : 0.5;
      const nextW = Math.max(
        fit.w / MAX_ZOOM,
        Math.min(fit.w / MIN_ZOOM, vb.w / factor),
      );
      const nextH = nextW * (fit.h / fit.w);
      const anchorX = vb.x + vb.w * fx;
      const anchorY = vb.y + vb.h * fy;
      applyViewBox({
        x: anchorX - nextW * fx,
        y: anchorY - nextH * fy,
        w: nextW,
        h: nextH,
      });
    },
    [applyViewBox],
  );

  // Measure viewport on mount and resize so the map fills the space cleanly
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const syncSize = (isInitial: boolean) => {
      const w = vp.clientWidth || 860;
      const h = vp.clientHeight || 640;
      if (w < 40 || h < 40) return;
      const prevZoom = fitRef.current.w / vbRef.current.w;
      const prevCx = vbRef.current.x + vbRef.current.w / 2;
      const prevCy = vbRef.current.y + vbRef.current.h / 2;
      sizeRef.current = { w, h };
      const nextFit = computeFitViewBox(w / h);
      fitRef.current = nextFit;
      if (isInitial) {
        applyViewBox(nextFit, true);
      } else {
        const z = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, prevZoom));
        const nw = nextFit.w / z;
        const nh = nextFit.h / z;
        applyViewBox({ x: prevCx - nw / 2, y: prevCy - nh / 2, w: nw, h: nh }, true);
      }
    };
    syncSize(true);
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => syncSize(false));
    ro.observe(vp);
    return () => ro.disconnect();
  }, [applyViewBox]);

  // Wheel zoom centered on cursor, isolated from WebView2 page zoom
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
      zoomBy(factor, e.clientX, e.clientY);
    };
    vp.addEventListener('wheel', onWheel, { passive: false });
    return () => vp.removeEventListener('wheel', onWheel);
  }, [zoomBy]);

  // Sync pinned system when server updates currentSystem and nothing else pinned
  useEffect(() => {
    if (curSys && !pinnedKey) {
      setPinnedKey(curSys);
    }
  }, [curSys, pinnedKey]);

  const keyedSystems = useMemo(
    () => STARMAP_SYSTEMS.filter((s): s is StarMapNode & { key: string } => Boolean(s.key)),
    [],
  );

  const nodeByKey = useMemo(() => {
    const map: Record<string, StarMapNode> = {};
    keyedSystems.forEach((n) => {
      map[n.key] = n;
    });
    return map;
  }, [keyedSystems]);

  const availableCount = useMemo(
    () => keyedSystems.filter((s) => Boolean(availSystems[s.key])).length,
    [availSystems, keyedSystems],
  );

  const normalizedSearch = search.trim().toLowerCase();

  const matchingKeys = useMemo(() => {
    const set = new Set<string>();
    keyedSystems.forEach((node) => {
      const info = starmapInfo[node.key];
      const isAvail = Boolean(availSystems[node.key]);
      if (availableOnly && !isAvail) return;
      if (!nodeMatchesFaction(node, factionFilter, info?.faction)) return;
      if (normalizedSearch) {
        const hay = [
          node.name,
          node.key,
          info?.title || '',
          info?.faction || '',
          info?.worlds || '',
          ...(planetsBySystem[node.key] || []),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(normalizedSearch)) return;
      }
      set.add(node.key);
    });
    return set;
  }, [
    availSystems,
    availableOnly,
    factionFilter,
    keyedSystems,
    normalizedSearch,
    planetsBySystem,
    starmapInfo,
  ]);

  const listSystems = useMemo(() => {
    return keyedSystems
      .filter((s) => matchingKeys.has(s.key))
      .sort((a, b) => {
        const aCur = a.key === curSys ? 0 : 1;
        const bCur = b.key === curSys ? 0 : 1;
        if (aCur !== bCur) return aCur - bCur;
        const aAv = availSystems[a.key] ? 0 : 1;
        const bAv = availSystems[b.key] ? 0 : 1;
        if (aAv !== bAv) return aAv - bAv;
        const aTitle = starmapInfo[a.key]?.title || a.name;
        const bTitle = starmapInfo[b.key]?.title || b.name;
        return aTitle.localeCompare(bTitle);
      });
  }, [availSystems, curSys, keyedSystems, matchingKeys, starmapInfo]);

  const isFiltered =
    normalizedSearch.length > 0 || factionFilter !== 'all' || availableOnly;

  // Approximate SVG units per screen pixel for constant crisp label sizing
  const unitsPerPx = useMemo(() => {
    const pxW = sizeRef.current.w || 860;
    return vbRef.current.w / pxW;
  }, [zoom]);

  const labelFontSize = Math.max(4.5, Math.min(18, 10.2 * unitsPerPx));
  const capitalFontSize = Math.max(5, Math.min(20, 11.2 * unitsPerPx));
  const minorFontSize = Math.max(4, Math.min(15, 9 * unitsPerPx));

  // Greedy screen-space collision culling so labels never turn into overlapping soup
  const visibleLabels = useMemo(() => {
    if (!layers.labels) return new Set<string>();
    const placed: { x0: number; y0: number; x1: number; y1: number }[] = [];
    const shown = new Set<string>();
    const showMinorLabels = zoom >= 1.65;

    const candidates = STARMAP_SYSTEMS.filter((node) => {
      if (!node.major && (!layers.minor || !showMinorLabels)) return false;
      if (
        node.key &&
        (node.key === hoveredKey ||
          node.key === pinnedKey ||
          node.key === curSys)
      ) {
        return true;
      }
      if (node.key && isFiltered && !matchingKeys.has(node.key)) return false;
      if (!node.major && isFiltered) return false;
      return true;
    }).sort((a, b) => {
      const rank = (n: StarMapNode) => {
        if (n.key && n.key === hoveredKey) return 0;
        if (n.key && n.key === pinnedKey) return 1;
        if (n.key && n.key === curSys) return 2;
        if (n.capital) return 3;
        if (n.key && availSystems[n.key]) return 4;
        if (n.major) return 5;
        return 6;
      };
      return rank(a) - rank(b);
    });

    for (const node of candidates) {
      const id = node.key || `${node.x},${node.y}`;
      const isForced =
        Boolean(node.key) &&
        (node.key === hoveredKey ||
          node.key === pinnedKey ||
          node.key === curSys);
      const fs = node.capital
        ? capitalFontSize
        : node.major
          ? labelFontSize
          : minorFontSize;
      const w = node.name.length * fs * 0.58 + fs * 0.6;
      const h = fs * 1.18;
      const lx = node.x;
      const ly = node.y - fs * 0.85;
      const box = { x0: lx - w / 2, y0: ly - h, x1: lx + w / 2, y1: ly };
      if (
        !isForced &&
        placed.some(
          (p) =>
            box.x0 < p.x1 && box.x1 > p.x0 && box.y0 < p.y1 && box.y1 > p.y0,
        )
      ) {
        continue;
      }
      placed.push(box);
      shown.add(id);
    }
    return shown;
  }, [
    availSystems,
    capitalFontSize,
    curSys,
    hoveredKey,
    isFiltered,
    labelFontSize,
    layers.labels,
    layers.minor,
    matchingKeys,
    minorFontSize,
    pinnedKey,
    zoom,
  ]);

  const activeNode = pinnedKey ? nodeByKey[pinnedKey] : null;
  const activeInfo = pinnedKey ? starmapInfo[pinnedKey] : null;
  const activePlanets = pinnedKey ? planetsBySystem[pinnedKey] || [] : [];
  const activeAvail = Boolean(pinnedKey && availSystems[pinnedKey]);

  const hoverNode = hoveredKey ? nodeByKey[hoveredKey] : null;
  const hoverInfo = hoveredKey ? starmapInfo[hoveredKey] : null;
  const hoverAvail = Boolean(hoveredKey && availSystems[hoveredKey]);

  const toggleLayer = (key: keyof LayerState) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const selectSystem = (key: string) => {
    setPinnedKey(key);
    setPanelTab('dossier');
  };

  const focusSystem = (key: string) => {
    const n = nodeByKey[key];
    setPinnedKey(key);
    setPanelTab('dossier');
    if (n) {
      centerOn(n.x, n.y, Math.max(zoom, 2.0));
    }
  };

  const titleWorld = curHome || 'Unset';

  return (
    <OverlayModal
      title={`Star Map — ${titleWorld}`}
      width="97%"
      height="94%"
      flush
      onClose={onClose}
    >
      <div className="CsStarMapLayout">
        {/* Left: native vector astrogation chart */}
        <div
          ref={viewportRef}
          className={`CsStarMapViewport${dragging ? ' CsStarMapViewport--grabbing' : ''}`}
          onMouseDown={(e) => {
            if (e.button !== 0) return;
            dragRef.current = {
              active: true,
              moved: false,
              startX: e.clientX,
              startY: e.clientY,
              startVbX: vbRef.current.x,
              startVbY: vbRef.current.y,
            };
            setDragging(true);
          }}
          onMouseMove={(e) => {
            const d = dragRef.current;
            if (!d.active) return;
            const dx = e.clientX - d.startX;
            const dy = e.clientY - d.startY;
            if (Math.abs(dx) > 3 || Math.abs(dy) > 3) d.moved = true;
            const vp = viewportRef.current;
            if (!vp || vp.clientWidth <= 0 || vp.clientHeight <= 0) return;
            const scaleX = vbRef.current.w / vp.clientWidth;
            const scaleY = vbRef.current.h / vp.clientHeight;
            applyViewBox({
              ...vbRef.current,
              x: d.startVbX - dx * scaleX,
              y: d.startVbY - dy * scaleY,
            });
          }}
          onMouseUp={() => {
            dragRef.current.active = false;
            setDragging(false);
          }}
          onMouseLeave={() => {
            dragRef.current.active = false;
            setDragging(false);
            setHoveredKey(null);
          }}
        >
          <svg
            ref={svgRef}
            className="CsStarMapSvg"
            viewBox={`${STARMAP_VIEWBOX.x} ${STARMAP_VIEWBOX.y} ${STARMAP_VIEWBOX.width} ${STARMAP_VIEWBOX.height}`}
            preserveAspectRatio="xMidYMid meet"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Coordinate grid */}
            {layers.grid && (
              <g pointerEvents="none">
                {GRID_COORDS.map((c) => (
                  <g key={c}>
                    <line
                      x1={c}
                      y1={0}
                      x2={c}
                      y2={1200}
                      stroke={c === 600 ? '#1f2b3c' : '#141c28'}
                      strokeWidth={c === 600 ? 1 : 0.7}
                      vectorEffect="non-scaling-stroke"
                    />
                    <line
                      x1={0}
                      y1={c}
                      x2={1220}
                      y2={c}
                      stroke={c === 600 ? '#1f2b3c' : '#141c28'}
                      strokeWidth={c === 600 ? 1 : 0.7}
                      vectorEffect="non-scaling-stroke"
                    />
                  </g>
                ))}
                {STARMAP_RANGE_RINGS.map((ring) => (
                  <g key={ring.label}>
                    <circle
                      cx={STARMAP_SOL_ORIGIN.x}
                      cy={STARMAP_SOL_ORIGIN.y}
                      r={ring.r}
                      fill="none"
                      stroke="#2a384c"
                      strokeWidth={0.9}
                      strokeDasharray="6 6"
                      vectorEffect="non-scaling-stroke"
                    />
                    <text
                      x={STARMAP_SOL_ORIGIN.x + ring.r * 0.707 + 4}
                      y={STARMAP_SOL_ORIGIN.y + ring.r * 0.707 + 10}
                      fill="#526780"
                      fontSize={Math.max(5, Math.min(13, 8.8 * unitsPerPx))}
                      fontFamily="Consolas, 'Courier New', monospace"
                      stroke="#0b0e14"
                      strokeWidth={3}
                      strokeLinejoin="round"
                      style={{ paintOrder: 'stroke' }}
                    >
                      {ring.label}
                    </text>
                  </g>
                ))}
              </g>
            )}

            {/* Territory fills & borders */}
            {layers.borders && (
              <g pointerEvents="none">
                {STARMAP_TERRITORIES.map((t, i) => {
                  const active =
                    factionFilter === 'all' || factionFilter === t.faction;
                  const fillOpacity =
                    t.faction === 'forbidden'
                      ? active
                        ? 0.08
                        : 0.03
                      : active
                        ? factionFilter === 'all'
                          ? 0.055
                          : 0.13
                        : 0.02;
                  return (
                    <path
                      key={`t-${i}`}
                      d={t.d}
                      transform={t.transform}
                      fill={FACTION_COLOR[t.faction]}
                      fillOpacity={fillOpacity}
                      stroke="none"
                    />
                  );
                })}
                {STARMAP_BORDERS.map((b, i) => {
                  const active =
                    factionFilter === 'all' || factionFilter === b.faction;
                  return (
                    <path
                      key={`b-${i}`}
                      d={b.d}
                      transform={b.transform}
                      fill="none"
                      stroke={FACTION_COLOR[b.faction]}
                      strokeWidth={
                        b.faction === factionFilter ? 1.5 : 1.05
                      }
                      strokeOpacity={active ? (factionFilter === 'all' ? 0.42 : 0.78) : 0.14}
                      strokeDasharray={b.dashed ? '4 4' : undefined}
                      strokeLinejoin="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  );
                })}
                {STARMAP_SECTOR_LABELS.map((lbl) => {
                  const active =
                    factionFilter === 'all' || factionFilter === lbl.faction;
                  return (
                    <g
                      key={lbl.text}
                      transform={`translate(${lbl.x}, ${lbl.y})`}
                      opacity={active ? 0.28 : 0.09}
                    >
                      <text
                        textAnchor="middle"
                        fill={FACTION_COLOR[lbl.faction]}
                        fontSize={16}
                        fontWeight={600}
                        letterSpacing={2.2}
                      >
                        {lbl.text}
                      </text>
                      {lbl.sub && (
                        <text
                          y={11}
                          textAnchor="middle"
                          fill={FACTION_COLOR[lbl.faction]}
                          fontSize={8.5}
                          letterSpacing={1.4}
                        >
                          {lbl.sub}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            )}

            {/* Gateways */}
            {layers.gateways && (
              <g pointerEvents="none" opacity={isFiltered ? 0.35 : 0.85}>
                <path
                  d={STARMAP_GATEWAYS_ACTIVE}
                  fill="none"
                  stroke="#5d5488"
                  strokeWidth={1.05}
                  strokeDasharray="2.5 3.5"
                  strokeOpacity={0.55}
                  vectorEffect="non-scaling-stroke"
                />
                <path
                  d={STARMAP_GATEWAYS_CLOSED}
                  fill="none"
                  stroke="#8e4343"
                  strokeWidth={1.05}
                  strokeDasharray="2.5 3.5"
                  strokeOpacity={0.5}
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            )}

            {/* Special northern star marker (Void / Diona edge) */}
            {layers.minor &&
              STARMAP_EXTRA_STARS.map((st, idx) => (
                <circle
                  key={`extra-${idx}`}
                  cx={st.x}
                  cy={st.y}
                  r={st.kind === 'special' ? 2.6 : 1.8}
                  fill={NODE_DOT_COLOR[st.kind]}
                  opacity={0.45}
                  pointerEvents="none"
                />
              ))}

            {/* System nodes & hitboxes */}
            <g>
              {STARMAP_SYSTEMS.map((node, idx) => {
                const key = node.key;
                if (!node.major && !layers.minor) return null;
                const isAvail = Boolean(key && availSystems[key]);
                const isCurrent = Boolean(key && key === curSys);
                const isPinned = Boolean(key && key === pinnedKey);
                const isHovered = Boolean(key && key === hoveredKey);
                const dimmed = isFiltered && (!key || !matchingKeys.has(key));
                const groupColor =
                  key && starmapInfo[key]?.color
                    ? starmapInfo[key].color
                    : FACTION_COLOR[node.group];
                const dotRadius = isCurrent
                  ? 4.0
                  : node.capital
                    ? 3.6
                    : isAvail
                      ? 3.0
                      : key
                        ? 2.4
                        : 1.9;
                const dotFill = isCurrent
                  ? '#e0a943'
                  : key
                    ? isAvail
                      ? '#d8e6f5'
                      : groupColor
                    : NODE_DOT_COLOR[node.kind];

                return (
                  <g
                    key={key || `m-${idx}`}
                    opacity={dimmed ? 0.2 : 1}
                    style={{ cursor: key ? 'pointer' : 'default' }}
                    onMouseEnter={key ? () => setHoveredKey(key) : undefined}
                    onMouseLeave={
                      key
                        ? () => setHoveredKey((h) => (h === key ? null : h))
                        : undefined
                    }
                    onClick={
                      key
                        ? (e) => {
                            if (dragRef.current.moved) return;
                            e.stopPropagation();
                            selectSystem(key);
                          }
                        : undefined
                    }
                    onDoubleClick={
                      key && isAvail
                        ? (e) => {
                            e.stopPropagation();
                            const sysPlanets = planetsBySystem[key] || [];
                            if (sysPlanets.length === 1) {
                              act('set_homeworld', {
                                homeworld: sysPlanets[0],
                              });
                            } else {
                              focusSystem(key);
                            }
                          }
                        : undefined
                    }
                  >
                    {/* Crisp reticle for current homeworld system */}
                    {isCurrent && (
                      <g pointerEvents="none" stroke="#c89030" fill="none">
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={8.5}
                          strokeWidth={1.3}
                          vectorEffect="non-scaling-stroke"
                        />
                        <line
                          x1={node.x - 12}
                          y1={node.y}
                          x2={node.x - 6}
                          y2={node.y}
                          strokeWidth={1.1}
                          vectorEffect="non-scaling-stroke"
                        />
                        <line
                          x1={node.x + 6}
                          y1={node.y}
                          x2={node.x + 12}
                          y2={node.y}
                          strokeWidth={1.1}
                          vectorEffect="non-scaling-stroke"
                        />
                        <line
                          x1={node.x}
                          y1={node.y - 12}
                          x2={node.x}
                          y2={node.y - 6}
                          strokeWidth={1.1}
                          vectorEffect="non-scaling-stroke"
                        />
                        <line
                          x1={node.x}
                          y1={node.y + 6}
                          x2={node.x}
                          y2={node.y + 12}
                          strokeWidth={1.1}
                          vectorEffect="non-scaling-stroke"
                        />
                      </g>
                    )}

                    {/* Flat ring for available systems */}
                    {isAvail && !isCurrent && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={5.8}
                        fill="none"
                        stroke={isHovered || isPinned ? '#c8ddf2' : '#6a90b8'}
                        strokeWidth={isHovered || isPinned ? 1.4 : 1.0}
                        strokeOpacity={isHovered || isPinned ? 0.95 : 0.7}
                        vectorEffect="non-scaling-stroke"
                        pointerEvents="none"
                      />
                    )}

                    {/* Corner brackets for pinned/inspected system */}
                    {isPinned && (
                      <path
                        d={`M ${node.x - 11},${node.y - 7} V ${node.y - 11} H ${node.x - 7} M ${node.x + 7},${node.y - 11} H ${node.x + 11} V ${node.y - 7} M ${node.x - 11},${node.y + 7} V ${node.y + 11} H ${node.x - 7} M ${node.x + 7},${node.y + 11} H ${node.x + 11} V ${node.y + 7}`}
                        fill="none"
                        stroke="#dce6f2"
                        strokeWidth={1.1}
                        vectorEffect="non-scaling-stroke"
                        pointerEvents="none"
                      />
                    )}

                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={dotRadius}
                      fill={dotFill}
                      stroke={isHovered ? '#dce6f2' : '#0b0e14'}
                      strokeWidth={isHovered ? 1.2 : 0.8}
                      vectorEffect="non-scaling-stroke"
                      pointerEvents="none"
                    />

                    {/* Generous click hitbox for interactive nodes */}
                    {key && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={12}
                        fill="transparent"
                      />
                    )}
                  </g>
                );
              })}
            </g>

            {/* Labels rendered above all markers with dark matte halo */}
            {layers.labels && (
              <g pointerEvents="none">
                {STARMAP_SYSTEMS.map((node, idx) => {
                  const id = node.key || `${node.x},${node.y}`;
                  if (!visibleLabels.has(id)) return null;
                  const isCurrent = Boolean(node.key && node.key === curSys);
                  const isPinned = Boolean(node.key && node.key === pinnedKey);
                  const isHovered = Boolean(
                    node.key && node.key === hoveredKey,
                  );
                  const isAvail = Boolean(node.key && availSystems[node.key]);
                  const fs = node.capital
                    ? capitalFontSize
                    : node.major
                      ? labelFontSize
                      : minorFontSize;
                  const fill = isCurrent
                    ? '#e4b45c'
                    : isPinned || isHovered
                      ? '#edf4fc'
                      : isAvail
                        ? '#c7d8ea'
                        : node.major
                          ? '#8b99ab'
                          : '#5f6c7d';
                  return (
                    <text
                      key={`lbl-${id}-${idx}`}
                      x={node.x}
                      y={node.y - fs * 0.72}
                      textAnchor="middle"
                      fill={fill}
                      fontSize={fs}
                      fontWeight={
                        isCurrent || isPinned || node.capital ? 600 : 400
                      }
                      stroke="#0b0e14"
                      strokeWidth={Math.max(2.0, fs * 0.32)}
                      strokeLinejoin="round"
                      style={{ paintOrder: 'stroke' }}
                    >
                      {node.name}
                    </text>
                  );
                })}
              </g>
            )}
          </svg>

          {/* Top-left quiet navigation toolbar */}
          <div
            className="CsStarMapToolbar CsStarMapToolbar--tl"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <CsButton
              compact
              onClick={() => zoomBy(1.3)}
              title="Zoom in"
            >
              +
            </CsButton>
            <CsButton
              compact
              onClick={() => zoomBy(1 / 1.3)}
              title="Zoom out"
            >
              −
            </CsButton>
            <span className="CsStarMapZoomReadout">
              {Math.round(zoom * 100)}%
            </span>
            <CsButton compact onClick={fitMap}>
              Fit
            </CsButton>
            <CsButton
              compact
              onClick={() =>
                centerOn(STARMAP_SOL_ORIGIN.x, STARMAP_SOL_ORIGIN.y, 2.0)
              }
            >
              Sol
            </CsButton>
            {curSys && nodeByKey[curSys] && (
              <CsButton
                compact
                variant="amber"
                onClick={() => focusSystem(curSys)}
              >
                Current
              </CsButton>
            )}
          </div>

          {/* Bottom-left layer toggles */}
          <div
            className="CsStarMapToolbar CsStarMapToolbar--bl"
            onMouseDown={(e) => e.stopPropagation()}
          >
            {(
              [
                ['grid', 'Grid'],
                ['borders', 'Borders'],
                ['gateways', 'Gateways'],
                ['minor', 'Minor'],
                ['labels', 'Labels'],
              ] as [keyof LayerState, string][]
            ).map(([key, label]) => (
              <CsButton
                key={key}
                compact
                variant={layers[key] ? 'active' : 'default'}
                onClick={() => toggleLayer(key)}
              >
                {label}
              </CsButton>
            ))}
          </div>

          {/* Bottom-right subtle hover readout strip */}
          {hoverNode && (
            <div className="CsStarMapHoverBar">
              <span
                className="CsStarMapDot"
                style={{
                  backgroundColor:
                    hoverInfo?.color || FACTION_COLOR[hoverNode.group],
                }}
              />
              <strong>{hoverInfo?.title || hoverNode.name}</strong>
              <span className="CsMuted">·</span>
              <span className="CsMuted">
                {hoverInfo?.faction || hoverNode.group.toUpperCase()}
              </span>
              <span className="CsMuted">·</span>
              <span className="CsMuted">{formatLy(hoverNode)}</span>
              <span className="CsMuted">·</span>
              <span
                style={{
                  color:
                    hoveredKey === curSys
                      ? '#e4b45c'
                      : hoverAvail
                        ? '#8db6de'
                        : '#738296',
                }}
              >
                {hoveredKey === curSys
                  ? 'Selected'
                  : hoverAvail
                    ? 'Available'
                    : 'Unavailable'}
              </span>
            </div>
          )}
        </div>

        {/* Right: fixed 292px dossier, search, filters & legend */}
        <aside className="CsStarMapSide">
          <div className="CsStarMapSide__section">
            <div className="CsStarMapSearchRow">
              <Input
                className="CsStarMapSearch"
                fluid
                placeholder="Search system or world..."
                value={search}
                onInput={(_, val) => {
                  setSearch(val);
                  if (val.trim()) setPanelTab('list');
                }}
              />
              {search && (
                <CsButton
                  compact
                  onClick={() => setSearch('')}
                  title="Clear search"
                >
                  ×
                </CsButton>
              )}
            </div>

            <div className="CsStarMapFilterRow">
              <CsButton
                compact
                variant={availableOnly ? 'active' : 'default'}
                onClick={() => {
                  setAvailableOnly((v) => !v);
                  setPanelTab('list');
                }}
              >
                Available ({availableCount})
              </CsButton>
              {isFiltered && (
                <CsButton
                  compact
                  onClick={() => {
                    setSearch('');
                    setFactionFilter('all');
                    setAvailableOnly(false);
                  }}
                >
                  Reset
                </CsButton>
              )}
            </div>

            <div className="CsStarMapFactionGrid">
              <button
                type="button"
                className={`CsStarMapChip${factionFilter === 'all' ? ' CsStarMapChip--active' : ''}`}
                onClick={() => setFactionFilter('all')}
              >
                All
              </button>
              {FACTION_KEYS.map((fk) => {
                const meta = STARMAP_FACTION_META[fk];
                return (
                  <button
                    key={fk}
                    type="button"
                    className={`CsStarMapChip${factionFilter === fk ? ' CsStarMapChip--active' : ''}`}
                    onClick={() =>
                      setFactionFilter((prev) => (prev === fk ? 'all' : fk))
                    }
                  >
                    <span
                      className="CsStarMapSwatch"
                      style={{ backgroundColor: meta.color }}
                    />
                    {meta.short}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="CsStarMapSideTabs">
            <button
              type="button"
              className={`CsStarMapSideTab${panelTab === 'dossier' ? ' CsStarMapSideTab--active' : ''}`}
              onClick={() => setPanelTab('dossier')}
            >
              Dossier
            </button>
            <button
              type="button"
              className={`CsStarMapSideTab${panelTab === 'list' ? ' CsStarMapSideTab--active' : ''}`}
              onClick={() => setPanelTab('list')}
            >
              Systems ({listSystems.length})
            </button>
          </div>

          <div className="CsStarMapSide__scroll">
            {panelTab === 'dossier' ? (
              activeNode ? (
                <div className="CsStarMapDossier">
                  <div className="CsStarMapDossier__head">
                    <div className="CsStarMapDossier__title">
                      {activeInfo?.title || activeNode.name}
                    </div>
                    <span className="CsStarMapZoomReadout">
                      {formatLy(activeNode)}
                    </span>
                  </div>

                  <div className="CsStarMapDossier__meta">
                    <span
                      className="CsStarMapSwatch"
                      style={{
                        backgroundColor:
                          activeInfo?.color || FACTION_COLOR[activeNode.group],
                      }}
                    />
                    <span>
                      {activeInfo?.faction || activeNode.group.toUpperCase()}
                    </span>
                    <span className="CsMuted">·</span>
                    <span
                      style={{
                        color:
                          pinnedKey === curSys
                            ? '#e4b45c'
                            : activeAvail
                              ? '#8db6de'
                              : '#738296',
                      }}
                    >
                      {pinnedKey === curSys
                        ? 'Selected'
                        : activeAvail
                          ? 'Available'
                          : 'Unavailable'}
                    </span>
                  </div>

                  <div className="CsStarMapDossier__desc">
                    {activeInfo?.desc || 'No astrogation notes recorded.'}
                  </div>

                  <div className="CsStarMapDossier__block">
                    <div className="CsStarMapSubhead">
                      {activeAvail ? 'Selectable Worlds' : 'Reference Worlds'}
                    </div>
                    {activeAvail && activePlanets.length > 0 ? (
                      <div className="CsStarMapWorldList">
                        {activePlanets.map((world) => {
                          const isWorldCur = world === curHome;
                          return (
                            <button
                              key={world}
                              type="button"
                              className={`CsStarMapWorldBtn${isWorldCur ? ' CsStarMapWorldBtn--current' : ''}`}
                              onClick={() =>
                                act('set_homeworld', { homeworld: world })
                              }
                            >
                              <span>{world}</span>
                              <span className="CsStarMapWorldBtn__tag">
                                {isWorldCur ? 'Current' : 'Select'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="CsMuted">
                        {activeInfo?.worlds || 'No settled homeworlds listed.'}
                        {!activeAvail && (
                          <div style={{ marginTop: '4px' }}>
                            Not available for your current species.
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="CsStarMapDossier__foot">
                    <CsButton
                      compact
                      onClick={() =>
                        centerOn(activeNode.x, activeNode.y, Math.max(zoom, 2.0))
                      }
                    >
                      Center on map
                    </CsButton>
                  </div>
                </div>
              ) : (
                <div className="CsMuted" style={{ padding: '10px' }}>
                  Click any charted system on the map to inspect its record.
                </div>
              )
            ) : (
              <div className="CsStarMapList">
                {listSystems.length === 0 ? (
                  <div className="CsMuted" style={{ padding: '10px' }}>
                    No systems match the current filter.
                  </div>
                ) : (
                  listSystems.map((node) => {
                    const info = starmapInfo[node.key];
                    const isAvail = Boolean(availSystems[node.key]);
                    const isCur = node.key === curSys;
                    const isPin = node.key === pinnedKey;
                    return (
                      <button
                        key={node.key}
                        type="button"
                        className={`CsStarMapListItem${isPin ? ' CsStarMapListItem--pinned' : ''}`}
                        onClick={() => focusSystem(node.key)}
                      >
                        <span
                          className="CsStarMapSwatch"
                          style={{
                            backgroundColor:
                              info?.color || FACTION_COLOR[node.group],
                          }}
                        />
                        <span className="CsStarMapListItem__name">
                          {info?.title || node.name}
                        </span>
                        <span
                          className="CsStarMapListItem__state"
                          style={{
                            color: isCur
                              ? '#e4b45c'
                              : isAvail
                                ? '#8db6de'
                                : '#5e6d80',
                          }}
                        >
                          {isCur ? 'Cur' : formatLy(node)}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* Fixed compact legend */}
          <div className="CsStarMapSide__legend">
            <div className="CsStarMapSubhead">Legend</div>
            <div className="CsStarMapLegendRows">
              <span className="CsStarMapLegendMarker">
                <span className="CsStarMapRing CsStarMapRing--avail" />
                Available
              </span>
              <span className="CsStarMapLegendMarker">
                <span className="CsStarMapRing CsStarMapRing--cur" />
                Selected
              </span>
              <span className="CsStarMapLegendMarker">
                <span className="CsStarMapLine CsStarMapLine--active" />
                Active gate
              </span>
              <span className="CsStarMapLegendMarker">
                <span className="CsStarMapLine CsStarMapLine--closed" />
                Closed gate
              </span>
            </div>
          </div>
        </aside>
      </div>
    </OverlayModal>
  );
};
