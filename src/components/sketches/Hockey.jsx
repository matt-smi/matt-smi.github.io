"use client";

import Bonehead from "./Bonehead";
import Sketch, { HEIGHT } from "./Sketch";
import { circle, clamp, findParts, show } from "./shared";

// The rink, in pixels
const EDGE = 8; // around the boards
const CORNER = 28;
const GOAL_LINE = 58; // from the end of the rink
const LAMP = 22; // also from the end
const LAMP_RADIUS = 4;
const CIRCLE = 22; // radius of the faceoff circle and the crease
const FACEOFF = 0.3; // these two are fractions of the rink's width
const BLUE_LINE = 0.62;

// Beside the rink is a bot
const BOT_ROOM = { least: 100, fraction: 0.2 };
const BOT_BELOW = 4; // space under its feet

// On a phone the bot stands on the boards instead
const PHONE_HEIGHT = 176;
const PHONE_BOT_HEIGHT = 42;
const PHONE_BOT_X = 48; // from the end of the rink
const PHONE_SCALE = 1.4; // of the goal, the goalie and the circles
const PHONE_BUBBLE = { left: 70, down: 6 }; // from the bot
const PHONE_TALLY = 50;

// The players
const NET = 15; // half the width of the goal mouth
const GOALIE = 7.5; // half the goalie's width
const GOALIE_OUT = 9; // how far in front of the goal line
const GOALIE_SWAYS = [
  // two sines, so it's hard to read
  { reach: 8, pace: 2.6, phase: 0 },
  { reach: 5, pace: 4.3, phase: 1 },
];
const HARDER = { perGoal: 0.08, until: 12 }; // the goalie speeds up
const PUCK = 3; // radius
const STICK_ZONE = { from: 40, to: 0.6, side: 12 }; // pixels, fraction, pixels
const SWING = 8;

// Shooting
const SHOT = 640; // pixels per second
const AIM = 0.6; // how much the pointer's height moves the shot
const KEYBOARD_SPREAD = 44; // a shot without a pointer is random
const SAVE = { bounce: 0.35, deflect: 14 };
const SLOWING = 3; // higher stops a loose puck sooner
const BOARDS = { side: 5, end: 6, sideBounce: 0.6, endBounce: 0.4 };
const PAUSE = 0.9; // seconds before the next puck
const CELEBRATE = 1.6;
const FLASHES = 8; // of the lamp, on or off, per second
const RAYS = 8;
const HOP = { height: 5, pace: 9.4, seconds: 1 };

const BUBBLE =
  "M-37 5h74q5 0 5 5v11q0 5 -5 5h-32l-5 6l-5 -6h-32q-5 0 -5 -5v-11q0 -5 5 -5z";
const SIDE_BUBBLE = // the tail points right, at a bot beside it
  "M-37 5h74q5 0 5 5v2l6 3.5l-6 3.5v2q0 5 -5 5h-74q-5 0 -5 -5v-11q0 -5 5 -5z";
const HAPPY_EYES = "M-9 -23q3 -4 6 0M3 -23q3 -4 6 0";
const eyesAt = (x, y) =>
  [-5, 7]
    .map((eye) => `M${(eye + x).toFixed(1)} ${(-25 + y).toFixed(1)}v2`)
    .join("");

// Where everything goes. On a phone, the rink is wider, taller and has a bigger
// goal, so there's room to aim with a finger.
function layout(fullWidth, height) {
  const phone = height > HEIGHT;
  const room = Math.max(BOT_ROOM.least, fullWidth * BOT_ROOM.fraction);
  const width = phone ? fullWidth : fullWidth - room;
  const top = phone ? PHONE_BOT_HEIGHT + EDGE : EDGE;
  const bottom = height - EDGE;
  const line = width - GOAL_LINE;
  const scale = phone ? PHONE_SCALE : 1;
  const botX = phone ? width - PHONE_BOT_X : (width + fullWidth) / 2;
  return {
    width,
    top,
    bottom,
    middle: (top + bottom) / 2,
    line,
    goalieX: line - GOALIE_OUT,
    net: NET * scale,
    goalie: GOALIE * scale,
    circle: CIRCLE * scale,
    sway: scale,
    botX,
    botY: phone ? top : height - BOT_BELOW,
    bubble: phone ? SIDE_BUBBLE : BUBBLE,
    bubbleX: phone ? botX - PHONE_BUBBLE.left : botX,
    bubbleY: phone ? PHONE_BUBBLE.down : 0,
    tallyX: phone ? botX - PHONE_TALLY : botX,
  };
}

