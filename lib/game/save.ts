import { cleanOwned } from "@/lib/game/achievements";
import type { Facing } from "@/lib/game/art";
import { NEW_SOCIAL, cleanSocial, type Social } from "@/lib/game/favors";
import { NEW_FESTIVAL, cleanFestival, type Festival } from "@/lib/game/festival";
import { CROP_RIPE, INITIAL_STATS, type Stats } from "@/lib/game/loop";
import { playerBox, type Vec } from "@/lib/game/movement";
import { ROOM_START, roomWorldOf } from "@/lib/game/room";
import { NEW_UPGRADES, cleanUpgrades, type Upgrades } from "@/lib/game/upgrades";
import { cleanItems } from "@/lib/game/shop";
import { PLAYER_START, overlapsWorld, villageWorldOf, type World } from "@/lib/game/village";

export const SAVE_KEY = "cloidvalley.save";
/** 바로 직전의 읽을 수 있는 저장. 본 저장이 깨졌을 때 대신 읽는다. */
export const SAVE_BACKUP_KEY = "cloidvalley.save.bak";

export type Place = "village" | "room";

export type SaveData = { v: 2; stats: Stats; place: Place; player: Vec; facing: Facing; achievements: string[]; social: Social; items: string[]; upgrades: Upgrades; festival: Festival };

export type SaveStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const FACINGS: readonly string[] = ["down", "up", "left", "right"];

export const NEW_GAME: SaveData = { v: 2, stats: INITIAL_STATS, place: "village", player: PLAYER_START, facing: "down", achievements: [], social: NEW_SOCIAL, items: [], upgrades: NEW_UPGRADES, festival: NEW_FESTIVAL };

export function worldOf(place: Place, items: readonly string[] = [], festivalStage = 0): World {
  return place === "room" ? roomWorldOf(items) : villageWorldOf(festivalStage);
}

export function startOf(place: Place): Vec {
  return place === "room" ? ROOM_START : PLAYER_START;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const isCount = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0;

/**
 * 읽을 수 없거나 앞뒤가 맞지 않는 저장 데이터는 null로 돌려 이어하기를 막는다.
 * v1(장소 없음)은 마을에 있는 것으로 바꿔 읽는다. 이 변환은 지우지 않는다.
 * 지금 버전보다 새 저장은 읽지 않는다.
 */
export function parseSave(raw: string): SaveData | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isObject(data) || (data.v !== 1 && data.v !== 2) || !isObject(data.stats) || !isObject(data.player)) return null;
  const place: Place = data.v === 1 ? "village" : (data.place as Place);
  if (place !== "village" && place !== "room") return null;
  const { day, money, battery, scarf, choreDone } = data.stats;
  // gardenDone은 나중에 생긴 필드라 없으면 아직 안 한 것으로 읽는다.
  const gardenDone = data.stats.gardenDone ?? false;
  // crop도 마찬가지로 없으면 씨앗 단계로 읽는다.
  const crop = data.stats.crop ?? 0;
  const { x, y } = data.player;
  if (!isCount(day) || day < 1 || !isCount(money)) return null;
  if (typeof battery !== "number" || !Number.isFinite(battery) || battery < 0 || battery > 100) return null;
  if (typeof scarf !== "boolean" || typeof choreDone !== "boolean" || typeof gardenDone !== "boolean") return null;
  if (!isCount(crop) || crop > CROP_RIPE) return null;
  if (typeof x !== "number" || typeof y !== "number" || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  const items = cleanItems(data.items);
  const festival = cleanFestival(data.festival);
  const world = worldOf(place, items, festival.stage);
  if (x < 0 || x > world.width || y < 0 || y > world.height) return null;
  if (typeof data.facing !== "string" || !FACINGS.includes(data.facing)) return null;
  // 지도가 바뀌어 장애물 안에 놓인 위치는 그 장소의 시작 위치로 되돌린다.
  const player = overlapsWorld(world, playerBox({ x, y })) ? startOf(place) : { x, y };
  // achievements는 나중에 생긴 필드라 없어도 읽는다.
  return { v: 2, stats: { day, money, battery, scarf, choreDone, gardenDone, crop }, place, player, facing: data.facing as Facing, achievements: cleanOwned(data.achievements), social: cleanSocial(data.social), items, upgrades: cleanUpgrades(data.upgrades), festival };
}

export function loadSave(storage: SaveStorage): SaveData | null {
  try {
    for (const key of [SAVE_KEY, SAVE_BACKUP_KEY]) {
      const raw = storage.getItem(key);
      const parsed = raw === null ? null : parseSave(raw);
      if (parsed) return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function writeSave(storage: SaveStorage, data: SaveData) {
  try {
    const previous = storage.getItem(SAVE_KEY);
    if (previous !== null && parseSave(previous)) storage.setItem(SAVE_BACKUP_KEY, previous);
    storage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // 저장소를 쓸 수 없어도 게임은 계속된다.
  }
}

export function clearSave(storage: SaveStorage) {
  try {
    storage.removeItem(SAVE_KEY);
    storage.removeItem(SAVE_BACKUP_KEY);
  } catch {
    // 위와 같다.
  }
}
