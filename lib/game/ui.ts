import { C, CLOID_H, CLOID_W, cloidSprite, portraitOf, type CloidLook } from "@/lib/game/art";
import type { NpcLook } from "@/lib/game/village";
import { BATTERY_COLORS, batteryTone } from "@/lib/game/interaction";
import type { JobId } from "@/lib/game/loop";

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

const KEYCAP_W = 13;

/** 스페이스 키 모양 아이콘. 가끔 눌리는 것처럼 한 칸 내려앉는다. (x, y)는 왼쪽 위. */
function drawSpaceKey(ctx: Ctx, s: number, x: number, y: number) {
  const pressed = Math.floor(performance.now() / 500) % 2 === 1;
  rectS(ctx, s, x, y, KEYCAP_W, 8, C.outline);
  rectS(ctx, s, x + 1, y + 1, KEYCAP_W - 2, 5, "#c9b88f");
  rectS(ctx, s, x + 1, y + (pressed ? 2 : 1), KEYCAP_W - 2, pressed ? 4 : 5, "#f4ead8");
  const gy = y + (pressed ? 3 : 2);
  // 스페이스 바 기호: ⎵
  rectS(ctx, s, x + 3, gy, 1, 2, C.woodDark);
  rectS(ctx, s, x + 3, gy + 1, KEYCAP_W - 6, 1, C.woodDark);
  rectS(ctx, s, x + KEYCAP_W - 4, gy, 1, 2, C.woodDark);
}

/**
 * "계속" 안내. 글자 뒤에 스페이스 키 아이콘이 붙는다. 어디서든 같은 모양으로 쓴다.
 * anchor가 center면 x가 가운데, right면 x가 오른쪽 끝이다. cy는 세로 가운데.
 */
export function drawContinueHint(ctx: Ctx, s: number, x: number, cy: number, anchor: "center" | "right" = "center") {
  ctx.font = `bold ${Math.round(6 * s)}px ${UI_FONT}`;
  const label = "계속";
  const textW = Math.ceil(ctx.measureText(label).width / s);
  const w = textW + 3 + KEYCAP_W;
  const left = anchor === "center" ? x - w / 2 : x - w;
  drawSpaceKey(ctx, s, Math.round(left), Math.round(cy - 4));
  boardText(ctx, s, label, left + KEYCAP_W + 3 + textW / 2, cy);
}

/** 클로이드 위에 뜨는 말풍선. 글 뒤에 스페이스 키 아이콘이 붙는다. (headX, headY)는 클로이드 머리 위 화면 좌표. */
export function drawBubble(ctx: Ctx, s: number, text: string, headX: number, headY: number) {
  ctx.font = `bold ${Math.round(6 * s)}px ${UI_FONT}`;
  const textW = Math.ceil(ctx.measureText(text).width / s);
  const w = textW + KEYCAP_W + 14;
  const x = Math.round(Math.min(Math.max(headX - w / 2, 2), VIEW_W - w - 2));
  const y = Math.round(Math.max(headY - 18, 2));
  board(ctx, s, x, y, w, 14);
  boardText(ctx, s, text, x + 5 + textW / 2, y + 7);
  drawSpaceKey(ctx, s, x + 5 + textW + 4, y + 3);
}

/** 주민별 포트레이트 이미지. 없거나 불러오기 전에는 코드로 그린 얼굴을 쓴다. */
const PORTRAIT_IMAGES: Partial<Record<NpcLook, string>> = {
  resident: "/char/bori.png",
  "toast-owner": "/char/toast.png",
  "scarf-owner": "/char/scarf.png",
  "fridge-bot": "/char/lg_robot.png",
  toycrane: "/char/toy.png",
};

const portraitImages = new Map<NpcLook, HTMLImageElement>();

/** 이미지 포트레이트를 미리 불러온다. 불러오기 전에는 코드로 그린 얼굴이 나온다. */
export function preloadPortraits() {
  for (const [look, src] of Object.entries(PORTRAIT_IMAGES) as [NpcLook, string][]) {
    if (portraitImages.has(look)) continue;
    const img = new Image();
    img.src = src;
    portraitImages.set(look, img);
  }
}

/** 이미지 포트레이트가 대화창 뒤에서 솟아 보이는 크기와, 대화창에 가려지는 아랫부분. */
const PORTRAIT_SIZE = 96;
const PORTRAIT_HIDDEN = 22;

