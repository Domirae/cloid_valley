"use client";

import { useEffect, useRef } from "react";

import {
  C,
  CLOID_H,
  CLOID_W,
  cloidSprite,
  drawBuilding,
  drawDirt,
  drawFence,
  drawFlower,
  drawGarden,
  drawGrass,
  drawLamp,
  drawPathEdge,
  drawPlaza,
  drawSmoke,
  drawTree,
  seeded,
  type Facing,
} from "@/lib/game/art";
import { directionFromKeys, isMovementKey, step, type Vec } from "@/lib/game/movement";
import {
  GARDEN,
  MAP_HEIGHT,
  MAP_WIDTH,
  PLAYER_START,
  PLAZA,
  ROAD_H,
  ROAD_V,
  buildings,
  fences,
  intersects,
  trees,
  type Building,
  type Rect,
} from "@/lib/game/village";

/** Logical (pixel-art) resolution of the camera view. */
const VIEW_W = 400;
const VIEW_H = 240;

const LAMPS: Vec[] = [
  { x: 278, y: 176 },
  { x: 360, y: 176 },
  { x: 278, y: 262 },
  { x: 360, y: 262 },
];

/** Paths from each door to the nearest main road. */
const DOOR_PATHS: Rect[] = [
  { x: 80, y: 112, w: 16, h: 80 },
  { x: 260, y: 120, w: 16, h: 72 },
  { x: 494, y: 120, w: 20, h: 72 },
  { x: 80, y: 328, w: 16, h: 24 },
  { x: 80, y: 340, w: 224, h: 12 },
  { x: 488, y: 328, w: 16, h: 24 },
  { x: 336, y: 340, w: 168, h: 12 },
];

/** Where each building's name board sits, as an offset from its top edge. */
const LABEL_OFFSET: Record<Building["style"], number> = {
  dome: 14,
  cottage: 16,
  toast: 18,
  scarf: 18,
  factory: 12,
};

const SMOKE_FROM = buildings
  .filter((b) => b.style === "factory" || b.style === "cottage")
  .map((b) => (b.style === "factory" ? { x: b.x + b.w - 30, y: b.y - 18 } : { x: b.x + b.w - 19, y: b.y - 8 }));

function buildGround() {
  const canvas = document.createElement("canvas");
  canvas.width = MAP_WIDTH;
  canvas.height = MAP_HEIGHT;
  const ctx = canvas.getContext("2d")!;
  const rand = seeded(7);
  drawGrass(ctx, MAP_WIDTH, MAP_HEIGHT, rand);
  const paths = [ROAD_H, ROAD_V, ...DOOR_PATHS];
  for (const p of paths) drawDirt(ctx, p, rand);
  for (const p of paths) drawPathEdge(ctx, p);
  // repaint path interiors so edges only show where a path meets grass
  for (const p of paths) {
    ctx.fillStyle = C.dirt;
    for (const q of paths) {
      if (p === q || !intersects(p, q)) continue;
      const x = Math.max(p.x, q.x) + 1;
      const y = Math.max(p.y, q.y) + 1;
      const w = Math.min(p.x + p.w, q.x + q.w) - x - 1;
      const h = Math.min(p.y + p.h, q.y + q.h) - y - 1;
      if (w > 0 && h > 0) ctx.fillRect(x, y, w, h);
    }
  }
  drawPlaza(ctx, PLAZA.cx, PLAZA.cy, PLAZA.r);
  drawGarden(ctx, GARDEN);

  const busy: Rect[] = [...paths, GARDEN, ...buildings, { x: PLAZA.cx - PLAZA.r, y: PLAZA.cy - PLAZA.r, w: PLAZA.r * 2, h: PLAZA.r * 2 }];
  for (const t of trees) busy.push({ x: t.x, y: t.y, w: 16, h: 24 });
  let placed = 0;
  while (placed < 320) {
    const x = Math.floor(rand() * MAP_WIDTH);
    const y = Math.floor(rand() * MAP_HEIGHT);
    const spot = { x: x - 2, y: y - 2, w: 5, h: 7 };
    if (busy.some((r) => intersects(spot, r))) continue;
    drawFlower(ctx, x, y, rand);
    placed++;
  }
  return canvas;
}

type Drawable = { sortY: number; draw: (ctx: CanvasRenderingContext2D) => void };

const STATIC_OBJECTS: Drawable[] = [
  ...buildings.map((b) => ({ sortY: b.y + b.h, draw: (ctx: CanvasRenderingContext2D) => drawBuilding(ctx, b) })),
  ...trees.map((t) => ({ sortY: t.y + 23, draw: (ctx: CanvasRenderingContext2D) => drawTree(ctx, t) })),
  ...fences.map((f) => ({ sortY: f.y + f.h, draw: (ctx: CanvasRenderingContext2D) => drawFence(ctx, f) })),
  ...LAMPS.map((l) => ({ sortY: l.y, draw: (ctx: CanvasRenderingContext2D) => drawLamp(ctx, l.x, l.y) })),
];

