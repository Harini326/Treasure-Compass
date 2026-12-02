import { CANVAS_HEIGHT, CANVAS_WIDTH } from '../config/constants.js';

/**
 * Computes the largest 16:9 (or logicalWidth:logicalHeight) CSS viewport size
 * that fits inside a container without cropping or stretching, along with the
 * backing pixel buffer dimensions for crisp HiDPI rendering.
 *
 * @param {Object} params
 * @param {number} params.containerWidth - Available container width in CSS px.
 * @param {number} params.containerHeight - Available container height in CSS px.
 * @param {number} [params.logicalWidth] - Internal logical game width.
 * @param {number} [params.logicalHeight] - Internal logical game height.
 * @param {number} [params.devicePixelRatio] - Browser display pixel density.
 * @param {number} [params.maxDpr] - Cap on DPR to preserve frame rate on 4K/mobile.
 * @returns {{
 *   displayWidth: number,
 *   displayHeight: number,
 *   bufferWidth: number,
 *   bufferHeight: number,
 *   scale: number,
 *   dpr: number
 * }}
 */
export function computeScaledViewport({
  containerWidth,
  containerHeight,
  logicalWidth = CANVAS_WIDTH,
  logicalHeight = CANVAS_HEIGHT,
  devicePixelRatio = 1,
  maxDpr = 2,
}) {
  const safeContainerW = Math.max(1, containerWidth);
  const safeContainerH = Math.max(1, containerHeight);
  const safeDpr = Math.min(Math.max(1, devicePixelRatio || 1), maxDpr);

  const scale = Math.min(
    safeContainerW / logicalWidth,
    safeContainerH / logicalHeight
  );

  const displayWidth = Math.max(1, Math.floor(logicalWidth * scale));
  const displayHeight = Math.max(1, Math.floor(logicalHeight * scale));

  const bufferWidth = Math.round(logicalWidth * safeDpr);
  const bufferHeight = Math.round(logicalHeight * safeDpr);

  return {
    displayWidth,
    displayHeight,
    bufferWidth,
    bufferHeight,
    scale,
    dpr: safeDpr,
  };
}

/**
 * Binds responsive 16:9 canvas scaling to a container element and window resize events.
 * Keeps the drawing context scaled so callers always draw in logical coordinates
 * (e.g. 0..960 by 0..540) regardless of screen size or display density.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {HTMLElement} container
 * @param {Object} [options]
 * @param {number} [options.logicalWidth]
 * @param {number} [options.logicalHeight]
 * @param {(viewport: ReturnType<typeof computeScaledViewport>) => void} [options.onResize]
 * @returns {{ resize: () => ReturnType<typeof computeScaledViewport>, destroy: () => void }}
 */
export function attachCanvasScaler(canvas, container, options = {}) {
  const logicalWidth = options.logicalWidth ?? CANVAS_WIDTH;
  const logicalHeight = options.logicalHeight ?? CANVAS_HEIGHT;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('CanvasScaler could not obtain a 2D rendering context.');
  }

  let currentViewport = null;

  const resize = () => {
    const styles = globalThis.getComputedStyle
      ? globalThis.getComputedStyle(container)
      : null;
    const padX = styles
      ? parseFloat(styles.paddingLeft || '0') + parseFloat(styles.paddingRight || '0')
      : 0;
    const padY = styles
      ? parseFloat(styles.paddingTop || '0') + parseFloat(styles.paddingBottom || '0')
      : 0;

    const availableWidth = Math.max(1, container.clientWidth - padX);
    const availableHeight = Math.max(1, container.clientHeight - padY);

    currentViewport = computeScaledViewport({
      containerWidth: availableWidth,
      containerHeight: availableHeight,
      logicalWidth,
      logicalHeight,
      devicePixelRatio: globalThis.devicePixelRatio || 1,
    });

    canvas.style.width = `${currentViewport.displayWidth}px`;
    canvas.style.height = `${currentViewport.displayHeight}px`;

    if (
      canvas.width !== currentViewport.bufferWidth ||
      canvas.height !== currentViewport.bufferHeight
    ) {
      canvas.width = currentViewport.bufferWidth;
      canvas.height = currentViewport.bufferHeight;
    }

    // Map logical coordinates (960x540) cleanly onto the HiDPI backing buffer
    ctx.setTransform(currentViewport.dpr, 0, 0, currentViewport.dpr, 0, 0);

    if (typeof options.onResize === 'function') {
      options.onResize(currentViewport);
    }

    return currentViewport;
  };

  resize();

  const handleWindowResize = () => resize();
  globalThis.addEventListener?.('resize', handleWindowResize);

  let resizeObserver = null;
  if (typeof globalThis.ResizeObserver === 'function') {
    resizeObserver = new globalThis.ResizeObserver(() => resize());
    resizeObserver.observe(container);
  }

  return {
    resize,
    getViewport: () => currentViewport,
    destroy: () => {
      globalThis.removeEventListener?.('resize', handleWindowResize);
      resizeObserver?.disconnect();
    },
  };
}