function rinkPath({ width, top, bottom, middle, line, circle: radius }) {
  // How far the rounded corners pull the goal line in from the boards.
  const intoCorner = Math.max(line - (width - EDGE) + CORNER, 0);
  const inset = CORNER - Math.sqrt(CORNER ** 2 - intoCorner ** 2);
  return (
    `M${line} ${top + inset}V${bottom - inset}` +
    `M${width * BLUE_LINE} ${top}V${bottom}` +
    circle(width * FACEOFF, middle, radius) +
    `M${line} ${middle - radius}a${radius} ${radius} 0 0 0 0 ${2 * radius}`
  );
}

// The boards and the net, which are darker.
function boardsPath({ width, top, bottom, middle, line, net }) {
  const turn = `a${CORNER} ${CORNER} 0 0 1`;
  return (
    `M0 ${top}H${width - EDGE - CORNER}${turn} ${CORNER} ${CORNER}` +
    `V${bottom - CORNER}${turn} ${-CORNER} ${CORNER}H0` +
    `M${line} ${middle - net}h10q5 0 5 5v${2 * net - 10}q0 5 -5 5h-10`
  );
}

function lampPath({ width, middle }, lit) {
  const x = width - LAMP;
  let d = circle(x, middle, LAMP_RADIUS);
  for (let i = 0; lit && i < RAYS; i++) {
    const angle = (i * 2 * Math.PI) / RAYS;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    d += `M${(x + 8 * c).toFixed(1)} ${(middle + 8 * s).toFixed(1)}l${(5 * c).toFixed(1)} ${(5 * s).toFixed(1)}`;
  }
  return d;
}

