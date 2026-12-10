import type { Vec } from "@/lib/game/movement";
import { SHOP_ITEMS } from "@/lib/game/shop";
import { intersects, type Rect, type World } from "@/lib/game/village";

/** 클로이드의 방. 화면(400x240)보다 작아서 카메라 없이 가운데에 고정해 그린다. */
export const ROOM_W = 176;
export const ROOM_H = 128;

export const BED: Rect = { x: 8, y: 50, w: 44, h: 30 };
export const DOCK: Rect = { x: 124, y: 46, w: 36, h: 22 };
export const TABLE: Rect = { x: 126, y: 92, w: 28, h: 16 };
const WALL: Rect = { x: 0, y: 0, w: ROOM_W, h: 46 };

export const ROOM_WORLD: World = { width: ROOM_W, height: ROOM_H, solids: [WALL, BED, DOCK, TABLE] };

/** 산 소품의 영역까지 장애물로 더한 방. */
export function roomWorldOf(items: readonly string[]): World {
  const extra = SHOP_ITEMS.filter((i) => i.solid && items.includes(i.id)).map((i) => i.solid!);
  return extra.length ? { ...ROOM_WORLD, solids: [...ROOM_WORLD.solids, ...extra] } : ROOM_WORLD;
}

/** 문 매트: 밟으면 마을로 나간다. */
export const ROOM_DOOR_MAT: Rect = { x: 72, y: 116, w: 32, h: 12 };

/** 들어왔을 때 서는 자리. 문 매트 바로 위라 들어오자마자 나가지 않는다. */
export const ROOM_START: Vec = { x: 88, y: 104 };

export type RoomSpotId = "dock" | "bed" | "shelf" | "window";

/** 가까이 가서 살펴볼 수 있는 곳. (x, y)는 서 있을 자리의 중심. */
export const ROOM_SPOTS: { id: RoomSpotId; x: number; y: number; line: string }[] = [
  { id: "dock", x: 142, y: 74, line: "" },
  { id: "bed", x: 30, y: 86, line: "푹신해 보이지만, 클로이드는 서서 충전하는 편이 편해요." },
  { id: "shelf", x: 77, y: 52, line: "LG 가전 사용 설명서가 빼곡해요. 전부 외우고 있답니다." },
  { id: "window", x: 112, y: 52, line: "창밖으로 벚꽃잎이 흩날려요. 오늘도 좋은 하루가 될 것 같아요." },
];

const REACH_X = 24;
const REACH_Y = 16;

/** 곁에 선 살필 곳. 여럿이면 가장 가까운 곳. */
export function nearSpot(p: Vec) {
  let best: (typeof ROOM_SPOTS)[number] | null = null;
  let bestD = Infinity;
  for (const s of ROOM_SPOTS) {
    if (Math.abs(p.x - s.x) > REACH_X || Math.abs(p.y - s.y) > REACH_Y) continue;
    const d = Math.hypot(p.x - s.x, p.y - s.y);
    if (d < bestD) {
      best = s;
      bestD = d;
    }
  }
  return best;
}

export function onDoorMat(box: Rect) {
  return intersects(box, ROOM_DOOR_MAT);
}
