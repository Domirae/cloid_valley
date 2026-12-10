"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";

import {
  C,
  CLOID_H,
  CLOID_W,
  cloidSprite,
  drawBench,
  drawBuilding,
  drawDirt,
  drawFence,
  drawFlower,
  drawGarden,
  drawGrass,
  drawGlow,
  drawLamp,
  drawPup,
  drawPathEdge,
  drawPlaza,
  drawSmoke,
  drawTree,
  drawNpc,
  seeded,
  type Facing,
} from "@/lib/game/art";
import { PUP_SPOT, breadGiftDue, breadGiftLines, followStep, meetPup, nearPup, petLine, pupStray, type DialogLine, type PupState } from "@/lib/game/pet";
import { drawButterfly, drawFlowerBed, drawPond, drawFundBox, drawPondMotion, drawWell } from "@/lib/game/decor-art";
import { ACHIEVEMENTS, newlyUnlocked } from "@/lib/game/achievements";
import { NEW_SOCIAL, MAX_AFFINITY, talk, type Social } from "@/lib/game/favors";
import { NEW_FESTIVAL, donate, festivalLineOf, fundGreeting, fundOptions, gatherSpots, isFestivalOpen, type Festival } from "@/lib/game/festival";
import { drawFestivalGlow, drawFestivalOverhead, drawFestivalStage, drawFestivalTable } from "@/lib/game/festival-art";
import { buyItem, itemById, unowned } from "@/lib/game/shop";
import { NEW_UPGRADES, buyUpgrade, speedFactor, type Upgrades } from "@/lib/game/upgrades";
import { lightOf, tintCss, tintOf } from "@/lib/game/daylight";
import { createAudio } from "@/lib/game/audio";
import { OPENING_SCENES, OPENING_START, pressOpening, stepOpening, type OpeningState } from "@/lib/game/opening";
import { OPENING_IMAGES, SKIP_BUTTON, drawOpeningBackdrop, drawOpeningOverlay, type OpeningImages } from "@/lib/game/opening-art";
import { TITLE_IMAGE, drawPetals, drawTitleImage } from "@/lib/game/title-art";
import { awayLineOf, buildingAtDoor, greetingOf, lineOf, nearFundBox, nearGarden, nearNpc, nearPond } from "@/lib/game/interaction";
import { INITIAL_STATS, JOBS, buyScarf, catchOfPay, isHarvest, isJobId, jobTitle, optionsOf, recharge, work, type JobId, type Option, type Stats } from "@/lib/game/loop";
import { directionFromKeys, isMovementKey, playerBox, step, type Vec } from "@/lib/game/movement";
import { buildRoom } from "@/lib/game/room-art";
import { ROOM_H, ROOM_START, ROOM_W, TABLE, nearSpot, onDoorMat } from "@/lib/game/room";
import { NEW_GAME, clearSave, loadSave, worldOf, writeSave, type Place, type SaveData } from "@/lib/game/save";
import { SETTINGS_ROWS, TITLE_BUTTONS, UI_FONT, drawSettings, VIEW_H, VIEW_W, board, dialogOptionRects, drawTitle, boardText, drawBook, drawBubble, drawDayTransition, drawDialog, drawFade, drawFinale, drawHud, drawResult, drawSpeaker, drawToast, preloadPortraits, drawWorkScene } from "@/lib/game/ui";
import {
  BENCHES,
  BUTTERFLY_SPOTS,
  FLOWER_BEDS,
  GARDEN,
  POND,
  WELL,
  FUND_BOX,
  FESTIVAL_STAGE,
  FESTIVAL_TABLE,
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
  doorOf,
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
  { x: 388, y: 328, w: 16, h: 12 },
  { x: 80, y: 328, w: 16, h: 24 },
  { x: 80, y: 340, w: 226, h: 12 },
  { x: 488, y: 328, w: 16, h: 24 },
  { x: 334, y: 340, w: 170, h: 12 },
  { x: 372, y: 156, w: 16, h: 36 },
  { x: 204, y: 188, w: 16, h: 6 },
];

/**
 * 문 앞 짧은 길이 막대기처럼 보이지 않게 덧대는 땅.
 * 문 앞에는 넓은 앞마당을, 큰길과 만나는 곳에는 살짝 벌어진 어귀를 둔다.
 */
const DOOR_YARDS: Rect[] = buildings.flatMap((b) => {
  const d = doorOf(b);
  return [{ x: d.x - 14, y: d.y, w: 28, h: 8 }];
});
const ROAD_MOUTHS: Rect[] = DOOR_PATHS.filter((p) => p.w < 24 && p.y < ROAD_H.y && p.y + p.h >= ROAD_H.y).map((p) => ({ x: p.x - 4, y: ROAD_H.y - 4, w: p.w + 8, h: 4 }));
const ALL_PATHS: Rect[] = [ROAD_H, ROAD_V, ...DOOR_PATHS, ...DOOR_YARDS, ...ROAD_MOUTHS];

/** 문 앞에서 띄우는 안내. 외출 중인 집은 두드리기만 할 수 있다. */
const doorPrompt = (b: Building) => (b.away ? "문 두드리기" : "들어가기");

