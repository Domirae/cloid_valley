import type { Facing } from "@/lib/game/art";
import { INITIAL_STATS, type Stats } from "@/lib/game/loop";
import { playerBox, type Vec } from "@/lib/game/movement";
import { MAP_HEIGHT, MAP_WIDTH, PLAYER_START, overlapsSolid } from "@/lib/game/village";

export const SAVE_KEY = "cloidvalley.save";

export type SaveData = { v: 1; stats: Stats; player: Vec; facing: Facing };

export type SaveStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const FACINGS: readonly string[] = ["down", "up", "left", "right"];

export const NEW_GAME: SaveData = { v: 1, stats: INITIAL_STATS, player: PLAYER_START, facing: "down" };

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const isCount = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0;

/** 읽을 수 없거나 앞뒤가 맞지 않는 저장 데이터는 null로 돌려 이어하기를 막는다. */
export function parseSave(raw: string): SaveData | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isObject(data) || data.v !== 1 || !isObject(data.stats) || !isObject(data.player)) return null;
  const { day, money, battery, scarf, choreDone } = data.stats;
  const { x, y } = data.player;
  if (!isCount(day) || day < 1 || !isCount(money)) return null;
  if (typeof battery !== "number" || !Number.isFinite(battery) || battery < 0 || battery > 100) return null;
  if (typeof scarf !== "boolean" || typeof choreDone !== "boolean") return null;
  if (typeof x !== "number" || typeof y !== "number" || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  if (x < 0 || x > MAP_WIDTH || y < 0 || y > MAP_HEIGHT) return null;
  if (typeof data.facing !== "string" || !FACINGS.includes(data.facing)) return null;
  // 지도가 바뀌어 장애물 안에 놓인 위치는 시작 위치로 되돌린다.
  const player = overlapsSolid(playerBox({ x, y })) ? PLAYER_START : { x, y };
  return { v: 1, stats: { day, money, battery, scarf, choreDone }, player, facing: data.facing as Facing };
}

export function loadSave(storage: SaveStorage): SaveData | null {
  try {
    const raw = storage.getItem(SAVE_KEY);
    return raw === null ? null : parseSave(raw);
  } catch {
    return null;
  }
}

export function writeSave(storage: SaveStorage, data: SaveData) {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // 저장소를 쓸 수 없어도 게임은 계속된다.
  }
}

export function clearSave(storage: SaveStorage) {
  try {
    storage.removeItem(SAVE_KEY);
  } catch {
    // 위와 같다.
  }
}
