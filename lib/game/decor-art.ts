// 마을을 꾸미는 소품 그림: 연못, 우물, 꽃밭, 나비.

import { C, rect, seeded } from "@/lib/game/art";
import type { Rect } from "@/lib/game/village";

type Ctx = CanvasRenderingContext2D;

function fillEllipse(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, color: string) {
  for (let y = -ry; y <= ry; y++) {
    const half = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2));
    rect(ctx, cx - half, cy + y, half * 2, 1, color);
  }
}

/** 모래 둑, 푸른 물, 연잎과 연꽃이 있는 작은 연못. */
export function drawPond(ctx: Ctx, r: Rect) {
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const rx = r.w / 2;
  const ry = r.h / 2;
  fillEllipse(ctx, cx, cy + 1, rx + 2, ry + 2, "rgba(40, 30, 30, 0.25)");
  fillEllipse(ctx, cx, cy, rx + 2, ry + 2, C.outline);
  fillEllipse(ctx, cx, cy, rx + 1, ry + 1, "#e8d6a8");
  fillEllipse(ctx, cx, cy, rx - 2, ry - 2, "#5aa9d6");
  fillEllipse(ctx, cx, cy + 3, rx - 6, ry - 7, "#3f86b8");
  // 물빛 반짝임
  for (const [dx, dy] of [[-22, -6], [-8, -10], [14, -8], [26, -1], [-28, 4], [8, 8]]) rect(ctx, cx + dx, cy + dy, 4, 1, "#bfe6f7");
  // 연잎과 연꽃
  for (const [dx, dy, flower] of [[-16, 2, true], [10, -3, false], [20, 6, true]] as const) {
    fillEllipse(ctx, cx + dx, cy + dy, 5, 3, "#2f6f3f");
    fillEllipse(ctx, cx + dx, cy + dy - 1, 4, 2, "#5fae4e");
    rect(ctx, cx + dx + 1, cy + dy, 3, 1, "#5aa9d6");
    if (flower) {
      rect(ctx, cx + dx - 1, cy + dy - 3, 3, 3, "#ff9ec4");
      rect(ctx, cx + dx, cy + dy - 2, 1, 1, "#fff0a0");
    }
  }
  // 둑가의 부들
  for (const dx of [-rx + 2, rx - 6]) {
    rect(ctx, cx + dx, cy - ry - 8, 1, 9, "#4f8a3f");
    rect(ctx, cx + dx - 1, cy - ry - 10, 3, 4, "#8a5a3b");
  }
}

/**
 * 연못 위에서 매 프레임 덧그리는 움직임: 번져 나가는 물결 고리, 흘러가는 반짝임, 둥실거리는 연잎.
 * 연못 바닥은 한 번만 그려 두므로 이 함수는 작은 점과 선만 그린다. t는 초 단위.
 */
