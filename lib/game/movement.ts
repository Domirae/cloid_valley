import { VILLAGE_WORLD, overlapsWorld, type Rect, type World } from "@/lib/game/village";

export type Vec = { x: number; y: number };
export type Input = { dx: number; dy: number };

/** Pixels per second. */
export const SPEED = 72;

const KEY_DIRECTIONS: Record<string, Input> = {
  ArrowUp: { dx: 0, dy: -1 },
  KeyW: { dx: 0, dy: -1 },
  ArrowDown: { dx: 0, dy: 1 },
  KeyS: { dx: 0, dy: 1 },
  ArrowLeft: { dx: -1, dy: 0 },
  KeyA: { dx: -1, dy: 0 },
  ArrowRight: { dx: 1, dy: 0 },
  KeyD: { dx: 1, dy: 0 },
};

export function isMovementKey(code: string) {
  return code in KEY_DIRECTIONS;
}

/** Takes KeyboardEvent.code values so movement works regardless of keyboard layout or IME. */
export function directionFromKeys(pressed: ReadonlySet<string>): Input {
  let dx = 0;
  let dy = 0;
  for (const code of pressed) {
    const dir = KEY_DIRECTIONS[code];
    if (dir) {
      dx += dir.dx;
      dy += dir.dy;
    }
  }
  return { dx: Math.sign(dx), dy: Math.sign(dy) };
}

/** The player's position is the center of its wheel base; only the base collides. */
export function playerBox(p: Vec): Rect {
  return { x: p.x - 6, y: p.y - 4, w: 12, h: 4 };
}

/** Sprite extent around the position (18x28, drawn from y-27), kept fully on the map. */
const SPRITE_TOP = 27;
const SPRITE_HALF_WIDTH = 9;

function blocked(p: Vec, world: World) {
  return (
    p.x - SPRITE_HALF_WIDTH < 0 ||
    p.x + SPRITE_HALF_WIDTH > world.width ||
    p.y - SPRITE_TOP < 0 ||
    p.y > world.height ||
    overlapsWorld(world, playerBox(p))
  );
}

/** Moves each axis separately so the player slides along walls instead of sticking. */
export function step(p: Vec, input: Input, dt: number, world: World = VILLAGE_WORLD, speed = 1): Vec {
  const len = Math.hypot(input.dx, input.dy);
  if (len === 0) return p;
  const dist = SPEED * speed * Math.min(dt, 0.05);
  let next = p;
  const tryX = { x: next.x + (input.dx / len) * dist, y: next.y };
  if (!blocked(tryX, world)) next = tryX;
  const tryY = { x: next.x, y: next.y + (input.dy / len) * dist };
  if (!blocked(tryY, world)) next = tryY;
  return next;
}
