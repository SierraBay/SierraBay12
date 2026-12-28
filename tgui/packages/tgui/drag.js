/**
 * @file
 * @copyright 2020 Aleksej Komarov
 * @license MIT
 */

import { storage } from 'common/storage';
import { vecAdd, vecScale } from 'common/vector';
import { globalEvents } from 'tgui-core/events';

import { createLogger } from './logging';

const logger = createLogger('drag');
const getPixelRatio = () => window.devicePixelRatio || 1;
const requestFrame = (callback) =>
  typeof window.requestAnimationFrame === 'function'
    ? window.requestAnimationFrame(callback)
    : setTimeout(callback, 16);
const cancelFrame = (id) =>
  typeof window.cancelAnimationFrame === 'function'
    ? window.cancelAnimationFrame(id)
    : clearTimeout(id);

let windowKey = Byond.windowId;
let dragging = false;
let resizing = false;
let screenOffset = [0, 0];
let screenOffsetPromise;
let dragStartScreenX = 0;
let dragStartScreenY = 0;
let dragStartWindowX = 0;
let dragStartWindowY = 0;
let dragPixelRatio = 1;
let resizeMatrix;
let initialSize;
let size;
let lastTargetPos;
let winsetRaf;
let pendingWinset = {};
let lastSentWinset = {};
let activePointerId;
let activeCaptureTarget;
let activeCleanup;

const setDraggingClass = (active) => {
  document.documentElement?.classList?.toggle(
    'tgui-window-dragging',
    Boolean(active),
  );
};

// Leading-edge + 1-per-VSync winset sender (extends tgstation #94439).
const flushWinset = () => {
  winsetRaf = undefined;
  const payload = {};
  if (pendingWinset.pos && pendingWinset.pos !== lastSentWinset.pos) {
    payload.pos = pendingWinset.pos;
  }
  if (pendingWinset.size && pendingWinset.size !== lastSentWinset.size) {
    payload.size = pendingWinset.size;
  }
  pendingWinset = {};
  if (payload.pos || payload.size) {
    Byond.winset(Byond.windowId, payload);
    lastSentWinset = { ...lastSentWinset, ...payload };
    return true;
  }
  return false;
};

const flushWinsetOnFrame = () => {
  winsetRaf = undefined;
  if (flushWinset()) {
    // Keep VSync lock armed for one more frame so rapid moves stay 1-per-frame.
    winsetRaf = requestFrame(flushWinsetOnFrame);
  }
};

const scheduleWinset = () => {
  if (winsetRaf === undefined) {
    if (flushWinset()) {
      winsetRaf = requestFrame(flushWinsetOnFrame);
    }
  }
};

const flushWinsetNow = () => {
  if (winsetRaf !== undefined) {
    cancelFrame(winsetRaf);
    winsetRaf = undefined;
  }
  flushWinset();
};

export const setWindowKey = (key) => {
  windowKey = key;
};

export const getWindowPosition = () => {
  const pixelRatio = getPixelRatio();
  return [window.screenLeft * pixelRatio, window.screenTop * pixelRatio];
};

export const getWindowSize = () => {
  const pixelRatio = getPixelRatio();
  return [window.innerWidth * pixelRatio, window.innerHeight * pixelRatio];
};

export const setWindowPosition = (vec) => {
  const byondPos = vecAdd(vec, screenOffset);
  lastSentWinset.pos = `${Math.round(byondPos[0])},${Math.round(byondPos[1])}`;
  return Byond.winset(Byond.windowId, {
    pos: lastSentWinset.pos,
  });
};

const setWindowPositionBatched = (x, y) => {
  pendingWinset.pos = `${Math.round(x + screenOffset[0])},${Math.round(
    y + screenOffset[1],
  )}`;
  scheduleWinset();
};

export const setWindowSize = (vec) => {
  lastSentWinset.size = `${Math.round(vec[0])}x${Math.round(vec[1])}`;
  return Byond.winset(Byond.windowId, {
    size: lastSentWinset.size,
  });
};

