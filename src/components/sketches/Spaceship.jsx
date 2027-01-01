"use client";

import Sketch, { HEIGHT } from "./Sketch";
import { findParts, mix, smooth } from "./shared";

const GROUND = HEIGHT - 14;
const CURVE = 9; // how much lower the ground is at the sides
const REACH = 26; // how close the pointer has to get to pick up a part
const TILT = 14; // degrees the wreck leans
const SINK = 9; // the bare hull sits lower, without its engine and fins
const ATTACH = 0.45; // seconds for a part to fly home
const LIFT = 26; // how high a part arcs on its way
const REST = 6; // a loose part's centre, above the ground
const LAUNCH = 2.2; // seconds, including the rumble
const RUMBLE = { seconds: 0.5, pace: 90, size: 0.7 };
const HEADING = 78; // degrees the ship turns as it leaves
const AWAY = 0.7;
const LANDING = 0.6;

const HULL = "M-8 -8V-28H8V-8Z";

// Each part is drawn around its own centre; `home` is where that centre goes on
// the ship, measured from the point between the fins.
const parts = [
  { d: "M-8 8C-8 0 -3 -6 0 -9C3 -6 8 0 8 8Z", home: [0, -36] },
  { d: "M4 -9L-4 3V9L4 1Z", home: [-12, -9] },
  { d: "M-4 -9L4 3V9L-4 1Z", home: [12, -9] },
  { d: "M-3.5 0a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0", home: [0, -20] },
  { d: "M-5 -3L-7 3H7L5 -3Z", home: [0, -5] },
];

// Fractions of the width, measured from the ship in the middle.
const spots = [-0.4, -0.27, -0.15, 0.17, 0.3, 0.42];
// Across, down, and for the ones that twinkle, how far their points reach.
const stars = [
  [0.04, 0.3], [0.11, 0.14, 4], [0.19, 0.42], [0.27, 0.16], [0.36, 0.34, 3],
  [0.43, 0.08], [0.59, 0.14], [0.66, 0.4], [0.74, 0.16, 4.5], [0.82, 0.32],
  [0.9, 0.08], [0.96, 0.4, 3],
];

// The horizon curves away on both sides, to feel like a small planet.
const groundAt = (x, width) => GROUND + CURVE * ((2 * x) / width - 1) ** 2;

function scatter(first = false) {
  const order = first
    ? [1, 3, 0, 4, 2]
    : parts.map((_, i) => i).sort(() => Math.random() - 0.5);
  const free = first
    ? spots.filter((_, i) => i !== 3)
    : [...spots].sort(() => Math.random() - 0.5);
  return order.map((_, i) => ({
    spot: free[order[i]] + (first ? 0 : (Math.random() - 0.5) * 0.05),
    angle: first ? [70, -100, 35, 0, 160][i] : Math.random() * 360 - 180,
    fixed: false,
    progress: 0, // 0 on the ground, 1 on the ship
  }));
}

