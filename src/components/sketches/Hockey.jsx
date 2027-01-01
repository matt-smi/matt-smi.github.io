"use client";

import Sketch, { HEIGHT } from "./Sketch";

const MIDDLE = HEIGHT / 2;
const EDGE = 8;
const CORNER = 28;
const NET = 15; // half the width of the goal mouth
const GOALIE = 7.5; // half the goalie's width
const PUCK = 3;
const SHOT = 640; // pixels per second
const PAUSE = 0.9; // seconds before the next puck
const CELEBRATE = 1.6;

const clamp = (value, low, high) => Math.min(Math.max(value, low), high);

// The rink leaves room for the bot, which stands to its right.
const rinkWidth = (width) => width - Math.max(100, width * 0.2);
const goalLine = (width) => width - 58;
const goalieX = (width) => goalLine(width) - 9;

// Drawn around the middle of the bot's feet.
export const BOT =
  "M-13 -34h26q4 0 4 4v12q0 4 -4 4h-26q-4 0 -4 -4v-12q0 -4 4 -4z" + // head
  "M-8 -14v8q0 3 3 3h10q3 0 3 -3v-8M-4 -3v3M4 -3v3M0 -34v-4"; // body, antenna
export const BONE =
  "M-4 -40.5a2 2 0 1 0 -2.5 1.5a2 2 0 1 0 2.5 1.5h8a2 2 0 1 0 2.5 -1.5a2 2 0 1 0 -2.5 -1.5z";
const BUBBLE =
  "M-37 5h74q5 0 5 5v11q0 5 -5 5h-32l-5 6l-5 -6h-32q-5 0 -5 -5v-11q0 -5 5 -5z";