const setWindowSizeBatched = (width, height) => {
  pendingWinset.size = `${Math.round(width)}x${Math.round(height)}`;
  scheduleWinset();
};

export const getScreenPosition = () => [
  0 - screenOffset[0],
  0 - screenOffset[1],
];

export const getScreenSize = () => {
  const pixelRatio = getPixelRatio();
  return [
    window.screen.availWidth * pixelRatio,
    window.screen.availHeight * pixelRatio,
  ];
};

/**
 * Moves an item to the top of the recents array, and keeps its length
 * limited to the number in `limit` argument.
 *
 * Uses a strict equality check for comparisons.
 *
 * Returns new recents and an item which was trimmed.
 */
const touchRecents = (recents, touchedItem, limit = 50) => {
  const nextRecents = [touchedItem];
  let trimmedItem;
  for (let i = 0; i < recents.length; i++) {
    const item = recents[i];
    if (item === touchedItem) {
      continue;
    }
    if (nextRecents.length < limit) {
      nextRecents.push(item);
    } else {
      trimmedItem = item;
    }
  }
  return [nextRecents, trimmedItem];
};

export const storeWindowGeometry = async (overrideGeometry = {}) => {
  const key = windowKey;
  logger.log('storing geometry');
  const geometry = {
    pos: overrideGeometry.pos || getWindowPosition(),
    size: overrideGeometry.size || getWindowSize(),
  };
  storage.set(key, geometry);
  // Update the list of stored geometries
  const [geometries, trimmedKey] = touchRecents(
    (await storage.get('geometries')) || [],
    key,
  );
  if (trimmedKey) {
    storage.remove(trimmedKey);
  }
  storage.set('geometries', geometries);
};

export const recallWindowGeometry = async (
  options = {},
  isCurrent = () => true,
) => {
  const pixelRatio = getPixelRatio();
  // Only recall geometry in fancy mode
  const geometry = options.fancy && (await storage.get(windowKey));
  if (geometry) {
    logger.log('recalled geometry:', geometry);
  }
  let pos = geometry?.pos || options.pos;
  let size = options.size;
  // Ported from tgstation #65686: default dimensions arrive in CSS pixels.
  const scale = options.scale !== false;
  if (scale && size) {
    size = vecScale(size, pixelRatio);
  }
  // Wait until screen offset gets resolved
  await screenOffsetPromise;
  if (!isCurrent()) {
    return;
  }
  // Aurora #20734: allow physical-size windows independently of Windows DPI.
  document.body.style.setProperty('zoom', scale ? '' : `${100 / pixelRatio}%`);
  document.documentElement.style.setProperty(
    '--scaling-amount',
    scale ? '1' : pixelRatio.toString(),
  );
  const areaAvailable = getScreenSize();
  // Set window size
  if (size) {
    // Constraint size to not exceed available screen area.
    size = [
      Math.min(areaAvailable[0], size[0]),
      Math.min(areaAvailable[1], size[1]),
    ];
    setWindowSize(size);
  }
  // Set window position
  if (pos) {
    // Constraint window position if monitor lock was set in preferences.
    if (size && options.locked) {
      pos = constraintPosition(pos, size)[1];
    }
    setWindowPosition(pos);
  }
  // Set window position at the center of the screen.
  else if (size) {
    pos = vecAdd(
      vecScale(areaAvailable, 0.5),
      vecScale(size, -0.5),
      vecScale(screenOffset, -1.0),
    );
    setWindowPosition(pos);
  }
};

export const setupDrag = async () => {
  // Calculate screen offset caused by the windows taskbar
  const windowPosition = getWindowPosition();
  const offsetPromise = Byond.winget(Byond.windowId, 'pos').then((pos) => [
    pos.x - windowPosition[0],
    pos.y - windowPosition[1],
  ]);
  screenOffsetPromise = offsetPromise;
  const resolvedOffset = await offsetPromise;
  if (screenOffsetPromise !== offsetPromise) {
    return;
  }
  screenOffset = resolvedOffset;
  logger.debug('screen offset', screenOffset);
};

