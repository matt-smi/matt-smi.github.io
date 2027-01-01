"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { getMotion, subscribeMotion } from "@/lib/motion";
import styles from "@/app/ui/sketch.module.css";

export const HEIGHT = 88;
const FIRST_FRAME = 1 / 60; // seconds
const LONGEST_FRAME = 0.05; // so nothing jumps after a hiccup
const ENTRANCE = 0.4; // how much has to be on screen to draw it in

/**
 * A line drawing that you can hover over or press. It keeps its state when you
 * leave, and only runs while it's on screen and `step` has something to move.
 * Pausing animations puts it back to the first frame, as only a picture.
 *
 * `create(svg)` returns:
 *   draw(width, height)               draw the current state
 *   step(seconds, pointer, travel, width, height)
 *                                     advance; return true to keep going without
 *                                     a pointer. `pointer` is {x, y} or
 *                                     null, `travel` the pixels it moved.
 *   press(point, width, height)       optional; clicked, tapped or Enter/Space.
 *                                     `point` is null from the keyboard.
 *   focus()                           optional; a finger landed on an `aimable`
 *                                     sketch, which has its attention until
 *                                     leave().
 *   leave()                           optional; attention moved elsewhere: the
 *                                     mouse left, or there was a scroll, a tap
 *                                     outside, or a switch of window.
 *
 * The first time it's on screen, the drawing is drawn in from left to right,
 * unless `drawn` is set or animations are paused.
 *
 * With `aimable`, a finger drags to aim and lifts to press. The first touch can
 * still scroll the page; after that, drags belong to the sketch until leave().
 *
 * `phoneHeight` replaces `height` on narrow screens.
 *
 * Over a sketch the mouse becomes a ring, unless it isn't `hoverable`.
 */