// The stick follows the pointer, whose height aims the shot. Pressing shoots,
// and Bonehead calls the goals. A finger drags to aim, with a dotted line to
// show where the shot will go, and lifts to shoot.
function create(svg) {
  const parts = findParts(svg);

  let state = "ready"; // ready, shot, saved, missed or goal
  let time = 0; // since the last change of state
  let clock = 0; // moves the goalie
  let goals = 0;
  let stick = null;
  let puck = { x: 0, y: 0, vx: 0, vy: 0 };
  let focused = false; // a finger is playing, so the goalie keeps moving
  let aim = null; // the height of that finger, while it's down
  let rinkFor = null; // the size the rink was last drawn at

  const enter = (next) => {
    state = next;
    time = 0;
  };

  const goalieY = ({ middle, sway }) => {
    const faster = 1 + Math.min(goals, HARDER.until) * HARDER.perGoal;
    const offset = GOALIE_SWAYS.reduce(
      (sum, { reach, pace, phase }) =>
        sum + reach * Math.sin(clock * pace * faster + phase),
      0
    );
    return middle + sway * offset;
  };

  // Where a shot aimed at this height crosses the goal line.
  const targetY = (aimY, { middle }) => middle + (aimY - middle) * AIM;

  const shoot = (aimY, rink) => {
    const dx = rink.line - puck.x;
    const dy = targetY(aimY, rink) - puck.y;
    const length = Math.hypot(dx, dy);
    puck.vx = (dx / length) * SHOT;
    puck.vy = (dy / length) * SHOT;
    enter("shot");
  };

  const movePuck = (seconds, rink) => {
    const before = puck.x;
    puck.x += puck.vx * seconds;
    puck.y += puck.vy * seconds;
    const crossed = (x) => before < x && puck.x >= x;

    if (state === "shot") {
      const offGoalie = puck.y - goalieY(rink);
      if (crossed(rink.goalieX) && Math.abs(offGoalie) < rink.goalie + PUCK) {
        puck.x = rink.goalieX - PUCK - 1;
        puck.vx *= -SAVE.bounce;
        puck.vy = offGoalie * SAVE.deflect;
        enter("saved");
      } else if (crossed(rink.line)) {
        if (Math.abs(puck.y - rink.middle) < rink.net - 1) {
          puck = { x: rink.line + 8, y: puck.y, vx: 0, vy: 0 }; // in the net
          goals += 1;
          enter("goal");
        } else {
          enter("missed");
        }
      }
    } else {
      const slow = Math.exp(-SLOWING * seconds);
      puck.vx *= slow;
      puck.vy *= slow;
      const end = rink.width - EDGE - BOARDS.end;
      if (puck.x > end) {
        puck.x = end;
        puck.vx *= -BOARDS.endBounce;
      }
    }
    const y = clamp(puck.y, rink.top + BOARDS.side, rink.bottom - BOARDS.side);
    if (y !== puck.y) {
      puck.y = y;
      puck.vy *= -BOARDS.sideBounce;
    }
  };

  const settled = () =>
    time > (state === "goal" ? CELEBRATE : PAUSE) && state !== "shot";

  const holdPuck = () => {
    puck = { ...stick, vx: 0, vy: 0 };
  };

  const placeStick = ({ x, y }, { width, top, bottom }) => {
    const { from, to, side } = STICK_ZONE;
    stick = {
      x: clamp(x, from, width * to),
      y: clamp(y, top + side, bottom - side),
    };
  };

  const drawRink = (size) => {
    parts.rink.setAttribute("d", rinkPath(size));
    parts.boards.setAttribute("d", boardsPath(size));
    parts.outline.setAttribute("d", size.bubble);
    parts.bubble.setAttribute(
      "transform",
      `translate(${size.bubbleX} ${size.bubbleY})`
    );
    parts.tally.setAttribute("x", size.tallyX);
  };

  // The bot watches the puck, and hops when it goes in.
  const drawBot = ({ botX, botY, middle }) => {
    const scored = state === "goal";
    const hop = scored
      ? HOP.height *
        Math.abs(Math.sin(Math.min(time, HOP.seconds) * HOP.pace))
      : 0;
    parts.bot.setAttribute("transform", `translate(${botX} ${botY - hop})`);
    show(parts.bubble, scored);
    parts.tally.textContent = goals && !scored ? `VAN ${goals}` : "";
    const lookX = clamp((puck.x - botX) / 90, -3, 0);
    const lookY = clamp((puck.y - middle) / 14, -2, 2);
    parts.eyes.setAttribute("d", scored ? HAPPY_EYES : eyesAt(lookX, lookY));
  };

  return {
    draw(fullWidth, height) {
      const size = layout(fullWidth, height);
      const resized = rinkFor !== `${fullWidth} ${height}`;
      if (!stick || (resized && state === "ready")) {
        placeStick(stick ?? { x: size.width * FACEOFF, y: size.middle }, size);
        holdPuck();
      }
      if (resized) {
        rinkFor = `${fullWidth} ${height}`;
        drawRink(size);
      }

      const lit = state === "goal" && Math.floor(time * FLASHES) % 2 === 0;
      parts.lamp.setAttribute("d", lampPath(size, lit));

      const { goalie, goalieX, line } = size;
      parts.goalie.setAttribute(
        "d",
        `M${goalieX + 2} ${(goalieY(size) - goalie).toFixed(1)}q-6 ${goalie} 0 ${2 * goalie}z`
      );
      const swing = state === "shot" ? SWING : 0;
      parts.stick.setAttribute(
        "d",
        `M${stick.x - 6 + swing} ${stick.y + 6}v-11l-28 -10`
      );
      parts.puck.setAttribute("d", circle(puck.x, puck.y, PUCK));
      parts.guide.setAttribute(
        "d",
        aim !== null && state === "ready"
          ? `M${puck.x + 8} ${puck.y}L${line} ${targetY(aim, size).toFixed(1)}`
          : ""
      );
      drawBot(size);
    },

    step(seconds, pointer, travel, fullWidth, height) {
      const size = layout(fullWidth, height);
      clock += seconds;
      time += seconds;
      if (pointer) placeStick(pointer, size);
      aim = focused && pointer ? pointer.y : null;
      if (state !== "ready") {
        movePuck(seconds, size);
        if (settled()) enter("ready");
      }
      if (state === "ready") holdPuck();
      return focused || state !== "ready";
    },

    press(point, fullWidth, height) {
      if (state !== "ready") return;
      const size = layout(fullWidth, height);
      if (point) placeStick(point, size);
      holdPuck();
      const aimY =
        point?.y ?? size.middle + (Math.random() - 0.5) * KEYBOARD_SPREAD;
      shoot(aimY, size);
    },

    focus() {
      focused = true;
    },

    leave() {
      focused = false;
      aim = null;
    },
  };
}

export default function Hockey() {
  return (
    <Sketch
      create={create}
      pressable
      aimable
      phoneHeight={PHONE_HEIGHT}
      label="A hockey rink with a robot watching. Press to shoot the puck past the goalie"
    >
      <path data-part="rink" opacity="0.55" />
      <path data-part="boards" />
      <path data-part="guide" strokeDasharray="1 5" />
      <path data-part="lamp" />
      <path data-part="goalie" data-fill="accent" />
      <path data-part="stick" />
      <path data-part="puck" data-fill="accent" />
      <text data-part="tally" y="28" textAnchor="middle" />
      <g data-part="bot">
        <Bonehead />
        <path data-part="eyes" strokeWidth="2" />
      </g>
      <g data-part="bubble" visibility="hidden">
        <path data-part="outline" d={BUBBLE} />
        <text y="20" textAnchor="middle">
          GOAL VAN!
        </text>
      </g>
    </Sketch>
  );
}