/** Where each building's name board sits, as an offset from its top edge. */
const LABEL_OFFSET: Record<Building["style"], number> = {
  dome: 14,
  cottage: 16,
  toast: 18,
  scarf: 18,
  factory: 12,
  academy: 20,
  cabin: 16,
  villa: 14,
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
  const paths = ALL_PATHS;
  // Fill, outline, then repaint every interior so outlines only remain where a
  // path meets grass, and add the pebble texture last.
  ctx.fillStyle = C.dirt;
  for (const p of paths) ctx.fillRect(p.x, p.y, p.w, p.h);
  for (const p of paths) drawPathEdge(ctx, p);
  ctx.fillStyle = C.dirt;
  for (const p of paths) ctx.fillRect(p.x + 1, p.y + 1, p.w - 2, p.h - 2);
  for (const p of paths) drawDirt(ctx, { x: p.x + 1, y: p.y + 1, w: p.w - 2, h: p.h - 2 }, rand);
  drawPlaza(ctx, PLAZA.cx, PLAZA.cy, PLAZA.r);
  // 밭은 작물이 자란 단계에 따라 달라서 게임 루프에서 그린다.
  for (const bed of FLOWER_BEDS) drawFlowerBed(ctx, bed);
  drawPond(ctx, POND);

  const busy: Rect[] = [...paths, GARDEN, POND, WELL, FUND_BOX, ...BENCHES, ...FLOWER_BEDS, ...buildings, { x: PLAZA.cx - PLAZA.r, y: PLAZA.cy - PLAZA.r, w: PLAZA.r * 2, h: PLAZA.r * 2 }];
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
  { sortY: FUND_BOX.y + FUND_BOX.h, draw: (ctx: CanvasRenderingContext2D) => drawFundBox(ctx, FUND_BOX) },
  { sortY: WELL.y + WELL.h, draw: (ctx: CanvasRenderingContext2D) => drawWell(ctx, WELL) },
  ...BENCHES.map((r) => ({ sortY: r.y + r.h, draw: (ctx: CanvasRenderingContext2D) => drawBench(ctx, r.x, r.y) })),
  ...LAMPS.map((l) => ({ sortY: l.y, draw: (ctx: CanvasRenderingContext2D) => drawLamp(ctx, l.x, l.y) })),
];

/** 마을에 평소처럼 서 있는 주민. 축제 장면에서는 광장으로 모인다. */
const NPC_OBJECTS: Drawable[] = NPCS.map((n) => ({ sortY: n.y, draw: (ctx: CanvasRenderingContext2D) => drawNpc(ctx, n.look, n.x, n.y, n.tone) }));

/** 축제 장면의 암전과 엔딩 문구가 이어지는 시간(초). */
const CURTAIN_SECONDS = 0.9;
const FINALE_SECONDS = 5;

function facingOf(dx: number, dy: number, prev: Facing): Facing {
  if (dx < 0) return "left";
  if (dx > 0) return "right";
  if (dy < 0) return "up";
  if (dy > 0) return "down";
  return prev;
}

/** 일하는 장면과 날짜 연출의 길이(초). */
const WORK_SECONDS = 3.5;
const DAY_SECONDS = 4.2;
/** 업적 알림이 떠 있는 시간(초). */
const TOAST_SECONDS = 3;

/** 걷는 동안 진행을 저장하는 간격(밀리초). */
const AUTOSAVE_MS = 3000;

/** 장소를 옮길 때 암전이 이어지는 시간(초). 가운데 시점에 장소가 바뀐다. */
const FADE_SECONDS = 0.7;

/** 방 그림을 화면 가운데에 놓는 위치. */
const ROOM_OFF_X = Math.round((VIEW_W - ROOM_W) / 2);
const ROOM_OFF_Y = Math.round((VIEW_H - ROOM_H) / 2) - 6;

const HOME = buildings.find((b) => b.id === "cloid-home")!;

type Scene =
  | { kind: "title"; sel: number }
  | { kind: "confirm"; sel: number }
  | { kind: "settings"; sel: number }
  | { kind: "opening"; state: OpeningState }
  | { kind: "walk" }
  | { kind: "book" }
  | { kind: "fade"; elapsed: number; to: Place; swapped: boolean }
  | { kind: "menu"; title: string; body: string; options: Option[]; sel: number; building: Building | null; speaker?: NpcLook; /** 마을 축제 모금함 대화창이면 true. */ fund?: boolean }
  | { kind: "work"; job: JobId; title: string; building: Building | null; elapsed: number; next: Stats }
  | { kind: "result"; job: JobId; title: string; building: Building | null; pay: number; drain: number }
  | { kind: "day"; building: Building; elapsed: number; applied: boolean }
  | { kind: "curtain"; elapsed: number; started: boolean }
  | { kind: "finale"; elapsed: number };

const MOBILE_DIRECTIONS = [
  { code: "ArrowUp", label: "위", symbol: "▲", position: "col-start-2" },
  { code: "ArrowLeft", label: "왼쪽", symbol: "◀", position: "col-start-1 row-start-2" },
  { code: "ArrowDown", label: "아래", symbol: "▼", position: "col-start-2 row-start-2" },
  { code: "ArrowRight", label: "오른쪽", symbol: "▶", position: "col-start-3 row-start-2" },
] as const;

const mobileButtonClass = "rounded border-2 border-[#59391f] bg-[#f3d699] font-bold text-[#422b1d] active:bg-[#d9aa63]";

