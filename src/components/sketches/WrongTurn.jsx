"use client";

import { getMotion } from "@/lib/motion";
import Bonehead from "./Bonehead";
import Sketch from "./Sketch";
import { clamp, findParts, show, smooth } from "./shared";

const HEIGHT = 170;
const WIDTH = 270; // of the drawing below, before scaling
const MAX_SCALE = 1.7;
const FEET = 94;
const BELOW = 4; // space under its feet
const BOT = { x: 34, scale: 1.4 };
const JUMP = { height: 7, seconds: 0.45 };
const BROWS = 0.15; // seconds to raise them
const GROW = { seconds: 0.35, overshoot: 0.25 }; // the bubble

// Seconds from the start.
const STARTLED = 2.9;
const SPEAKS = 3.7;
const WRITES = 4.1;
const DIGIT = 0.5; // to draw each one
const END = WRITES + 3 * DIGIT;

const BUBBLE =
  "M86 6H254q10 0 10 10V74q0 10 -10 10H86q-10 0 -10 -10V60l-12 -3l12 -9V16q0 -10 10 -10z";
const TIP = { x: 64, y: 57 }; // of the bubble's tail
const four = (x) => `M${x + 27} 71V19L${x} 55H${x + 37}`;
const DIGITS = [
  four(101),
  "M170 19C148 19 148 71 170 71C192 71 192 19 170 19",
  four(202),
];

// Where the eyes are at each time: left, right, then back to you.
const GLANCES = [
  [0.5, 0], [0.9, -2.5], [1.6, -2.5], [2.1, 2.5], [2.6, 2.5], [2.85, 0],
];
const BLINKS = [1.25, 2.72];
const BLINK = 0.12; // seconds

function glance(time) {
  const i = GLANCES.findIndex(([at]) => time < at);
  if (i < 1) return 0; // before the first, or after the last
  const [from, x] = GLANCES[i - 1];
  const [to, nextX] = GLANCES[i];
  return x + (nextX - x) * smooth((time - from) / (to - from));
}

// Bonehead looks around, gets a fright, and says 404. It plays once.
function create(svg) {
  const { scene, bot, eyes, brows, mouth, fright, bubble } = findParts(svg);
  const digits = [...svg.querySelectorAll("[data-part=digit]")];
  const lengths = digits.map((digit) => digit.getTotalLength());

  const still =
    getMotion() === "off" ||
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  let time = still ? END : 0;

  return {
    draw(width) {
      const scale = Math.min(width / WIDTH, MAX_SCALE);
      scene.setAttribute(
        "transform",
        `translate(${(width - WIDTH * scale) / 2} ${HEIGHT - BELOW - FEET * scale}) scale(${scale})`
      );

      const startled = time >= STARTLED;
      const jump = clamp((time - STARTLED) / JUMP.seconds);
      bot.setAttribute(
        "transform",
        `translate(${BOT.x} ${(FEET - JUMP.height * Math.sin(jump * Math.PI)).toFixed(1)}) scale(${BOT.scale})`
      );
      const look = glance(time);
      const blink = BLINKS.some((at) => time >= at && time < at + BLINK);
      const lid = blink ? "h0.01" : "v2";
      eyes.setAttribute(
        "d",
        `M${(-6 + look).toFixed(1)} -25${lid}M${(6 + look).toFixed(1)} -25${lid}`
      );
      // Flat while it looks around, then up they go.
      const raised = smooth(clamp((time - STARTLED) / BROWS));
      const browY = (-28.3 - 2 * raised).toFixed(1);
      const arch = (-0.3 - 1.5 * raised).toFixed(1);
      brows.setAttribute(
        "d",
        `M${(-8 + look).toFixed(1)} ${browY}q2 ${arch} 4 0M${(4 + look).toFixed(1)} ${browY}q2 ${arch} 4 0`
      );
      show(mouth, startled);
      show(fright, startled);

      // The bubble grows out of its tail, a little too far, then settles.
      const grown = clamp((time - SPEAKS) / GROW.seconds);
      const size = grown + GROW.overshoot * Math.sin(grown * Math.PI) * grown;
      bubble.setAttribute(
        "transform",
        `translate(${TIP.x} ${TIP.y}) scale(${size.toFixed(3)}) translate(${-TIP.x} ${-TIP.y})`
      );
      show(bubble, grown > 0);
      digits.forEach((digit, i) => {
        const drawn = clamp((time - WRITES) / DIGIT - i);
        digit.setAttribute(
          "stroke-dasharray",
          `${(drawn * lengths[i]).toFixed(1)} ${lengths[i] + 1}`
        );
        show(digit, drawn > 0);
      });
    },
    step(seconds) {
      time = Math.min(time + seconds, END);
      return time < END;
    },
  };
}

export default function WrongTurn() {
  return (
    <Sketch
      create={create}
      height={HEIGHT}
      hoverable={false}
      drawn
      label="A surprised robot saying 404"
    >
      <g data-part="scene" visibility="hidden">
        <g data-part="bot" visibility="visible">
          <Bonehead />
          <path data-part="eyes" />
          <path data-part="brows" strokeWidth="1" />
          <circle data-part="mouth" cy="-19" r="1.3" />
        </g>
        <path data-part="fright" d="M34 7V19M34 25v0.01" strokeWidth="3" />
        <path data-part="bubble" d={BUBBLE} />
        {DIGITS.map((d, i) => (
          <path key={i} data-part="digit" d={d} strokeWidth="4" />
        ))}
      </g>
    </Sketch>
  );
}
