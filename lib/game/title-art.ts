// Title screen scenery, drawn once at logical resolution (400x240) and reused every frame.

import { C, cloidSprite, drawBuilding, drawFence, drawFlower, drawGrass, drawLamp, rect, seeded } from "@/lib/game/art";
import type { Building } from "@/lib/game/village";

type Ctx = CanvasRenderingContext2D;

const W = 400;
const H = 240;
const HORIZON = 150;

/** Shops on the right side of the title scene. Their name boards are drawn by ui.ts at device resolution. */
export const TITLE_SHOPS: Building[] = [
  { id: "toast-shop", name: "토스트 가게", style: "toast", x: 250, y: 100, w: 80, h: 72 },
  { id: "scarf-shop", name: "스카프 가게", style: "scarf", x: 326, y: 100, w: 96, h: 72 },
];

const COTTAGE: Building = { id: "resident-home", name: "", style: "cottage", x: 6, y: 106, w: 80, h: 64 };

function sky(ctx: Ctx) {
  const bands = ["#7fa9ea", "#8db4ee", "#9cbff0", "#adc8f1", "#bfcff2", "#d0d3f0", "#e0d6ee", "#efdbe9"];
  const bandH = Math.ceil(HORIZON / bands.length);
  bands.forEach((c, i) => rect(ctx, 0, i * bandH, W, bandH, c));
}

function cloud(ctx: Ctx, x: number, y: number, w: number) {
  rect(ctx, x + 4, y, w - 8, 3, "#ffffff");
  rect(ctx, x, y + 3, w, 5, "#ffffff");
  rect(ctx, x + w / 4, y - 3, w / 3, 3, "#ffffff");
  rect(ctx, x, y + 7, w, 1, "#dfe3f6");
}

/** Ridge line built from a few sine waves so it looks hand drawn but stays deterministic. */
function ridge(ctx: Ctx, base: number, amp: number, phase: number, color: string, shade: string) {
  for (let x = 0; x < W; x++) {
    const top = Math.round(base - amp * (0.6 * Math.sin(x / 47 + phase) + 0.4 * Math.sin(x / 19 + phase * 2)));
    rect(ctx, x, top, 1, H - top, color);
    if ((x + phase * 10) % 7 < 3) rect(ctx, x, top + 3, 1, 1, shade);
  }
}

function factory(ctx: Ctx) {
  // hill under the factory
  for (let x = 270; x < W; x++) {
    const top = Math.round(118 - 30 * Math.sin(((x - 270) / 130) * Math.PI * 0.9));
    rect(ctx, x, top, 1, H - top, "#86b874");
    rect(ctx, x, top, 1, 1, "#a2cc84");
  }
  const x = 296;
  const y = 62;
  // chimney
  rect(ctx, x + 68, y - 22, 8, 24, C.outline);
  rect(ctx, x + 69, y - 21, 6, 23, "#eef0f2");
  rect(ctx, x + 69, y - 17, 6, 2, "#c9475c");
  // main block and annex
  rect(ctx, x - 1, y + 7, 30, 21, C.outline);
  rect(ctx, x, y + 8, 28, 19, "#e6e9ee");
  rect(ctx, x + 27, y - 1, 56, 29, C.outline);
  rect(ctx, x + 28, y, 54, 27, "#f3f5f7");
  rect(ctx, x + 28, y + 24, 54, 3, "#cfd5de");
  for (let i = 0; i < 5; i++) rect(ctx, x + 32 + i * 10, y + 16, 6, 5, "#7d95b8");
  for (let i = 0; i < 3; i++) rect(ctx, x + 3 + i * 8, y + 13, 5, 4, "#7d95b8");
  // LG mark: red circle with a white L
  rect(ctx, x + 46, y + 3, 9, 9, "#a50034");
  rect(ctx, x + 45, y + 5, 11, 5, "#a50034");
  rect(ctx, x + 48, y + 2, 5, 11, "#a50034");
  rect(ctx, x + 49, y + 5, 1, 5, "#ffffff");
  rect(ctx, x + 49, y + 9, 3, 1, "#ffffff");
  rect(ctx, x + 52, y + 5, 1, 1, "#ffffff");
  // "LG" letters
  rect(ctx, x + 59, y + 5, 1, 6, "#4a4a55");
  rect(ctx, x + 59, y + 10, 4, 1, "#4a4a55");
  rect(ctx, x + 64, y + 5, 4, 1, "#4a4a55");
  rect(ctx, x + 64, y + 5, 1, 6, "#4a4a55");
  rect(ctx, x + 64, y + 10, 4, 1, "#4a4a55");
  rect(ctx, x + 67, y + 8, 1, 3, "#4a4a55");
}

function meadow(ctx: Ctx) {
  const g = document.createElement("canvas");
  g.width = W;
  g.height = H - HORIZON;
  drawGrass(g.getContext("2d")!, W, H - HORIZON, seeded(11));
  ctx.drawImage(g, 0, HORIZON);
}

/** Cobblestone path from the bottom center toward the shops. */
function stonePath(ctx: Ctx) {
  const rand = seeded(5);
  for (let y = 172; y < H; y++) {
    const t = (y - 172) / (H - 172);
    const cx = Math.round(300 - 95 * t);
    const half = Math.round(10 + 46 * t);
    rect(ctx, cx - half - 1, y, half * 2 + 2, 1, C.stoneDark);
    rect(ctx, cx - half, y, half * 2, 1, C.stone);
    const row = Math.floor((y - 172) / (4 + 6 * t));
    const brickW = Math.round(6 + 12 * t);
    for (let x = cx - half; x < cx + half; x++) {
      const k = x - cx + 400 + (row % 2) * Math.round(brickW / 2);
      if (k % brickW === 0) rect(ctx, x, y, 1, 1, C.stoneDark);
    }
    if (Math.floor(y - 172) % Math.round(4 + 6 * t) === 0) rect(ctx, cx - half, y, half * 2, 1, C.stoneDark);
    if (rand() < 0.3) rect(ctx, cx - half + Math.floor(rand() * half * 2), y, 2, 1, "#e6dccb");
  }
}

