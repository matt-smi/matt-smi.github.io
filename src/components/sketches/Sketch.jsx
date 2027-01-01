"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { getMotion, subscribeMotion } from "@/lib/motion";
import styles from "@/app/ui/sketch.module.css";

export const HEIGHT = 88;

/**
 * A line drawing that stays still until you hover over or press it, and keeps
 * its state when you leave. Pausing animations puts it back to
 * the first frame, as only a picture.
 *
 * `create(svg)` returns:
 *   draw(width)                       draw the current state
 *   step(seconds, pointer, travel, width)
 *                                     advance; return true to keep going after
 *                                     the pointer leaves. `pointer` is {x, y} or
 *                                     null, `travel` the pixels it moved.
 *   press(point)                      optional; clicked, tapped or Enter/Space.
 *                                     `point` is null from the keyboard.
 *   leave()                           optional; attention moved elsewhere: the
 *                                     mouse left, or there was a scroll, a tap
 *                                     outside, or a switch of window.
 *
 * The first time it's on screen, the drawing is drawn in from left to right,
 * unless `drawn` is set or animations are paused.
 *
 * Over a sketch the mouse becomes a ring, unless it isn't `hoverable`.
 */
export default function Sketch({
  create,
  label,
  height = HEIGHT,
  pressable = false,
  hoverable = true,
  drawn = false,
  children,
}) {
  const svgRef = useRef(null);
  const ringRef = useRef(null);
  const paused =
    useSyncExternalStore(subscribeMotion, getMotion, () => "on") === "off";

  useEffect(() => {
    const svg = svgRef.current;
    const target = svg.parentElement;
    let sketch = create(svg);
    let width = 0;
    let pointer = null;
    let input = null; // the last kind of pointer used
    let previous = null;
    let travel = 0;
    let visible = false;
    let last = null;
    let frame = null;
    let paused = getMotion() === "off";

    const tick = (now) => {
      const seconds = last === null ? 0 : Math.min((now - last) / 1000, 0.05);
      last = now;
      const busy = sketch.step(seconds, pointer, travel, width);
      travel = 0;
      sketch.draw(width);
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
    const moveRing = (event) => {
      if (!ringRef.current) return;
      const { x, y } = locate(event);
      ringRef.current.style.transform = `translate(${x}px, ${y}px)`;
    };
    const onMove = (event) => {
      if (paused || !hoverable) return;
      moveRing(event);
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
      sketch.press?.(locate(event), width);
      start();
    };
    const onKey = (event) => {
      if (paused) return;
      if (event.key !== " " && event.key !== "Enter") return;
      event.preventDefault();
      if (event.repeat) return;
      sketch.press?.(null, width);
      start();
    };

    const resize = new ResizeObserver(([entry]) => {
      width = entry.contentRect.width;
      if (!width) return;
      svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
      sketch.draw(width);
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
        if (width) sketch.draw(width);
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
      { threshold: 0.4 }
    );
    if (drawn || paused) svg.dataset.drawn = "already";
    else if (!("drawn" in svg.dataset)) entrance.observe(svg);

    resize.observe(svg);
    intersection.observe(svg);
    target.addEventListener("pointerenter", moveRing);
    target.addEventListener("pointermove", onMove);
    target.addEventListener("pointerleave", onLeave);
    target.addEventListener("pointercancel", lose);
    target.addEventListener("blur", lose);
    window.addEventListener("blur", lose);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("pointerdown", onDownAnywhere, true);
    if (pressable) {
      target.addEventListener("pointerdown", onDown);
      target.addEventListener("keydown", onKey);
    }
    return () => {
      cancelAnimationFrame(frame);
      unsubscribe();
      resize.disconnect();
      intersection.disconnect();
      entrance.disconnect();
      target.removeEventListener("pointerenter", moveRing);
      target.removeEventListener("pointermove", onMove);
      target.removeEventListener("pointerleave", onLeave);
      target.removeEventListener("pointercancel", lose);
      target.removeEventListener("blur", lose);
      window.removeEventListener("blur", lose);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("pointerdown", onDownAnywhere, true);
      target.removeEventListener("pointerdown", onDown);
      target.removeEventListener("keydown", onKey);
    };
  }, [create, height, pressable, hoverable, drawn]);

  const Tag = pressable ? "button" : "div";
  return (
    <Tag
      className={styles.sketch}
      aria-label={label}
      {...(pressable ? { type: "button", disabled: paused } : { role: "img" })}
    >
      <svg ref={svgRef} style={{ height }} aria-hidden="true">
        {children}
      </svg>
      {!paused && hoverable && <span ref={ringRef} className={styles.ring} />}
    </Tag>
  );
}