/**
 * Constraints window position to safe screen area, accounting for safe
 * margins which could be a system taskbar.
 */
const constraintPosition = (pos, size) => {
  const screenPos = getScreenPosition();
  const screenSize = getScreenSize();
  const nextPos = [pos[0], pos[1]];
  let relocated = false;
  for (let i = 0; i < 2; i++) {
    const leftBoundary = screenPos[i];
    const rightBoundary = screenPos[i] + screenSize[i];
    if (pos[i] < leftBoundary) {
      nextPos[i] = leftBoundary;
      relocated = true;
    } else if (pos[i] + size[i] > rightBoundary) {
      nextPos[i] = rightBoundary - size[i];
      relocated = true;
    }
  }
  return [relocated, nextPos];
};

const releasePointerCapture = () => {
  if (activeCaptureTarget && activePointerId !== undefined) {
    try {
      if (
        typeof activeCaptureTarget.hasPointerCapture === 'function' &&
        activeCaptureTarget.hasPointerCapture(activePointerId)
      ) {
        activeCaptureTarget.releasePointerCapture(activePointerId);
      }
    } catch {
      // Ignore if pointer capture was already released by the browser.
    }
  }
  activeCaptureTarget = undefined;
  activePointerId = undefined;
};

const attachGestureListeners = (event, moveHandler, endHandler) => {
  const isPointerEvent = typeof event.pointerId === 'number';
  const captureTarget = event.currentTarget || event.target;
  if (isPointerEvent) {
    activePointerId = event.pointerId;
    activeCaptureTarget = captureTarget;
    if (typeof captureTarget?.setPointerCapture === 'function') {
      try {
        captureTarget.setPointerCapture(activePointerId);
      } catch {
        // Fallback: document listeners still track movement inside the window.
      }
    }
    const wrappedMove = (moveEvent) => {
      if (
        typeof moveEvent.pointerId === 'number' &&
        moveEvent.pointerId !== activePointerId
      ) {
        return;
      }
      moveHandler(moveEvent);
    };
    const wrappedEnd = (endEvent) => {
      if (
        typeof endEvent.pointerId === 'number' &&
        endEvent.pointerId !== activePointerId
      ) {
        return;
      }
      endHandler(endEvent);
    };
    document.addEventListener('pointermove', wrappedMove);
    document.addEventListener('pointerup', wrappedEnd);
    document.addEventListener('pointercancel', wrappedEnd);
    captureTarget?.addEventListener?.('lostpointercapture', wrappedEnd);
    activeCleanup = () => {
      document.removeEventListener('pointermove', wrappedMove);
      document.removeEventListener('pointerup', wrappedEnd);
      document.removeEventListener('pointercancel', wrappedEnd);
      captureTarget?.removeEventListener?.('lostpointercapture', wrappedEnd);
      releasePointerCapture();
    };
    return;
  }

  document.addEventListener('mousemove', moveHandler);
  document.addEventListener('mouseup', endHandler);
  activeCleanup = () => {
    document.removeEventListener('mousemove', moveHandler);
    document.removeEventListener('mouseup', endHandler);
  };
};

const cleanupGestureListeners = () => {
  if (activeCleanup) {
    const cleanup = activeCleanup;
    activeCleanup = undefined;
    cleanup();
  } else {
    releasePointerCapture();
  }
};

export const dragStartHandler = (event) => {
  if (
    (typeof event.button === 'number' && event.button !== 0) ||
    event.isPrimary === false
  ) {
    return;
  }
  if (dragging || resizing) {
    cancelDrag();
  }
  logger.log('drag start');
  event.preventDefault?.();
  dragging = true;
  dragPixelRatio = getPixelRatio();
  const winPos = getWindowPosition();
  dragStartScreenX = event.screenX;
  dragStartScreenY = event.screenY;
  dragStartWindowX = winPos[0];
  dragStartWindowY = winPos[1];
  lastTargetPos = winPos;
  lastSentWinset = {
    ...lastSentWinset,
    pos: `${Math.round(winPos[0] + screenOffset[0])},${Math.round(
      winPos[1] + screenOffset[1],
    )}`,
  };
  attachGestureListeners(event, dragMoveHandler, dragEndHandler);
  setDraggingClass(true);
  globalEvents.emit('window-dragging', true);
};

