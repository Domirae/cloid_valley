// Procedural pixel art for CLOiD's room, drawn once at logical resolution.

import { C, rect, seeded } from "@/lib/game/art";
import { SHOP_ITEMS } from "@/lib/game/shop";
import { BED, DOCK, ROOM_DOOR_MAT, ROOM_H, ROOM_W, TABLE } from "@/lib/game/room";

type Ctx = CanvasRenderingContext2D;

const WALL_H = 46;

function floor(ctx: Ctx) {
  const rand = seeded(3);
  rect(ctx, 0, WALL_H, ROOM_W, ROOM_H - WALL_H, "#d9a86c");
  for (let y = WALL_H; y < ROOM_H; y += 9) {
    rect(ctx, 0, y, ROOM_W, 1, "#b98a52");
    for (let x = ((y / 9) % 2) * 22; x < ROOM_W; x += 44) rect(ctx, x, y, 1, 9, "#b98a52");
  }
  for (let i = 0; i < 90; i++) rect(ctx, Math.floor(rand() * ROOM_W), WALL_H + 2 + Math.floor(rand() * (ROOM_H - WALL_H - 3)), 2, 1, "#e6bd84");
}

function wall(ctx: Ctx) {
  rect(ctx, 0, 0, ROOM_W, WALL_H, "#f3e3c8");
  for (let x = 0; x < ROOM_W; x += 8) rect(ctx, x, 0, 1, 34, "#ead8b8");
  rect(ctx, 0, 34, ROOM_W, 12, "#c9a27a");
  rect(ctx, 0, 34, ROOM_W, 1, "#a8805a");
  rect(ctx, 0, 44, ROOM_W, 2, C.outline);
  rect(ctx, 0, 0, ROOM_W, 1, C.outline);
  rect(ctx, 0, 0, 1, ROOM_H, C.outline);
  rect(ctx, ROOM_W - 1, 0, 1, ROOM_H, C.outline);
}

function windowAt(ctx: Ctx, x: number, y: number) {
  rect(ctx, x - 2, y - 2, 28, 30, C.outline);
  rect(ctx, x - 1, y - 1, 26, 28, C.woodLight);
  rect(ctx, x + 1, y + 1, 22, 24, "#8fc7f0");
  rect(ctx, x + 1, y + 1, 22, 8, "#b3dcf7");
  rect(ctx, x + 11, y + 1, 2, 24, C.woodLight);
  rect(ctx, x + 1, y + 12, 22, 2, C.woodLight);
  for (const [px, py] of [[4, 5], [16, 8], [8, 19], [18, 21]]) rect(ctx, x + px, y + py, 2, 1, "#ffc2d9");
  rect(ctx, x - 3, y + 26, 30, 3, C.outline);
  rect(ctx, x - 2, y + 26, 28, 2, C.wood);
  rect(ctx, x - 2, y - 2, 4, 14, "#e88aa0");
  rect(ctx, x + 22, y - 2, 4, 14, "#e88aa0");
}

function bookshelf(ctx: Ctx, x: number, y: number) {
  rect(ctx, x - 1, y - 1, 32, 42, C.outline);
  rect(ctx, x, y, 30, 40, C.woodDark);
  const colors = ["#e2574c", "#6fa8dc", "#f2c230", "#8fd46e", "#c9a7ff", "#ff9ec4", "#f6f1ea"];
  const rand = seeded(9);
  for (let row = 0; row < 3; row++) {
    const ry = y + 2 + row * 13;
    rect(ctx, x + 1, ry, 28, 11, "#4e3220");
    let bx = x + 2;
    while (bx < x + 27) {
      const w = 2 + Math.floor(rand() * 3);
      const h = 7 + Math.floor(rand() * 4);
      rect(ctx, bx, ry + 11 - h, w, h, colors[Math.floor(rand() * colors.length)]);
      bx += w + 1;
    }
    rect(ctx, x, ry + 11, 30, 2, C.wood);
  }
}

