import { NEW_SOCIAL, type Social } from "@/lib/game/favors";
import type { Stats } from "@/lib/game/loop";

export type Achievement = {
  id: string;
  title: string;
  /** 도감에서 달성 조건을 알려 주는 한 줄. */
  hint: string;
  /** 지금 상태가 이 업적의 조건을 채웠는지. 상태만 보고 판단한다. */
  met: (stats: Stats, social: Social) => boolean;
};

export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: "first-charge", title: "첫 충전", hint: "처음으로 집에서 충전해 다음 날을 맞는다", met: (s) => s.day >= 2 },
  { id: "money-100", title: "100원 모으기", hint: "소지금이 100원을 넘는다", met: (s) => s.money >= 100 },
  { id: "first-scarf", title: "첫 스카프", hint: "스카프 가게에서 빨간 스카프를 산다", met: (s) => s.scarf },
  { id: "new-friend", title: "새 식구", hint: "길 잃은 강아지에게 식빵을 주어 식구로 맞는다", met: (_s, social) => social.pet === "adopted" },
  { id: "day-7", title: "7일 차", hint: "7일 차를 맞이한다", met: (s) => s.day >= 7 },
];

/** 이미 얻은 업적에 더해, 지금 상태로 새로 달성한 업적을 돌려준다. */
export function newlyUnlocked(stats: Stats, owned: readonly string[], social: Social = NEW_SOCIAL): Achievement[] {
  return ACHIEVEMENTS.filter((a) => !owned.includes(a.id) && a.met(stats, social));
}

/** 알려진 업적만 남기고 중복을 없앤다. 저장 데이터를 읽을 때 쓴다. */
export function cleanOwned(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const known = new Set(ACHIEVEMENTS.map((a) => a.id));
  return [...new Set(raw.filter((id): id is string => typeof id === "string" && known.has(id)))];
}
