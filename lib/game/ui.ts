import { C } from "@/lib/game/art";
import { BATTERY_COLORS, batteryTone } from "@/lib/game/interaction";

type Ctx = CanvasRenderingContext2D;

export const VIEW_W = 400;
export const VIEW_H = 240;

export const UI_FONT = '"Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

export type Hud = { day: number; money: number; battery: number };

/** 논리 픽셀 단위로 그리되 기기 해상도로 칠하는 나무 판. */
export function board(ctx: Ctx, s: number, x: number, y: number, w: number, h: number) {
  const px = (lx: number, ly: number, lw: number, lh: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(lx * s), Math.round(ly * s), Math.round(lw * s), Math.round(lh * s));
  };
  px(x + 1, y, w - 2, h, C.outline);
  px(x, y + 1, w, h - 2, C.outline);
  px(x + 1, y + 1, w - 2, h - 2, C.wood);
  px(x + 1, y + 1, w - 2, 1, C.woodLight);
  px(x + 1, y + h - 2, w - 2, 1, C.woodDark);
}

export function boardText(ctx: Ctx, s: number, text: string, cx: number, cy: number) {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = C.woodDark;
  ctx.fillText(text, Math.round(cx * s), Math.round(cy * s) + Math.max(1, Math.round(s / 2)));
  ctx.fillStyle = "#fff5dc";
  ctx.fillText(text, Math.round(cx * s), Math.round(cy * s));
}

function leftText(ctx: Ctx, s: number, text: string, x: number, cy: number, color: string) {
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, Math.round(x * s), Math.round(cy * s));
}

function rectS(ctx: Ctx, s: number, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x * s), Math.round(y * s), Math.round(w * s), Math.round(h * s));
}

const CREAM = "#fff5dc";

/** 오른쪽 위 HUD: 날짜, 소지금, 배터리. */
export function drawHud(ctx: Ctx, s: number, hud: Hud) {
  const w = 94;
  const h = 40;
  const x = VIEW_W - w - 6;
  const y = 6;
  board(ctx, s, x, y, w, h);
  ctx.font = `bold ${Math.round(6 * s)}px ${UI_FONT}`;
  leftText(ctx, s, `${hud.day}일차`, x + 7, y + 8, CREAM);

  // 동전
  const cx = x + 10;
  const cy = y + 18;
  rectS(ctx, s, cx - 3, cy - 2, 6, 4, C.outline);
  rectS(ctx, s, cx - 2, cy - 3, 4, 6, C.outline);
  rectS(ctx, s, cx - 2, cy - 2, 4, 4, "#f2c230");
  rectS(ctx, s, cx - 1, cy - 1, 1, 1, "#fff0a0");
  leftText(ctx, s, `${hud.money.toLocaleString("ko-KR")} 원`, x + 17, y + 18, CREAM);

  // 배터리 막대
  const bx = x + 6;
  const by = y + 26;
  const bw = 76;
  const bh = 9;
  rectS(ctx, s, bx - 1, by - 1, bw + 2, bh + 2, C.outline);
  rectS(ctx, s, bx, by, bw, bh, "#2a1d1f");
  const fill = Math.round((bw - 2) * Math.max(0, Math.min(100, hud.battery)) / 100);
  if (fill > 0) rectS(ctx, s, bx + 1, by + 1, fill, bh - 2, BATTERY_COLORS[batteryTone(hud.battery)]);
  rectS(ctx, s, bx + bw + 1, by + 2, 2, bh - 4, C.outline);
  ctx.font = `bold ${Math.round(5.5 * s)}px ${UI_FONT}`;
  boardText(ctx, s, `${Math.round(hud.battery)}%`, bx + bw / 2, by + bh / 2);
}

/** 클로이드 위에 뜨는 말풍선. (headX, headY)는 클로이드 머리 위 화면 좌표. */
export function drawBubble(ctx: Ctx, s: number, text: string, headX: number, headY: number) {
  ctx.font = `bold ${Math.round(6 * s)}px ${UI_FONT}`;
  const w = Math.ceil(ctx.measureText(text).width / s) + 10;
  const x = Math.round(Math.min(Math.max(headX - w / 2, 2), VIEW_W - w - 2));
  const y = Math.round(Math.max(headY - 16, 2));
  board(ctx, s, x, y, w, 12);
  boardText(ctx, s, text, x + w / 2, y + 6);
}

/** 화면 아래 대화창. */
export function drawDialog(ctx: Ctx, s: number, title: string, body: string, t: number) {
  const x = 60;
  const y = 180;
  const w = 280;
  const h = 52;
  board(ctx, s, x, y, w, h);
  ctx.font = `bold ${Math.round(6.5 * s)}px ${UI_FONT}`;
  leftText(ctx, s, title, x + 8, y + 10, "#ffd98a");
  ctx.font = `${Math.round(6.5 * s)}px ${UI_FONT}`;
  leftText(ctx, s, body, x + 8, y + 26, CREAM);
  // 닫기 안내 삼각형(깜빡임)
  if (Math.floor(t / 500) % 2 === 0) {
    for (let i = 0; i < 4; i++) rectS(ctx, s, x + w - 16 + i, y + h - 13 + i, 8 - i * 2, 1, CREAM);
  }
}
