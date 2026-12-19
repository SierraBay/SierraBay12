import {
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Box, Button, NoticeBox } from 'tgui-core/components';

import { resolveAsset } from '../../assets';

type Point = { x: number; y: number };
type View = Point & { zoom: number };

const IMAGE_SIZE = 1024;
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 4;
const PAN_DIRECTIONS: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

// Bounds in image pixels, padded around the ship on every bundled deck.
const MAP_BOUNDS = {
  sierra: { left: 48, top: 448, width: 640, height: 336 },
  torch: { left: 112, top: 452, width: 536, height: 332 },
};
const FULL_MAP = { left: 0, top: 0, width: IMAGE_SIZE, height: IMAGE_SIZE };

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(value, max));

const zoomView = (view: View, factor: number, offset?: Point): View => {
  const zoom = clamp(view.zoom * factor, MIN_ZOOM, MAX_ZOOM);
  const shift = 1 - view.zoom / zoom;
  return {
    x: clamp(view.x + (offset?.x ?? 0) * shift, 0, 1),
    y: clamp(view.y + (offset?.y ?? 0) * shift, 0, 1),
    zoom,
  };
};

export const CrewMonitorMapViewport = (props: {
  image: string;
  deck: number;
  focus?: Point;
  children: ReactNode;
}) => {
  const { image, deck, focus, children } = props;
  const bounds = MAP_BOUNDS[image.replace(/-\d+\.png$/, '')] ?? FULL_MAP;
  const fitted: View = {
    x: (bounds.left + bounds.width / 2) / IMAGE_SIZE,
    y: (bounds.top + bounds.height / 2) / IMAGE_SIZE,
    zoom: 1,
  };
  const [view, setView] = useState<View>(() =>
    focus ? { ...focus, zoom: 1.5 } : fitted,
  );
  const [imageError, setImageError] = useState(false);
  const [dragging, setDragging] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);
  const map = useRef<HTMLDivElement>(null);
  const drag = useRef<(Point & { pointerId: number }) | null>(null);

  useEffect(() => {
    const element = viewport.current;
    if (!element) {
      return;
    }
    const onWheel = (event: WheelEvent) => {
      const width = map.current?.getBoundingClientRect().width;
      if (!width) {
        return;
      }
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      const offset = {
        x: (event.clientX - rect.left - rect.width / 2) / width,
        y: (event.clientY - rect.top - rect.height / 2) / width,
      };
      setView((current) =>
        zoomView(current, event.deltaY < 0 ? 1.2 : 1 / 1.2, offset),
      );
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, [imageError]);

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (
      event.button !== 0 ||
      drag.current ||
      (event.target as Element).closest('.Button')
    ) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      pointerId: event.pointerId,
    };
    setDragging(true);
  };

  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    const previous = drag.current;
    const width = map.current?.getBoundingClientRect().width;
    if (!width || previous?.pointerId !== event.pointerId) {
      return;
    }
    const dx = (event.clientX - previous.x) / width;
    const dy = (event.clientY - previous.y) / width;
    drag.current = { ...previous, x: event.clientX, y: event.clientY };
    setView((current) => ({
      ...current,
      x: clamp(current.x - dx, 0, 1),
      y: clamp(current.y - dy, 0, 1),
    }));
  };

  const stopDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId === event.pointerId) {
      drag.current = null;
      setDragging(false);
    }
  };

  if (imageError) {
    return <NoticeBox info>Could not load this deck map</NoticeBox>;
  }

  return (
    <Box>
      <Box mb={0.5}>
        <Button onClick={() => setView(fitted)} icon="expand">
          Fit deck
        </Button>
        <Button
          tooltip="Zoom out"
          aria-label="Zoom out"
          disabled={view.zoom <= MIN_ZOOM}
          onClick={() => setView((current) => zoomView(current, 1 / 1.5))}
        >
          −
        </Button>
        <Box inline mx={0.5} style={{ fontVariantNumeric: 'tabular-nums' }}>
          {Math.round(view.zoom * 100)}%
        </Box>
        <Button
          tooltip="Zoom in"
          aria-label="Zoom in"
          disabled={view.zoom >= MAX_ZOOM}
          onClick={() => setView((current) => zoomView(current, 1.5))}
        >
          +
        </Button>
      </Box>
      <div
        ref={viewport}
        tabIndex={0}
        aria-label="Interactive deck map"
        onKeyDown={(event) => {
          const direction = PAN_DIRECTIONS[event.key];
          if (!direction || event.target !== event.currentTarget) {
            return;
          }
          event.preventDefault();
          setView((current) => ({
            ...current,
            x: clamp(current.x + (direction.x * 0.06) / current.zoom, 0, 1),
            y: clamp(current.y + (direction.y * 0.06) / current.zoom, 0, 1),
          }));
        }}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={stopDrag}
        onPointerCancel={stopDrag}
        onLostPointerCapture={stopDrag}
        style={{
          position: 'relative',
          height: 'clamp(17rem, 62vh, 38rem)',
          overflow: 'hidden',
          containerType: 'size',
          cursor: dragging ? 'grabbing' : 'grab',
          touchAction: 'none',
          userSelect: 'none',
        }}
      >
        <div
          ref={map}
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            width: `min(${(100 * IMAGE_SIZE * view.zoom) / bounds.width}cqw, ${(100 * IMAGE_SIZE * view.zoom) / bounds.height}cqh)`,
            transform: `translate(${-view.x * 100}%, ${-view.y * 100}%)`,
          }}
        >
          <img
            src={resolveAsset(image)}
            alt={`Map of deck ${deck}`}
            draggable={false}
            onError={() => setImageError(true)}
            style={{
              display: 'block',
              width: '100%',
              imageRendering: 'pixelated',
            }}
          />
          {children}
        </div>
      </div>
    </Box>
  );
};