export default function Sketch({
  create,
  label,
  height = HEIGHT,
  phoneHeight = height,
  pressable = false,
  aimable = false,
  hoverable = true,
  drawn = false,
  children,
}) {
  const svgRef = useRef(null);
  const paused =
    useSyncExternalStore(subscribeMotion, getMotion, () => "on") === "off";

  useEffect(() => {
    const svg = svgRef.current;
    const target = svg.parentElement;
    let sketch = create(svg);
    let width = 0;
    let tall = height; // the height now, which depends on the screen
    let pointer = null;
    let input = null; // the last kind of pointer used
    let previous = null;
    let travel = 0;
    let visible = false;
    let last = null;
    let frame = null;
    let paused = getMotion() === "off";

    const tick = (now) => {
      // The first frame moves too, so that a press shows right away.
      const seconds =
        last === null
          ? FIRST_FRAME
          : Math.min((now - last) / 1000, LONGEST_FRAME);
      last = now;
      const busy = sketch.step(seconds, pointer, travel, width, tall);
      travel = 0;
      sketch.draw(width, tall);
      frame = null;
      if (visible && (busy || pointer)) start();
      else last = null;
    };
    const start = () => {
      if (visible && width && !paused) frame ??= requestAnimationFrame(tick);
    };

    const locate = (event) => {
      const box = svg.getBoundingClientRect();
      return { x: event.clientX - box.left, y: event.clientY - box.top };
    };
    const onMove = (event) => {
      if (paused || !hoverable) return;
      pointer = locate(event);
      if (previous) {
        travel += Math.hypot(pointer.x - previous.x, pointer.y - previous.y);
      }
      previous = pointer;
      start();
    };
    const lose = () => {
      pointer = null;
      previous = null;
      delete target.dataset.focused;
      sketch.leave?.();
      start();
    };
    const onLeave = (event) => {
      pointer = null;
      previous = null;
      // A lifted finger also "leaves", but that's just the end of a tap.
      if (event.pointerType === "mouse") lose();
      else start();
    };
    const onDownAnywhere = (event) => {
      input = event.pointerType;
      if (!target.contains(event.target)) lose();
    };
    // A mouse can scroll and stay on the sketch; a finger can't.
    const onScroll = () => {
      if (input === "touch") lose();
    };
    const onDown = (event) => {
      if (paused || event.button !== 0) return;
      if (aimable && event.pointerType === "touch") {
        if (!event.isPrimary) return;
        pointer = locate(event);
        target.dataset.focused = ""; // the CSS stops drags from scrolling
        sketch.focus?.();
      } else {
        sketch.press?.(locate(event), width, tall);
      }
      start();
    };
    const onUp = (event) => {
      if (paused || !aimable || event.pointerType !== "touch") return;
      if (!event.isPrimary || !("focused" in target.dataset)) return;
      sketch.press?.(locate(event), width, tall);
      start();
    };
    const onKey = (event) => {
      if (paused) return;
      if (event.key !== " " && event.key !== "Enter") return;
      event.preventDefault();
      if (event.repeat) return;
      sketch.press?.(null, width, tall);
      start();
    };

    const resize = new ResizeObserver(([entry]) => {
      width = entry.contentRect.width;
      tall = entry.contentRect.height;
      if (!width) return;
      svg.setAttribute("viewBox", `0 0 ${width} ${tall}`);
      sketch.draw(width, tall);
      start();
    });
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        start();
        return;
      }
      lose();
      cancelAnimationFrame(frame);
      frame = null;
      last = null;
    });

    // Pausing goes back to the first frame.
    const unsubscribe = subscribeMotion(() => {
      paused = getMotion() === "off";
      if (paused) {
        entrance.disconnect();
        svg.dataset.drawn = "already";
        lose();
        cancelAnimationFrame(frame);
        frame = null;
        last = null;
        travel = 0;
        sketch = create(svg);
        if (width) sketch.draw(width, tall);
      } else {
        start();
      }
    });

    // The CSS hides the svg until it has data-drawn, then sweeps it in.
    const entrance = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        entrance.disconnect();
        svg.dataset.drawn = "in";
      },
      { threshold: ENTRANCE }
    );
    if (drawn || paused) svg.dataset.drawn = "already";
    else if (!("drawn" in svg.dataset)) entrance.observe(svg);

    resize.observe(svg);
    intersection.observe(svg);
    target.addEventListener("pointermove", onMove);
    target.addEventListener("pointerleave", onLeave);
    target.addEventListener("pointercancel", lose);
    target.addEventListener("blur", lose);
    window.addEventListener("blur", lose);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("pointerdown", onDownAnywhere, true);
    target.addEventListener("pointerdown", onDown);
    target.addEventListener("pointerup", onUp);
    if (pressable) {
      target.addEventListener("keydown", onKey);
    }
    return () => {
      cancelAnimationFrame(frame);
      unsubscribe();
      resize.disconnect();
      intersection.disconnect();
      entrance.disconnect();
      target.removeEventListener("pointermove", onMove);
      target.removeEventListener("pointerleave", onLeave);
      target.removeEventListener("pointercancel", lose);
      target.removeEventListener("blur", lose);
      window.removeEventListener("blur", lose);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("pointerdown", onDownAnywhere, true);
      target.removeEventListener("pointerdown", onDown);
      target.removeEventListener("pointerup", onUp);
      target.removeEventListener("keydown", onKey);
    };
  }, [create, height, pressable, aimable, hoverable, drawn]);

  const Tag = pressable ? "button" : "div";
  return (
    <Tag
      className={styles.sketch}
      aria-label={label}
      data-ring={!paused && hoverable ? "" : undefined}
      {...(pressable ? { type: "button", disabled: paused } : { role: "img" })}
    >
      <svg
        ref={svgRef}
        style={{ "--height": `${height}px`, "--phone-height": `${phoneHeight}px` }}
        aria-hidden="true"
      >
        {children}
      </svg>
    </Tag>
  );
}
