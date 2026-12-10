// 마을 축제 광장 장식 그림: 깃발 줄, 등불, 탁자, 무대.

import { C, drawGlow, rect } from "@/lib/game/art";
import type { Rect } from "@/lib/game/village";

type Ctx = CanvasRenderingContext2D;

/** 광장 둘레 가로등 네 개의 꼭대기 위치. 깃발 줄이 이 사이에 걸린다. */
const POSTS = { left: 279, right: 361, top: 152, bottom: 238 };
const FLAG_COLORS = ["#e5533d", "#f2c230", "#5aa9d6", "#7bc96f", "#ff9ec4"];
const STRING = "#5a3f33";

function string(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, sag: number, flags: boolean, flowers: boolean) {
  const len = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= len; i++) {
    const u = i / len;
    const x = Math.round(x0 + (x1 - x0) * u);
    const y = Math.round(y0 + (y1 - y0) * u + sag * 4 * u * (1 - u));
    rect(ctx, x, y, 1, 1, STRING);
    if (flags && i % 7 === 3) {
      const color = FLAG_COLORS[Math.floor(i / 7) % FLAG_COLORS.length];
      rect(ctx, x - 1, y + 1, 3, 2, color);
      rect(ctx, x, y + 3, 1, 1, color);
    } else if (flowers && i % 7 === 6) {
      rect(ctx, x, y + 1, 2, 2, "#ffffff");
      rect(ctx, x, y + 1, 1, 1, "#ff9ec4");
    }
  }
}

/** 1단계: 가로등 사이에 깃발 줄. 3단계에는 꽃도 함께 매단다. */
function drawBunting(ctx: Ctx, stage: number) {
  const flowers = stage >= 3;
  string(ctx, POSTS.left, POSTS.top, POSTS.right, POSTS.top, 6, true, flowers);
  string(ctx, POSTS.left, POSTS.bottom, POSTS.right, POSTS.bottom, 6, true, flowers);
  string(ctx, POSTS.left, POSTS.top, POSTS.left, POSTS.bottom, 3, true, false);
  string(ctx, POSTS.right, POSTS.top, POSTS.right, POSTS.bottom, 3, true, false);
}

const LANTERNS = [
  { x: 300, y: 158 },
  { x: 320, y: 160 },
  { x: 340, y: 158 },
  { x: 300, y: 244 },
  { x: 340, y: 244 },
];

/** 2단계: 깃발 줄에 따뜻하게 흔들리는 등불. */
function drawLanterns(ctx: Ctx, t: number) {
  LANTERNS.forEach((l, i) => {
    const sway = Math.round(Math.sin(t * 1.6 + i) * 0.6);
    rect(ctx, l.x + 2 + sway, l.y - 3, 1, 3, STRING);
    rect(ctx, l.x + sway, l.y, 5, 7, C.outline);
    rect(ctx, l.x + 1 + sway, l.y + 1, 3, 5, "#ff8a3d");
    rect(ctx, l.x + 1 + sway, l.y + 1, 1, 2, "#ffd27a");
    rect(ctx, l.x + 1 + sway, l.y + 7, 3, 1, C.outline);
  });
}

/** 가장 위에 겹쳐 그리는 장식. 클로이드와 건물 위로 지나간다. */
export function drawFestivalOverhead(ctx: Ctx, stage: number, t: number) {
  if (stage < 1) return;
  drawBunting(ctx, stage);
  if (stage >= 2) drawLanterns(ctx, t);
}

/** 등불 불빛. 어두울 때 더 도드라지도록 따로 부른다. */
export function drawFestivalGlow(ctx: Ctx, stage: number, t: number, k: number) {
  if (stage < 2) return;
  LANTERNS.forEach((l, i) => drawGlow(ctx, l.x + 2, l.y + 4, 16, k * (0.45 + Math.sin(t * 3 + i * 1.7) * 0.06)));
}

/** 2단계: 흰 천을 덮은 탁자. 잔 두 개가 놓여 있다. */
export function drawFestivalTable(ctx: Ctx, r: Rect) {
  const { x, y } = r;
  rect(ctx, x + 1, y + r.h - 1, r.w, 2, C.shadow);
  rect(ctx, x + 1, y + 5, 2, r.h - 4, C.outline);
  rect(ctx, x + r.w - 3, y + 5, 2, r.h - 4, C.outline);
  rect(ctx, x - 1, y - 1, r.w + 2, 8, C.outline);
  rect(ctx, x, y, r.w, 6, "#fffaf0");
  rect(ctx, x, y + 4, r.w, 2, "#e5533d");
  rect(ctx, x + 3, y - 3, 3, 3, C.outline);
  rect(ctx, x + 4, y - 2, 1, 2, "#ffd27a");
  rect(ctx, x + 9, y - 3, 3, 3, C.outline);
  rect(ctx, x + 10, y - 2, 1, 2, "#9cf0ff");
}

/** 3단계: 바닥에 낮게 깐 무대. 걸어서 올라설 수 있다. 앞에는 꽃 장식을 두른다. */
export function drawFestivalStage(ctx: Ctx, r: Rect, stage: number) {
  if (stage < 3) return;
  const { x, y, w, h } = r;
  rect(ctx, x - 1, y - 1, w + 2, h + 3, C.outline);
  rect(ctx, x, y, w, h, C.woodLight);
  for (let i = 0; i < h; i += 4) rect(ctx, x, y + i, w, 1, C.wood);
  rect(ctx, x, y + h - 3, w, 3, C.woodDark);
  // 앞쪽 꽃 장식
  const colors = ["#ff9ec4", "#ffffff", "#ffe066", "#c9a7ff"];
  for (let i = 1; i < w - 1; i += 4) {
    rect(ctx, x + i, y + h - 4, 3, 3, colors[(i / 4) % colors.length | 0]);
    rect(ctx, x + i + 1, y + h - 1, 1, 1, "#4f8f3b");
  }
  // 양쪽 기둥과 작은 깃발
  for (const px of [x + 1, x + w - 3]) {
    rect(ctx, px, y - 10, 2, 12, C.outline);
    rect(ctx, px, y - 10, 1, 11, C.wood);
    rect(ctx, px === x + 1 ? px + 2 : px - 5, y - 10, 5, 4, px === x + 1 ? "#e5533d" : "#f2c230");
  }
}
