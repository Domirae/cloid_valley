// 타이틀 화면: 사용자가 그린 배경 그림(로고 포함, 16:9) 위로 벚꽃잎이 흩날린다.

import { rect, seeded } from "@/lib/game/art";

type Ctx = CanvasRenderingContext2D;

const W = 400;
const H = 240;

export const TITLE_IMAGE = "/title/open.png";

const ready = (img: HTMLImageElement | null): img is HTMLImageElement => !!img && img.complete && img.naturalWidth > 0;

/** 그림을 화면에 꽉 차게(가장자리를 조금 잘라) 그린다. 부드럽게 줄여 그려 선명함을 지킨다. */
export function drawTitleImage(ctx: Ctx, img: HTMLImageElement | null) {
  const { width, height } = ctx.canvas;
  if (!ready(img)) {
    ctx.fillStyle = "#8db4ee";
    ctx.fillRect(0, 0, width, height);
    return;
  }
  const k = Math.max(width / img.naturalWidth, height / img.naturalHeight);
  const w = img.naturalWidth * k;
  const h = img.naturalHeight * k;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, (width - w) / 2, (height - h) / 2, w, h);
  ctx.imageSmoothingEnabled = false;
}

const PETALS = Array.from({ length: 18 }, (_, i) => {
  const r = seeded(100 + i);
  return { x: r() * W, y: r() * H, speed: 10 + r() * 12, sway: r() * 6.28 };
});

/** 흩날리는 벚꽃잎. 투명한 프레임 위에 매 프레임 그린다. */
export function drawPetals(ctx: Ctx, t: number) {
  for (const p of PETALS) {
    const y = ((p.y + t * p.speed) % (H + 10)) - 5;
    const x = ((p.x + t * p.speed * 0.6 + Math.sin(t + p.sway) * 6) % (W + 10)) - 5;
    rect(ctx, Math.round(x), Math.round(y), 2, 1, "#ffc2d9");
    rect(ctx, Math.round(x), Math.round(y) + 1, 1, 1, "#f08cb3");
  }
}