export function VillageGame() {
  const [mobileMode, setMobileMode] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);
  const touchKeysRef = useRef(new Map<number, string>());
  const pressMobileRef = useRef<(code: string, pointerId?: number) => void>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const viewport = viewportRef.current;
    if (!canvas || !ctx || !viewport) return;

    const ground = buildGround();
    const groundCtx = ground.getContext("2d")!;
    /** 땅 그림에 지금 그려 둔 작물 단계. 달라지면 밭만 다시 그린다. */
    let shownCrop = -1;
    let titleImage: HTMLImageElement | null = null;
    const titleImg = new Image();
    titleImg.onload = () => (titleImage = titleImg);
    titleImg.src = TITLE_IMAGE;
    const frame = document.createElement("canvas");
    frame.width = VIEW_W;
    frame.height = VIEW_H;
    const fctx = frame.getContext("2d")!;

    let scale = 1; // device pixels per logical pixel
    const resize = () => {
      const fit = Math.min(viewport.clientWidth / VIEW_W, viewport.clientHeight / VIEW_H);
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
    const viewportObserver = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resize);
    viewportObserver?.observe(viewport);
    window.addEventListener("resize", resize);

    let items: string[] = [];
    let upgrades: Upgrades = NEW_UPGRADES;
    const look = () => ({ scarf: stats.scarf, hat: items.includes("hat"), badge: items.includes("badge") });
    let room = buildRoom(items);
    let place: Place = "village";
    let player: Vec = PLAYER_START;
    const pressed = new Set<string>();
    const touchKeys = touchKeysRef.current;
    const clearInput = () => {
      pressed.clear();
      touchKeys.clear();
    };
    let stats: Stats = INITIAL_STATS;
    let facing: Facing = "down";
    let achievements: string[] = [];
    let social: Social = NEW_SOCIAL;
    let festival: Festival = NEW_FESTIVAL;
    /** 축제 장면이 진행 중이면 true. 주민이 광장에 모여 있다. 저장하지 않는다. */
    let show = false;
    /** 식구가 된 강아지의 지금 위치. 식구가 되기 전이나 방 안에서는 null. 저장하지 않는다. */
    let pup: PupState | null = null;
    /** 강아지를 쓰다듬은 횟수(이번 방문). */
    let petCount = 0;
    /** 이어서 보여 줄 대사. 대화창을 닫으면 다음 줄이 뜬다. */
    let dialogQueue: DialogLine[] = [];
    const showLine = (line: DialogLine) => {
      scene = { kind: "menu", title: line.title, body: line.body, options: [], sel: 0, building: null, speaker: line.speaker };
    };
    const startCurtain = () => {
      clearInput();
      scene = { kind: "curtain", elapsed: 0, started: false };
    };
    const startFinale = () => {
      dialogQueue = [];
      audio.sfx("pay");
      scene = { kind: "finale", elapsed: 0 };
    };
    const tellStory = (lines: DialogLine[]) => {
      dialogQueue = lines.slice(1);
      showLine(lines[0]);
    };
    /** 아직 보여 주지 않은 업적 알림. 맨 앞 하나만 화면에 뜬다. */
    const toasts: { title: string; age: number }[] = [];
    let scene: Scene = { kind: "title", sel: 0 };
    /** 주민마다 이번 방문에서 말을 건 횟수. 저장하지 않는다. */
    const talkCount = new Map<string, number>();

    preloadPortraits();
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
      if (!playing()) return;
      for (const a of newlyUnlocked({ stats, items, upgrades, social, festival }, achievements)) {
        achievements = [...achievements, a.id];
        toasts.push({ title: a.title, age: 0 });
      }
      if (store) writeSave(store, { v: 2, stats, place, player, facing, achievements, social, items, upgrades, festival });
    };

    const startGame = (data: SaveData) => {
      stats = data.stats;
      place = data.place;
      player = data.player;
      facing = data.facing;
      achievements = data.achievements;
      social = data.social;
      items = data.items;
      upgrades = data.upgrades;
      festival = data.festival;
      show = false;
      room = buildRoom(items);
      toasts.length = 0;
      pup = null;
      petCount = 0;
      dialogQueue = [];
      clearInput();
      scene = { kind: "walk" };
      persist();
      // 3단계를 채우고 장면을 보기 전에 닫았다면 이어서 보여 준다.
      if (isFestivalOpen(festival) && !festival.seen && place === "village") startCurtain();
    };

    const beginOpening = () => {
      clearInput();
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
        if (store) clearSave(store);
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
      if (hidden) {
        clearInput();
        persist();
      }
    };
    window.addEventListener("pagehide", persist);
    document.addEventListener("visibilitychange", onHide);

    /** 말을 걸 수 있는 거리에 강아지가 있는지. 식구가 된 뒤에는 곁을 따라다니는 강아지다. */
    const pupTarget = () => {
      if (place !== "village") return false;
      // 따라다니는 강아지는 늘 곁에 있으니, 연못이나 밭 앞에서는 그쪽 일이 먼저다.
      if (social.pet === "adopted") return pup !== null && Math.hypot(pup.x - player.x, pup.y - player.y) <= 24 && !nearPond(player) && !nearGarden(player) && !nearFundBox(player);
      return pupStray(social, stats.day) && nearPup(player);
    };

    const openMenu = (building: Building, body = greetingOf(building)) => {
      scene = { kind: "menu", title: building.name, body, options: optionsOf(stats, building, unowned(items), upgrades), sel: 0, building, speaker: HOST_OF[building.id] };
    };

    const openFund = (body = fundGreeting(festival)) => {
      scene = { kind: "menu", title: "마을 축제 모금함", body, options: fundOptions(festival), sel: 0, building: null, fund: true };
    };

    const choose = (menu: Extract<Scene, { kind: "menu" }>) => {
      if (menu.fund) {
        const option = menu.options[menu.sel];
        if (option.id === "donate") {
          const r = donate(stats, festival);
          if (r.ok) {
            stats = r.stats;
            festival = r.festival;
            persist();
            audio.sfx("buy");
            if (isFestivalOpen(festival)) startCurtain();
            else openFund(r.message);
          } else {
            audio.sfx("deny");
            openFund(r.message);
          }
        } else {
          audio.sfx("close");
          scene = { kind: "walk" };
        }
        return;
      }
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
        const r = work(stats, building.id, upgrades.battery);
        if (r.ok) {
          audio.sfx("select");
          scene = { kind: "work", job: building.id, title: jobTitle(building.id, stats), building, elapsed: 0, next: r.stats };
        } else {
          deny(r.message);
        }
      } else if (option.id === "recharge") {
        audio.sfx("recharge");
        scene = { kind: "day", building, elapsed: 0, applied: false };
      } else if (option.id === "upgrade" && option.kind) {
        const r = buyUpgrade(stats, upgrades, option.kind);
        if (r.ok) {
          stats = r.stats;
          upgrades = r.upgrades;
          persist();
          audio.sfx("buy");
          openMenu(building, r.message);
        } else {
          deny(r.message);
        }
      } else if (option.id === "buy-item" && option.item) {
        const r = buyItem(stats, items, option.item);
        if (r.ok) {
          stats = r.stats;
          items = r.items;
          room = buildRoom(items);
          persist();
          audio.sfx("buy");
          const bought = itemById(option.item);
          openMenu(building, `${bought?.line ?? "샀다."}${bought?.wear ? "" : " 방에 가 보자."}`);
        } else {
          deny(r.message);
        }
      } else if (option.id === "buy") {
        const r = buyScarf(stats);
        if (r.ok) {
          stats = r.stats;
          persist();
          audio.sfx("buy");
          openMenu(building, "스카프를 샀다. 퇴사 기념 사치치고 제법 어울린다.");
        } else {
          deny(r.message);
        }
      }
    };

    const handleInput = (e: Pick<KeyboardEvent, "code" | "repeat" | "preventDefault">, pointerId?: number) => {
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
      if (scene.kind === "book") {
        if (e.code === "KeyJ" || e.code === "Escape" || e.code === "Space" || e.code === "KeyE") {
          e.preventDefault();
          if (!e.repeat) {
            audio.sfx("close");
            scene = { kind: "walk" };
          }
        }
        return;
      }
      if (e.code === "KeyJ" && scene.kind === "walk") {
        if (!e.repeat) {
          audio.sfx("open");
          clearInput();
          scene = { kind: "book" };
        }
        return;
      }
      const confirm = e.code === "Space" || e.code === "KeyE";
      if (confirm || e.code === "Escape") {
        if (confirm) e.preventDefault();
        if (e.repeat) return;
        if (scene.kind === "walk") {
          if (!confirm) return;
          if (place === "room") {
            const spot = nearSpot(player);
            if (spot) {
              audio.sfx("open");
              if (spot.id === "dock") openMenu(HOME);
              else scene = { kind: "menu", title: "클로이드의 방", body: spot.line, options: [], sel: 0, building: null };
            }
            return;
          }
          const building = buildingAtDoor(player);
          if (building?.away) {
            audio.sfx("deny");
            scene = { kind: "menu", title: building.name, body: awayLineOf(building), options: [], sel: 0, building: null };
            return;
          }
          if (building?.id === "cloid-home") {
            audio.sfx("open");
            scene = { kind: "fade", elapsed: 0, to: "room", swapped: false };
          } else if (building) {
            audio.sfx("open");
            openMenu(building);
          } else {
            const npc = nearNpc(player);
            if (npc && breadGiftDue(social, stats.day, npc.id)) {
              // 2일 차부터 이순채 사장님이 식빵을 선물한다.
              social = { ...social, pet: "bread" };
              audio.sfx("pay");
              toasts.push({ title: "식빵을 받았다", age: 0 });
              persist();
              tellStory(breadGiftLines());
            } else if (npc) {
              const talks = talkCount.get(npc.id) ?? 0;
              talkCount.set(npc.id, talks + 1);
              const r = talk(social, npc.id, lineOf(npc, talks));
              social = r.social;
              if (r.reward > 0) {
                stats = { ...stats, money: stats.money + r.reward };
                audio.sfx("pay");
              } else {
                audio.sfx("open");
              }
              persist();
              const hearts = "♥".repeat(social.affinity[npc.id] ?? 0) + "♡".repeat(MAX_AFFINITY - (social.affinity[npc.id] ?? 0));
              const title = r.reward > 0 ? `${npc.name}  ${hearts}  +${r.reward}원` : `${npc.name}  ${hearts}`;
              scene = { kind: "menu", title, body: r.line, options: [], sel: 0, building: null, speaker: npc.look };
            } else if (pupTarget()) {
              if (social.pet === "adopted") {
                audio.sfx("open");
                tellStory([petLine(petCount++)]);
              } else {
                const met = meetPup(social.pet);
                social = { ...social, pet: met.pet };
                audio.sfx(met.pet === "adopted" ? "pay" : "open");
                persist();
                tellStory(met.lines);
              }
            } else if (nearFundBox(player)) {
              audio.sfx("open");
              openFund();
            } else if (nearPond(player)) {
              // 연못 앞에서 낚싯대를 드리운다. 무엇이 걸릴지는 시작할 때 정해진다.
              const r = work(stats, "fishing", upgrades.battery);
              if (r.ok) {
                audio.sfx("select");
                scene = { kind: "work", job: "fishing", title: JOBS.fishing.title, building: null, elapsed: 0, next: r.stats };
              } else {
                audio.sfx("deny");
                scene = { kind: "menu", title: "연못", body: r.message, options: [], sel: 0, building: null };
              }
            } else if (nearGarden(player)) {
              // 건물이 아니라 밭 앞에서 바로 일을 시작한다.
              const r = work(stats, "garden", upgrades.battery);
              if (r.ok) {
                audio.sfx("select");
                scene = { kind: "work", job: "garden", title: jobTitle("garden", stats), building: null, elapsed: 0, next: r.stats };
              } else {
                audio.sfx("deny");
                scene = { kind: "menu", title: "보리의 밭", body: r.message, options: [], sel: 0, building: null, speaker: "resident" };
              }
            }
          }
        } else if (scene.kind === "menu") {
          if (show && e.code === "Escape") {
            // 건너뛰기: 남은 대사를 접고 바로 엔딩으로 간다.
            startFinale();
          } else if (confirm && scene.options.length > 0) {
            choose(scene);
          } else if (dialogQueue.length > 0) {
            audio.sfx("open");
            showLine(dialogQueue.shift()!);
          } else if (show) {
            startFinale();
          } else {
            audio.sfx("close");
            scene = { kind: "walk" };
          }
        } else if (scene.kind === "result") {
          audio.sfx("select");
          if (scene.building) openMenu(scene.building, "오늘도 자본주의에 한 걸음 더 가까워졌다.");
          else scene = { kind: "walk" };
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
      if (pointerId === undefined) pressed.add(e.code);
      else touchKeys.set(pointerId, e.code);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.ctrlKey && !e.metaKey && !e.altKey) handleInput(e);
    };
    pressMobileRef.current = (code, pointerId) => {
      handleInput({ code, repeat: false, preventDefault: () => {} }, pointerId);
    };
    const onKeyUp = (e: KeyboardEvent) => pressed.delete(e.code);
    const onBlur = clearInput;
    // 개발용: 검증을 위해 클로이드를 원하는 좌표로 옮긴다. 예) dispatchEvent(new CustomEvent("village:teleport", { detail: { x, y } }))
    const onTeleport = (e: Event) => {
      if (process.env.NODE_ENV !== "production") player = (e as CustomEvent<Vec>).detail;
    };
    window.addEventListener("village:teleport", onTeleport);
    if (process.env.NODE_ENV !== "production") (window as unknown as { __audio?: typeof audio }).__audio = audio;
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    /** 화면 색에 쓰는 배터리 값. 실제 값을 따라 천천히 움직여 색이 부드럽게 바뀐다. */
    let shownBattery = stats.battery;
    let moving = false;
    let animTime = 0;
    let last = performance.now();
    let raf = 0;

    const render = (t: number) => {
      const camX = Math.round(Math.min(Math.max(player.x - VIEW_W / 2, 0), MAP_WIDTH - VIEW_W));
      const camY = Math.round(Math.min(Math.max(player.y - 14 - VIEW_H / 2, 0), MAP_HEIGHT - VIEW_H));

      fctx.setTransform(1, 0, 0, 1, 0, 0);
      if (scene.kind === "title" || scene.kind === "confirm" || scene.kind === "settings") {
        drawTitleImage(ctx, titleImage);
        // 벚꽃잎만 투명한 프레임에 그려 그림 위에 얹는다.
        fctx.clearRect(0, 0, VIEW_W, VIEW_H);
        drawPetals(fctx, t / 1000);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(frame, 0, 0, canvas.width, canvas.height);
        drawTitle(ctx, scale, scene.kind === "title" ? scene.sel : -1, saved !== null);
        drawSpeaker(ctx, scale, audio.isMuted(), VIEW_W - 22);
        if (scene.kind === "confirm") {
          drawDialog(ctx, scale, "새 게임", "처음부터 다시 시작할까요? 지금 진행은 사라져요", t, ["취소", "처음부터 시작"], scene.sel);
        } else if (scene.kind === "settings") {
          drawSettings(ctx, scale, scene.sel, audio.isMusicOn(), audio.isSfxOn());
        }
        return;
      }
      if (scene.kind === "opening") {
        drawOpeningBackdrop(fctx, OPENING_SCENES[scene.state.index].backdrop, openingImages);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(frame, 0, 0, canvas.width, canvas.height);
        drawOpeningOverlay(ctx, scale, scene.state, t);
        return;
      }
      const inRoom = place === "room";
      const offX = inRoom ? ROOM_OFF_X : -camX;
      const offY = inRoom ? ROOM_OFF_Y : -camY;
      if (inRoom) {
        fctx.fillStyle = "#1c1416";
        fctx.fillRect(0, 0, VIEW_W, VIEW_H);
        fctx.drawImage(room.base, offX, offY);
      } else {
        fctx.drawImage(ground, -camX, -camY);
      }
      fctx.setTransform(1, 0, 0, 1, offX, offY);
      if (!inRoom) drawFestivalStage(fctx, FESTIVAL_STAGE, festival.stage);

      const px = Math.round(player.x);
      const py = Math.round(player.y);
      const playerObj: Drawable = {
        sortY: player.y,
        draw: (c) => {
          c.fillStyle = C.shadow;
          c.fillRect(px - 7, py - 2, 14, 3);
          const f = moving ? Math.floor(animTime / 0.16) % 2 : 0;
          c.drawImage(cloidSprite(facing, f, look()), px - CLOID_W / 2, py - CLOID_H + 1);
        },
      };
      if (inRoom) {
        const tableObj: Drawable = { sortY: TABLE.y + TABLE.h, draw: (c) => c.drawImage(room.front, 0, 0) };
        for (const o of [tableObj, playerObj].sort((a, b) => a.sortY - b.sortY)) o.draw(fctx);
      } else {
        drawPondMotion(fctx, POND, t / 1000);
        const pets: Drawable[] = [];
        if (pupStray(social, stats.day)) {
          // 길 잃은 강아지: 풀이 죽어 앉아 있다. 가끔 고개를 까딱인다.
          pets.push({ sortY: PUP_SPOT.y, draw: (c) => drawPup(c, PUP_SPOT.x, PUP_SPOT.y + (Math.floor(t / 600) % 4 === 0 ? 1 : 0), "left", 0, true) });
        } else if (pup) {
          const p = pup;
          pets.push({ sortY: p.y, draw: (c) => drawPup(c, Math.round(p.x), Math.round(p.y), p.facing, Math.floor(t / 160) % 2, !p.moving) });
        }
        const table: Drawable[] = festival.stage >= 2 ? [{ sortY: FESTIVAL_TABLE.y + FESTIVAL_TABLE.h, draw: (c) => drawFestivalTable(c, FESTIVAL_TABLE) }] : [];
        // 축제 장면에서는 주민이 광장 둘레에 모여 선다.
        const spots = gatherSpots(NPCS.length);
        const people: Drawable[] = show ? NPCS.map((n, i) => ({ sortY: spots[i].y, draw: (c) => drawNpc(c, n.look, spots[i].x, spots[i].y, n.tone) })) : NPC_OBJECTS;
        const objects = [...STATIC_OBJECTS, ...table, ...people, ...pets, playerObj].sort((a, b) => a.sortY - b.sortY);
        for (const o of objects) o.draw(fctx);
        drawFestivalOverhead(fctx, festival.stage, t / 1000);
        for (const s of SMOKE_FROM) drawSmoke(fctx, s.x, s.y, t / 1000);
        BUTTERFLY_SPOTS.forEach((s, i) => drawButterfly(fctx, s.x, s.y, i, t / 1000));
      }

      if (!inRoom) {
        fctx.setTransform(1, 0, 0, 1, 0, 0);
        fctx.fillStyle = tintCss(tintOf(shownBattery));
        fctx.fillRect(0, 0, VIEW_W, VIEW_H);
        // 어두워지면 가로등과 집 창문에 불이 들어온다. 외출 중인 집은 불을 켜지 않는다.
        const light = lightOf(shownBattery);
        if (light > 0) {
          const flicker = 0.95 + Math.sin(t / 700) * 0.05;
          fctx.setTransform(1, 0, 0, 1, offX, offY);
          for (const l of LAMPS) drawGlow(fctx, l.x + 1, l.y - 20, 26, light * flicker);
          for (const b of buildings) {
            if (b.away) continue;
            for (const wx of [0.22, 0.78]) drawGlow(fctx, b.x + b.w * wx, b.y + b.h * 0.55, 18, light);
          }
          fctx.setTransform(1, 0, 0, 1, 0, 0);
        }
        if (festival.stage >= 2) {
          // 축제 등불은 낮에도 은은하게, 어두워지면 더 밝게 번진다.
          fctx.setTransform(1, 0, 0, 1, offX, offY);
          drawFestivalGlow(fctx, festival.stage, t / 1000, 0.35 + light * 0.65);
          fctx.setTransform(1, 0, 0, 1, 0, 0);
        }
      }
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(frame, 0, 0, canvas.width, canvas.height);

      // Name boards and UI text at device resolution so Hangul stays sharp.
      ctx.font = `bold ${Math.round(6 * scale)}px ${UI_FONT}`;
      for (const b of inRoom ? [] : buildings) {
        const textW = ctx.measureText(b.name).width / scale;
        const w = Math.ceil(textW) + 8;
        const cx = b.x + b.w / 2 - camX;
        const y = b.y + LABEL_OFFSET[b.style] - camY;
        board(ctx, scale, Math.round(cx - w / 2), y, w, 11);
        boardText(ctx, scale, b.name, Math.round(cx - w / 2) + w / 2, y + 5.5);
      }

      if (scene.kind === "walk") {
        const hint = "방향키 / WASD 이동  J 도감";
        ctx.font = `bold ${Math.round(6 * scale)}px ${UI_FONT}`;
        const hintW = Math.ceil(ctx.measureText(hint).width / scale) + 12;
        board(ctx, scale, 6, VIEW_H - 19, hintW, 13);
        boardText(ctx, scale, hint, 6 + hintW / 2, VIEW_H - 12.5);
        const spot = inRoom ? nearSpot(player) : null;
        const prompt = inRoom
          ? spot
            ? spot.id === "dock"
              ? "충전하기"
              : "살펴보기"
            : null
          : buildingAtDoor(player)
            ? doorPrompt(buildingAtDoor(player)!)
            : nearNpc(player)
              ? "말 걸기"
              : pupTarget()
                ? social.pet === "adopted"
                  ? "쓰다듬기"
                  : social.pet === "bread"
                    ? "빵 주기"
                    : "다가가기"
                : nearFundBox(player)
                ? "모금하기"
                : nearPond(player)
                ? "낚시하기"
                : nearGarden(player)
                  ? isHarvest(stats)
                    ? "수확하기"
                    : "밭 돌보기"
                  : null;
        if (prompt) drawBubble(ctx, scale, prompt, player.x + offX, player.y - 30 + offY);
      } else if (scene.kind === "menu") {
        drawDialog(ctx, scale, scene.title, scene.body, t, scene.options.map((o) => o.label), scene.sel, scene.speaker);
      } else if (scene.kind === "work") {
        drawWorkScene(ctx, scale, scene.title, scene.job, scene.elapsed / WORK_SECONDS, scene.elapsed, look());
      } else if (scene.kind === "result") {
        drawResult(ctx, scale, scene.title, scene.pay, scene.drain, look());
      }
      if (scene.kind === "book") {
        drawBook(ctx, scale, ACHIEVEMENTS.map((a) => ({ title: a.title, hint: a.hint, done: achievements.includes(a.id) })));
      }
      drawHud(ctx, scale, stats);
      drawSpeaker(ctx, scale, audio.isMuted());
      if (toasts.length > 0) drawToast(ctx, scale, toasts[0].title, toasts[0].age, TOAST_SECONDS);
      if (scene.kind === "fade") drawFade(ctx, scene.elapsed / FADE_SECONDS);
      if (scene.kind === "curtain") drawFade(ctx, scene.elapsed / CURTAIN_SECONDS);
      if (scene.kind === "finale") drawFinale(ctx, scale, scene.elapsed / FINALE_SECONDS, t);
      if (scene.kind === "day") drawDayTransition(ctx, scale, stats.day, scene.elapsed / DAY_SECONDS);
    };

    const tick = (t: number) => {
      const dt = Math.min((t - last) / 1000, 0.05);
      last = t;
      shownBattery += (stats.battery - shownBattery) * Math.min(1, dt * 3);
      if (stats.crop !== shownCrop) {
        shownCrop = stats.crop;
        drawGarden(groundCtx, GARDEN, shownCrop);
      }
      if (toasts.length > 0) {
        if (toasts[0].age === 0) audio.sfx("buy");
        toasts[0].age += dt;
        if (toasts[0].age >= TOAST_SECONDS) toasts.shift();
      }
      if (scene.kind === "opening") {
        const next = stepOpening(scene.state, dt);
        if (next === "done") endOpening();
        else scene = { kind: "opening", state: next };
      } else if (scene.kind === "work") {
        const elapsed = scene.elapsed + dt;
        if (elapsed >= WORK_SECONDS) {
          const drain = stats.battery - scene.next.battery;
          // 수확 보너스처럼 표의 급여와 다를 수 있어 실제로 늘어난 돈을 보여 준다.
          const pay = scene.next.money - stats.money;
          const caught = scene.job === "fishing" ? catchOfPay(pay) : undefined;
          const title = caught ? `${caught.name} 낚시` : jobTitle(scene.job, stats);
          stats = scene.next;
          persist();
          audio.sfx("pay");
          scene = { kind: "result", job: scene.job, title, building: scene.building, pay, drain };
        } else {
          scene = { ...scene, elapsed };
        }
      } else if (scene.kind === "day") {
        const elapsed = scene.elapsed + dt;
        const applied = scene.applied || elapsed / DAY_SECONDS >= 0.35;
        if (applied && !scene.applied) {
          stats = recharge(stats);
          social = { ...social, talked: [] };
          persist();
        }
        if (elapsed >= DAY_SECONDS) openMenu(scene.building, "오늘도 어찌저찌 살아냈다. 배터리 100%.");
        else scene = { ...scene, elapsed, applied };
      }
      if (scene.kind === "curtain") {
        const elapsed = scene.elapsed + dt;
        let started = scene.started;
        if (!started && elapsed >= CURTAIN_SECONDS / 2) {
          started = true;
          show = true;
          place = "village";
          player = { x: 320, y: 214 };
          facing = "up";
          moving = false;
        }
        if (elapsed >= CURTAIN_SECONDS) {
          audio.sfx("open");
          tellStory([
            { title: "마을 축제", body: "광장에 마을 사람들이 모였다. 등불이 켜지고 깃발이 흔들린다." },
            ...NPCS.map((n) => ({ title: n.name, body: festivalLineOf(n.id), speaker: n.look })),
            { title: "마을 축제", body: "모두가 웃고 있다. 클로이드는 오늘의 배터리 100%가 아깝지 않다고 생각했다." },
          ]);
        } else {
          scene = { kind: "curtain", elapsed, started };
        }
      } else if (scene.kind === "finale") {
        const elapsed = scene.elapsed + dt;
        if (elapsed >= FINALE_SECONDS) {
          show = false;
          festival = { ...festival, seen: true };
          persist();
          scene = { kind: "walk" };
        } else {
          scene = { kind: "finale", elapsed };
        }
      }
      if (scene.kind === "fade") {
        const elapsed = scene.elapsed + dt;
        let swapped = scene.swapped;
        if (!swapped && elapsed >= FADE_SECONDS / 2) {
          swapped = true;
          place = scene.to;
          if (place === "room") {
            player = { ...ROOM_START };
            facing = "up";
          } else {
            const door = doorOf(HOME);
            player = { x: door.x, y: door.y + 10 };
            facing = "down";
          }
          moving = false;
          persist();
        }
        scene = elapsed >= FADE_SECONDS ? { kind: "walk" } : { ...scene, elapsed, swapped };
      }
      const keys = touchKeys.size ? new Set([...pressed, ...touchKeys.values()]) : pressed;
      const input = scene.kind === "walk" ? directionFromKeys(keys) : { dx: 0, dy: 0 };
      moving = input.dx !== 0 || input.dy !== 0;
      if (moving) {
        player = step(player, input, dt, worldOf(place, items, festival.stage), speedFactor(upgrades.speed));
        facing = facingOf(input.dx, input.dy, facing);
        animTime += dt;
      }
      // 식구가 된 강아지는 마을에서 클로이드를 졸졸 따라다닌다. 방에는 데려가지 않는다.
      if (social.pet === "adopted" && place === "village" && playing()) {
        pup = followStep(pup ?? { x: player.x - 14, y: player.y, facing: "right", moving: false }, player, facing, dt);
      } else {
        pup = null;
      }
      if (scene.kind === "walk" && place === "room" && onDoorMat(playerBox(player))) {
        audio.sfx("close");
        scene = { kind: "fade", elapsed: 0, to: "village", swapped: false };
      }
      if (scene.kind === "walk" && t - lastSave >= AUTOSAVE_MS) persist();
      render(t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      viewportObserver?.disconnect();
      clearInput();
      pressMobileRef.current = null;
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

  const pressMobile = (event: PointerEvent<HTMLButtonElement>, code: string) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    pressMobileRef.current?.(code, event.pointerId);
  };
  const releaseMobile = (event: PointerEvent<HTMLDivElement>) => {
    touchKeysRef.current.delete(event.pointerId);
  };

  return (
    <div className="relative flex h-full w-full flex-col">
      <div className="flex shrink-0 justify-end px-2 py-1">
        <button
          type="button"
          aria-pressed={mobileMode}
          className={`${mobileButtonClass} min-h-11 px-3 text-sm aria-pressed:bg-[#d9aa63]`}
          onKeyDown={(event) => {
            if (event.code === "Space" || event.code === "Enter" || event.code === "NumpadEnter") {
              event.stopPropagation();
            }
          }}
          onClick={() => {
            touchKeysRef.current.clear();
            setMobileMode((enabled) => !enabled);
          }}
        >
          모바일 모드
        </button>
      </div>
      <div
        ref={viewportRef}
        className={`flex min-h-0 flex-1 items-center justify-center overflow-hidden ${mobileMode ? "landscape:ml-[calc(9.75rem+env(safe-area-inset-left))] landscape:mr-[calc(6rem+env(safe-area-inset-right))]" : ""}`}
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="클로이드밸리 마을. 방향키 또는 WASD로 클로이드를 움직입니다."
          className="block [image-rendering:pixelated]"
          width={VIEW_W}
          height={VIEW_H}
        />
      </div>
      {mobileMode && (
        <div
          role="group"
          aria-label="모바일 조작"
          className="mx-auto flex w-full max-w-lg shrink-0 touch-none select-none [-webkit-touch-callout:none] [-webkit-user-select:none] items-center justify-between gap-4 px-4 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] landscape:pointer-events-none landscape:absolute landscape:inset-x-0 landscape:inset-y-[3.25rem_0] landscape:max-w-none landscape:pl-[max(0.5rem,env(safe-area-inset-left))] landscape:pr-[max(0.5rem,env(safe-area-inset-right))]"
          onContextMenu={(event) => event.preventDefault()}
          onPointerUp={releaseMobile}
          onPointerCancel={releaseMobile}
          onLostPointerCapture={releaseMobile}
        >
          <div className="grid grid-cols-3 gap-1 landscape:pointer-events-auto">
            {MOBILE_DIRECTIONS.map(({ code, label, symbol, position }) => (
              <button
                key={code}
                type="button"
                aria-label={label}
                className={`${mobileButtonClass} ${position} size-12 landscape:size-11`}
                onPointerDown={(event) => pressMobile(event, code)}
              >
                {symbol}
              </button>
            ))}
          </div>
          <button
            type="button"
            className={`${mobileButtonClass} min-h-12 px-4 text-sm landscape:pointer-events-auto`}
            onPointerDown={(event) => pressMobile(event, "Space")}
            onClick={(event) => {
              if (event.detail === 0) pressMobileRef.current?.("Space");
            }}
          >
            스페이스
          </button>
        </div>
      )}
    </div>
  );
}