// The stick follows the pointer, whose height aims the shot. Pressing shoots,
// and Bonehead calls the goals.
function create(svg) {
  const rink = svg.querySelector("[data-part=rink]");
  const net = svg.querySelector("[data-part=net]");
  const lamp = svg.querySelector("[data-part=lamp]");
  const goalie = svg.querySelector("[data-part=goalie]");
  const stick = svg.querySelector("[data-part=stick]");
  const puckPath = svg.querySelector("[data-part=puck]");
  const bot = svg.querySelector("[data-part=bot]");
  const eyes = svg.querySelector("[data-part=eyes]");
  const bubble = svg.querySelector("[data-part=bubble]");
  const tally = svg.querySelector("[data-part=tally]");

  let state = "ready"; // ready, shot, saved, missed or goal
  let time = 0; // since the last change of state
  let clock = 0; // moves the goalie
  let goals = 0;
  let stickAt = null;
  let puck = { x: 0, y: MIDDLE, vx: 0, vy: 0 };

  const enter = (next) => {
    state = next;
    time = 0;
  };

  const goalieY = () => {
    const pace = 1 + Math.min(goals, 12) * 0.08;
    return (
      MIDDLE +
      8 * Math.sin(clock * 2.6 * pace) +
      5 * Math.sin(clock * 4.3 * pace + 1)
    );
  };

  const shoot = (aimY, width) => {
    const target = MIDDLE + (aimY - MIDDLE) * 0.6;
    const dx = goalLine(width) - puck.x;
    const dy = target - puck.y;
    const length = Math.hypot(dx, dy);
    puck.vx = (dx / length) * SHOT;
    puck.vy = (dy / length) * SHOT;
    enter("shot");
  };

  const movePuck = (seconds, width) => {
    const before = puck.x;
    puck.x += puck.vx * seconds;
    puck.y += puck.vy * seconds;
    const crossed = (x) => before < x && puck.x >= x;

    if (state === "shot") {
      if (
        crossed(goalieX(width)) &&
        Math.abs(puck.y - goalieY()) < GOALIE + PUCK
      ) {
        puck.x = goalieX(width) - PUCK - 1;
        puck.vx *= -0.35;
        puck.vy = (puck.y - goalieY()) * 14;
        enter("saved");
      } else if (crossed(goalLine(width))) {
        if (Math.abs(puck.y - MIDDLE) < NET - 1) {
          puck.x = goalLine(width) + 8;
          puck.vx = 0;
          puck.vy = 0;
          goals += 1;
          enter("goal");
        } else {
          enter("missed");
        }
      }
    } else {
      const slow = Math.exp(-3 * seconds);
      puck.vx *= slow;
      puck.vy *= slow;
      if (puck.x > width - EDGE - 6) {
        puck.x = width - EDGE - 6;
        puck.vx *= -0.4;
      }
    }
    if (puck.y < EDGE + 5 || puck.y > HEIGHT - EDGE - 5) {
      puck.y = clamp(puck.y, EDGE + 5, HEIGHT - EDGE - 5);
      puck.vy *= -0.6;
    }
  };

  const settled = () =>
    time > (state === "goal" ? CELEBRATE : PAUSE) && state !== "shot";

  const holdPuck = () => {
    puck = { ...stickAt, vx: 0, vy: 0 };
  };

  const placeStick = (point, width) => {
    stickAt = {
      x: clamp(point.x, 40, width * 0.6),
      y: clamp(point.y, EDGE + 12, HEIGHT - EDGE - 12),
    };
  };

  return {
    draw(fullWidth) {
      const width = rinkWidth(fullWidth);
      if (!stickAt) {
        placeStick({ x: width * 0.3, y: MIDDLE }, width);
        holdPuck();
      }
      const line = goalLine(width);
      const right = width - EDGE;
      const bottom = HEIGHT - EDGE;
      // How far the rounded corners pull the goal line in from the boards.
      const inset =
        CORNER - Math.sqrt(CORNER ** 2 - Math.max(line - right + CORNER, 0) ** 2);

      rink.setAttribute(
        "d",
        `M${line} ${EDGE + inset}V${bottom - inset}` +
          `M${width * 0.62} ${EDGE}V${bottom}` +
          `M${width * 0.3 - 22} ${MIDDLE}a22 22 0 1 0 44 0a22 22 0 1 0 -44 0` +
          `M${line} ${MIDDLE - 22}a22 22 0 0 0 0 44`
      );
      net.setAttribute(
        "d",
        `M0 ${EDGE}H${right - CORNER}a${CORNER} ${CORNER} 0 0 1 ${CORNER} ${CORNER}V${bottom - CORNER}a${CORNER} ${CORNER} 0 0 1 ${-CORNER} ${CORNER}H0` +
          `M${line} ${MIDDLE - NET}h10q5 0 5 5v${2 * NET - 10}q0 5 -5 5h-10`
      );

      // The goal lamp, with rays that flash.
      const lampX = width - 22;
      let light = `M${lampX - 4} ${MIDDLE}a4 4 0 1 0 8 0a4 4 0 1 0 -8 0`;
      if (state === "goal" && Math.floor(time * 8) % 2 === 0) {
        for (let i = 0; i < 8; i++) {
          const angle = (i * Math.PI) / 4;
          const [c, s] = [Math.cos(angle), Math.sin(angle)];
          light += `M${(lampX + 8 * c).toFixed(1)} ${(MIDDLE + 8 * s).toFixed(1)}l${(5 * c).toFixed(1)} ${(5 * s).toFixed(1)}`;
        }
      }
      lamp.setAttribute("d", light);

      const y = goalieY().toFixed(1);
      goalie.setAttribute(
        "d",
        `M${goalieX(width) + 2} ${y - GOALIE}q-6 ${GOALIE} 0 ${2 * GOALIE}z`
      );
      const swing = state === "shot" ? 8 : 0;
      stick.setAttribute(
        "d",
        `M${stickAt.x - 6 + swing} ${stickAt.y + 6}v-11l-28 -10`
      );
      puckPath.setAttribute(
        "d",
        `M${(puck.x - PUCK).toFixed(1)} ${puck.y.toFixed(1)}a${PUCK} ${PUCK} 0 1 0 ${2 * PUCK} 0a${PUCK} ${PUCK} 0 1 0 ${-2 * PUCK} 0`
      );

      // The bot watches the puck, and hops when it goes in.
      const scored = state === "goal";
      const botX = (width + fullWidth) / 2;
      const hop =
        scored ? 5 * Math.abs(Math.sin(Math.min(time, 1) * 9.4)) : 0;
      bot.setAttribute("transform", `translate(${botX} ${HEIGHT - 4 - hop})`);
      bubble.setAttribute("transform", `translate(${botX} 0)`);
      bubble.setAttribute("visibility", scored ? "visible" : "hidden");
      tally.setAttribute("x", botX);
      tally.textContent = goals && !scored ? `VAN ${goals}` : "";
      const look = clamp((puck.x - botX) / 90, -3, 0);
      const lookY = clamp((puck.y - MIDDLE) / 14, -2, 2);
      eyes.setAttribute(
        "d",
        scored
          ? "M-9 -23q3 -4 6 0M3 -23q3 -4 6 0"
          : `M${(-5 + look).toFixed(1)} ${(-25 + lookY).toFixed(1)}v2M${(7 + look).toFixed(1)} ${(-25 + lookY).toFixed(1)}v2`
      );
    },

    step(seconds, pointer, travel, fullWidth) {
      const width = rinkWidth(fullWidth);
      clock += seconds;
      time += seconds;
      if (pointer) {
        placeStick(pointer, width);
      }
      if (state !== "ready") {
        movePuck(seconds, width);
        if (settled()) enter("ready");
      }
      if (state === "ready") holdPuck();
      return state !== "ready";
    },

    press(point, fullWidth) {
      const width = rinkWidth(fullWidth);
      if (state !== "ready") return;
      if (point) placeStick(point, width);
      holdPuck();
      shoot(point ? point.y : MIDDLE + (Math.random() - 0.5) * 44, width);
    },
  };
}

export default function Hockey() {
  return (
    <Sketch
      create={create}
      pressable
      label="A hockey rink with a robot watching. Press to shoot the puck past the goalie"
    >
      <path data-part="rink" opacity="0.55" />
      <path data-part="net" />
      <path data-part="lamp" />
      <path data-part="goalie" data-fill="accent" />
      <path data-part="stick" />
      <path data-part="puck" data-fill="accent" />
      <text data-part="tally" y="28" textAnchor="middle" />
      <g data-part="bot">
        <path d={BOT} />
        <path data-fill="background" d={BONE} />
        <path data-part="eyes" strokeWidth="2" />
      </g>
      <g data-part="bubble" visibility="hidden">
        <path d={BUBBLE} />
        <text y="20" textAnchor="middle">
          GOAL VAN!
        </text>
      </g>
    </Sketch>
  );
}
