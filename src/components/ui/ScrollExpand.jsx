'use client';

/* eslint-disable react-hooks/refs, @next/next/no-img-element */
import { useCallback, useEffect, useRef } from 'react';

import { proxiedImage, proxiedSrcSet } from '@/lib/utils';

import './ScrollExpand.css';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

const smoothstep = (edge0, edge1, x) => {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
};

const ScrollExpand = ({
  src = '',
  mediaType = 'image',
  poster = '',
  alt = '',
  title = '',
  scrollHint = '',
  startWidth = 42,
  startHeight = 58,
  startRadius = 24,
  endRadius = 0,
  mediaZoom = 1.35,
  scrollDistance = 1.2,
  holdDistance = 0.35,
  smoothing = 0.1,
  overlayScrim = 0.45,
  useWindowScroll = false,
  enabled = true,
  children,
  className = '',
  style,
  ...rest
}) => {
  const rootRef = useRef(null);
  const trackRef = useRef(null);
  const stageRef = useRef(null);
  const frameRef = useRef(null);
  const mediaRef = useRef(null);
  const titleRef = useRef(null);
  const overlayRef = useRef(null);
  const overlayInnerRef = useRef(null);
  const scrimRef = useRef(null);
  const hintRef = useRef(null);

  const propsRef = useRef({});
  propsRef.current = {
    startWidth,
    startHeight,
    startRadius,
    endRadius,
    mediaZoom,
    scrollDistance,
    holdDistance,
    smoothing,
    overlayScrim,
    useWindowScroll,
    enabled
  };

  const applyProgress = useCallback(p => {
    const frame = frameRef.current;
    const media = mediaRef.current;
    if (!frame || !media) return;
    const c = propsRef.current;

    const e = smoothstep(0, 1, p);

    const w = c.startWidth + (100 - c.startWidth) * e;
    const h = c.startHeight + (100 - c.startHeight) * e;
    const ix = Math.max(0, (100 - w) / 2);
    const iy = Math.max(0, (100 - h) / 2);
    const r = c.startRadius + (c.endRadius - c.startRadius) * e;
    frame.style.clipPath = `inset(${iy}% ${ix}% ${iy}% ${ix}% round ${r}px)`;

    media.style.transform = `scale(${c.mediaZoom + (1 - c.mediaZoom) * e})`;

    if (scrimRef.current) scrimRef.current.style.opacity = `${c.overlayScrim * e}`;

    if (titleRef.current) {
      const out = smoothstep(0.4, 0.88, p);
      titleRef.current.style.opacity = `${1 - out}`;
      titleRef.current.style.transform = `translate3d(0, ${-28 * out}px, 0) scale(${1 + 0.06 * out})`;
    }

    if (hintRef.current) {
      const gone = smoothstep(0, 0.12, p);
      hintRef.current.style.opacity = `${1 - gone}`;
      hintRef.current.style.transform = `translate3d(0, ${8 * gone}px, 0)`;
    }

    if (overlayRef.current) {
      const inn = smoothstep(0.68, 1, p);
      overlayRef.current.style.opacity = `${inn}`;
      overlayRef.current.style.transform = `translate3d(0, ${18 * (1 - inn)}px, 0)`;
    }
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const track = trackRef.current;
    const stage = stageRef.current;
    if (!root || !track || !stage) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Touch scrolling is already smooth (native momentum). Easing on top of it
    // makes the photo trail the finger and keep moving after it stops, so the
    // animation follows the scroll directly there. Smoothing stays for mouse
    // wheels, whose steps are coarse.
    const directScroll = reduceMotion || window.matchMedia('(pointer: coarse)').matches;

    let raf = 0;
    let current = 0;
    let target = 0;
    let stageH = 0;
    // How far the revealed content is taller than the stage. When it is, the
    // pinned section gets that much extra scroll and the content scrolls up
    // through it before the hold, so nothing is cut off on short screens.
    let overflow = 0;
    let shift = -1;
    let running = false;

    const measureOverflow = () => {
      const overlay = overlayRef.current;
      const inner = overlayInnerRef.current;
      if (!overlay || !inner) return 0;
      const cs = getComputedStyle(overlay);
      const needed = inner.offsetHeight + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
      return Math.max(0, Math.ceil(needed - overlay.clientHeight));
    };

    let trackH = 0;
    let width = 0;
    /** Re-reads the layout; returns true if anything that drives it changed. */
    const measure = () => {
      const c = propsRef.current;
      if (c.useWindowScroll) {
        // Sized in CSS (100lvh) so it stays put while the mobile address bar
        // slides in and out; window.innerHeight changes on every slide.
        stageH = stage.offsetHeight;
      } else {
        stageH = root.clientHeight;
        stage.style.height = `${stageH}px`;
      }
      if (stageH <= 0) return false;
      overflow = measureOverflow();
      const nextTrackH = Math.round(
        stageH * (1 + Math.max(0, c.scrollDistance) + Math.max(0, c.holdDistance)) + overflow
      );
      const nextWidth = root.clientWidth || stageH;
      if (nextTrackH === trackH && nextWidth === width) return false;
      trackH = nextTrackH;
      width = nextWidth;
      track.style.height = `${trackH}px`;
      stage.style.setProperty('--se-title-size', `${clamp(width * 0.075, 20, 84)}px`);
      return true;
    };

    const scrolled = () =>
      propsRef.current.useWindowScroll ? -track.getBoundingClientRect().top : root.scrollTop;

    const readProgress = () => {
      const c = propsRef.current;
      if (!c.enabled) return 1;
      const span = stageH * Math.max(0.01, c.scrollDistance);
      return clamp(scrolled() / span, 0, 1);
    };

    // Moves the content 1:1 with the scroll once the image has fully opened,
    // like a normal scroll, so it tracks the finger without lag.
    const applyShift = () => {
      const inner = overlayInnerRef.current;
      if (!inner) return;
      const c = propsRef.current;
      const span = c.enabled ? stageH * Math.max(0.01, c.scrollDistance) : 0;
      const next = overflow ? Math.round(clamp(scrolled() - span, 0, overflow)) : 0;
      if (next === shift) return;
      shift = next;
      inner.style.transform = next ? `translate3d(0, ${-next}px, 0)` : '';
    };

    const tick = () => {
      const c = propsRef.current;
      const k = c.smoothing <= 0 ? 1 : 1 - Math.exp(-1 / (60 * c.smoothing));
      current += (target - current) * k;
      if (Math.abs(target - current) < 0.0004) {
        current = target;
        running = false;
      }
      applyProgress(current);
      raf = running ? requestAnimationFrame(tick) : 0;
    };

    const kick = () => {
      if (running) return;
      running = true;
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      applyShift();
      target = readProgress();
      if (propsRef.current.smoothing <= 0 || directScroll) {
        current = target;
        applyProgress(current);
        return;
      }
      kick();
    };

    const onResize = () => {
      // Address-bar slides and similar no-op resizes: just keep in sync,
      // without snapping an animation that is in progress.
      if (!measure()) {
        onScroll();
        return;
      }
      applyShift();
      target = readProgress();
      current = target;
      applyProgress(current);
    };

    measure();
    applyShift();
    target = readProgress();
    current = target;
    applyProgress(current);

    const scroller = useWindowScroll ? window : root;
    scroller.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    const ro = new ResizeObserver(onResize);
    ro.observe(root);
    // Content height changes too (web fonts arriving, text wrapping).
    if (overlayInnerRef.current) ro.observe(overlayInnerRef.current);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      scroller.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      ro.disconnect();
    };
  }, [applyProgress, useWindowScroll]);

  const media =
    mediaType === 'video' ? (
      <video
        ref={mediaRef}
        className="scroll-expand__media"
        src={src}
        poster={poster}
        autoPlay
        muted
        loop
        playsInline
      />
    ) : (
      <img
        ref={mediaRef}
        className="scroll-expand__media"
        src={proxiedImage(src, 1920)}
        srcSet={proxiedSrcSet(src)}
        sizes="100vw"
        alt={alt}
        fetchPriority="high"
        decoding="async"
        draggable={false}
      />
    );

  return (
    <div
      ref={rootRef}
      className={`scroll-expand ${useWindowScroll ? '' : 'scroll-expand--scroller'} ${className}`.trim()}
      style={style}
      {...rest}
    >
      <div ref={trackRef} className="scroll-expand__track">
        <div ref={stageRef} className="scroll-expand__stage">
          <div ref={frameRef} className="scroll-expand__frame">
            {media}
            <div ref={scrimRef} className="scroll-expand__scrim" />
            {children ? (
              <div ref={overlayRef} className="scroll-expand__overlay">
                <div ref={overlayInnerRef} className="scroll-expand__overlay-inner">
                  {children}
                </div>
              </div>
            ) : null}
          </div>
          {title ? (
            <div ref={titleRef} className="scroll-expand__title">
              {title}
            </div>
          ) : null}
          {scrollHint ? (
            <div ref={hintRef} className="scroll-expand__hint">
              {scrollHint}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default ScrollExpand;
