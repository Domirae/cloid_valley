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
  drawNpc,
  seeded,
  type Facing,
} from "@/lib/game/art";
import { createAudio } from "@/lib/game/audio";
import { OPENING_SCENES, OPENING_START, pressOpening, stepOpening, type OpeningState } from "@/lib/game/opening";
import { OPENING_IMAGES, SKIP_BUTTON, drawOpeningBackdrop, drawOpeningOverlay, type OpeningImages } from "@/lib/game/opening-art";
import { TITLE_SHOPS, buildTitleBackdrop, drawPetals } from "@/lib/game/title-art";
import { buildingAtDoor, greetingOf, lineOf, nearNpc } from "@/lib/game/interaction";
import { INITIAL_STATS, JOBS, buyScarf, isJobId, optionsOf, recharge, work, type JobId, type Option, type Stats } from "@/lib/game/loop";
import { directionFromKeys, isMovementKey, step, type Vec } from "@/lib/game/movement";
import { NEW_GAME, loadSave, writeSave, type SaveData } from "@/lib/game/save";
import { SETTINGS_ROWS, TITLE_BUTTONS, UI_FONT, drawSettings, VIEW_H, VIEW_W, board, dialogOptionRects, drawTitle, boardText, drawBubble, drawDayTransition, drawDialog, drawHud, drawResult, drawSpeaker, drawWorkScene } from "@/lib/game/ui";
import {
  GARDEN,
  HOST_OF,
  NPCS,
  type NpcLook,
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

const LAMPS: Vec[] = [
  { x: 278, y: 176 },
  { x: 360, y: 176 },
  { x: 278, y: 262 },
  { x: 360, y: 262 },
];

/** Paths from each door to the nearest main road. */
const DOOR_PATHS: Rect[] = [
  { x: 80, y: 112, w: 16, h: 82 },
  { x: 260, y: 120, w: 16, h: 74 },
  { x: 494, y: 120, w: 20, h: 74 },
  { x: 80, y: 328, w: 16, h: 24 },
  { x: 80, y: 340, w: 226, h: 12 },
  { x: 488, y: 328, w: 16, h: 24 },
  { x: 334, y: 340, w: 170, h: 12 },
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
  // Fill, outline, then repaint every interior so outlines only remain where a
  // path meets grass, and add the pebble texture last.
  ctx.fillStyle = C.dirt;
  for (const p of paths) ctx.fillRect(p.x, p.y, p.w, p.h);
  for (const p of paths) drawPathEdge(ctx, p);
  ctx.fillStyle = C.dirt;
  for (const p of paths) ctx.fillRect(p.x + 1, p.y + 1, p.w - 2, p.h - 2);
  for (const p of paths) drawDirt(ctx, { x: p.x + 1, y: p.y + 1, w: p.w - 2, h: p.h - 2 }, rand);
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
  ...NPCS.map((n) => ({ sortY: n.y, draw: (ctx: CanvasRenderingContext2D) => drawNpc(ctx, n.look, n.x, n.y) })),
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

/** 일하는 장면과 날짜 연출의 길이(초). */
const WORK_SECONDS = 3.5;
const DAY_SECONDS = 2.4;

/** 걷는 동안 진행을 저장하는 간격(밀리초). */
const AUTOSAVE_MS = 3000;

type Scene =
  | { kind: "title"; sel: number }
  | { kind: "confirm"; sel: number }
  | { kind: "settings"; sel: number }
  | { kind: "opening"; state: OpeningState }
  | { kind: "walk" }
  | { kind: "menu"; title: string; body: string; options: Option[]; sel: number; building: Building | null; speaker?: NpcLook }
  | { kind: "work"; job: JobId; building: Building; elapsed: number; next: Stats }
  | { kind: "result"; job: JobId; building: Building; pay: number; drain: number }
  | { kind: "day"; building: Building; elapsed: number; applied: boolean };

export function VillageGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const ground = buildGround();
    const titleBackdrop = buildTitleBackdrop();
    const frame = document.createElement("canvas");
    frame.width = VIEW_W;
    frame.height = VIEW_H;
    const fctx = frame.getContext("2d")!;

    let scale = 1; // device pixels per logical pixel
    const resize = () => {
      const fit = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
      // 정수 배율에 묶지 않고 창에 맞춰 가능한 한 크게 키운다.
      const cssScale = fit;
      const dpr = window.devicePixelRatio || 1;
      canvas.style.width = `${VIEW_W * cssScale}px`;
      canvas.style.height = `${VIEW_H * cssScale}px`;
      canvas.width = Math.round(VIEW_W * cssScale * dpr);
      canvas.height = Math.round(VIEW_H * cssScale * dpr);
      scale = canvas.width / VIEW_W;
    };
    resize();
    window.addEventListener("resize", resize);

    let player: Vec = PLAYER_START;
    const pressed = new Set<string>();
    let stats: Stats = INITIAL_STATS;
    let facing: Facing = "down";
    let scene: Scene = { kind: "title", sel: 0 };
    /** 주민마다 이번 방문에서 말을 건 횟수. 저장하지 않는다. */
    const talkCount = new Map<string, number>();

    const audio = createAudio();
    // 첫 입력 뒤에야 소리를 시작한다. 그 전에는 AudioContext를 만들지 않는다.
    const wake = () => audio.start();
    window.addEventListener("pointerdown", wake);

    const store = (() => {
      try {
        return window.localStorage;
      } catch {
        return null;
      }
    })();
    const readSave = () => (store ? loadSave(store) : null);
    const saved = readSave();
    let lastSave = performance.now();

    const onTitle = () => scene.kind === "title" || scene.kind === "confirm" || scene.kind === "settings";
    const playing = () => !onTitle() && scene.kind !== "opening";
    const openingImages: OpeningImages = { lab: null, night: null, journey: null, room: null };
    for (const key of Object.keys(OPENING_IMAGES) as (keyof OpeningImages)[]) {
      const img = new Image();
      img.onload = () => (openingImages[key] = img);
      img.src = OPENING_IMAGES[key];
    }
    /** 타이틀 버튼을 delta만큼 옮긴다. 저장이 없으면 이어하기(1)를 건너뛴다. */
    const nextTitle = (sel: number, delta: number) => {
      let i = sel;
      do i = (i + delta + TITLE_BUTTONS.length) % TITLE_BUTTONS.length;
      while (i === 1 && !saved);
      return i;
    };
    const persist = () => {
      lastSave = performance.now();
      if (store && playing()) writeSave(store, { v: 1, stats, player, facing });
    };

    const startGame = (data: SaveData) => {
      stats = data.stats;
      player = data.player;
      facing = data.facing;
      pressed.clear();
      scene = { kind: "walk" };
      persist();
    };

    const beginOpening = () => {
      pressed.clear();
      scene = { kind: "opening", state: OPENING_START };
    };
    const endOpening = () => startGame(NEW_GAME);

    const activateTitle = (index: number) => {
      if (index === 0) {
        audio.sfx("select");
        if (saved) scene = { kind: "confirm", sel: 0 };
        else beginOpening();
      } else if (index === 1 && saved) {
        audio.sfx("select");
        startGame(saved);
      } else if (index === 2) {
        audio.sfx("open");
        scene = { kind: "settings", sel: 0 };
      }
    };

    const activateSettings = (index: number) => {
      if (index === 0) audio.setMusic(!audio.isMusicOn());
      else if (index === 1) audio.setSfx(!audio.isSfxOn());
      if (index === 2) {
        audio.sfx("close");
        scene = { kind: "title", sel: 2 };
      } else {
        audio.sfx("select");
      }
    };

    const activateConfirm = (index: number) => {
      if (index === 1) {
        audio.sfx("select");
        beginOpening();
      } else {
        audio.sfx("close");
        scene = { kind: "title", sel: 0 };
      }
    };

    const toLogical = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: ((e.clientX - rect.left) / rect.width) * VIEW_W, y: ((e.clientY - rect.top) / rect.height) * VIEW_H };
    };
    const hit = (rects: { x: number; y: number; w: number; h: number }[], p: Vec) =>
      rects.findIndex((r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h);
    const menuRects = () => (scene.kind === "confirm" ? dialogOptionRects(2) : scene.kind === "settings" ? SETTINGS_ROWS : TITLE_BUTTONS);
    const onMouseMove = (e: MouseEvent) => {
      if (scene.kind !== "title" && scene.kind !== "confirm" && scene.kind !== "settings") return;
      const i = hit(menuRects(), toLogical(e));
      if (i >= 0 && !(scene.kind === "title" && i === 1 && !saved)) scene = { ...scene, sel: i };
    };
    const onClick = (e: MouseEvent) => {
      if (scene.kind === "opening") {
        const p = toLogical(e);
        if (hit([SKIP_BUTTON], p) >= 0) endOpening();
        else scene = { kind: "opening", state: pressOpening(scene.state) };
        return;
      }
      if (scene.kind !== "title" && scene.kind !== "confirm" && scene.kind !== "settings") return;
      const i = hit(menuRects(), toLogical(e));
      if (i < 0) return;
      if (scene.kind === "title") activateTitle(i);
      else if (scene.kind === "settings") activateSettings(i);
      else activateConfirm(i);
    };
    canvas.addEventListener("mousemove", onMouseMove);
    canvas.addEventListener("click", onClick);
    const onHide = () => {
      const hidden = document.visibilityState === "hidden";
      audio.setHidden(hidden);
      if (hidden) persist();
    };
    window.addEventListener("pagehide", persist);
    document.addEventListener("visibilitychange", onHide);

    const openMenu = (building: Building, body = greetingOf(building)) => {
      scene = { kind: "menu", title: building.name, body, options: optionsOf(stats, building), sel: 0, building, speaker: HOST_OF[building.id] };
    };

    const choose = (menu: Extract<Scene, { kind: "menu" }>) => {
      const building = menu.building;
      if (!building) {
        scene = { kind: "walk" };
        return;
      }
      const option = menu.options[menu.sel];
      const deny = (message: string) => {
        audio.sfx("deny");
        openMenu(building, message);
      };
      if (option.id === "exit") {
        audio.sfx("close");
        scene = { kind: "walk" };
      } else if (option.id === "work" && isJobId(building.id)) {
        const r = work(stats, building.id);
        if (r.ok) {
          audio.sfx("select");
          scene = { kind: "work", job: building.id, building, elapsed: 0, next: r.stats };
        } else {
          deny(r.message);
        }
      } else if (option.id === "recharge") {
        audio.sfx("recharge");
        scene = { kind: "day", building, elapsed: 0, applied: false };
      } else if (option.id === "buy") {
        const r = buyScarf(stats);
        if (r.ok) {
          stats = r.stats;
          persist();
          audio.sfx("buy");
          openMenu(building, "스카프를 샀어요! 정말 잘 어울려요.");
        } else {
          deny(r.message);
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      audio.start();
      if (e.code === "KeyM") {
        if (!e.repeat) audio.toggleMute();
        return;
      }
      if (scene.kind === "opening") {
        const accept = e.code === "Space" || e.code === "KeyE" || e.code === "Enter" || e.code === "NumpadEnter";
        if (e.code === "Escape") {
          e.preventDefault();
          endOpening();
        } else if (accept) {
          e.preventDefault();
          if (!e.repeat) scene = { kind: "opening", state: pressOpening(scene.state) };
        }
        return;
      }
      if (scene.kind === "title" || scene.kind === "confirm" || scene.kind === "settings") {
        const accept = e.code === "Space" || e.code === "KeyE" || e.code === "Enter" || e.code === "NumpadEnter";
        const delta = e.code === "ArrowUp" || e.code === "KeyW" ? -1 : e.code === "ArrowDown" || e.code === "KeyS" ? 1 : 0;
        if (!accept && delta === 0 && e.code !== "Escape") return;
        e.preventDefault();
        if (e.repeat) return;
        if (scene.kind === "title") {
          if (delta !== 0) {
            audio.sfx("move");
            scene = { kind: "title", sel: nextTitle(scene.sel, delta) };
          } else if (accept) activateTitle(scene.sel);
        } else if (scene.kind === "settings") {
          if (delta !== 0) {
            audio.sfx("move");
            scene = { kind: "settings", sel: (scene.sel + delta + 3) % 3 };
          } else if (accept) activateSettings(scene.sel);
          else activateSettings(2);
        } else if (delta !== 0) {
          audio.sfx("move");
          scene = { kind: "confirm", sel: (scene.sel + delta + 2) % 2 };
        } else if (accept) {
          activateConfirm(scene.sel);
        } else {
          audio.sfx("close");
          scene = { kind: "title", sel: 0 };
        }
        return;
      }
      const confirm = e.code === "Space" || e.code === "KeyE";
      if (confirm || e.code === "Escape") {
        if (confirm) e.preventDefault();
        if (e.repeat) return;
        if (scene.kind === "walk") {
          if (!confirm) return;
          const building = buildingAtDoor(player);
          if (building) {
            audio.sfx("open");
            openMenu(building);
          } else {
            const npc = nearNpc(player);
            if (npc) {
              const talks = talkCount.get(npc.id) ?? 0;
              talkCount.set(npc.id, talks + 1);
              audio.sfx("open");
              scene = { kind: "menu", title: npc.name, body: lineOf(npc, talks), options: [], sel: 0, building: null, speaker: npc.look };
            }
          }
        } else if (scene.kind === "menu") {
          if (confirm && scene.options.length > 0) {
            choose(scene);
          } else {
            audio.sfx("close");
            scene = { kind: "walk" };
          }
        } else if (scene.kind === "result") {
          audio.sfx("select");
          openMenu(scene.building, "수고했어요! 또 일해 볼까요?");
        }
        return;
      }
      // 개발용: [ ] 로 배터리를 10%씩 바꿔 HUD 반응을 확인한다.
      if (process.env.NODE_ENV !== "production" && (e.code === "BracketLeft" || e.code === "BracketRight")) {
        stats = { ...stats, battery: Math.min(100, Math.max(0, stats.battery + (e.code === "BracketLeft" ? -10 : 10))) };
        return;
      }
      if (!isMovementKey(e.code)) return;
      e.preventDefault();
      if (scene.kind === "menu" && !e.repeat && scene.options.length > 0) {
        const delta = e.code === "ArrowUp" || e.code === "KeyW" ? -1 : e.code === "ArrowDown" || e.code === "KeyS" ? 1 : 0;
        const n = scene.options.length;
        if (delta !== 0) audio.sfx("move");
        scene = { ...scene, sel: (scene.sel + delta + n) % n };
      }
      pressed.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => pressed.delete(e.code);
    const onBlur = () => pressed.clear();
    // 개발용: 검증을 위해 클로이드를 원하는 좌표로 옮긴다. 예) dispatchEvent(new CustomEvent("village:teleport", { detail: { x, y } }))
    const onTeleport = (e: Event) => {
      if (process.env.NODE_ENV !== "production") player = (e as CustomEvent<Vec>).detail;
    };
    window.addEventListener("village:teleport", onTeleport);
    if (process.env.NODE_ENV !== "production") (window as unknown as { __audio?: typeof audio }).__audio = audio;
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    let moving = false;
    let animTime = 0;
    let last = performance.now();
    let raf = 0;

    const render = (t: number) => {
      const camX = Math.round(Math.min(Math.max(player.x - VIEW_W / 2, 0), MAP_WIDTH - VIEW_W));
      const camY = Math.round(Math.min(Math.max(player.y - 14 - VIEW_H / 2, 0), MAP_HEIGHT - VIEW_H));

      fctx.setTransform(1, 0, 0, 1, 0, 0);
      if (scene.kind === "title" || scene.kind === "confirm" || scene.kind === "settings") {
        fctx.drawImage(titleBackdrop, 0, 0);
        drawPetals(fctx, t / 1000);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(frame, 0, 0, canvas.width, canvas.height);
        drawTitle(ctx, scale, scene.kind === "title" ? scene.sel : -1, saved !== null, TITLE_SHOPS);
        drawSpeaker(ctx, scale, audio.isMuted(), VIEW_W - 22);
        if (scene.kind === "confirm") {
          drawDialog(ctx, scale, "새 게임", "처음부터 다시 시작할까요? 지금 진행은 사라져요", t, ["취소", "처음부터 시작"], scene.sel);
        } else if (scene.kind === "settings") {
          drawSettings(ctx, scale, scene.sel, audio.isMusicOn(), audio.isSfxOn());
        }
        return;
      }
      if (scene.kind === "opening") {
        drawOpeningBackdrop(fctx, OPENING_SCENES[scene.state.index].backdrop, openingImages, titleBackdrop);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(frame, 0, 0, canvas.width, canvas.height);
        drawOpeningOverlay(ctx, scale, scene.state, t);
        return;
      }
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
          c.drawImage(cloidSprite(facing, f, stats.scarf), px - CLOID_W / 2, py - CLOID_H + 1);
        },
      };
      const objects = [...STATIC_OBJECTS, playerObj].sort((a, b) => a.sortY - b.sortY);
      for (const o of objects) o.draw(fctx);
      for (const s of SMOKE_FROM) drawSmoke(fctx, s.x, s.y, t / 1000);

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(frame, 0, 0, canvas.width, canvas.height);

      // Name boards and UI text at device resolution so Hangul stays sharp.
      ctx.font = `bold ${Math.round(6 * scale)}px ${UI_FONT}`;
      for (const b of buildings) {
        const textW = ctx.measureText(b.name).width / scale;
        const w = Math.ceil(textW) + 8;
        const cx = b.x + b.w / 2 - camX;
        const y = b.y + LABEL_OFFSET[b.style] - camY;
        board(ctx, scale, Math.round(cx - w / 2), y, w, 11);
        boardText(ctx, scale, b.name, Math.round(cx - w / 2) + w / 2, y + 5.5);
      }

      if (scene.kind === "walk") {
        const hint = "방향키 / WASD로 이동";
        ctx.font = `bold ${Math.round(6 * scale)}px ${UI_FONT}`;
        const hintW = Math.ceil(ctx.measureText(hint).width / scale) + 12;
        board(ctx, scale, 6, VIEW_H - 19, hintW, 13);
        boardText(ctx, scale, hint, 6 + hintW / 2, VIEW_H - 12.5);
        const prompt = buildingAtDoor(player) ? "Space 들어가기" : nearNpc(player) ? "Space 말 걸기" : null;
        if (prompt) drawBubble(ctx, scale, prompt, player.x - camX, player.y - 30 - camY);
      } else if (scene.kind === "menu") {
        drawDialog(ctx, scale, scene.title, scene.body, t, scene.options.map((o) => o.label), scene.sel, scene.speaker);
      } else if (scene.kind === "work") {
        drawWorkScene(ctx, scale, JOBS[scene.job].title, scene.job, scene.elapsed / WORK_SECONDS, scene.elapsed, stats.scarf);
      } else if (scene.kind === "result") {
        drawResult(ctx, scale, JOBS[scene.job].title, JOBS[scene.job].pay, JOBS[scene.job].drain, t, stats.scarf);
      }
      drawHud(ctx, scale, stats);
      drawSpeaker(ctx, scale, audio.isMuted());
      if (scene.kind === "day") drawDayTransition(ctx, scale, stats.day, scene.elapsed / DAY_SECONDS);
    };

    const tick = (t: number) => {
      const dt = Math.min((t - last) / 1000, 0.05);
      last = t;
      if (scene.kind === "opening") {
        const next = stepOpening(scene.state, dt);
        if (next === "done") endOpening();
        else scene = { kind: "opening", state: next };
      } else if (scene.kind === "work") {
        const elapsed = scene.elapsed + dt;
        if (elapsed >= WORK_SECONDS) {
          stats = scene.next;
          persist();
          audio.sfx("pay");
          scene = { kind: "result", job: scene.job, building: scene.building, pay: JOBS[scene.job].pay, drain: JOBS[scene.job].drain };
        } else {
          scene = { ...scene, elapsed };
        }
      } else if (scene.kind === "day") {
        const elapsed = scene.elapsed + dt;
        const applied = scene.applied || elapsed / DAY_SECONDS >= 0.35;
        if (applied && !scene.applied) {
          stats = recharge(stats);
          persist();
        }
        if (elapsed >= DAY_SECONDS) openMenu(scene.building, "배터리가 가득 찼어요! 오늘도 힘내요.");
        else scene = { ...scene, elapsed, applied };
      }
      const input = scene.kind === "walk" ? directionFromKeys(pressed) : { dx: 0, dy: 0 };
      moving = input.dx !== 0 || input.dy !== 0;
      if (moving) {
        player = step(player, input, dt);
        facing = facingOf(input.dx, input.dy, facing);
        animTime += dt;
      }
      if (scene.kind === "walk" && t - lastSave >= AUTOSAVE_MS) persist();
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
      window.removeEventListener("village:teleport", onTeleport);
      canvas.removeEventListener("mousemove", onMouseMove);
      canvas.removeEventListener("click", onClick);
      window.removeEventListener("pagehide", persist);
      window.removeEventListener("pointerdown", wake);
      audio.dispose();
      document.removeEventListener("visibilitychange", onHide);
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