// Moving over a part (or pressing anywhere) puts it back on the ship. Once it's
// whole, the ship leaves, and another one crashes.
function create(svg) {
  const { ground, ship, flame } = findParts(svg);
  const pieces = [...svg.querySelectorAll("[data-part=piece]")];

  let state = "wreck"; // wreck, launch, away or landing
  let time = 0;
  let clock = 0; // makes the stars twinkle
  let loose = scatter(true);
  let tilt = TILT;
  let lastX = null;

  const enter = (next) => {
    state = next;
    time = 0;
  };

  // Offset from the landing spot, and heading in degrees.
  const flight = (width) => {
    if (state === "away") return { x: 0, y: -HEIGHT * 3, heading: 0 };
    if (state === "landing") {
      const t = Math.min(time / LANDING, 1);
      return { x: 0, y: -HEIGHT * 1.4 * (1 - t * t), heading: 0 };
    }
    if (state !== "launch") return { x: 0, y: 0, heading: 0 };
    const rumble =
      time < RUMBLE.seconds
        ? Math.sin(time * RUMBLE.pace) * RUMBLE.size
        : 0;
    const t =
      Math.max(time - RUMBLE.seconds, 0) / (LAUNCH - RUMBLE.seconds);
    const turn = smooth(Math.min(t * 1.6, 1));
    return {
      x: rumble + (width / 2 + 60) * t ** 2.4,
      y: -30 * smooth(Math.min(t * 1.5, 1)) - 20 * t * t,
      heading: HEADING * turn,
    };
  };

  return {
    draw(width) {
      const middle = width / 2;
      let d = "";
      for (let i = 0; i <= 24; i++) {
        const x = (i / 24) * width;
        d += `${i ? "L" : "M"}${x.toFixed(1)} ${groundAt(x, width).toFixed(1)}`;
      }
      for (const [x, y, size] of stars) {
        const at = `${(x * width).toFixed(1)} ${(y * HEIGHT).toFixed(1)}`;
        if (!size) {
          d += `M${at}h0.01`;
          continue;
        }
        const reach = size * (0.75 + 0.25 * Math.cos(clock * 3 + x * 40));
        const r = reach.toFixed(1);
        const across = (2 * reach).toFixed(1);
        d += `M${at}m-${r} 0h${across}M${at}m0 -${r}v${across}`;
      }
      ground.setAttribute("d", d);

      const { x, y, heading } = flight(width);
      const shipX = middle + x;
      const shipY = groundAt(middle, width) + y + (SINK * tilt) / TILT;
      const angle = heading + tilt;
      const radians = (angle * Math.PI) / 180;
      ship.setAttribute(
        "transform",
        `translate(${shipX.toFixed(1)} ${shipY.toFixed(1)}) rotate(${angle.toFixed(1)})`
      );
      flame.setAttribute(
        "d",
        state === "launch"
          ? `M-4 -1Q-3 ${6 + Math.random() * 4} 0 ${10 + Math.random() * 8}Q3 ${6 + Math.random() * 4} 4 -1`
          : "M0 0"
      );

      loose.forEach((part, i) => {
        const [hx, hy] = parts[i].home;
        const t = smooth(part.progress);
        const homeX = shipX + hx * Math.cos(radians) - hy * Math.sin(radians);
        const homeY = shipY + hx * Math.sin(radians) + hy * Math.cos(radians);
        const restX = middle + part.spot * width;
        const restY = groundAt(restX, width) - REST;
        const lift = LIFT * Math.sin(Math.PI * t);
        pieces[i].setAttribute(
          "transform",
          `translate(${mix(restX, homeX, t).toFixed(1)} ${(mix(restY, homeY, t) - lift).toFixed(1)}) rotate(${mix(part.angle, angle, t).toFixed(1)})`
        );
      });
    },

    step(seconds, pointer, travel, width) {
      time += seconds;
      clock += seconds;

      if (state === "wreck") {
        if (pointer) {
          // Check the whole stretch since the last frame, so fast moves count.
          const from = Math.min(lastX ?? pointer.x, pointer.x) - REACH;
          const to = Math.max(lastX ?? pointer.x, pointer.x) + REACH;
          for (const part of loose) {
            const x = width * (0.5 + part.spot);
            if (x > from && x < to) part.fixed = true;
          }
        }
        lastX = pointer?.x ?? null;

        for (const part of loose) {
          if (!part.fixed) continue;
          part.progress = Math.min(part.progress + seconds / ATTACH, 1);
        }
        const attached = loose.reduce((sum, p) => sum + p.progress, 0);
        tilt = TILT * (1 - attached / loose.length);
        if (attached === loose.length) {
          enter("launch");
          return true;
        }
        return loose.some((p) => p.fixed && p.progress < 1);
      }

      if (state === "launch" && time > LAUNCH) enter("away");
      else if (state === "away" && time > AWAY) enter("landing");
      else if (state === "landing" && time > LANDING) {
        if (loose.every((p) => p.fixed)) {
          // Crash: the parts are thrown clear.
          loose = scatter().map((part) => ({ ...part, progress: 1 }));
        }
        for (const part of loose) {
          part.progress = Math.max(part.progress - seconds / ATTACH, 0);
        }
        const attached = loose.reduce((sum, p) => sum + p.progress, 0);
        tilt = TILT * (1 - attached / loose.length);
        if (attached === 0) {
          lastX = null;
          enter("wreck");
          return false;
        }
      }
      return true;
    },

    press() {
      if (state !== "wreck") return;
      const next = loose.find((part) => !part.fixed);
      if (next) next.fixed = true;
    },
  };
}

export default function Spaceship() {
  return (
    <Sketch
      create={create}
      pressable
      label="A crashed spaceship. Press to put its parts back on, one at a time"
    >
      <path data-part="ground" />
      <g data-part="ship">
        <path data-part="flame" />
        <path data-fill="background" d={HULL} />
      </g>
      {parts.map(({ d }) => (
        <path key={d} data-part="piece" data-fill="background" d={d} />
      ))}
    </Sketch>
  );
}