/** 화면 아래 대화창. 선택지가 있으면 목록을 그리고 선택 중인 줄에 표시한다. 말하는 사람이 있으면 대화창 뒤로 얼굴이 솟고 이름은 이름표로 걸린다. */
export function drawDialog(ctx: Ctx, s: number, title: string, body: string, t: number, options: string[] = [], selected = 0, speaker?: NpcLook) {
  // 이름표가 있으면 제목 줄이 필요 없어 그만큼 낮다.
  const head = speaker ? 0 : 8;
  const h = options.length > 0 ? 26 + head + options.length * 11 : 44 + head;
  const y = VIEW_H - 8 - h;
  const x = speaker ? 6 : 60;
  const w = speaker ? VIEW_W - 12 : 280;
  if (speaker) {
    const img = portraitImages.get(speaker);
    if (img?.complete && img.naturalWidth > 0) {
      // 대화창보다 먼저 그려서 아랫부분이 대화창에 가려진다.
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, Math.round(12 * s), Math.round((y + PORTRAIT_HIDDEN - PORTRAIT_SIZE) * s), Math.round(PORTRAIT_SIZE * s), Math.round(PORTRAIT_SIZE * s));
    } else {
      // 이미지가 없는 주민은 코드로 그린 얼굴을 액자에 담아 대화창 위에 올린다.
      const size = 54;
      const fy = y - size - 10;
      board(ctx, s, 12, fy, size + 6, size + 8);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(portraitOf(speaker), Math.round(15 * s), Math.round((fy + 3) * s), Math.round(size * s), Math.round(size * s));
    }
  }
  board(ctx, s, x, y, w, h);
  if (speaker) {
    ctx.font = `bold ${Math.round(6.5 * s)}px ${UI_FONT}`;
    const tagW = Math.ceil(ctx.measureText(title).width / s) + 14;
    const tagX = 12 + PORTRAIT_SIZE - 20;
    board(ctx, s, tagX, y - 7, tagW, 13);
    leftText(ctx, s, title, tagX + 7, y - 0.5, "#ffd98a");
  } else {
    ctx.font = `bold ${Math.round(6.5 * s)}px ${UI_FONT}`;
    leftText(ctx, s, title, x + 8, y + 10, "#ffd98a");
  }
  ctx.font = `${Math.round(6.5 * s)}px ${UI_FONT}`;
  leftText(ctx, s, body, x + 8, y + 14 + head, CREAM);
  if (options.length === 0) {
    // 닫기 안내 삼각형(깜빡임)
    if (Math.floor(t / 500) % 2 === 0) {
      for (let i = 0; i < 4; i++) rectS(ctx, s, x + w - 16 + i, y + h - 13 + i, 8 - i * 2, 1, CREAM);
    }
    return;
  }
  options.forEach((label, i) => {
    const cy = y + 27 + head + i * 11;
    const on = i === selected;
    if (on) {
      rectS(ctx, s, x + 8, cy - 5, w - 16, 10, C.woodDark);
      for (let k = 0; k < 3; k++) rectS(ctx, s, x + 11 + k, cy - 2 + k, 1, 5 - k * 2, "#ffd98a");
    }
    ctx.font = `${on ? "bold " : ""}${Math.round(6.5 * s)}px ${UI_FONT}`;
    leftText(ctx, s, label, x + 20, cy, on ? "#ffd98a" : CREAM);
  });
}

const DIM = "rgba(30, 20, 18, 0.6)";