function poster(ctx: Ctx, x: number, y: number) {
  rect(ctx, x - 1, y - 1, 22, 20, C.outline);
  rect(ctx, x, y, 20, 18, "#fff5dc");
  rect(ctx, x + 2, y + 2, 16, 14, "#ffd9e4");
  rect(ctx, x + 6, y + 5, 8, 6, C.screen);
  rect(ctx, x + 7, y + 7, 1, 1, C.eye);
  rect(ctx, x + 12, y + 7, 1, 1, C.eye);
  rect(ctx, x + 5, y + 11, 10, 2, "#e2574c");
}

function bed(ctx: Ctx) {
  const { x, y, w, h } = BED;
  rect(ctx, x - 1, y - 1, w + 2, h + 2, C.outline);
  rect(ctx, x, y, w, h, C.woodDark);
  rect(ctx, x + 2, y + 2, w - 4, h - 6, "#f6f1ea");
  rect(ctx, x + 3, y + 4, 12, 10, "#ffffff");
  rect(ctx, x + 3, y + 13, 12, 1, "#d9cfcb");
  rect(ctx, x + 17, y + 3, w - 21, h - 8, "#6fa8dc");
  for (let i = 0; i < 4; i++) rect(ctx, x + 19 + i * 8, y + 3, 3, h - 8, "#8fc0e8");
  rect(ctx, x + 17, y + h - 8, w - 21, 1, "#4f86bd");
  rect(ctx, x + 2, y + h - 3, 4, 3, C.outline);
  rect(ctx, x + w - 6, y + h - 3, 4, 3, C.outline);
}

function dock(ctx: Ctx) {
  const { x, y, w, h } = DOCK;
  rect(ctx, x - 1, y - 1, w + 2, h + 2, C.outline);
  rect(ctx, x, y, w, h, "#e9edf2");
  rect(ctx, x, y, w, 1, "#ffffff");
  rect(ctx, x, y + h - 4, w, 4, "#c8cdd6");
  rect(ctx, x + 3, y + 3, 14, 8, C.screen);
  rect(ctx, x + 4, y + 4, 12, 1, C.screenShine);
  rect(ctx, x + 6, y + 7, 2, 1, C.eye);
  rect(ctx, x + 11, y + 7, 2, 1, C.eye);
  rect(ctx, x + 20, y + 4, 12, 6, "#a50034");
  rect(ctx, x + 23, y + 5, 1, 4, "#ffffff");
  rect(ctx, x + 23, y + 8, 3, 1, "#ffffff");
  rect(ctx, x + 4, y + h - 3, w - 8, 1, C.light);
  rect(ctx, x + 6, y + h, 24, 4, C.shadow);
}

function rug(ctx: Ctx) {
  rect(ctx, 52, 80, 72, 32, C.outline);
  rect(ctx, 53, 81, 70, 30, "#e88aa0");
  rect(ctx, 56, 84, 64, 24, "#fff1dc");
  rect(ctx, 59, 87, 58, 18, "#f6c0cb");
  for (let x = 62; x < 114; x += 8) rect(ctx, x, 94, 3, 3, "#fff1dc");
}

function mat(ctx: Ctx) {
  const { x, y, w, h } = ROOM_DOOR_MAT;
  rect(ctx, x - 1, y - 1, w + 2, h + 1, C.outline);
  rect(ctx, x, y, w, h, "#8a5a3b");
  for (let i = 0; i < w; i += 4) rect(ctx, x + i, y + 1, 2, h - 1, "#a8703f");
  // 나가는 방향을 가리키는 화살표
  rect(ctx, x + 14, y + 2, 4, 4, "#fff5dc");
  rect(ctx, x + 12, y + 6, 8, 1, "#fff5dc");
  rect(ctx, x + 14, y + 7, 4, 1, "#fff5dc");
}