function facingOf(dx: number, dy: number, prev: Facing): Facing {
  if (dx < 0) return "left";
  if (dx > 0) return "right";
  if (dy < 0) return "up";
  if (dy > 0) return "down";
  return prev;
}

const LABEL_FONT = '"Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

/** A wooden board in logical pixel units, painted at device resolution. */
function board(ctx: CanvasRenderingContext2D, s: number, x: number, y: number, w: number, h: number) {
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

function boardText(ctx: CanvasRenderingContext2D, s: number, text: string, cx: number, cy: number) {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = C.woodDark;
  ctx.fillText(text, Math.round(cx * s), Math.round(cy * s) + Math.max(1, Math.round(s / 2)));
  ctx.fillStyle = "#fff5dc";
  ctx.fillText(text, Math.round(cx * s), Math.round(cy * s));
}

export function VillageGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const ground = buildGround();
    const frame = document.createElement("canvas");
    frame.width = VIEW_W;
    frame.height = VIEW_H;
    const fctx = frame.getContext("2d")!;

    let scale = 1; // device pixels per logical pixel
    const resize = () => {
      const fit = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
      const cssScale = fit >= 1 ? Math.floor(fit) : fit;
      const dpr = window.devicePixelRatio || 1;
      canvas.style.width = `${VIEW_W * cssScale}px`;
      canvas.style.height = `${VIEW_H * cssScale}px`;
      canvas.width = Math.round(VIEW_W * cssScale * dpr);
      canvas.height = Math.round(VIEW_H * cssScale * dpr);
      scale = canvas.width / VIEW_W;
    };
    resize();
    window.addEventListener("resize", resize);

    const pressed = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isMovementKey(e.code)) return;
      e.preventDefault();
      pressed.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => pressed.delete(e.code);
    const onBlur = () => pressed.clear();
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    let player: Vec = PLAYER_START;
    let facing: Facing = "down";
    let moving = false;
    let animTime = 0;
    let last = performance.now();
    let raf = 0;

    const render = (t: number) => {
      const camX = Math.round(Math.min(Math.max(player.x - VIEW_W / 2, 0), MAP_WIDTH - VIEW_W));
      const camY = Math.round(Math.min(Math.max(player.y - 14 - VIEW_H / 2, 0), MAP_HEIGHT - VIEW_H));

      fctx.setTransform(1, 0, 0, 1, 0, 0);
      fctx.drawImage(ground, -camX, -camY);
      fctx.setTransform(1, 0, 0, 1, -camX, -camY);

      const px = Math.round(player.x);
      const py = Math.round(player.y);
      const playerObj: Drawable = {
        sortY: player.y,
        draw: (c) => {
          c.fillStyle = C.shadow;
          c.fillRect(px - 7, py - 2, 14, 3);
          const f = moving ? Math.floor(animTime / 0.16) % 2 : 0;
          c.drawImage(cloidSprite(facing, f), px - CLOID_W / 2, py - CLOID_H + 1);
        },
      };
      const objects = [...STATIC_OBJECTS, playerObj].sort((a, b) => a.sortY - b.sortY);
      for (const o of objects) o.draw(fctx);
      for (const s of SMOKE_FROM) drawSmoke(fctx, s.x, s.y, t / 1000);

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(frame, 0, 0, canvas.width, canvas.height);

      // Name boards and UI text at device resolution so Hangul stays sharp.
      ctx.font = `bold ${Math.round(6 * scale)}px ${LABEL_FONT}`;
      for (const b of buildings) {
        const textW = ctx.measureText(b.name).width / scale;
        const w = Math.ceil(textW) + 8;
        const cx = b.x + b.w / 2 - camX;
        const y = b.y + LABEL_OFFSET[b.style] - camY;
        board(ctx, scale, Math.round(cx - w / 2), y, w, 11);
        boardText(ctx, scale, b.name, Math.round(cx - w / 2) + w / 2, y + 5.5);
      }

      const hint = "방향키 / WASD로 이동";
      ctx.font = `bold ${Math.round(6 * scale)}px ${LABEL_FONT}`;
      const hintW = Math.ceil(ctx.measureText(hint).width / scale) + 12;
      board(ctx, scale, 6, VIEW_H - 19, hintW, 13);
      boardText(ctx, scale, hint, 6 + hintW / 2, VIEW_H - 12.5);
    };

    const tick = (t: number) => {
      const dt = Math.min((t - last) / 1000, 0.05);
      last = t;
      const input = directionFromKeys(pressed);
      moving = input.dx !== 0 || input.dy !== 0;
      if (moving) {
        player = step(player, input, dt);
        facing = facingOf(input.dx, input.dy, facing);
        animTime += dt;
      }
      render(t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label="클로이드밸리 마을. 방향키 또는 WASD로 클로이드를 움직입니다."
      className="block [image-rendering:pixelated]"
      width={VIEW_W}
      height={VIEW_H}
    />
  );
}