const dragEndHandler = (event) => {
  if (!dragging) {
    return;
  }
  logger.log('drag end');
  if (
    event &&
    event.type !== 'pointercancel' &&
    event.type !== 'lostpointercapture'
  ) {
    dragMoveHandler(event);
  }
  flushWinsetNow();
  cleanupGestureListeners();
  dragging = false;
  setDraggingClass(resizing);
  globalEvents.emit('window-dragging', resizing);
  storeWindowGeometry({ pos: lastTargetPos });
};

const dragMoveHandler = (event) => {
  if (!dragging) {
    return;
  }
  event.preventDefault?.();
  const nextX =
    dragStartWindowX + (event.screenX - dragStartScreenX) * dragPixelRatio;
  const nextY =
    dragStartWindowY + (event.screenY - dragStartScreenY) * dragPixelRatio;
  lastTargetPos = [nextX, nextY];
  setWindowPositionBatched(nextX, nextY);
};

export const resizeStartHandler = (x, y) => (event) => {
  if (
    (typeof event.button === 'number' && event.button !== 0) ||
    event.isPrimary === false
  ) {
    return;
  }
  if (dragging || resizing) {
    cancelDrag();
  }
  resizeMatrix = [x, y];
  logger.log('resize start', resizeMatrix);
  event.preventDefault?.();
  resizing = true;
  dragPixelRatio = getPixelRatio();
  const winSize = getWindowSize();
  dragStartScreenX = event.screenX;
  dragStartScreenY = event.screenY;
  initialSize = winSize;
  size = winSize;
  lastSentWinset = {
    ...lastSentWinset,
    size: `${Math.round(winSize[0])}x${Math.round(winSize[1])}`,
  };
  attachGestureListeners(event, resizeMoveHandler, resizeEndHandler);
  setDraggingClass(true);
  globalEvents.emit('window-dragging', true);
};

const resizeEndHandler = (event) => {
  if (!resizing) {
    return;
  }
  logger.log('resize end', size);
  if (
    event &&
    event.type !== 'pointercancel' &&
    event.type !== 'lostpointercapture'
  ) {
    resizeMoveHandler(event);
  }
  flushWinsetNow();
  cleanupGestureListeners();
  resizing = false;
  setDraggingClass(dragging);
  globalEvents.emit('window-dragging', dragging);
  storeWindowGeometry({ size });
};

const resizeMoveHandler = (event) => {
  if (!resizing) {
    return;
  }
  event.preventDefault?.();
  const dx = (event.screenX - dragStartScreenX) * dragPixelRatio;
  const dy = (event.screenY - dragStartScreenY) * dragPixelRatio;
  // Extra 1x1 area ensures the browser can still see the cursor.
  const nextWidth = Math.max(
    initialSize[0] + resizeMatrix[0] * dx + 1,
    150 * dragPixelRatio,
  );
  const nextHeight = Math.max(
    initialSize[1] + resizeMatrix[1] * dy + 1,
    50 * dragPixelRatio,
  );
  size = [nextWidth, nextHeight];
  setWindowSizeBatched(nextWidth, nextHeight);
};

export const cancelDrag = () => {
  if (winsetRaf !== undefined) {
    cancelFrame(winsetRaf);
    winsetRaf = undefined;
  }
  pendingWinset = {};
  cleanupGestureListeners();
  setDraggingClass(false);
  if (dragging || resizing) {
    dragging = false;
    resizing = false;
    globalEvents.emit('window-dragging', false);
  }
};
