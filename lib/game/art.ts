// Procedural pixel art. Everything is drawn with integer fillRects at logical
// resolution and later scaled up with smoothing disabled.

import type { Building, NpcLook, Rect, Tree } from "@/lib/game/village";

type Ctx = CanvasRenderingContext2D;

export const C = {
  outline: "#3d2b2e",
  white: "#f6f1ea",
  whiteShade: "#d9cfcb",
  whiteDeep: "#b9aeb0",
  screen: "#1c1a26",
  screenShine: "#4a4762",
  eye: "#9cf0ff",
  hand: "#2b2731",
  light: "#63d6ff",
  wheel: "#4c4752",
  shadow: "rgba(40, 30, 20, 0.28)",
  grass: "#8fc35a",
  grassDark: "#76ab48",
  grassLight: "#a9d46c",
  dirt: "#dcbc84",
  dirtDark: "#c49d64",
  dirtLight: "#ead2a0",
  stone: "#d8cbb8",
  stoneDark: "#b6a690",
  wood: "#a8703f",
  woodDark: "#7a4d2a",
  woodLight: "#c99059",
  windowLit: "#ffe08a",
  windowFrame: "#6b4a33",
};

export function rect(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

/** Small seeded PRNG so the village looks the same on every load. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// CLOiD
// ---------------------------------------------------------------------------

export type Facing = "down" | "up" | "left" | "right";
export const CLOID_W = 18;
export const CLOID_H = 28;

type Part = [x: number, y: number, w: number, h: number, color: string];

/**
 * Draws parts with a shared 1px outline: every outlined part first paints an
 * expanded dark rect, then all fills paint on top, so overlapping parts merge
 * into one silhouette.
 */
function drawParts(ctx: Ctx, outlined: Part[], details: Part[]) {
  for (const [x, y, w, h] of outlined) rect(ctx, x - 1, y - 1, w + 2, h + 2, C.outline);
  for (const [x, y, w, h, c] of outlined) rect(ctx, x, y, w, h, c);
  for (const [x, y, w, h, c] of details) rect(ctx, x, y, w, h, c);
}

function cloidFront(ctx: Ctx, frame: number, back: boolean, focused: boolean) {
  const b = frame; // upper body bob while rolling
  const outlined: Part[] = [
    // wheels peek out under the platform corners
    [2, 23, 3, 3, C.wheel],
    [13, 23, 3, 3, C.wheel],
    // rounded wheel platform
    [3, 20, 12, 5, C.white],
    [2, 21, 14, 3, C.white],
    // waist column
    [8, 16 + b, 2, 4, C.white],
    // arms hang apart from the torso: shoulder, upper arm, forearm, black hand
    [2, 10 + b, 3, 2, C.white],
    [13, 10 + b, 3, 2, C.white],
    [1, 12 + b, 2, 3, C.white],
    [15, 12 + b, 2, 3, C.white],
    [1, 15 + b, 2, 2, C.white],
    [15, 15 + b, 2, 2, C.white],
    [1, 17 + b, 2, 2, C.hand],
    [15, 17 + b, 2, 2, C.hand],
    // torso
    [6, 10 + b, 6, 6, C.white],
    // head (rounded by trimming corners below)
    [2, 1 + b, 14, 7, C.white],
  ];
  const details: Part[] = [
    [2, 24, 14, 1, C.whiteShade],
    [3, 25 - 1, 12, 1, C.whiteShade],
    [1, 14 + b, 2, 1, C.whiteShade],
    [15, 14 + b, 2, 1, C.whiteShade],
    [11, 11 + b, 1, 5, C.whiteShade],
    [2, 7 + b, 14, 1, C.whiteShade],
    [3, 25, 1, 1, C.whiteDeep],
    [14, 25, 1, 1, C.whiteDeep],
  ];
  if (back) {
    details.push([4, 2 + b, 10, 1, "#ffffff"], [5, 4 + b, 8, 1, C.whiteShade], [8, 22, 2, 1, C.light]);
  } else {
    details.push(
      // black display face with happy ^ ^ eyes
      [3, 2 + b, 12, 5, C.screen],
      [4, 2 + b, 3, 1, C.screenShine],
      ...(focused
        ? ([
            // Working / Focused: slanted eyes and a small gear
            [4, 3 + b, 3, 1, C.eye],
            [6, 4 + b, 2, 1, C.eye],
            [11, 4 + b, 2, 1, C.eye],
            [10, 3 + b, 3, 1, C.eye],
            [13, 2 + b, 1, 1, "#f2c230"],
          ] as Part[])
        : ([
            [5, 4 + b, 1, 1, C.eye],
            [6, 3 + b, 1, 1, C.eye],
            [7, 4 + b, 1, 1, C.eye],
            [10, 4 + b, 1, 1, C.eye],
            [11, 3 + b, 1, 1, C.eye],
            [12, 4 + b, 1, 1, C.eye],
          ] as Part[])),
      // chest slot and camera
      [8, 11 + b, 2, 1, C.whiteDeep],
      [8, 13 + b, 2, 2, C.screen],
      // headlight strip
      [6, 22, 6, 1, C.light],
    );
  }
  drawParts(ctx, outlined, details);
  // knock out head corners so the head reads as a rounded capsule
  for (const [x, y] of [[1, 0], [16, 0], [1, 8], [16, 8]]) ctx.clearRect(x, y + b, 1, 1);
}

const SCARF = { red: "#c8352e", dark: "#9a2420", gold: "#f2c230" };

/** Red checked scarf around the neck; the front view also shows the hanging tail. */
function scarfFront(ctx: Ctx, frame: number, back: boolean) {
  const b = frame;
  const band: Part[] = [[3, 8 + b, 12, 3, SCARF.red]];
  const tail: Part[] = back ? [] : [[11, 10 + b, 3, 6, SCARF.red]];
  drawParts(ctx, [...band, ...tail], [
    [3, 10 + b, 12, 1, SCARF.dark],
    [5, 8 + b, 1, 2, SCARF.dark],
    [9, 8 + b, 1, 2, SCARF.dark],
    [13, 8 + b, 1, 2, SCARF.dark],
    ...(back ? [] : ([[12, 11 + b, 1, 3, SCARF.gold], [11, 15 + b, 3, 1, SCARF.dark]] as Part[])),
  ]);
}

/** Side view facing right; the tail streams behind the neck. */
function scarfSide(ctx: Ctx, frame: number) {
  const b = frame;
  drawParts(
    ctx,
    [
      [5, 8 + b, 9, 3, SCARF.red],
      [2, 9 + b, 4, 3, SCARF.red],
      [0, 11 + b, 4, 3, SCARF.red],
    ],
    [
      [5, 10 + b, 9, 1, SCARF.dark],
      [8, 8 + b, 1, 2, SCARF.dark],
      [11, 8 + b, 1, 2, SCARF.dark],
      [1, 12 + b, 2, 1, SCARF.gold],
      [0, 13 + b, 4, 1, SCARF.dark],
    ],
  );
}

/** Facing right; the left view mirrors it. */
function cloidSide(ctx: Ctx, frame: number) {
  const b = frame;
  const body: Part[] = [
    [9, 22, 5, 5, C.wheel],
    [3, 20, 12, 5, C.white],
    [2, 21, 14, 3, C.white],
    [8, 16 + b, 2, 4, C.white],
    [5, 10 + b, 6, 6, C.white],
    [3, 1 + b, 13, 7, C.white],
  ];
  const bodyDetails: Part[] = [
    [2, 23, 14, 1, C.whiteShade],
    [10, 24, 3, 1, frame ? C.whiteDeep : C.wheel],
    [15, 22, 1, 1, C.light],
    [10, 2 + b, 6, 5, C.screen],
    [11, 2 + b, 2, 1, C.screenShine],
    [12, 4 + b, 1, 1, C.eye],
    [13, 3 + b, 1, 1, C.eye],
    [14, 4 + b, 1, 1, C.eye],
    [3, 7 + b, 13, 1, C.whiteShade],
    [5, 15 + b, 6, 1, C.whiteShade],
  ];
  drawParts(ctx, body, bodyDetails);
  for (const [x, y] of [[2, 0], [16, 0], [2, 8], [16, 8]]) ctx.clearRect(x, y + b, 1, 1);
  // near arm drawn over the torso with its own outline, swinging while rolling
  const swing = frame;
  const arm: Part[] = [
    [8, 10 + b, 3, 3, C.white],
    [9 + swing, 13 + b, 2, 3, C.white],
    [9 + swing, 16 + b, 2, 1, C.white],
    [10 + swing, 17 + b, 2, 2, C.hand],
  ];
  drawParts(ctx, arm, [[9 + swing, 15 + b, 2, 1, C.whiteShade]]);
}

/** 클로이드가 두른 것. 불리언 하나만 주면 스카프 여부로 읽는다. */
export type CloidLook = { scarf?: boolean; hat?: boolean; badge?: boolean };

const HAT = { fill: "#f2c230", light: "#fff0a0", dark: "#c9971c" };
const BADGE = { fill: "#e2574c", light: "#ffb3a8" };

/** 머리 윗부분을 덮는 노란 모자. 화면 윗줄은 가리지만 눈은 그대로 보인다. */
function hat(ctx: Ctx, frame: number, side: boolean) {
  const b = frame;
  const x = side ? 4 : 3;
  const w = side ? 11 : 12;
  rect(ctx, x, 1 + b, w, 2, HAT.fill);
  rect(ctx, x + 1, 1 + b, w - 4, 1, HAT.light);
  rect(ctx, x, 3 + b, w, 1, HAT.dark);
}

/** 가슴 왼쪽에 다는 작은 하트 배지. */
function badge(ctx: Ctx, frame: number) {
  const b = frame;
  const x = 6;
  rect(ctx, x, 12 + b, 3, 2, BADGE.fill);
  rect(ctx, x, 12 + b, 1, 1, BADGE.light);
  rect(ctx, x + 1, 14 + b, 1, 1, BADGE.fill);
}

const cloidCache = new Map<string, HTMLCanvasElement>();

export function cloidSprite(facing: Facing, frame: number, look: boolean | CloidLook = false, focused = false) {
  const { scarf = false, hat: wearHat = false, badge: wearBadge = false } = typeof look === "boolean" ? { scarf: look } : look;
  const key = `${facing}-${frame}-${scarf}-${wearHat}-${wearBadge}-${focused}`;
  let sprite = cloidCache.get(key);
  if (sprite) return sprite;
  sprite = document.createElement("canvas");
  sprite.width = CLOID_W;
  sprite.height = CLOID_H;
  const ctx = sprite.getContext("2d")!;
  if (facing === "down") {
    cloidFront(ctx, frame, false, focused);
    if (wearBadge) badge(ctx, frame);
    if (scarf) scarfFront(ctx, frame, false);
    if (wearHat) hat(ctx, frame, false);
  } else if (facing === "up") {
    cloidFront(ctx, frame, true, false);
    if (scarf) scarfFront(ctx, frame, true);
    if (wearHat) hat(ctx, frame, false);
  } else {
    if (facing === "left") {
      ctx.translate(CLOID_W, 0);
      ctx.scale(-1, 1);
    }
    cloidSide(ctx, frame);
    if (wearBadge) badge(ctx, frame);
    if (scarf) scarfSide(ctx, frame);
    if (wearHat) hat(ctx, frame, true);
  }
  cloidCache.set(key, sprite);
  return sprite;
}

// ---------------------------------------------------------------------------
// Ground
// ---------------------------------------------------------------------------

export function drawGrass(ctx: Ctx, w: number, h: number, rand: () => number) {
  rect(ctx, 0, 0, w, h, C.grass);
  for (let i = 0; i < (w * h) / 40; i++) {
    const x = Math.floor(rand() * w);
    const y = Math.floor(rand() * h);
    const r = rand();
    if (r < 0.45) {
      // grass tuft: little "v"
      rect(ctx, x, y, 1, 2, C.grassDark);
      rect(ctx, x + 2, y, 1, 2, C.grassDark);
      rect(ctx, x + 1, y + 1, 1, 2, C.grassDark);
    } else if (r < 0.8) {
      rect(ctx, x, y, 1, 1, C.grassLight);
    } else {
      rect(ctx, x, y, 2, 1, C.grassDark);
    }
  }
}

/** Pebble speckles over an already-filled dirt area. */
export function drawDirt(ctx: Ctx, r: Rect, rand: () => number) {
  for (let i = 0; i < (r.w * r.h) / 30; i++) {
    const x = r.x + Math.floor(rand() * r.w);
    const y = r.y + Math.floor(rand() * r.h);
    rect(ctx, x, y, 1, 1, rand() < 0.6 ? C.dirtDark : C.dirtLight);
  }
}

/** Darker soft edge where a dirt path meets grass. */
export function drawPathEdge(ctx: Ctx, r: Rect) {
  ctx.fillStyle = C.dirtDark;
  ctx.fillRect(r.x, r.y, r.w, 1);
  ctx.fillRect(r.x, r.y + r.h - 1, r.w, 1);
  ctx.fillRect(r.x, r.y, 1, r.h);
  ctx.fillRect(r.x + r.w - 1, r.y, 1, r.h);
}

export function drawPlaza(ctx: Ctx, cx: number, cy: number, radius: number) {
  for (let y = -radius; y <= radius; y++) {
    for (let x = -radius; x <= radius; x++) {
      const d = Math.hypot(x, y);
      if (d > radius) continue;
      const px = cx + x;
      const py = cy + y;
      let color = C.stone;
      if (d > radius - 2) color = C.stoneDark;
      else {
        // cobble grout pattern: concentric rings and staggered radial joints
        const ring = Math.floor(d / 7);
        const angle = Math.atan2(y, x);
        const seg = Math.floor(((angle + Math.PI) / (Math.PI * 2)) * (8 + ring * 6) + ring * 0.5);
        const ringEdge = d % 7 < 1;
        const segEdge = Math.abs((((angle + Math.PI) / (Math.PI * 2)) * (8 + ring * 6) + ring * 0.5) - seg) < 0.08 + 0.4 / Math.max(d, 1);
        if (ringEdge || segEdge) color = C.stoneDark;
        else if ((seg + ring) % 3 === 0) color = "#e2d6c4";
      }
      rect(ctx, px, py, 1, 1, color);
    }
  }
}

const FLOWER_COLORS = ["#ffffff", "#ffd6e8", "#ff9ec4", "#ffe066", "#c9a7ff", "#ff8a80"];

export function drawFlower(ctx: Ctx, x: number, y: number, rand: () => number) {
  const c = FLOWER_COLORS[Math.floor(rand() * FLOWER_COLORS.length)];
  rect(ctx, x, y + 2, 1, 2, C.grassDark);
  rect(ctx, x - 1, y, 3, 1, c);
  rect(ctx, x, y - 1, 1, 3, c);
  rect(ctx, x, y, 1, 1, "#f5b942");
}

/**
 * 밭. stage는 작물이 자란 단계다. 0은 씨앗만 묻힌 흙, 1은 새싹, 2는 자라는 중,
 * 3 이상은 양배추와 당근이 다 자란 모습이다.
 */
export function drawGarden(ctx: Ctx, r: Rect, stage = 3) {
  rect(ctx, r.x, r.y, r.w, r.h, "#8a5a3b");
  for (let row = 0; row < 4; row++) {
    const y = r.y + 4 + row * 12;
    rect(ctx, r.x + 2, y + 5, r.w - 4, 2, "#6e4630");
    for (let x = r.x + 5; x < r.x + r.w - 4; x += 8) {
      if (stage <= 0) {
        // seed
        rect(ctx, x, y + 3, 2, 1, "#5a3a26");
      } else if (stage === 1) {
        // sprout
        rect(ctx, x, y + 2, 1, 2, "#4f9a3e");
        rect(ctx, x - 1, y + 1, 1, 1, "#8fd46e");
        rect(ctx, x + 1, y + 1, 1, 1, "#8fd46e");
      } else if (row % 2 === 0) {
        // cabbage: 2단계는 작고, 3단계는 크다
        const big = stage >= 3;
        rect(ctx, x - (big ? 2 : 1), y + (big ? 0 : 1), big ? 5 : 3, big ? 4 : 3, "#5fae4e");
        rect(ctx, x - (big ? 1 : 0), y + (big ? 1 : 2), big ? 3 : 1, big ? 2 : 1, "#8fd46e");
      } else {
        // carrot tops: 다 자라면 주황 당근 머리가 보인다
        const big = stage >= 3;
        rect(ctx, x, y + (big ? 0 : 1), 1, big ? 3 : 2, "#4f9a3e");
        rect(ctx, x - 1, y + (big ? 1 : 2), 3, 1, "#6dbb4f");
        if (big) rect(ctx, x, y + 3, 1, 1, "#f08a3c");
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

/** 픽셀 느낌의 타원 그림자. 바깥은 옅게, 안쪽은 진하게 겹쳐 가장자리를 부드럽게 보이게 한다. */
export function shadowEllipse(ctx: Ctx, cx: number, cy: number, rx: number, ry: number) {
  const layer = (rx2: number, ry2: number, alpha: number) => {
    ctx.fillStyle = `rgba(40, 30, 20, ${alpha})`;
    for (let y = -ry2; y <= ry2; y++) {
      const half = Math.round(rx2 * Math.sqrt(1 - (y / ry2) ** 2));
      ctx.fillRect(cx - half, cy + y, half * 2, 1);
    }
  };
  layer(rx + 2, ry + 1, 0.12);
  layer(rx, ry, 0.16);
}

export function drawTree(ctx: Ctx, t: Tree) {
  const { x, y } = t;
  const blossom = t.kind === "blossom";
  const base = blossom ? "#f4a6c4" : "#4f9a46";
  const dark = blossom ? "#d97aa3" : "#3c7d3a";
  const light = blossom ? "#ffd3e3" : "#79c35e";
  // 해가 왼쪽 위에 있어 그림자가 오른쪽 아래로 길게 눕는다
  shadowEllipse(ctx, x + 11, y + 22, 9, 3);
  // trunk
  rect(ctx, x + 6, y + 14, 4, 9, C.outline);
  rect(ctx, x + 7, y + 14, 2, 8, C.woodDark);
  // canopy: layered blobs
  rect(ctx, x + 3, y, 10, 1, C.outline);
  rect(ctx, x + 1, y + 1, 14, 1, C.outline);
  rect(ctx, x, y + 2, 16, 12, C.outline);
  rect(ctx, x + 1, y + 14, 14, 1, C.outline);
  rect(ctx, x + 3, y + 15, 10, 1, C.outline);
  rect(ctx, x + 3, y + 1, 10, 1, base);
  rect(ctx, x + 1, y + 2, 14, 12, base);
  rect(ctx, x + 3, y + 14, 10, 1, dark);
  rect(ctx, x + 1, y + 10, 14, 4, dark);
  rect(ctx, x + 3, y + 3, 5, 3, light);
  rect(ctx, x + 9, y + 6, 3, 2, light);
  rect(ctx, x + 5, y + 8, 2, 1, dark);
  rect(ctx, x + 11, y + 3, 2, 1, dark);
  if (blossom) {
    rect(ctx, x + 4, y + 11, 1, 1, "#ffffff");
    rect(ctx, x + 10, y + 9, 1, 1, "#ffffff");
    rect(ctx, x + 7, y + 4, 1, 1, "#ffffff");
  } else {
    rect(ctx, x + 4, y + 11, 1, 1, "#e85d5d");
    rect(ctx, x + 11, y + 10, 1, 1, "#e85d5d");
  }
}

export function drawFence(ctx: Ctx, r: Rect) {
  // rails
  rect(ctx, r.x, r.y + 1, r.w, 4, C.outline);
  rect(ctx, r.x, r.y + 2, r.w, 1, C.woodLight);
  rect(ctx, r.x, r.y + 4, r.w, 1, C.wood);
  // posts
  for (let x = r.x; x < r.x + r.w; x += 8) {
    rect(ctx, x, r.y - 3, 4, r.h + 3, C.outline);
    rect(ctx, x + 1, r.y - 2, 2, r.h + 1, C.woodLight);
    rect(ctx, x + 1, r.y + r.h - 2, 2, 1, C.woodDark);
  }
}

export function drawLamp(ctx: Ctx, x: number, y: number) {
  ctx.fillStyle = C.shadow;
  ctx.fillRect(x - 2, y - 1, 6, 2);
  rect(ctx, x, y - 18, 2, 18, "#3a3540");
  rect(ctx, x - 2, y - 24, 6, 7, "#3a3540");
  rect(ctx, x - 1, y - 23, 4, 5, C.windowLit);
  rect(ctx, x - 1, y - 23, 1, 2, "#fff6cf");
  rect(ctx, x - 1, y - 2, 4, 2, "#3a3540");
}

let glowSprite: HTMLCanvasElement | null = null;

/** 따뜻한 불빛 번짐. 밝은 색을 더해 어둠 속에서 빛나 보이게 한다. strength는 0–1. */
export function drawGlow(ctx: Ctx, x: number, y: number, radius: number, strength: number) {
  if (strength <= 0.01) return;
  if (!glowSprite) {
    glowSprite = document.createElement("canvas");
    glowSprite.width = glowSprite.height = 64;
    const g = glowSprite.getContext("2d")!;
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255, 214, 120, 0.95)");
    grad.addColorStop(0.35, "rgba(255, 170, 70, 0.4)");
    grad.addColorStop(1, "rgba(255, 140, 50, 0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  }
  const prev = ctx.globalCompositeOperation;
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = Math.min(1, strength);
  ctx.drawImage(glowSprite, x - radius, y - radius, radius * 2, radius * 2);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = prev;
}

const PUP_COLORS: Record<string, string> = { o: "#3a2a22", b: "#c98a4b", d: "#a76a35", l: "#f6e3c0", e: "#2a1d1f", t: "#ff8a9a" };

// 오른쪽을 보는 강아지 14x10. 머리가 오른쪽, 꼬리가 왼쪽이고 아래 두 줄이 다리다.
const PUP_BODY = [
  "..........oo..",
  "..oooooo.obbo.",
  ".obbbbbboobbbo",
  "obbbbbbbbbebbo",
  "obdbbbbbbbbllo",
  ".obbbbbbbbllto",
  "..obbbbbbbooo.",
  "..oblbbbolo...",
];
const PUP_LEGS = [
  ["..oo.oo..oo...", "..oo.oo..oo..."],
  ["..o.oo.oo.o...", "..o.oo.oo.o..."],
];
const PUP_SIT_LEGS = ["..oo.....oo...", "..oo.....oo..."];

/** 강아지. (x, y)는 발 밑 가운데. sit이면 가만히 앉아 있고, 아니면 frame(0/1)에 따라 다리를 번갈아 움직인다. */
export function drawPup(ctx: Ctx, x: number, y: number, facing: "left" | "right", frame: number, sit = false) {
  ctx.fillStyle = C.shadow;
  ctx.fillRect(x - 6, y - 1, 13, 2);
  const rows = [...PUP_BODY, ...(sit ? PUP_SIT_LEGS : PUP_LEGS[frame % 2])];
  const top = y - rows.length + (sit ? 1 : 0);
  rows.forEach((row, ry) =>
    [...row].forEach((ch, rx) => {
      if (ch === ".") return;
      const px = facing === "right" ? x - 7 + rx : x + 6 - rx;
      ctx.fillStyle = PUP_COLORS[ch];
      ctx.fillRect(px, top + ry, 1, 1);
    }),
  );
}

export function drawBench(ctx: Ctx, x: number, y: number) {
  rect(ctx, x, y, 16, 3, C.outline);
  rect(ctx, x + 1, y + 1, 14, 1, C.woodLight);
  rect(ctx, x, y + 4, 16, 3, C.outline);
  rect(ctx, x + 1, y + 5, 14, 1, C.wood);
  rect(ctx, x + 1, y + 7, 2, 3, C.outline);
  rect(ctx, x + 13, y + 7, 2, 3, C.outline);
}

// ---------------------------------------------------------------------------
// Buildings. Each draws into its own footprint (b.x, b.y, b.w, b.h).
// ---------------------------------------------------------------------------

function windowAt(ctx: Ctx, x: number, y: number, w = 10, h = 9) {
  rect(ctx, x - 1, y - 1, w + 2, h + 2, C.windowFrame);
  rect(ctx, x, y, w, h, C.windowLit);
  rect(ctx, x + Math.floor(w / 2), y, 1, h, C.windowFrame);
  rect(ctx, x, y + Math.floor(h / 2), w, 1, C.windowFrame);
  rect(ctx, x + 1, y + 1, 2, 2, "#fff6cf");
  rect(ctx, x - 2, y + h + 1, w + 4, 2, C.woodDark);
}

function doorAt(ctx: Ctx, cx: number, bottom: number, color = C.wood) {
  const x = cx - 6;
  const y = bottom - 18;
  rect(ctx, x - 1, y - 1, 14, 19, C.outline);
  rect(ctx, x, y, 12, 18, color);
  rect(ctx, x + 1, y + 1, 10, 1, C.woodLight);
  rect(ctx, x + 5, y + 1, 1, 17, C.woodDark);
  rect(ctx, x + 8, y + 9, 2, 2, "#f5c542");
  rect(ctx, x - 3, bottom, 18, 2, C.stoneDark);
}

function shingles(ctx: Ctx, r: Rect, base: string, dark: string, light: string) {
  rect(ctx, r.x, r.y, r.w, r.h, base);
  for (let y = r.y + 3; y < r.y + r.h; y += 4) {
    rect(ctx, r.x, y, r.w, 1, dark);
    const off = ((y - r.y) / 4) % 2 === 0 ? 0 : 4;
    for (let x = r.x + off; x < r.x + r.w; x += 8) rect(ctx, x, y - 3, 1, 3, dark);
  }
  rect(ctx, r.x, r.y, r.w, 1, light);
}

function awning(ctx: Ctx, x: number, y: number, w: number, a: string, b: string) {
  rect(ctx, x - 1, y - 1, w + 2, 8, C.outline);
  for (let i = 0; i < w; i += 4) rect(ctx, x + i, y, 4, 6, (i / 4) % 2 === 0 ? a : b);
  // scalloped edge
  for (let i = 0; i < w; i += 4) {
    rect(ctx, x + i, y + 6, 4, 1, (i / 4) % 2 === 0 ? a : b);
    rect(ctx, x + i + 1, y + 7, 2, 1, C.outline);
  }
}

function pitchedHouse(
  ctx: Ctx,
  b: Rect,
  roofH: number,
  wall: string,
  wallShade: string,
  roof: [string, string, string],
) {
  const wallTop = b.y + roofH - 4;
  // wall
  rect(ctx, b.x + 3, wallTop, b.w - 6, b.y + b.h - wallTop, C.outline);
  rect(ctx, b.x + 4, wallTop, b.w - 8, b.y + b.h - wallTop - 1, wall);
  rect(ctx, b.x + 4, b.y + b.h - 4, b.w - 8, 3, wallShade);
  // roof: stepped trapezoid with overhang
  for (let i = 0; i < roofH; i++) {
    const inset = Math.max(0, Math.floor((roofH - i) / 2) - 2);
    rect(ctx, b.x + inset, b.y + i, b.w - inset * 2, 1, C.outline);
  }
  for (let i = 1; i < roofH - 1; i++) {
    const inset = Math.max(0, Math.floor((roofH - i) / 2) - 2) + 1;
    const row: Rect = { x: b.x + inset, y: b.y + i, w: b.w - inset * 2, h: 1 };
    shingles(ctx, row, roof[0], roof[0], roof[2]);
  }
  shingles(ctx, { x: b.x + 2, y: b.y + 6, w: b.w - 4, h: roofH - 7 }, roof[0], roof[1], roof[2]);
  rect(ctx, b.x + 1, b.y + roofH - 1, b.w - 2, 1, roof[1]);
}

function drawDome(ctx: Ctx, b: Building) {
  const { x, y, w, h } = b;
  // rounded white capsule house, like CLOiD's head
  const top = y + 6;
  const insetAt = (i: number) => Math.round(12 - Math.sqrt(144 - (12 - i) * (12 - i)));
  for (let i = 0; i < 12; i++) rect(ctx, x + insetAt(i), top + i, w - insetAt(i) * 2, 1, C.outline);
  for (let i = 1; i < 12; i++) {
    const inset = Math.max(insetAt(i), insetAt(i - 1)) + 1;
    rect(ctx, x + inset, top + i, w - inset * 2, 1, C.white);
  }
  rect(ctx, x, top + 12, w, y + h - top - 12, C.outline);
  rect(ctx, x + 1, top + 12, w - 2, y + h - top - 13, C.white);
  rect(ctx, x + 1, y + h - 5, w - 2, 4, C.whiteShade);
  rect(ctx, x + 6, top + 3, w - 30, 2, "#ffffff");
  // cyan light strip
  rect(ctx, x + 4, y + h - 10, w - 8, 1, C.light);
  // solar panel on roof
  rect(ctx, x + w - 30, y, 18, 8, C.outline);
  rect(ctx, x + w - 29, y + 1, 16, 6, "#3e5f9e");
  rect(ctx, x + w - 29, y + 3, 16, 1, "#6c8fd1");
  rect(ctx, x + w - 22, y + 1, 1, 6, "#6c8fd1");
  // antenna
  rect(ctx, x + 18, y - 2, 1, 9, C.outline);
  rect(ctx, x + 16, y - 4, 5, 3, C.outline);
  rect(ctx, x + 17, y - 3, 3, 1, "#ff7a7a");
  // round windows (display-like)
  for (const wx of [x + 10, x + w - 24]) {
    rect(ctx, wx - 1, y + 25, 16, 11, C.outline);
    rect(ctx, wx, y + 26, 14, 9, C.screen);
    rect(ctx, wx + 3, y + 29, 2, 2, C.windowLit);
    rect(ctx, wx + 9, y + 29, 2, 2, C.windowLit);
    rect(ctx, wx + 1, y + 26, 3, 1, C.screenShine);
  }
  doorAt(ctx, x + w / 2, y + h - 1, "#7d93b8");
}

function drawCottage(ctx: Ctx, b: Building) {
  pitchedHouse(ctx, b, 30, "#f3e2c4", "#dcc5a1", ["#5d5672", "#463f5a", "#7a7392"]);
  const { x, y, w, h } = b;
  // chimney
  rect(ctx, x + w - 22, y - 4, 9, 12, C.outline);
  rect(ctx, x + w - 21, y - 3, 7, 10, "#b5644b");
  rect(ctx, x + w - 21, y - 3, 7, 1, "#d07a5f");
  // timber frame
  rect(ctx, x + 4, y + 26, w - 8, 2, C.woodDark);
  windowAt(ctx, x + 10, y + 36);
  windowAt(ctx, x + w - 20, y + 36);
  doorAt(ctx, x + w / 2, y + h - 1);
  // flower boxes
  rect(ctx, x + 9, y + 48, 12, 2, "#ff9ec4");
  rect(ctx, x + w - 21, y + 48, 12, 2, "#ffe066");
}

function drawToast(ctx: Ctx, b: Building) {
  pitchedHouse(ctx, b, 32, "#f7e7c9", "#e2cba5", ["#a8643c", "#844a2b", "#c8825a"]);
  const { x, y, w, h } = b;
  // toast mascot on the roof
  const tx = x + w / 2 - 9;
  const ty = y - 8;
  rect(ctx, tx, ty + 2, 18, 14, C.outline);
  rect(ctx, tx + 2, ty, 14, 3, C.outline);
  rect(ctx, tx + 1, ty + 3, 16, 12, "#e5a85a");
  rect(ctx, tx + 3, ty + 1, 12, 3, "#e5a85a");
  rect(ctx, tx + 3, ty + 4, 12, 10, "#fbe3b0");
  rect(ctx, tx + 6, ty + 8, 1, 2, C.outline);
  rect(ctx, tx + 11, ty + 8, 1, 2, C.outline);
  rect(ctx, tx + 8, ty + 11, 2, 1, C.outline);
  rect(ctx, tx + 4, ty + 10, 2, 1, "#ff9ec4");
  rect(ctx, tx + 12, ty + 10, 2, 1, "#ff9ec4");
  awning(ctx, x + 6, y + 34, w - 12, "#e2574c", "#fff4ec");
  windowAt(ctx, x + 10, y + 46, 14, 10);
  doorAt(ctx, x + w - 20, y + h - 1);
}

function drawScarf(ctx: Ctx, b: Building) {
  pitchedHouse(ctx, b, 32, "#f4ead8", "#ddd0ba", ["#6f6a7e", "#55506a", "#8d88a0"]);
  const { x, y, w, h } = b;
  // scarf draped over the roof edge
  rect(ctx, x + 18, y + 4, 44, 6, C.outline);
  rect(ctx, x + 19, y + 5, 42, 4, "#b77fd6");
  rect(ctx, x + 19, y + 7, 42, 1, "#9a5fbf");
  rect(ctx, x + 56, y + 9, 7, 18, C.outline);
  rect(ctx, x + 57, y + 9, 5, 16, "#b77fd6");
  rect(ctx, x + 57, y + 25, 1, 2, "#d9b3ee");
  rect(ctx, x + 59, y + 25, 1, 2, "#d9b3ee");
  rect(ctx, x + 61, y + 25, 1, 2, "#d9b3ee");
  awning(ctx, x + 6, y + 34, w - 12, "#c9a0e6", "#fbf4ff");
  windowAt(ctx, x + 12, y + 46, 16, 10);
  windowAt(ctx, x + w - 30, y + 46, 16, 10);
  doorAt(ctx, x + w / 2, y + h - 1);
}

function drawFactory(ctx: Ctx, b: Building) {
  const { x, y, w, h } = b;
  // chimney
  rect(ctx, x + w - 34, y - 14, 12, 26, C.outline);
  rect(ctx, x + w - 33, y - 13, 10, 24, "#e8e3df");
  rect(ctx, x + w - 33, y - 9, 10, 2, "#e2574c");
  // sawtooth roof
  rect(ctx, x, y + 6, w, 14, C.outline);
  for (let i = 0; i < w - 2; i += 26) {
    const sw = Math.min(26, w - 2 - i);
    rect(ctx, x + 1 + i, y + 8, sw, 11, "#8d93a3");
    rect(ctx, x + 1 + i, y + 8, sw - 8, 4, "#b8c7e0");
    rect(ctx, x + 1 + i, y + 8, sw, 1, "#a9afbd");
  }
  // body
  rect(ctx, x, y + 19, w, h - 19, C.outline);
  rect(ctx, x + 1, y + 20, w - 2, h - 21, "#efebe6");
  rect(ctx, x + 1, y + h - 5, w - 2, 4, "#d4cec8");
  rect(ctx, x + 1, y + 20, w - 2, 2, "#d4cec8");
  // LG logo: red circle with a simple white mark
  const lx = x + 18;
  const ly = y + 26;
  rect(ctx, lx + 3, ly, 10, 16, "#c8102e");
  rect(ctx, lx, ly + 3, 16, 10, "#c8102e");
  rect(ctx, lx + 1, ly + 1, 14, 14, "#c8102e");
  rect(ctx, lx + 5, ly + 4, 2, 2, "#ffffff");
  rect(ctx, lx + 8, ly + 3, 2, 8, "#ffffff");
  rect(ctx, lx + 8, ly + 10, 4, 2, "#ffffff");
  // window band
  for (let wx = x + 44; wx < x + w - 50; wx += 18) windowAt(ctx, wx, y + 30, 12, 10);
  // glass entrance
  const ex = x + w / 2 - 10;
  rect(ctx, ex - 1, y + h - 26, 22, 25, C.outline);
  rect(ctx, ex, y + h - 25, 20, 24, "#9fc6de");
  rect(ctx, ex + 10, y + h - 25, 1, 24, C.outline);
  rect(ctx, ex + 2, y + h - 23, 3, 8, "#d8eef8");
  rect(ctx, ex - 3, y + h - 1, 26, 2, C.stoneDark);
  // garage door
  const gx = x + w - 40;
  rect(ctx, gx - 1, y + h - 24, 32, 23, C.outline);
  rect(ctx, gx, y + h - 23, 30, 22, "#9da3b0");
  for (let gy = y + h - 20; gy < y + h - 1; gy += 4) rect(ctx, gx, gy, 30, 1, "#7f8593");
  // crates
  rect(ctx, x + 6, y + h - 12, 12, 11, C.outline);
  rect(ctx, x + 7, y + h - 11, 10, 9, C.woodLight);
  rect(ctx, x + 7, y + h - 7, 10, 1, C.woodDark);
}

/** A monitor-style window: dark screen with green code lines. */
function monitorWindow(ctx: Ctx, x: number, y: number, w: number, h: number) {
  rect(ctx, x - 1, y - 1, w + 2, h + 2, C.windowFrame);
  rect(ctx, x, y, w, h, "#16233b");
  for (let i = 0; i < h - 3; i += 3) rect(ctx, x + 2, y + 2 + i, Math.max(3, w - 6 - ((i / 3) % 2) * 4), 1, i === 0 ? "#7be0ff" : "#6fe39a");
  rect(ctx, x - 2, y + h + 1, w + 4, 2, C.woodDark);
}

/** Toycrane's house: navy-roofed study with a claw-machine gantry and a glowing AI sign on the roof. */
function drawAcademy(ctx: Ctx, b: Building) {
  pitchedHouse(ctx, b, 32, "#e8eef8", "#c9d3e6", ["#2f4a7a", "#233a63", "#4a6aa0"]);
  const { x, y, w, h } = b;
  // claw-machine gantry above the roof
  rect(ctx, x + 10, y - 9, w - 20, 4, C.outline);
  rect(ctx, x + 11, y - 8, w - 22, 2, "#c8cdd6");
  rect(ctx, x + 10, y - 9, 3, 12, C.outline);
  rect(ctx, x + w - 13, y - 9, 3, 12, C.outline);
  rect(ctx, x + 11, y - 8, 1, 10, "#c8cdd6");
  rect(ctx, x + w - 12, y - 8, 1, 10, "#c8cdd6");
  // cable and yellow claw holding a red capsule
  const cx = x + 19;
  rect(ctx, cx, y - 5, 1, 7, C.outline);
  rect(ctx, cx - 3, y + 2, 7, 3, C.outline);
  rect(ctx, cx - 2, y + 3, 5, 1, "#ffd75a");
  rect(ctx, cx - 4, y + 4, 2, 5, C.outline);
  rect(ctx, cx + 3, y + 4, 2, 5, C.outline);
  rect(ctx, cx - 3, y + 4, 1, 4, "#ffd75a");
  rect(ctx, cx + 3, y + 4, 1, 4, "#ffd75a");
  rect(ctx, cx - 2, y + 8, 5, 5, C.outline);
  rect(ctx, cx - 1, y + 9, 3, 3, "#e2574c");
  // glowing AI sign
  const sx = x + w / 2 - 12;
  const sy = y + 5;
  rect(ctx, sx - 1, sy - 1, 26, 15, C.outline);
  rect(ctx, sx, sy, 24, 13, "#16233b");
  rect(ctx, sx, sy, 24, 1, "#4a6aa0");
  const g = "#7be0ff";
  rect(ctx, sx + 4, sy + 3, 1, 7, g); // A
  rect(ctx, sx + 8, sy + 3, 1, 7, g);
  rect(ctx, sx + 5, sy + 2, 3, 1, g);
  rect(ctx, sx + 5, sy + 6, 3, 1, g);
  rect(ctx, sx + 12, sy + 2, 5, 1, g); // I
  rect(ctx, sx + 14, sy + 3, 1, 6, g);
  rect(ctx, sx + 12, sy + 9, 5, 1, g);
  rect(ctx, sx + 19, sy + 3, 2, 1, "#ffd75a"); // blinking dot
  awning(ctx, x + 6, y + 34, w - 12, "#ffd75a", "#2f4a7a");
  monitorWindow(ctx, x + 11, y + 46, 14, 10);
  monitorWindow(ctx, x + w - 25, y + 46, 14, 10);
  doorAt(ctx, x + w / 2, y + h - 1, "#4a6aa0");
}

/** 초록 지붕의 통나무집: 해바라기 화분이 현관 옆에 있다. */
function drawCabin(ctx: Ctx, b: Building) {
  pitchedHouse(ctx, b, 28, "#ead9b8", "#d2bd94", ["#4f7a4f", "#3b5f3b", "#6a9a6a"]);
  const { x, y, w, h } = b;
  rect(ctx, x + 4, y + 24, w - 8, 2, C.woodDark);
  windowAt(ctx, x + 9, y + 32);
  windowAt(ctx, x + w - 19, y + 32);
  doorAt(ctx, x + w / 2, y + h - 1, "#7a4a2b");
  // 해바라기 화분
  rect(ctx, x + w / 2 + 12, y + h - 12, 5, 5, C.outline);
  rect(ctx, x + w / 2 + 13, y + h - 11, 3, 3, "#ffd23c");
  rect(ctx, x + w / 2 + 14, y + h - 10, 1, 1, "#7a4a2b");
  rect(ctx, x + w / 2 + 14, y + h - 7, 1, 3, "#4f8a3f");
}

/** 파란 지붕의 작은 집: 창가에 화분이 놓여 있다. */
function drawVilla(ctx: Ctx, b: Building) {
  pitchedHouse(ctx, b, 26, "#f4e4d0", "#dcc7aa", ["#4d6f9e", "#3a5578", "#6b8fbf"]);
  const { x, y, w, h } = b;
  windowAt(ctx, x + 10, y + 30);
  windowAt(ctx, x + w - 20, y + 30);
  doorAt(ctx, x + w / 2, y + h - 1, "#4a6aa0");
  rect(ctx, x + 9, y + 41, 12, 2, "#ff9ec4");
  rect(ctx, x + w - 21, y + 41, 12, 2, "#c9a7ff");
}

const BUILDING_ART: Record<Building["style"], (ctx: Ctx, b: Building) => void> = {
  cabin: drawCabin,
  villa: drawVilla,
  academy: drawAcademy,
  dome: drawDome,
  cottage: drawCottage,
  toast: drawToast,
  scarf: drawScarf,
  factory: drawFactory,
};

export function drawBuilding(ctx: Ctx, b: Building) {
  // 오른쪽 아래로 드리운 그림자: 아래 띠와 오른쪽 벽 옆 조각을 옅은 층과 진한 층으로 겹친다
  ctx.fillStyle = "rgba(40, 30, 20, 0.12)";
  ctx.fillRect(b.x + 4, b.y + b.h - 1, b.w + 4, 6);
  ctx.fillRect(b.x + b.w, b.y + b.h - 18, 8, 18);
  ctx.fillStyle = C.shadow;
  ctx.fillRect(b.x + 4, b.y + b.h, b.w + 2, 3);
  ctx.fillRect(b.x + b.w, b.y + b.h - 12, 4, 12);
  BUILDING_ART[b.style](ctx, b);
}

export function drawSmoke(ctx: Ctx, x: number, y: number, t: number) {
  for (let i = 0; i < 3; i++) {
    const phase = (t * 0.5 + i / 3) % 1;
    const px = Math.round(x + Math.sin(phase * 5 + i) * 3 + phase * 6);
    const py = Math.round(y - phase * 22);
    const s = 3 + Math.round(phase * 3);
    ctx.globalAlpha = 0.85 * (1 - phase);
    rect(ctx, px, py, s, s, "#ffffff");
    ctx.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------------------
// Villager
// ---------------------------------------------------------------------------

export const VILLAGER_W = 14;
export const VILLAGER_H = 24;

/** The resident: a round-faced villager in a blue apron. (x, y) is the bottom center. */
export function drawVillager(ctx: Ctx, x: number, y: number) {
  const left = x - 7;
  const top = y - VILLAGER_H;
  const parts: Part[] = [
    [4, 0, 6, 3, "#6b4a33"],
    [3, 2, 8, 7, "#f2cfa5"],
    [4, 9, 6, 8, "#6fa8dc"],
    [2, 10, 2, 6, "#f4ead8"],
    [10, 10, 2, 6, "#f4ead8"],
    [4, 17, 3, 5, "#55506a"],
    [7, 17, 3, 5, "#55506a"],
  ].map(([px, py, w, h, c]) => [left + (px as number), top + (py as number), w, h, c] as Part);
  rect(ctx, left + 2, y - 1, 10, 2, C.shadow);
  drawParts(ctx, parts, [
    [left + 5, top + 5, 1, 1, C.outline],
    [left + 8, top + 5, 1, 1, C.outline],
    [left + 6, top + 7, 2, 1, "#e0907a"],
    [left + 3, top + 6, 1, 1, "#f2a9a0"],
    [left + 10, top + 6, 1, 1, "#f2a9a0"],
    [left + 5, top + 11, 4, 5, "#f4ead8"],
  ]);
}

/** Toast shop owner: cream chef hat, long brown hair, rose dress and a flour-dusted apron. */
function drawToastOwner(ctx: Ctx, x: number, y: number) {
  const left = x - 7;
  const top = y - 26;
  const o = (px: number, py: number, w: number, h: number, c: string): Part => [left + px, top + py, w, h, c];
  rect(ctx, left + 2, y - 1, 10, 2, C.shadow);
  drawParts(
    ctx,
    [
      o(3, 0, 8, 3, "#fff8ec"),
      o(2, 3, 10, 3, "#8a5a3b"),
      o(2, 5, 10, 7, "#f2cfa5"),
      o(1, 5, 2, 9, "#8a5a3b"),
      o(11, 5, 2, 9, "#8a5a3b"),
      o(3, 12, 8, 9, "#e88a9a"),
      o(1, 13, 2, 6, "#f2cfa5"),
      o(11, 13, 2, 6, "#f2cfa5"),
      o(4, 21, 2, 3, "#5a4238"),
      o(8, 21, 2, 3, "#5a4238"),
    ],
    [
      o(4, 1, 6, 1, "#ffffff"),
      o(5, 8, 1, 1, C.outline),
      o(8, 8, 1, 1, C.outline),
      o(6, 10, 2, 1, "#d9667a"),
      o(3, 9, 1, 1, "#f2a9a0"),
      o(10, 9, 1, 1, "#f2a9a0"),
      o(4, 13, 6, 7, "#fff1dc"),
      o(5, 15, 1, 1, "#e8d2b0"),
      o(8, 17, 1, 1, "#e8d2b0"),
    ],
  );
}

/** Scarf shop owner: short dark hair, moustache, purple vest and a striped knit scarf. */
function drawScarfOwner(ctx: Ctx, x: number, y: number) {
  const left = x - 7;
  const top = y - 26;
  const o = (px: number, py: number, w: number, h: number, c: string): Part => [left + px, top + py, w, h, c];
  rect(ctx, left + 2, y - 1, 10, 2, C.shadow);
  drawParts(
    ctx,
    [
      o(3, 1, 8, 3, "#3b2a26"),
      o(3, 3, 8, 8, "#eec39a"),
      o(2, 11, 10, 3, "#e2574c"),
      o(3, 14, 8, 7, "#8a63b8"),
      o(1, 14, 2, 6, "#f4ead8"),
      o(11, 14, 2, 6, "#f4ead8"),
      o(4, 21, 3, 3, "#3d3a4a"),
      o(7, 21, 3, 3, "#3d3a4a"),
    ],
    [
      o(3, 3, 2, 2, "#3b2a26"),
      o(5, 6, 1, 1, C.outline),
      o(8, 6, 1, 1, C.outline),
      o(5, 8, 4, 1, "#3b2a26"),
      o(4, 11, 1, 3, "#f6f1ea"),
      o(8, 11, 1, 3, "#f6f1ea"),
      o(9, 13, 2, 4, "#e2574c"),
      o(6, 15, 2, 5, "#f4ead8"),
      o(4, 16, 1, 1, "#ffd75a"),
    ],
  );
}

/** Factory helper robot shaped like a two-door fridge, with a small face screen and wheels. */
function drawFridgeBot(ctx: Ctx, x: number, y: number) {
  const left = x - 8;
  const top = y - 28;
  const o = (px: number, py: number, w: number, h: number, c: string): Part => [left + px, top + py, w, h, c];
  rect(ctx, left + 1, y - 1, 14, 2, C.shadow);
  drawParts(
    ctx,
    [
      o(1, 0, 14, 25, "#e9edf2"),
      o(2, 25, 4, 3, C.wheel),
      o(10, 25, 4, 3, C.wheel),
      o(-1, 12, 2, 6, "#c8cdd6"),
      o(15, 12, 2, 6, "#c8cdd6"),
    ],
    [
      o(1, 0, 14, 1, "#ffffff"),
      o(13, 1, 2, 24, "#c8cdd6"),
      o(1, 10, 14, 1, "#aab1bd"),
      o(3, 2, 10, 6, C.screen),
      o(5, 4, 1, 1, C.eye),
      o(6, 3, 1, 1, C.eye),
      o(7, 4, 1, 1, C.eye),
      o(9, 4, 1, 1, C.eye),
      o(10, 3, 1, 1, C.eye),
      o(11, 4, 1, 1, C.eye),
      o(11, 12, 1, 6, "#8d93a3"),
      o(3, 21, 3, 2, "#a50034"),
      o(4, 22, 1, 1, "#ffffff"),
      o(3, 13, 1, 1, C.light),
    ],
  );
}

/** Toycrane teacher: yellow beanie, half-lidded smirk, orange hoodie with grey drawstrings. */
function drawToycrane(ctx: Ctx, x: number, y: number) {
  const left = x - 7;
  const top = y - 26;
  const o = (px: number, py: number, w: number, h: number, c: string): Part => [left + px, top + py, w, h, c];
  rect(ctx, left + 2, y - 1, 10, 2, C.shadow);
  drawParts(
    ctx,
    [
      o(3, 0, 8, 3, "#e8c25a"),
      o(2, 3, 10, 3, "#d1a63f"),
      o(3, 5, 8, 6, "#f2cfa5"),
      o(3, 11, 8, 10, "#e8832a"),
      o(1, 12, 2, 7, "#e8832a"),
      o(11, 12, 2, 7, "#e8832a"),
      o(1, 19, 2, 2, "#f2cfa5"),
      o(11, 19, 2, 2, "#f2cfa5"),
      o(4, 21, 3, 3, "#3d3a4a"),
      o(7, 21, 3, 3, "#3d3a4a"),
    ],
    [
      o(4, 1, 6, 1, "#f5dc8a"),
      o(3, 4, 8, 1, "#b88a2e"),
      o(4, 7, 2, 1, C.outline),
      o(8, 7, 2, 1, C.outline),
      o(4, 8, 2, 1, "#ffffff"),
      o(8, 8, 2, 1, "#ffffff"),
      o(5, 8, 1, 1, "#4a3426"),
      o(9, 8, 1, 1, "#4a3426"),
      o(6, 10, 3, 1, "#c9806a"),
      o(9, 9, 1, 1, "#c9806a"),
      o(6, 11, 1, 5, "#d8dce4"),
      o(8, 11, 1, 5, "#d8dce4"),
      o(5, 16, 4, 3, "#d06f1c"),
    ],
  );
}

/** 스카프 가게 앞에 모여 선 아주머니들. tone으로 머리 색과 옷 색을 달리한다. */
const AUNTIE_TONES = [
  { hair: "#5a3a2a", hairLight: "#7a5340", top: "#e2574c" },
  { hair: "#a9abb8", hairLight: "#d4d6df", top: "#6fa8dc" },
  { hair: "#3b2a26", hairLight: "#5a443d", top: "#8fd46e" },
  { hair: "#a8603a", hairLight: "#c98458", top: "#c9a7ff" },
];

function drawAuntie(ctx: Ctx, x: number, y: number, tone: number) {
  const t = AUNTIE_TONES[tone % AUNTIE_TONES.length];
  const left = x - 7;
  const top = y - 26;
  const o = (px: number, py: number, w: number, h: number, c: string): Part => [left + px, top + py, w, h, c];
  rect(ctx, left + 2, y - 1, 10, 2, C.shadow);
  drawParts(
    ctx,
    [
      o(2, 0, 10, 6, t.hair), // 풍성한 파마머리
      o(3, 3, 8, 8, "#f2cfa5"),
      o(3, 11, 8, 10, t.top),
      o(1, 12, 2, 7, t.top),
      o(11, 12, 2, 7, t.top),
      o(1, 19, 2, 2, "#f2cfa5"),
      o(11, 19, 2, 2, "#f2cfa5"),
      o(4, 21, 3, 3, "#5a4238"),
      o(7, 21, 3, 3, "#5a4238"),
    ],
    [
      o(3, 1, 3, 1, t.hairLight),
      o(8, 2, 2, 1, t.hairLight),
      o(2, 5, 1, 3, t.hair),
      o(11, 5, 1, 3, t.hair),
      o(5, 7, 1, 1, C.outline),
      o(8, 7, 1, 1, C.outline),
      o(3, 8, 1, 1, "#f2a9a0"),
      o(10, 8, 1, 1, "#f2a9a0"),
      o(6, 9, 2, 1, "#d9667a"),
      o(5, 14, 4, 1, "#ffffff"), // 목에 두른 작은 스카프
      o(10, 16, 3, 3, "#8a5a3b"), // 손가방
    ],
  );
}

export function drawNpc(ctx: Ctx, look: NpcLook, x: number, y: number, tone = 0) {
  if (look === "auntie") drawAuntie(ctx, x, y, tone);
  else if (look === "toycrane") drawToycrane(ctx, x, y);
  else if (look === "toast-owner") drawToastOwner(ctx, x, y);
  else if (look === "scarf-owner") drawScarfOwner(ctx, x, y);
  else if (look === "fridge-bot") drawFridgeBot(ctx, x, y);
  else drawVillager(ctx, x, y);
}

// ---------------------------------------------------------------------------
// Dialogue portraits (36x36 busts)
// ---------------------------------------------------------------------------

export const PORTRAIT = 36;

type Paint = (x: number, y: number, w: number, h: number, c: string) => void;

/** Fill with a 1px outline around it. */
function outlined(r: Paint, x: number, y: number, w: number, h: number, c: string) {
  r(x - 1, y, w + 2, h, C.outline);
  r(x, y - 1, w, h + 2, C.outline);
  r(x, y, w, h, c);
}

function eyes(r: Paint, y: number, lx: number, rx: number) {
  for (const x of [lx, rx]) {
    r(x, y, 2, 3, C.outline);
    r(x, y, 1, 1, "#ffffff");
  }
}

function portraitToastOwner(r: Paint) {
  r(0, 0, 36, 36, "#ffe3b0");
  outlined(r, 3, 30, 30, 6, "#e88a9a"); // dress shoulders
  r(11, 30, 14, 6, "#fff1dc"); // apron bib
  outlined(r, 6, 10, 24, 20, "#8a5a3b"); // long hair behind
  outlined(r, 9, 11, 18, 17, "#f2cfa5"); // face
  r(15, 28, 6, 2, "#e8b98e"); // neck
  r(9, 11, 18, 3, "#8a5a3b"); // fringe
  r(12, 14, 3, 1, "#8a5a3b");
  outlined(r, 8, 2, 20, 8, "#fff8ec"); // chef hat
  outlined(r, 11, 0, 6, 3, "#fff8ec");
  outlined(r, 19, 0, 6, 3, "#fff8ec");
  r(8, 8, 20, 1, "#e6dccb");
  eyes(r, 18, 13, 21);
  r(11, 22, 2, 1, "#f2a9a0");
  r(23, 22, 2, 1, "#f2a9a0");
  r(16, 24, 4, 1, "#c95c6c");
  r(17, 25, 2, 1, "#c95c6c");
}

function portraitScarfOwner(r: Paint) {
  r(0, 0, 36, 36, "#e3d4f5");
  outlined(r, 3, 30, 30, 6, "#8a63b8"); // vest
  r(16, 30, 4, 6, "#f4ead8"); // shirt
  outlined(r, 9, 7, 18, 20, "#eec39a"); // face
  outlined(r, 8, 4, 20, 6, "#3b2a26"); // short hair
  r(8, 10, 2, 5, "#3b2a26");
  r(26, 10, 2, 5, "#3b2a26");
  r(12, 15, 4, 1, "#3b2a26"); // brows
  r(20, 15, 4, 1, "#3b2a26");
  eyes(r, 17, 13, 21);
  r(13, 22, 10, 2, "#3b2a26"); // moustache
  r(16, 24, 4, 1, "#b8735a");
  outlined(r, 7, 27, 22, 4, "#e2574c"); // knit scarf
  for (let x = 9; x < 28; x += 4) r(x, 28, 2, 2, "#f6f1ea");
  outlined(r, 22, 30, 4, 6, "#e2574c");
}

function portraitFridgeBot(r: Paint) {
  r(0, 0, 36, 36, "#d4eef5");
  outlined(r, 6, 3, 24, 34, "#e9edf2");
  r(6, 3, 24, 1, "#ffffff");
  r(27, 4, 3, 32, "#c8cdd6");
  r(6, 24, 24, 1, "#aab1bd");
  outlined(r, 10, 7, 16, 12, C.screen);
  r(10, 7, 16, 1, C.screenShine);
  for (const ex of [12, 20]) {
    r(ex, 13, 1, 1, C.eye);
    r(ex + 1, 12, 2, 1, C.eye);
    r(ex + 3, 13, 1, 1, C.eye);
  }
  r(24, 27, 1, 7, "#8d93a3");
  r(9, 28, 5, 5, "#a50034");
  r(11, 29, 1, 3, "#ffffff");
  r(11, 31, 2, 1, "#ffffff");
  r(9, 21, 1, 1, C.light);
}

function portraitResident(r: Paint) {
  r(0, 0, 36, 36, "#d6ecc6");
  outlined(r, 3, 30, 30, 6, "#6fa8dc");
  r(12, 31, 12, 5, "#f4ead8");
  outlined(r, 8, 5, 20, 16, "#6b4a33"); // bob hair
  outlined(r, 10, 9, 16, 18, "#f2cfa5");
  r(10, 9, 16, 3, "#6b4a33");
  r(15, 27, 6, 3, "#e8b98e");
  eyes(r, 17, 13, 21);
  r(11, 21, 2, 1, "#f2a9a0");
  r(23, 21, 2, 1, "#f2a9a0");
  r(16, 23, 4, 1, "#e0907a");
}

function portraitToycrane(r: Paint) {
  r(0, 0, 36, 36, "#ffe9c2");
  outlined(r, 3, 30, 30, 6, "#e8832a"); // hoodie
  r(15, 30, 6, 3, "#c8cdd6"); // inner shirt
  r(13, 30, 2, 6, "#d8dce4"); // drawstrings
  r(21, 30, 2, 6, "#d8dce4");
  outlined(r, 9, 9, 18, 20, "#f2cfa5"); // face
  r(15, 28, 6, 2, "#e8b98e"); // neck
  outlined(r, 7, 2, 22, 7, "#e8c25a"); // beanie
  r(10, 3, 8, 1, "#f5dc8a");
  outlined(r, 7, 8, 22, 4, "#d1a63f"); // folded brim
  r(9, 9, 18, 1, "#b88a2e");
  r(11, 15, 5, 1, "#6b4a33"); // brows
  r(20, 14, 5, 1, "#6b4a33");
  for (const ex of [12, 21]) {
    r(ex, 18, 4, 2, "#ffffff"); // half-lidded eyes
    r(ex + 1, 18, 2, 2, "#4a3426");
    r(ex - 1, 17, 6, 1, C.outline);
  }
  r(14, 24, 8, 1, "#c9806a"); // smirk
  r(22, 23, 2, 1, "#c9806a");
  r(11, 22, 2, 1, "#f2a9a0");
  r(24, 22, 2, 1, "#f2a9a0");
}

function portraitAuntie(r: Paint) {
  r(0, 0, 36, 36, "#f8dfe6");
  outlined(r, 3, 30, 30, 6, "#e2574c");
  r(14, 30, 8, 3, "#ffffff"); // 작은 스카프
  outlined(r, 5, 3, 26, 14, "#5a3a2a"); // 풍성한 파마머리
  r(8, 5, 6, 1, "#7a5340");
  r(20, 7, 5, 1, "#7a5340");
  outlined(r, 9, 9, 18, 19, "#f2cfa5"); // face
  r(15, 28, 6, 2, "#e8b98e");
  r(9, 9, 18, 3, "#5a3a2a"); // fringe
  eyes(r, 17, 13, 21);
  r(11, 21, 2, 1, "#f2a9a0");
  r(23, 21, 2, 1, "#f2a9a0");
  r(15, 23, 6, 1, "#d9667a");
}

const PORTRAIT_DRAW: Record<NpcLook, (r: Paint) => void> = {
  auntie: portraitAuntie,
  toycrane: portraitToycrane,
  "toast-owner": portraitToastOwner,
  "scarf-owner": portraitScarfOwner,
  "fridge-bot": portraitFridgeBot,
  resident: portraitResident,
};

const portraitCache = new Map<NpcLook, HTMLCanvasElement>();

export function portraitOf(look: NpcLook) {
  let canvas = portraitCache.get(look);
  if (canvas) return canvas;
  canvas = document.createElement("canvas");
  canvas.width = PORTRAIT;
  canvas.height = PORTRAIT;
  const ctx = canvas.getContext("2d")!;
  PORTRAIT_DRAW[look]((x, y, w, h, c) => rect(ctx, x, y, w, h, c));
  portraitCache.set(look, canvas);
  return canvas;
}
