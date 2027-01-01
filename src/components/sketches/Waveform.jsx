"use client";

import Sketch, { HEIGHT } from "./Sketch";

const COLUMNS = 440; // points on screen
const SPEED = 7; // points per second
const NOISE_PER_PIXEL = 0.12; // noise added per pixel of pointer travel
const MAX_NOISE = 55;

// A few sines that drift in and out of step, like the overlapping hum of many
// binary stars. Only an illustration: [points per cycle, height, phase].
const WAVES = [
  [16.1, 17, 0.4],
  [20.7, 4.5, 2.1],
  [28.5, 5, 4.4],
  [31.3, 4, 1.2],
  [47.9, 3, 5.3],
];
const strain = (position) =>
  WAVES.reduce(
    (sum, [period, height, phase]) =>
      sum + height * Math.sin((2 * Math.PI * position) / period + phase),
    0
  );

// Hovering lets the signal drift by. Moving adds noise, which then dies away: a
// nudge barely shows, fast scrubbing goes wild.
function create(svg) {
  const path = svg.querySelector("path");
  let shift = 0;
  let noise = 0;
  let center = 0;

  return {
    draw(width) {
      let d = "";
      for (let i = 0; i <= COLUMNS; i++) {
        const x = (i / COLUMNS) * width;
        let y = HEIGHT / 2 - strain(i + shift);
        if (noise > 0) {
          const envelope = Math.exp(-(((i / COLUMNS - center) / 0.065) ** 2));
          y += envelope * noise * (Math.random() * 2 - 1);
        }
        d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      path.setAttribute("d", d);
    },
    step(seconds, pointer, travel, width) {
      if (pointer) {
        shift += SPEED * seconds;
        center = pointer.x / width;
      }
      noise = Math.min(noise + travel * NOISE_PER_PIXEL, MAX_NOISE);
      noise *= Math.exp(-3.7 * seconds);
      if (noise < 0.2) noise = 0;
      return noise > 0;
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