function blossomTree(ctx: Ctx) {
  // trunk leaning in from the left edge
  for (let i = 0; i < 70; i++) {
    const x = Math.round(i * 0.9);
    const y = 96 - Math.round(i * 0.95);
    rect(ctx, x - 1, y, 9, 4, C.outline);
    rect(ctx, x, y, 7, 3, C.woodDark);
    rect(ctx, x + 1, y, 2, 2, C.wood);
  }
  const rand = seeded(23);
  const blobs: [number, number, number][] = [
    [10, 8, 22], [40, 4, 20], [70, 14, 18], [20, 32, 18], [52, 32, 16], [86, 6, 14], [0, 50, 14],
    [28, 18, 16], [58, 18, 14], [36, 40, 12], [8, 40, 14], [78, 26, 12],
  ];
  for (const [bx, by, r] of blobs) {
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        const d = Math.hypot(x, y * 1.2);
        if (d > r) continue;
        const color = d > r - 1.5 ? "#d97aa3" : y > r * 0.35 ? "#ec92b6" : rand() < 0.08 ? "#ffffff" : y < -r * 0.3 ? "#ffd3e3" : "#f4a6c4";
        rect(ctx, bx + x, by + y, 1, 1, color);
      }
    }
  }
}

function signpost(ctx: Ctx, x: number, y: number) {
  rect(ctx, x + 6, y + 10, 4, 22, C.outline);
  rect(ctx, x + 7, y + 10, 2, 21, C.woodDark);
  rect(ctx, x, y, 34, 14, C.outline);
  rect(ctx, x + 1, y + 1, 32, 12, C.woodLight);
  rect(ctx, x + 1, y + 11, 32, 2, C.wood);
  // LG mark
  rect(ctx, x + 6, y + 3, 7, 7, "#a50034");
  rect(ctx, x + 8, y + 5, 1, 3, "#ffffff");
  rect(ctx, x + 8, y + 7, 2, 1, "#ffffff");
  rect(ctx, x + 16, y + 4, 1, 5, C.outline);
  rect(ctx, x + 16, y + 8, 4, 1, C.outline);
  rect(ctx, x + 22, y + 4, 4, 1, C.outline);
  rect(ctx, x + 22, y + 4, 1, 5, C.outline);
  rect(ctx, x + 22, y + 8, 4, 1, C.outline);
  rect(ctx, x + 25, y + 6, 1, 3, C.outline);
}

function stoneWall(ctx: Ctx, x: number, y: number, w: number) {
  for (let i = 0; i < w; i += 12) {
    for (let row = 0; row < 2; row++) {
      const sx = x + i + (row ? 6 : 0);
      rect(ctx, sx, y + row * 7, 12, 8, C.outline);
      rect(ctx, sx + 1, y + row * 7 + 1, 10, 6, "#b8b0a6");
      rect(ctx, sx + 1, y + row * 7 + 1, 10, 1, "#d6cfc6");
    }
  }
}

export function buildTitleBackdrop() {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  sky(ctx);
  cloud(ctx, 290, 22, 44);
  cloud(ctx, 344, 40, 30);
  cloud(ctx, 120, 84, 34);
  ridge(ctx, 118, 14, 0.4, "#93b9b0", "#86ada4");
  ridge(ctx, 134, 12, 2.1, "#7fae84", "#72a078");
  factory(ctx);
  meadow(ctx);

  const rand = seeded(31);
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(rand() * W);
    const y = HORIZON + 4 + Math.floor(rand() * (H - HORIZON - 8));
    drawFlower(ctx, x, y, rand);
  }
  stonePath(ctx);
  drawBuilding(ctx, COTTAGE);
  for (const b of TITLE_SHOPS) drawBuilding(ctx, b);
  drawLamp(ctx, 246, 178);
  drawFence(ctx, { x: 0, y: 186, w: 150, h: 6 });
  stoneWall(ctx, 300, 222, 110);
  signpost(ctx, 330, 196);
  blossomTree(ctx);

  // CLOiD with the red scarf, three times the walking sprite size
  ctx.fillStyle = C.shadow;
  ctx.fillRect(38, 228, 46, 6);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(cloidSprite("down", 0, true), 34, 148, 54, 84);
  return canvas;
}

const PETALS = Array.from({ length: 18 }, (_, i) => {
  const r = seeded(100 + i);
  return { x: r() * W, y: r() * H, speed: 10 + r() * 12, sway: r() * 6.28 };
});

/** Falling cherry petals, drawn on top of the backdrop every frame. */
export function drawPetals(ctx: Ctx, t: number) {
  for (const p of PETALS) {
    const y = ((p.y + t * p.speed) % (H + 10)) - 5;
    const x = ((p.x + t * p.speed * 0.6 + Math.sin(t + p.sway) * 6) % (W + 10)) - 5;
    rect(ctx, Math.round(x), Math.round(y), 2, 1, "#ffc2d9");
    rect(ctx, Math.round(x), Math.round(y) + 1, 1, 1, "#f08cb3");
  }
}