export function drawPondMotion(ctx: Ctx, r: Rect, t: number) {
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const rx = r.w / 2 - 6;
  const ry = r.h / 2 - 6;
  const inside = (x: number, y: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  // 퍼지는 물결 고리 세 개: 자리를 바꿔 가며 커졌다 사라진다
  for (let i = 0; i < 3; i++) {
    const cycle = t / 2.6 + i / 3;
    const n = Math.floor(cycle);
    const p = cycle - n;
    const ox = Math.sin(n * 12.9898 + i * 4.1) * (rx - 14);
    const oy = Math.sin(n * 7.233 + i * 2.7) * (ry - 8) * 0.6;
    const w = 2 + Math.round(p * 9);
    const h = 1 + Math.round(p * 3);
    const x = cx + ox;
    const y = cy + oy;
    if (!inside(x + w, y) || !inside(x - w, y)) continue;
    ctx.fillStyle = `rgba(223, 244, 252, ${(0.7 * (1 - p)).toFixed(3)})`;
    ctx.fillRect(Math.round(x - w), Math.round(y - h), w * 2, 1);
    ctx.fillRect(Math.round(x - w), Math.round(y + h), w * 2, 1);
    ctx.fillRect(Math.round(x - w - 1), Math.round(y - h + 1), 1, h * 2 - 1);
    ctx.fillRect(Math.round(x + w), Math.round(y - h + 1), 1, h * 2 - 1);
  }
  // 천천히 흘러가는 반짝임 줄
  for (let i = 0; i < 6; i++) {
    const phase = (t * 0.12 + i * 0.17) % 1;
    const x = cx - rx + 4 + phase * (rx * 2 - 8);
    const y = cy - ry + 3 + ((i * 5) % Math.max(1, ry * 2 - 6));
    if (!inside(x, y) || !inside(x + 4, y)) continue;
    const fade = Math.sin(phase * Math.PI);
    ctx.fillStyle = `rgba(214, 240, 252, ${(0.75 * fade).toFixed(3)})`;
    ctx.fillRect(Math.round(x), Math.round(y), 3, 1);
  }
  // 연잎이 물결에 살짝 까딱인다
  for (const [dx, dy] of [[-16, 2], [10, -3], [20, 6]]) {
    const bob = Math.round(Math.sin(t * 1.6 + dx) * 0.6);
    rect(ctx, cx + dx - 3, cy + dy + 3 + bob, 7, 1, "rgba(63, 134, 184, 0.9)");
  }
}

/** 돌 우물: 지붕 아래 두레박. 발치(r.y + r.h)를 기준으로 정렬해 그린다. */
export function drawWell(ctx: Ctx, r: Rect) {
  const { x, y } = r;
  rect(ctx, x + 1, y + r.h - 1, r.w, 2, C.shadow);
  // 돌담 둘레
  rect(ctx, x - 1, y + 2, r.w + 2, r.h - 1, C.outline);
  rect(ctx, x, y + 3, r.w, r.h - 3, "#b9b4a8");
  rect(ctx, x, y + 3, r.w, 1, "#d9d5c9");
  for (let i = 0; i < r.w; i += 5) rect(ctx, x + i, y + 7, 1, 4, "#8f8a80");
  rect(ctx, x + 2, y + 3, r.w - 4, 3, "#2f4f6f");
  rect(ctx, x + 4, y + 4, 4, 1, "#5aa9d6");
  // 기둥과 작은 지붕
  rect(ctx, x, y - 8, 2, 12, C.outline);
  rect(ctx, x + r.w - 2, y - 8, 2, 12, C.outline);
  rect(ctx, x + 1, y - 8, 1, 11, C.wood);
  rect(ctx, x + r.w - 1, y - 8, 1, 11, C.wood);
  rect(ctx, x - 3, y - 13, r.w + 6, 6, C.outline);
  rect(ctx, x - 2, y - 12, r.w + 4, 4, "#b5644b");
  rect(ctx, x - 2, y - 12, r.w + 4, 1, "#d07a5f");
  rect(ctx, x + r.w / 2 - 1, y - 7, 2, 6, "#8a5a3b"); // 두레박 줄
}

const BED_COLORS = ["#ff9ec4", "#ffe066", "#c9a7ff", "#ff8a65", "#ffffff"];

/** 나무 테두리를 두른 꽃밭. 위치마다 같은 모양이 나오도록 좌표로 씨앗을 정한다. */
export function drawFlowerBed(ctx: Ctx, r: Rect) {
  const rand = seeded(r.x * 31 + r.y);
  rect(ctx, r.x - 1, r.y - 1, r.w + 2, r.h + 2, C.outline);
  rect(ctx, r.x, r.y, r.w, r.h, "#7a5238");
  rect(ctx, r.x, r.y, r.w, 1, C.woodLight);
  for (let x = r.x + 2; x < r.x + r.w - 2; x += 4) {
    const color = BED_COLORS[Math.floor(rand() * BED_COLORS.length)];
    rect(ctx, x, r.y + 4, 1, r.h - 4, "#4f8a3f");
    rect(ctx, x - 1, r.y + 2 + Math.floor(rand() * 3), 3, 3, color);
    rect(ctx, x, r.y + 3, 1, 1, "#fff0a0");
  }
}

const BUTTERFLY_COLORS = ["#ff9ec4", "#ffe066", "#8fc7f0", "#c9a7ff", "#ff8a65", "#ffffff"];

/** 풀밭 위를 느리게 맴도는 나비. i는 나비 번호, (hx, hy)는 맴도는 중심. */
export function drawButterfly(ctx: Ctx, hx: number, hy: number, i: number, t: number) {
  const x = Math.round(hx + Math.sin(t * 0.6 + i * 2.1) * 22 + Math.sin(t * 1.7 + i) * 4);
  const y = Math.round(hy + Math.cos(t * 0.45 + i * 1.3) * 12 + Math.sin(t * 2.3 + i) * 2);
  const color = BUTTERFLY_COLORS[i % BUTTERFLY_COLORS.length];
  const flap = Math.floor(t * 8 + i) % 2 === 0;
  rect(ctx, x, y + 1, 1, 2, C.outline);
  if (flap) {
    rect(ctx, x - 2, y - 1, 2, 3, color);
    rect(ctx, x + 1, y - 1, 2, 3, color);
  } else {
    rect(ctx, x - 1, y, 1, 2, color);
    rect(ctx, x + 1, y, 1, 2, color);
  }
}

/** 마을 축제 모금함: 나무 기둥 위의 상자. 윗면에 동전 구멍과 하트가 있다. */
export function drawFundBox(ctx: Ctx, r: Rect) {
  const { x, y } = r;
  rect(ctx, x + 1, y + r.h - 1, r.w, 2, C.shadow);
  // 기둥
  rect(ctx, x + 4, y + 4, 4, r.h - 3, C.outline);
  rect(ctx, x + 5, y + 5, 2, r.h - 5, C.wood);
  // 상자
  rect(ctx, x - 1, y - 7, r.w + 2, 11, C.outline);
  rect(ctx, x, y - 6, r.w, 9, "#c98a4b");
  rect(ctx, x, y - 6, r.w, 2, "#e0a868");
  rect(ctx, x + 2, y - 4, r.w - 4, 1, C.outline); // 동전 구멍
  rect(ctx, x + 4, y - 1, 1, 1, "#e5533d");
  rect(ctx, x + 7, y - 1, 1, 1, "#e5533d");
  rect(ctx, x + 4, y, 4, 1, "#e5533d");
  rect(ctx, x + 5, y + 1, 2, 1, "#e5533d");
}
