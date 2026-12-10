import type { Stats } from "@/lib/game/loop";
import type { Rect } from "@/lib/game/village";

/** 스카프 가게에서 파는 방 꾸미기 소품. 산 것은 클로이드의 방에 놓인다. */
export type ShopItem = {
  id: string;
  name: string;
  price: number;
  /** 방에서 통과할 수 없는 영역. 벽에 거는 물건처럼 걸어 다니는 데 방해가 안 되면 없다. */
  solid?: Rect;
  line: string;
  /** 방이 아니라 클로이드가 걸치는 물건. 사면 바로 착용한다. */
  wear?: boolean;
};

export const SHOP_ITEMS: readonly ShopItem[] = [
  { id: "hat", name: "노란 모자", price: 70, wear: true, line: "노란 모자를 썼어요. 햇살처럼 따뜻해 보여요!" },
  { id: "badge", name: "하트 배지", price: 30, wear: true, line: "하트 배지를 달았어요. 가슴이 두근두근해요." },
  { id: "wall-clock", name: "벽시계", price: 40, line: "벽시계를 걸었어요. 째깍째깍, 방이 한결 아늑해졌어요." },
  { id: "teddy", name: "곰인형", price: 60, solid: { x: 146, y: 108, w: 14, h: 10 }, line: "곰인형을 방 구석에 앉혔어요. 포근해 보여요!" },
  { id: "lamp", name: "스탠드", price: 90, solid: { x: 10, y: 100, w: 8, h: 8 }, line: "스탠드를 놓았어요. 방이 따뜻한 빛으로 물들어요." },
];

const IDS = new Set(SHOP_ITEMS.map((i) => i.id));

export function itemById(id: string) {
  return SHOP_ITEMS.find((i) => i.id === id);
}

/** 아직 사지 않은 소품. */
export function unowned(owned: readonly string[]): ShopItem[] {
  return SHOP_ITEMS.filter((i) => !owned.includes(i.id));
}

export type ItemOutcome = { ok: true; stats: Stats; items: string[] } | { ok: false; message: string };

export function buyItem(stats: Stats, owned: readonly string[], id: string): ItemOutcome {
  const item = itemById(id);
  if (!item) return { ok: false, message: "그런 물건은 없어요" };
  if (owned.includes(id)) return { ok: false, message: `이미 ${item.name}을(를) 가지고 있어요` };
  if (stats.money < item.price) return { ok: false, message: "돈이 조금 부족해요" };
  return { ok: true, stats: { ...stats, money: stats.money - item.price }, items: [...owned, id] };
}

/** 저장 데이터에서 알려진 소품만 남기고 중복을 없앤다. */
export function cleanItems(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((id): id is string => typeof id === "string" && IDS.has(id)))];
}
