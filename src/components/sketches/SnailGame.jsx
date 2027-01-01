"use client";

import Sketch, { HEIGHT } from "./Sketch";
import { findParts, show } from "./shared";

const GROUND = HEIGHT - 10;
const SNAIL_X = 44;
const JUMP = 330; // pixels per second
const GRAVITY = 1000;
const START_SPEED = 150;
const SPEED_UP = 5; // every second
const MAX_SPEED = 320;
const CRAWL = { stretch: 0.05, pace: 6 }; // pace is in pixels
const MARKS = { start: 20, gap: 70, length: 8, below: 5 }; // on the ground

const FIRST_BUG = 0.7; // fraction of the width
const FIRST_GAP = 200; // pixels until the next enemy
const GAP = { least: 1.3, extra: 1.4 }; // seconds between enemies
const OFF_SCREEN = 20; // where enemies come and go
const BIRDS = { after: 8, chance: 0.3, height: 52 }; // after is in seconds
const FLAP = { size: 3, pace: 14 };
const MOURN = 500; // ms before a press restarts, so a late jump doesn't

// Drawn around the point where each one touches the ground.
const BODY =
  "M-21 0H11C18 0 20 -6 19 -11C18 -15 13 -14.5 13 -10.5C13 -6 11 -4 7 -4M-21 0C-17 -3 -13 -3.5 -9 -4M17.5 -13.5L20.5 -20M14.5 -13.5L15 -21";
const SHELL = Array.from({ length: 61 }, (_, i) => {
  const angle = 1.2 + (i / 60) * Math.PI * 4.6;
  const radius = 10.5 * (1 - i / 66);
  const x = -1 + radius * Math.cos(angle);
  const y = -13 + radius * Math.sin(angle);
  return `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
}).join("");
const STICKBUG =
  "M13 -10L-10 -16M-10 -16L-17 -20M-10 -16L-18 -14M-6 -15L-9 -7L-7 0M1 -13L-1 -6L1 0M8 -11.5L9 -5L12 0";
const bird = (flap) =>
  `M-11 ${-4 + flap}Q-5 ${-9 + flap} 0 0Q5 ${-9 + flap} 11 ${-4 + flap}`;

// Half-widths and heights a little smaller than the drawings, to be forgiving.
const SNAIL_BOX = { half: 13, top: 21 };
const BUG_BOX = { half: 9, bottom: 0, top: 13 };
const BIRD_BOX = { half: 8, bottom: 50, top: 58 };

// A pocket version of A Snail's Adventure. Hovering sets the snail off,
// pressing jumps, and leaving pauses. At first,
// a stickbug is on its way.
function create(svg) {
  const parts = findParts(svg);

  let state = "idle"; // idle, playing or over
  let time = 0;
  let distance = 0;
  let height = 0;
  let velocity = 0;
  let enemies = [];
  let untilNext = 0;
  let pressed = false; // started by a press, so keep going without a hover
  let running = false;
  let endedAt = 0;

  // The first frame, which the first game starts from.
  const pose = (width) => {
    enemies = [{ x: width * FIRST_BUG, isBird: false }];
    untilNext = FIRST_GAP;
  };

  const reset = () => {
    state = "playing";
    time = 0;
    height = 0;
    velocity = 0;
    enemies = [];
    untilNext = 0;
  };

  const hits = ({ x, isBird }) => {
    const box = isBird ? BIRD_BOX : BUG_BOX;
    return (
      Math.abs(x - SNAIL_X) < box.half + SNAIL_BOX.half &&
      height < box.top &&
      height + SNAIL_BOX.top > box.bottom
    );
  };

  return {
    draw(width) {
      if (state === "idle") pose(width);
      const marks = [];
      for (let x = MARKS.start - (distance % MARKS.gap); x < width; x += MARKS.gap) {
        if (x > 0) marks.push(`M${x.toFixed(1)} ${GROUND + MARKS.below}h${MARKS.length}`);
      }
      parts.ground.setAttribute("d", `M0 ${GROUND}H${width}${marks.join("")}`);

      const crawl = height ? 1 : 1 + CRAWL.stretch * Math.sin(distance / CRAWL.pace);
      parts.snail.setAttribute(
        "transform",
        `translate(${SNAIL_X} ${(GROUND - height).toFixed(1)}) scale(${crawl.toFixed(3)} 1)`
      );
      // Caught: the snail hides in its shell.
      show(parts.body, state !== "over");

      parts.enemies.replaceChildren(
        ...enemies.map(({ x, isBird }) => {
          const path = document.createElementNS(svg.namespaceURI, "path");
          path.setAttribute(
            "d",
            isBird ? bird(FLAP.size * Math.sin(time * FLAP.pace)) : STICKBUG
          );
          path.setAttribute(
            "transform",
            `translate(${x.toFixed(1)} ${GROUND - (isBird ? BIRDS.height : 0)})`
          );
          return path;
        })
      );
      parts["game-over"].setAttribute("x", width / 2);
      show(parts["game-over"], state === "over");
      parts.score.setAttribute("x", width);
      const seconds = Math.floor(time);
      parts.score.textContent =
        state === "idle"
          ? ""
          : state === "playing" && !running
            ? `paused ${seconds}`
            : seconds;
    },
    step(seconds, pointer, travel, width) {
      if ((pointer || pressed) && state === "idle") {
        state = "playing";
        time = 0;
      }
      running = state === "playing" && Boolean(pointer || pressed);
      if (!running) return false;

      time += seconds;
      const speed = Math.min(START_SPEED + time * SPEED_UP, MAX_SPEED);
      distance += speed * seconds;

      velocity -= GRAVITY * seconds;
      height += velocity * seconds;
      if (height <= 0) {
        height = 0;
        velocity = 0;
      }

      untilNext -= speed * seconds;
      if (untilNext <= 0) {
        enemies.push({
          x: width + OFF_SCREEN,
          isBird: time > BIRDS.after && Math.random() < BIRDS.chance,
        });
        untilNext = speed * (GAP.least + Math.random() * GAP.extra);
      }
      enemies.forEach((enemy) => (enemy.x -= speed * seconds));
      enemies = enemies.filter(({ x }) => x > -OFF_SCREEN);

      if (enemies.some(hits)) {
        state = "over";
        endedAt = performance.now();
        height = 0;
        pressed = false;
        return false;
      }
      return true;
    },
    press() {
      if (state === "over" && performance.now() - endedAt < MOURN) return;
      pressed = true;
      if (state === "over") reset();
      if (height === 0) velocity = JUMP;
    },
    leave() {
      pressed = false;
      running = false;
    },
  };
}

export default function SnailGame() {
  return (
    <Sketch
      create={create}
      pressable
      label="A tiny game: a snail jumps over stickbugs. Press to jump"
    >
      <path data-part="ground" />
      <g data-part="snail">
        <path data-part="body" d={BODY} />
        <path data-fill="background" d={SHELL} />
      </g>
      <g data-part="enemies" />
      <text data-part="score" y="12" textAnchor="end" />
      <text
        data-part="game-over"
        y="42"
        textAnchor="middle"
        fontWeight="600"
        letterSpacing="2"
        visibility="hidden"
      >
        GAME OVER
      </text>
    </Sketch>
  );
}
