"use client";

import Sketch, { HEIGHT } from "./Sketch";
import { clamp } from "./shared";

const POINTS = [220, 440]; // across the drawing: on a phone, on a wide screen
const DRIFT = 3.5; // points per second, on its own
const SPEED = 7; // while hovered over
const NOISE_PER_PIXEL = 0.12; // noise added per pixel of pointer travel
const TAP_NOISE = 38;
const MAX_NOISE = 55;
const SPREAD = 28; // how far the noise reaches, in points
const FADE = 3.7; // higher dies away sooner
const SILENT = 0.2; // noise too small to see
const MAX_TAPS = 6; // that can be dying away at once

// A few sines that drift in and out of step, like the overlapping hum of many
// binary stars. Only an illustration: [points per cycle, height, phase].
const WAVES = [
  [16.1, 17, 0.4],
  [20.7, 4.5, 2.1],
  [28.5, 5, 4.4],
  [31.3, 4, 1.2],
  [47.9, 3, 5.3],
].map(([period, height, phase]) => {
  const turn = (2 * Math.PI) / period;
  return { turn, height, phase, sin: Math.sin(turn), cos: Math.cos(turn) };
});

const round = (value) => Math.round(value * 10) / 10; // faster than toFixed
const fade = (noise, seconds) => {
  const left = noise * Math.exp(-FADE * seconds);
  return left < SILENT ? 0 : left;
};

// The signal drifts by on its own, slowly, and faster under the mouse. Moving
// over it adds noise, which then dies away: a nudge barely shows, fast scrubbing
// goes wild. Each press leaves a burst of noise where it landed.
function create(svg) {
  const path = svg.querySelector("path");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let shift = 0;
  let noise = 0;
  let center = 0; // in pixels, like the taps
  let taps = [];

  return {
    draw(width) {
      const points = Math.round(clamp(width / 2, ...POINTS));
      const gap = width / points;
      const heights = new Float64Array(points + 1).fill(HEIGHT / 2);
      // Each sine turns by the same angle from point to point, so it only needs
      // Math.sin for its first one.
      for (const wave of WAVES) {
        const start = wave.turn * shift + wave.phase;
        let s = Math.sin(start);
        let c = Math.cos(start);
        for (let i = 0; i <= points; i++) {
          heights[i] -= wave.height * s;
          const next = s * wave.cos + c * wave.sin;
          c = c * wave.cos - s * wave.sin;
          s = next;
        }
      }
      const bursts = noise > 0 ? [...taps, { x: center, noise }] : taps;
      for (const burst of bursts) {
        const middle = burst.x / gap;
        const reach = 2.5 * SPREAD; // past this the envelope is almost 0
        const from = Math.max(Math.ceil(middle - reach), 0);
        const to = Math.min(Math.floor(middle + reach), points);
        for (let i = from; i <= to; i++) {
          const envelope = Math.exp(-(((i - middle) / SPREAD) ** 2));
          heights[i] += envelope * burst.noise * (Math.random() * 2 - 1);
        }
      }

      let d = `M0 ${round(heights[0])}`;
      for (let i = 1; i <= points; i++) {
        d += `L${round(i * gap)} ${round(heights[i])}`;
      }
      path.setAttribute("d", d);
    },
    step(seconds, pointer, travel) {
      if (pointer) center = pointer.x;
      if (pointer || !still) shift += (pointer ? SPEED : DRIFT) * seconds;

      noise = Math.min(noise + travel * NOISE_PER_PIXEL, MAX_NOISE);
      noise = fade(noise, seconds);
      for (const tap of taps) tap.noise = fade(tap.noise, seconds);
      taps = taps.filter((tap) => tap.noise > 0);
      return !still || noise > 0 || taps.length > 0;
    },
    press(point) {
      if (!point) return;
      taps = [...taps.slice(1 - MAX_TAPS), { x: point.x, noise: TAP_NOISE }];
    },
  };
}

export default function Waveform() {
  return (
    <Sketch
      create={create}
      label="An illustration of a gravitational wave signal"
    >
      <path />
    </Sketch>
  );
}