function dim(ctx: Ctx) {
  ctx.fillStyle = DIM;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

/** 장면 가운데 놓이는 큰 나무 판. */
const SCENE = { x: 70, y: 36, w: 260, h: 132 };

function drawBigCloid(ctx: Ctx, s: number, x: number, y: number, k: number, frame: number, scarf: boolean | CloidLook, focused: boolean) {
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(cloidSprite("down", frame, scarf, focused), Math.round(x * s), Math.round(y * s), Math.round(CLOID_W * k * s), Math.round(CLOID_H * k * s));
}

function drawProp(ctx: Ctx, s: number, job: JobId, t: number, x: number, y: number) {
  const r = (dx: number, dy: number, w: number, h: number, c: string) => rectS(ctx, s, x + dx, y + dy, w, h, c);
  if (job === "toast-shop") {
    // 오븐 위에서 부풀어 오르는 식빵과 김
    r(-2, 30, 64, 6, C.outline);
    r(-1, 31, 62, 4, "#8d93a3");
    const rise = Math.round(Math.sin(t * 4) * 1.5);
    for (let i = 0; i < 2; i++) {
      const bx = 6 + i * 28;
      r(bx - 1, 12 - rise, 26, 19, C.outline);
      r(bx, 13 - rise, 24, 17, "#e9b25f");
      r(bx + 2, 14 - rise, 20, 3, "#f6d28f");
      r(bx, 24 - rise, 24, 6, "#c98a3d");
    }
    for (let i = 0; i < 3; i++) {
      const sy = ((t * 14 + i * 9) % 20) | 0;
      r(10 + i * 18, 8 - sy, 2, 3, "rgba(255,255,255,0.7)");
    }
  } else if (job === "scarf-shop") {
    // 돌아가는 물레에 감기는 빨간 털실
    const turn = Math.floor(t * 8) % 4;
    r(4, 6, 26, 26, C.outline);
    r(6, 8, 22, 22, C.woodLight);
    r(14, 16, 6, 6, C.woodDark);
    const spokes: [number, number, number, number][] = [[16, 9, 2, 20], [7, 18, 20, 2], [10, 11, 2, 2], [22, 11, 2, 2]];
    const [sx, sy, sw, sh] = spokes[turn % 2 === 0 ? 0 : 1];
    r(sx, sy, sw, sh, C.woodDark);
    const ball = 8 + Math.min(6, Math.floor(t * 2));
    r(46 - ball / 2, 30 - ball, ball, ball, C.outline);
    r(47 - ball / 2, 31 - ball, ball - 2, ball - 2, "#e2574c");
    r(47 - ball / 2, 31 - ball, ball - 2, 1, "#f08a80");
    for (let i = 0; i < 8; i++) r(28 + i * 2, 18 + Math.round(Math.sin(t * 9 + i) * 1.5) + i, 2, 1, "#e2574c");
    r(0, 34, 70, 3, C.woodDark);
  } else if (job === "resident-home") {
    // 바닥을 닦는 걸레와 양동이
    r(0, 34, 70, 3, C.dirt);
    const mx = Math.round(Math.sin(t * 5) * 14) + 20;
    r(mx + 14, 0, 3, 28, C.outline);
    r(mx + 15, 1, 1, 26, C.woodLight);
    r(mx + 4, 27, 24, 8, C.outline);
    r(mx + 5, 28, 22, 6, "#f4ead8");
    r(mx + 5, 33, 22, 1, "#d9cfcb");
    r(52, 18, 16, 17, C.outline);
    r(53, 19, 14, 15, "#6fa8dc");
    r(53, 19, 14, 2, "#a8d2f0");
    for (let i = 0; i < 3; i++) {
      if (Math.floor(t * 5 + i * 2) % 4 === 0) r(mx - 4 + i * 18, 30 - i * 2, 2, 2, "#fff8c0");
    }
  } else if (job === "garden") {
    // 밭고랑에 물뿌리개로 물을 주면 새싹이 올라온다
    r(-2, 32, 72, 6, C.outline);
    r(-1, 33, 70, 4, "#7a5238");
    for (let i = 0; i < 5; i++) {
      const grow = Math.min(1, (t * 0.6 + i * 0.15) % 1.4);
      const h = 3 + Math.round(grow * 9);
      r(6 + i * 14, 33 - h, 2, h, "#4f8a3f");
      r(3 + i * 14, 33 - h, 4, 3, "#8fd46e");
      r(8 + i * 14, 34 - h, 3, 2, "#5fae4e");
    }
    const sway = Math.round(Math.sin(t * 3) * 3);
    const cx = 22 + Math.round(Math.sin(t * 1.5) * 16);
    r(cx, 2 + sway, 18, 12, C.outline);
    r(cx + 1, 3 + sway, 16, 10, "#8d93a3");
    r(cx + 1, 3 + sway, 16, 2, "#c8cdd6");
    r(cx - 8, 5 + sway, 9, 3, C.outline);
    r(cx - 7, 6 + sway, 7, 1, "#8d93a3");
    for (let i = 0; i < 3; i++) {
      const dy = Math.floor((t * 24 + i * 7) % 20);
      r(cx - 9 + (i % 2) * 2, 10 + sway + dy, 1, 2, "#8fc7f0");
    }
  } else if (job === "fishing") {
    // 물결 위에서 찌가 까딱거리고, 낚싯줄이 휘어진 대에서 늘어진다
    r(-2, 26, 72, 12, C.outline);
    r(-1, 27, 70, 10, "#4f9fd6");
    for (let i = 0; i < 4; i++) {
      const wx = ((i * 19 + Math.floor(t * 6)) % 64) + 2;
      r(wx, 30 + (i % 2) * 4, 6, 1, "#a8d8f0");
    }
    r(2, 0, 3, 3, C.outline);
    r(4, 1, 2, 1, C.woodLight);
    for (let i = 0; i < 24; i++) r(5 + i, 1 + Math.floor(i * 0.5) , 1, 1, C.woodDark);
    r(34, 12, 1, 14, "rgba(255,255,255,0.8)");
    const bob = Math.round(Math.sin(t * 5) * 1.5);
    r(32, 24 + bob, 5, 5, C.outline);
    r(33, 25 + bob, 3, 2, "#e2574c");
    r(33, 27 + bob, 3, 1, "#ffffff");
  } else if (job === "toycrane-home") {
    // 모니터에 프롬프트가 한 줄씩 써지고, 답변 말풍선이 깜빡인다
    r(2, 2, 50, 30, C.outline);
    r(4, 4, 46, 24, "#16233b");
    const lines = Math.min(4, 1 + Math.floor(t * 1.5));
    for (let i = 0; i < lines; i++) r(8, 8 + i * 5, 14 + ((i * 11) % 22), 2, i === lines - 1 ? "#7be0ff" : "#6fe39a");
    if (Math.floor(t * 3) % 2 === 0) r(8 + 14 + (((lines - 1) * 11) % 22) + 2, 8 + (lines - 1) * 5, 2, 2, "#ffffff");
    r(24, 32, 6, 4, C.outline);
    r(14, 36, 26, 3, C.outline);
    r(15, 36, 24, 1, "#8d93a3");
    const bob = Math.round(Math.sin(t * 4) * 1.5);
    r(56, 6 + bob, 20, 14, C.outline);
    r(57, 7 + bob, 18, 12, "#fff8ec");
    r(60, 11 + bob, 3, 3, "#2f4a7a");
    r(65, 11 + bob, 3, 3, "#2f4a7a");
    r(70, 11 + bob, 3, 3, "#2f4a7a");
    r(58, 20 + bob, 4, 3, C.outline);
  } else {
    // 컨베이어 위를 지나가는 부품과 돌아가는 톱니
    r(-2, 30, 70, 8, C.outline);
    r(-1, 31, 68, 6, "#8d93a3");
    const off = Math.floor(t * 10) % 8;
    for (let i = 0; i < 9; i++) r(i * 8 - off + 2, 33, 4, 2, "#6c7283");
    const px = ((t * 22) % 70) - 4;
    if (px > -2 && px < 62) {
      r(px, 21, 10, 9, C.outline);
      r(px + 1, 22, 8, 7, "#e2574c");
      r(px + 1, 22, 8, 2, "#f08a80");
    }
    const f = Math.floor(t * 6) % 2;
    r(24, 0, 16, 16, C.outline);
    r(26, 2, 12, 12, "#c8cbd3");
    r(29, 5, 6, 6, C.outline);
    if (f) {
      r(22, 6, 3, 4, "#c8cbd3"); r(39, 6, 3, 4, "#c8cbd3"); r(30, -2, 4, 3, "#c8cbd3"); r(30, 15, 4, 3, "#c8cbd3");
    } else {
      r(23, 3, 3, 3, "#c8cbd3"); r(38, 3, 3, 3, "#c8cbd3"); r(23, 11, 3, 3, "#c8cbd3"); r(38, 11, 3, 3, "#c8cbd3");
    }
  }
}

/** 일하는 장면: 집중한 표정의 클로이드와 장소별 작업, 진행 막대. progress는 0–1. */
export function drawWorkScene(ctx: Ctx, s: number, title: string, job: JobId, progress: number, t: number, scarf: boolean | CloidLook) {
  dim(ctx);
  const { x, y, w, h } = SCENE;
  board(ctx, s, x, y, w, h);
  ctx.font = `bold ${Math.round(7.5 * s)}px ${UI_FONT}`;
  boardText(ctx, s, `${title} 중...`, x + w / 2, y + 12);
  drawBigCloid(ctx, s, x + 36, y + 24, 2, Math.floor(t * 4) % 2, scarf, true);
  drawProp(ctx, s, job, t, x + 130, y + 36);
  const bx = x + 20;
  const by = y + h - 22;
  const bw = w - 40;
  rectS(ctx, s, bx - 1, by - 1, bw + 2, 10, C.outline);
  rectS(ctx, s, bx, by, bw, 8, "#2a1d1f");
  rectS(ctx, s, bx + 1, by + 1, Math.round((bw - 2) * Math.min(1, progress)), 6, "#f2c230");
}

/** 결과 화면: 받은 급여와 줄어든 배터리를 크게 보여 준다. */
export function drawResult(ctx: Ctx, s: number, title: string, pay: number, drain: number, scarf: boolean | CloidLook) {
  dim(ctx);
  const { x, y, w, h } = SCENE;
  board(ctx, s, x, y, w, h);
  ctx.font = `bold ${Math.round(7.5 * s)}px ${UI_FONT}`;
  boardText(ctx, s, `${title} 끝! 수고했어요`, x + w / 2, y + 12);
  drawBigCloid(ctx, s, x + 24, y + 26, 2, 0, scarf, false);
  ctx.font = `bold ${Math.round(15 * s)}px ${UI_FONT}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = C.woodDark;
  ctx.fillText(`+${pay}원`, Math.round((x + 100) * s), Math.round((y + 50) * s) + Math.round(s));
  ctx.fillStyle = "#ffd75a";
  ctx.fillText(`+${pay}원`, Math.round((x + 100) * s), Math.round((y + 50) * s));
  ctx.font = `bold ${Math.round(10 * s)}px ${UI_FONT}`;
  ctx.fillStyle = C.woodDark;
  ctx.fillText(`배터리 −${drain}%`, Math.round((x + 100) * s), Math.round((y + 80) * s) + Math.round(s));
  ctx.fillStyle = "#ff9b86";
  ctx.fillText(`배터리 −${drain}%`, Math.round((x + 100) * s), Math.round((y + 80) * s));
  drawContinueHint(ctx, s, x + w / 2, y + h - 10);
}

/** 날짜가 넘어가는 연출. progress는 0–1이고 가운데 구간에서 화면이 가장 어둡다. */
export function drawDayTransition(ctx: Ctx, s: number, day: number, progress: number) {
  const alpha = Math.min(1, Math.min(progress, 1 - progress) * 4);
  ctx.fillStyle = `rgba(20, 14, 16, ${alpha.toFixed(3)})`;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  if (alpha < 0.6) return;
  ctx.globalAlpha = Math.min(1, (alpha - 0.6) / 0.4);
  ctx.font = `bold ${Math.round(16 * s)}px ${UI_FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff5dc";
  ctx.fillText(progress < 0.35 ? "충전 중..." : `${day}일차`, Math.round((VIEW_W / 2) * s), Math.round((VIEW_H / 2) * s));
  ctx.globalAlpha = 1;
}

/** 장소를 옮길 때의 암전. progress는 0–1이고 가운데에서 가장 어둡다. */
export function drawFade(ctx: Ctx, progress: number) {
  const alpha = Math.min(1, Math.min(progress, 1 - progress) * 3);
  ctx.fillStyle = `rgba(20, 14, 16, ${alpha.toFixed(3)})`;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

export type ButtonRect = { x: number; y: number; w: number; h: number };

/** 타이틀 버튼 위치(논리 좌표). 0은 새 게임, 1은 이어하기, 2는 설정. */
export const TITLE_BUTTONS: ButtonRect[] = [
  { x: 150, y: 90, w: 100, h: 20 },
  { x: 150, y: 115, w: 100, h: 20 },
  { x: 150, y: 140, w: 100, h: 20 },
];

/** 설정 창의 줄 위치. 0은 배경음악, 1은 효과음, 2는 닫기. */
export const SETTINGS_ROWS: ButtonRect[] = [
  { x: 136, y: 98, w: 128, h: 18 },
  { x: 136, y: 120, w: 128, h: 18 },
  { x: 136, y: 146, w: 128, h: 18 },
];

/** 대화창 선택지 줄의 위치. drawDialog와 같은 배치를 쓴다. */
export function dialogOptionRects(count: number): ButtonRect[] {
  const h = 34 + count * 11;
  const y = VIEW_H - 8 - h;
  return Array.from({ length: count }, (_, i) => ({ x: 68, y: y + 35 + i * 11 - 5, w: 264, h: 10 }));
}

function leaf(ctx: Ctx, s: number, x: number, y: number, flip = false) {
  // 8x6 잎사귀 한 장. flip이면 좌우를 뒤집는다.
  const rows = ["...oooo.", ".oogggoo", "ogglgggo", "ogggggo.", ".oggoo..", "o.oo...."];
  const color: Record<string, string> = { o: "#2f5e2a", g: "#5fae4e", l: "#9fdc7a" };
  rows.forEach((row, ry) =>
    [...row].forEach((ch, rx) => {
      if (ch !== ".") rectS(ctx, s, x + (flip ? 7 - rx : rx), y + ry, 1, 1, color[ch]);
    }),
  );
}

/** 로고를 그리는 해상도(논리 픽셀당 화소 수). 낮게 그려 키우면 픽셀아트처럼 보인다. */
const LOGO_RES = 2;
const logoCache = new Map<string, HTMLCanvasElement>();

/**
 * 나무 판자를 깎아 만든 듯한 글자. 글자마다 조금씩 기울이고 높이를 흔들고,
 * 나뭇결, 윗면 하이라이트, 진한 테두리와 그림자를 넣는다.
 */
function woodLogo(text: string, size: number, depth: number) {
  const key = `${text}-${size}`;
  const hit = logoCache.get(key);
  if (hit) return hit;
  const r = LOGO_RES;
  const fontPx = size * r;
  const font = `900 ${fontPx}px ${UI_FONT}`;
  const measure = document.createElement("canvas").getContext("2d")!;
  measure.font = font;
  const chars = [...text];
  const gap = fontPx * -0.02;
  const widths = chars.map((c) => measure.measureText(c).width);
  const pad = fontPx * 0.3;
  const width = Math.ceil(widths.reduce((a, b) => a + b + gap, 0) + pad * 2);
  const height = Math.ceil(fontPx * 1.25 + depth * r + pad);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.font = font;
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.lineJoin = "round";

  // 글자 하나하나의 위치와 기울기
  const placed: { c: string; x: number; y: number; a: number; w: number }[] = [];
  let x = pad;
  chars.forEach((c, i) => {
    const wob = Math.sin(i * 2.3 + size);
    placed.push({ c, x: x + widths[i] / 2, y: pad * 0.6 + fontPx * 0.55 + wob * fontPx * 0.05, a: Math.cos(i * 1.7 + size) * 0.07, w: widths[i] });
    x += widths[i] + gap;
  });
  const each = (fn: (p: (typeof placed)[number]) => void) =>
    placed.forEach((p) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.a);
      fn(p);
      ctx.restore();
    });

  // 1) 글자 면: 위는 밝은 황금색, 아래는 진한 주황 나무색
  const grad = ctx.createLinearGradient(0, 0, 0, fontPx * 1.2);
  grad.addColorStop(0, "#ffe08a");
  grad.addColorStop(0.45, "#f2b544");
  grad.addColorStop(1, "#c97a26");
  ctx.fillStyle = grad;
  each((p) => ctx.fillText(p.c, 0, 0));

  // 2) 나뭇결과 판자 이음새: 글자 면 위에만 칠한다
  ctx.globalCompositeOperation = "source-atop";
  for (let y = 0; y < height; y += r * 3) {
    ctx.fillStyle = (y / (r * 3)) % 3 === 0 ? "rgba(140, 70, 20, 0.55)" : "rgba(160, 90, 30, 0.25)";
    for (let gx = 0; gx < width; gx += r * 2) {
      const dy = Math.round(Math.sin(gx / (r * 9) + y) * r);
      ctx.fillRect(gx, y + dy, r * 2, r);
    }
  }
  for (const p of placed) {
    ctx.fillStyle = "rgba(255, 248, 210, 0.7)";
    ctx.fillRect(p.x - p.w / 2, p.y - fontPx * 0.42, p.w, r);
  }
  ctx.globalCompositeOperation = "source-over";

  // 3) 테두리와 두께감: 글자 뒤에 진한 갈색을 겹쳐 깎은 나무처럼 만든다
  ctx.globalCompositeOperation = "destination-over";
  ctx.strokeStyle = "#5a2f12";
  ctx.lineWidth = r * 3;
  each((p) => ctx.strokeText(p.c, 0, 0));
  ctx.fillStyle = "#3d1f0c";
  ctx.strokeStyle = "#3d1f0c";
  for (let d = 1; d <= depth; d++) {
    each((p) => {
      ctx.strokeText(p.c, 0, d * r);
      ctx.fillText(p.c, 0, d * r);
    });
  }
  ctx.globalCompositeOperation = "source-over";

  // 4) 픽셀 느낌: 알파를 0 또는 1로 잘라 흐릿한 가장자리를 없앤다
  const img = ctx.getImageData(0, 0, width, height);
  for (let i = 3; i < img.data.length; i += 4) img.data[i] = img.data[i] > 110 ? 255 : 0;
  ctx.putImageData(img, 0, 0);

  logoCache.set(key, canvas);
  return canvas;
}

/** 타이틀 화면: 전용 풍경 위에 로고 간판, 가게 이름판, 세 버튼을 얹는다. */
export function drawTitle(ctx: Ctx, s: number, sel: number, canContinue: boolean, shops: { name: string; x: number; y: number; w: number }[]) {
  // 로고: 나무 글자
  ctx.imageSmoothingEnabled = false;
  const main = woodLogo("CLOiD VALLEY", 27, 6);
  const k = s / LOGO_RES;
  ctx.drawImage(main, Math.round((200 - main.width / LOGO_RES / 2) * s), Math.round(24 * s), Math.round(main.width * k), Math.round(main.height * k));
  const halfW = main.width / LOGO_RES / 2;
  leaf(ctx, s, 200 - halfW - 4, 28);
  leaf(ctx, s, 200 - halfW + 4, 23, true);
  leaf(ctx, s, 200 + halfW - 6, 26, true);
  leaf(ctx, s, 200 + halfW - 2, 58);

  ctx.font = `bold ${Math.round(6 * s)}px ${UI_FONT}`;
  for (const shop of shops) {
    const w = Math.ceil(ctx.measureText(shop.name).width / s) + 8;
    const cx = Math.min(shop.x + shop.w / 2, VIEW_W - w / 2 - 2);
    board(ctx, s, Math.round(cx - w / 2), shop.y + 18, w, 11);
    boardText(ctx, s, shop.name, Math.round(cx - w / 2) + w / 2, shop.y + 23.5);
  }

  const labels = ["새 게임", "이어하기", "설정"];
  TITLE_BUTTONS.forEach((b, i) => {
    const disabled = i === 1 && !canContinue;
    ctx.globalAlpha = disabled ? 0.45 : 1;
    board(ctx, s, b.x, b.y, b.w, b.h);
    if (i === sel && !disabled) {
      rectS(ctx, s, b.x + 2, b.y + 2, b.w - 4, b.h - 4, C.woodLight);
      for (let k = 0; k < 4; k++) rectS(ctx, s, b.x + 8 + k, b.y + b.h / 2 - 4 + k, 1, 8 - k * 2, "#fff5dc");
    }
    ctx.font = `bold ${Math.round(9 * s)}px ${UI_FONT}`;
    boardText(ctx, s, labels[i], b.x + b.w / 2, b.y + b.h / 2);
    ctx.globalAlpha = 1;
  });
}

/** 타이틀의 설정 창: 배경음악과 효과음 켜기/끄기. */
export function drawSettings(ctx: Ctx, s: number, sel: number, musicOn: boolean, sfxOn: boolean) {
  ctx.fillStyle = "rgba(30, 20, 18, 0.35)";
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  board(ctx, s, 124, 70, 152, 104);
  ctx.font = `bold ${Math.round(10 * s)}px ${UI_FONT}`;
  boardText(ctx, s, "설정", 200, 84);
  const rows = [
    ["배경음악", musicOn ? "켜짐" : "꺼짐"],
    ["효과음", sfxOn ? "켜짐" : "꺼짐"],
    ["닫기", ""],
  ];
  SETTINGS_ROWS.forEach((r, i) => {
    rectS(ctx, s, r.x, r.y, r.w, r.h, i === sel ? C.woodLight : C.woodDark);
    ctx.font = `bold ${Math.round(8 * s)}px ${UI_FONT}`;
    const [label, value] = rows[i];
    if (!value) {
      boardText(ctx, s, label, r.x + r.w / 2, r.y + r.h / 2);
      return;
    }
    leftText(ctx, s, label, r.x + 8, r.y + r.h / 2, CREAM);
    ctx.textAlign = "right";
    ctx.fillStyle = value === "켜짐" ? "#c8f59a" : "#ffb4a6";
    ctx.fillText(value, Math.round((r.x + r.w - 8) * s), Math.round((r.y + r.h / 2) * s));
  });
}

/** HUD 왼쪽의 작은 스피커 아이콘. 꺼져 있으면 빗금이 그어진다. */
export function drawSpeaker(ctx: Ctx, s: number, muted: boolean, x = VIEW_W - 6 - 94 - 18) {
  const y = 6;
  board(ctx, s, x, y, 16, 16);
  const px = x + 3;
  const py = y + 4;
  rectS(ctx, s, px, py + 3, 3, 4, CREAM);
  rectS(ctx, s, px + 3, py + 2, 1, 6, CREAM);
  rectS(ctx, s, px + 4, py + 1, 1, 8, CREAM);
  if (muted) {
    for (let i = 0; i < 6; i++) rectS(ctx, s, px + 6 + i, py + 2 + i, 1, 1, "#ff9b86");
  } else {
    rectS(ctx, s, px + 7, py + 3, 1, 4, CREAM);
    rectS(ctx, s, px + 9, py + 1, 1, 8, CREAM);
  }
}

/** 업적을 얻었을 때 화면 위쪽 가운데에 잠깐 뜨는 알림. age는 뜬 뒤 흐른 초. */
export function drawToast(ctx: Ctx, s: number, title: string, age: number, life: number) {
  const slide = Math.min(1, age / 0.25, (life - age) / 0.25);
  if (slide <= 0) return;
  const w = 150;
  const h = 24;
  const x = Math.round((VIEW_W - w) / 2);
  const y = Math.round(6 - (1 - slide) * (h + 8));
  board(ctx, s, x, y, w, h);
  ctx.font = `bold ${Math.round(5.5 * s)}px ${UI_FONT}`;
  boardText(ctx, s, "업적 달성!", x + w / 2, y + 7);
  ctx.font = `bold ${Math.round(7 * s)}px ${UI_FONT}`;
  leftText(ctx, s, title, x + w / 2 - ctx.measureText(title).width / s / 2, y + 16, "#ffd98a");
}

/** 도감: 업적 목록. 얻은 것은 이름과 조건을, 못 얻은 것은 조건만 흐리게 보여 준다. */
export function drawBook(ctx: Ctx, s: number, rows: { title: string; hint: string; done: boolean }[]) {
  dim(ctx);
  const w = 300;
  const rowH = 22;
  const h = 34 + rows.length * rowH;
  const x = Math.round((VIEW_W - w) / 2);
  const y = Math.round((VIEW_H - h) / 2);
  board(ctx, s, x, y, w, h);
  const got = rows.filter((r) => r.done).length;
  ctx.font = `bold ${Math.round(7 * s)}px ${UI_FONT}`;
  leftText(ctx, s, `도감과 업적 (${got}/${rows.length})`, x + 10, y + 12, "#ffd98a");
  rows.forEach((r, i) => {
    const ry = y + 24 + i * rowH;
    rectS(ctx, s, x + 8, ry, w - 16, rowH - 3, C.woodDark);
    // 도장: 얻었으면 노란 별, 아니면 빈 칸
    rectS(ctx, s, x + 13, ry + 5, 8, 8, r.done ? "#f2c230" : "#2a1d1f");
    if (r.done) rectS(ctx, s, x + 15, ry + 7, 4, 4, "#fff0a0");
    ctx.font = `bold ${Math.round(6.5 * s)}px ${UI_FONT}`;
    leftText(ctx, s, r.title, x + 27, ry + 5, r.done ? CREAM : "#8a7a70");
    ctx.font = `${Math.round(5.5 * s)}px ${UI_FONT}`;
    leftText(ctx, s, r.hint, x + 27, ry + 13, r.done ? "#e8d9b8" : "#8a7a70");
  });
  ctx.font = `${Math.round(5.5 * s)}px ${UI_FONT}`;
  leftText(ctx, s, "J 또는 Esc로 닫기", x + 10, y + h - 7, "#e8d9b8");
}
