// Drawing for the opening cutscene. Backdrops are drawn at logical resolution
// into the frame buffer; text and buttons are drawn at device resolution so
// Hangul stays sharp, matching the rest of the UI.

import { cloidSprite, CLOID_H, CLOID_W } from "@/lib/game/art";
import { OPENING_SCENES, curtain, isLastScene, isTyped, visibleLines, type OpeningBackdrop, type OpeningState } from "@/lib/game/opening";
import { VIEW_H, VIEW_W, UI_FONT, board, boardText, type ButtonRect } from "@/lib/game/ui";

type Ctx = CanvasRenderingContext2D;

/** 사용자가 그린 장면 이미지(16:9). 파일이 없으면 대체 화면으로 그린다. */
export const OPENING_IMAGES = {
  lab: "/opening/lab.png",
  night: "/opening/night.png",
  journey: "/opening/journey.png",
  room: "/opening/room.png",
} as const;

export type OpeningImageKey = keyof typeof OPENING_IMAGES;
export type OpeningImages = Record<OpeningImageKey, HTMLImageElement | null>;

export const SKIP_BUTTON: ButtonRect = { x: VIEW_W - 62, y: 6, w: 56, h: 14 };

const TEXT_TOP = VIEW_H - 60;
const LINE_H = 12;

const ready = (img: HTMLImageElement | null): img is HTMLImageElement => !!img && img.complete && img.naturalWidth > 0;

/** 이미지가 없을 때: 단색 배경 위에 클로이드만 세워 둔다. */
function fallback(ctx: Ctx, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.drawImage(cloidSprite("down", 0, false), Math.round(VIEW_W / 2 - CLOID_W / 2), TEXT_TOP - CLOID_H - 4);
}

/** 화면 비율에 맞게 가운데를 잘라 가득 채운다. */
function cover(ctx: Ctx, img: HTMLImageElement) {
  const want = VIEW_W / VIEW_H;
  const sw = Math.min(img.naturalWidth, img.naturalHeight * want);
  const sh = sw / want;
  ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, VIEW_W, VIEW_H);
}

const FALLBACK_COLOR: Record<OpeningImageKey, string> = { lab: "#4a4358", night: "#1c2448", journey: "#3b5a3a", room: "#6b4a2a" };

export function drawOpeningBackdrop(ctx: Ctx, backdrop: OpeningBackdrop, images: OpeningImages, valley: CanvasImageSource) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (backdrop === "black") {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  } else if (backdrop === "valley") {
    ctx.drawImage(valley, 0, 0);
  } else {
    const key: OpeningImageKey = backdrop === "lab-dim" ? "lab" : backdrop;
    const img = images[key];
    if (ready(img)) cover(ctx, img);
    else fallback(ctx, FALLBACK_COLOR[key]);
    if (backdrop === "lab-dim") {
      ctx.fillStyle = "rgba(10,8,20,0.55)";
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }
}

export function drawOpeningOverlay(ctx: Ctx, s: number, state: OpeningState, t: number) {
  const scene = OPENING_SCENES[state.index];
  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x * s), Math.round(y * s), Math.round(w * s), Math.round(h * s));
  };

  if (scene.backdrop !== "black") px(0, TEXT_TOP - 8, VIEW_W, VIEW_H - TEXT_TOP + 8, "rgba(12,10,24,0.62)");

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  visibleLines(scene, state.t).forEach((line, i) => {
    const y = TEXT_TOP + i * LINE_H + 4;
    ctx.font = line.kind === "log" ? `${Math.round(7 * s)}px Consolas, "D2Coding", ${UI_FONT}` : `bold ${Math.round(8 * s)}px ${UI_FONT}`;
    ctx.fillStyle = line.kind === "log" ? "#8ef0c4" : "#fff5dc";
    ctx.fillText(line.text, Math.round(24 * s), Math.round(y * s));
  });

  const typed = isTyped(state);
  // 로그가 이어서 찍힐 것 같은 커서
  if (!typed || scene.advance === "auto") {
    const shown = visibleLines(scene, state.t);
    if (Math.floor(t / 400) % 2 === 0) px(16, TEXT_TOP + Math.max(0, shown.length - 1) * LINE_H, 4, 8, "#8ef0c4");
  }
  if (typed && scene.advance === "click" && state.leaving === null && Math.floor(t / 500) % 2 === 0) {
    ctx.font = `bold ${Math.round(6 * s)}px ${UI_FONT}`;
    ctx.textAlign = "right";
    ctx.fillStyle = "#fff5dc";
    ctx.fillText("Space 계속 ▼", Math.round((VIEW_W - 12) * s), Math.round((VIEW_H - 10) * s));
  }

  ctx.font = `bold ${Math.round(6 * s)}px ${UI_FONT}`;
  board(ctx, s, SKIP_BUTTON.x, SKIP_BUTTON.y, SKIP_BUTTON.w, SKIP_BUTTON.h);
  boardText(ctx, s, "건너뛰기 Esc", SKIP_BUTTON.x + SKIP_BUTTON.w / 2, SKIP_BUTTON.y + SKIP_BUTTON.h / 2);

  const a = curtain(state);
  if (a > 0) {
    // 마지막 장면을 떠날 때는 아침 햇살처럼 하얗게 밝아진다.
    const white = isLastScene(state) && state.leaving !== null;
    ctx.fillStyle = white ? `rgba(255,248,230,${a})` : `rgba(0,0,0,${a})`;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  }
}
