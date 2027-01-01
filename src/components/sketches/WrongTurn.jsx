"use client";

import { getMotion } from "@/lib/motion";
import { BONE, BOT } from "./Hockey";
import Sketch from "./Sketch";

const HEIGHT = 170;
const WIDTH = 270; // of the drawing below, before scaling
const MAX_SCALE = 1.7;
const FEET = 94;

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

const clamp = (value) => Math.min(Math.max(value, 0), 1);
const smooth = (t) => t * t * (3 - 2 * t);

function glance(time) {
  const i = GLANCES.findIndex(([at]) => time < at);
  if (i < 1) return 0; // before the first, or after the last
  const [from, x] = GLANCES[i - 1];
  const [to, nextX] = GLANCES[i];
  return x + (nextX - x) * smooth((time - from) / (to - from));
}

// Bonehead looks around, gets a fright, and says 404. It plays once.
function create(svg) {
  const scene = svg.querySelector("[data-part=scene]");
  const bot = svg.querySelector("[data-part=bot]");
  const eyes = svg.querySelector("[data-part=eyes]");
  const brows = svg.querySelector("[data-part=brows]");
  const mouth = svg.querySelector("[data-part=mouth]");
  const fright = svg.querySelector("[data-part=fright]");
  const bubble = svg.querySelector("[data-part=bubble]");
  const digits = [...svg.querySelectorAll("[data-part=digit]")];
  const lengths = digits.map((digit) => digit.getTotalLength());

  const still =
    getMotion() === "off" ||
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  let time = still ? END : 0;

  const show = (element, shown) =>
    element.setAttribute("visibility", shown ? "visible" : "hidden");

  return {
    draw(width) {
      const scale = Math.min(width / WIDTH, MAX_SCALE);
      scene.setAttribute(
        "transform",
        `translate(${(width - WIDTH * scale) / 2} ${HEIGHT - 4 - FEET * scale}) scale(${scale})`
      );

      const startled = time >= STARTLED;
      const jump = clamp((time - STARTLED) / 0.45);
      bot.setAttribute(
        "transform",
        `translate(34 ${(FEET - 7 * Math.sin(jump * Math.PI)).toFixed(1)}) scale(1.4)`
      );
      const look = glance(time);
      const blink = BLINKS.some((at) => time >= at && time < at + 0.12);
      const lid = blink ? "h0.01" : "v2";
      eyes.setAttribute(
        "d",
        `M${(-6 + look).toFixed(1)} -25${lid}M${(6 + look).toFixed(1)} -25${lid}`
      );
      // Flat while it looks around, then up they go.
      const raised = smooth(clamp((time - STARTLED) / 0.15));
      const browY = (-28.3 - 2 * raised).toFixed(1);
      const arch = (-0.3 - 1.5 * raised).toFixed(1);
      brows.setAttribute(
        "d",
        `M${(-8 + look).toFixed(1)} ${browY}q2 ${arch} 4 0M${(4 + look).toFixed(1)} ${browY}q2 ${arch} 4 0`
      );
      show(mouth, startled);
      show(fright, startled);

      // The bubble grows out of its tail, a little too far, then settles.
      const grown = clamp((time - SPEAKS) / 0.35);
      const size = grown + 0.25 * Math.sin(grown * Math.PI) * grown;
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
          <path d={BOT} />
          <path data-fill="background" d={BONE} />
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