/** 책상과 화분: 클로이드보다 앞에 있을 때만 가려야 해서 따로 그린다. */
function table(ctx: Ctx) {
  const { x, y, w, h } = TABLE;
  rect(ctx, x + 2, y + h, w - 4, 3, C.shadow);
  rect(ctx, x - 1, y - 1, w + 2, h + 1, C.outline);
  rect(ctx, x, y, w, 6, C.woodLight);
  rect(ctx, x, y + 6, w, h - 6, C.wood);
  rect(ctx, x + 2, y + 8, 4, h - 8, C.woodDark);
  rect(ctx, x + w - 6, y + 8, 4, h - 8, C.woodDark);
  // 화분
  rect(ctx, x + 15, y - 6, 8, 7, C.outline);
  rect(ctx, x + 16, y - 5, 6, 5, "#e2824c");
  rect(ctx, x + 14, y - 16, 10, 10, C.outline);
  rect(ctx, x + 15, y - 15, 8, 8, "#5fae4e");
  rect(ctx, x + 16, y - 14, 3, 3, "#8fd46e");
  rect(ctx, x + 19, y - 11, 2, 2, "#ff9ec4");
}

function wallClock(ctx: Ctx) {
  const x = 136;
  const y = 8;
  rect(ctx, x - 1, y - 1, 18, 18, C.outline);
  rect(ctx, x, y, 16, 16, C.woodLight);
  rect(ctx, x + 2, y + 2, 12, 12, "#fff5dc");
  rect(ctx, x + 8, y + 4, 1, 5, C.outline);
  rect(ctx, x + 8, y + 8, 4, 1, C.outline);
  rect(ctx, x + 2, y + 7, 1, 2, "#e2574c");
  rect(ctx, x + 13, y + 7, 1, 2, "#e2574c");
}

function teddy(ctx: Ctx) {
  const { x, y } = SHOP_ITEMS.find((i) => i.id === "teddy")!.solid!;
  rect(ctx, x + 1, y + 10, 12, 2, C.shadow);
  rect(ctx, x, y - 2, 14, 12, C.outline);
  rect(ctx, x + 1, y - 1, 12, 10, "#c98a3d");
  rect(ctx, x - 1, y - 6, 6, 6, C.outline);
  rect(ctx, x + 9, y - 6, 6, 6, C.outline);
  rect(ctx, x, y - 5, 4, 4, "#c98a3d");
  rect(ctx, x + 10, y - 5, 4, 4, "#c98a3d");
  rect(ctx, x + 3, y - 5, 8, 7, "#e0a85c");
  rect(ctx, x + 5, y - 3, 1, 1, C.outline);
  rect(ctx, x + 8, y - 3, 1, 1, C.outline);
  rect(ctx, x + 6, y - 1, 2, 1, "#6b3f1f");
  rect(ctx, x + 4, y + 4, 6, 3, "#e2574c");
}

function lamp(ctx: Ctx) {
  const { x, y } = SHOP_ITEMS.find((i) => i.id === "lamp")!.solid!;
  rect(ctx, x - 1, y + 8, 10, 2, C.shadow);
  rect(ctx, x + 1, y + 6, 6, 3, C.outline);
  rect(ctx, x + 2, y + 7, 4, 1, "#c8cdd6");
  rect(ctx, x + 3, y - 14, 2, 20, C.outline);
  rect(ctx, x + 3, y - 14, 1, 20, "#e9edf2");
  rect(ctx, x - 3, y - 24, 14, 11, C.outline);
  rect(ctx, x - 2, y - 23, 12, 9, "#ffd98a");
  rect(ctx, x - 1, y - 22, 10, 2, "#fff0a0");
}

export function buildRoom(items: readonly string[] = []) {
  const base = document.createElement("canvas");
  base.width = ROOM_W;
  base.height = ROOM_H;
  const b = base.getContext("2d")!;
  floor(b);
  wall(b);
  poster(b, 22, 8);
  bookshelf(b, 62, 4);
  windowAt(b, 100, 7);
  rug(b);
  bed(b);
  dock(b);
  mat(b);
  if (items.includes("wall-clock")) wallClock(b);
  if (items.includes("teddy")) teddy(b);
  if (items.includes("lamp")) lamp(b);

  const front = document.createElement("canvas");
  front.width = ROOM_W;
  front.height = ROOM_H;
  table(front.getContext("2d")!);
  return { base, front };
}
