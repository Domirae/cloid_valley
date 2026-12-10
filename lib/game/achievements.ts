import { FESTIVAL_DONE, type Festival } from "@/lib/game/festival";
import { MAX_AFFINITY, FAVORS, type Social } from "@/lib/game/favors";
import type { Stats } from "@/lib/game/loop";
import { SHOP_ITEMS } from "@/lib/game/shop";
import { UPGRADE_KINDS, UPGRADE_SPECS, type Upgrades } from "@/lib/game/upgrades";

/** 업적 조건이 보는 게임 상태. */
export type Progress = { stats: Stats; items: readonly string[]; upgrades: Upgrades; social: Social; festival: Festival };

export type Achievement = {
  id: string;
  title: string;
  /** 도감에서 달성 조건을 알려 주는 한 줄. */
  hint: string;
  /** 지금 상태가 이 업적의 조건을 채웠는지. 상태만 보고 판단한다. */
  met: (p: Progress) => boolean;
};

export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: "first-charge", title: "첫 충전", hint: "처음으로 집에서 충전해 다음 날을 맞는다", met: ({ stats: s }) => s.day >= 2 },
  { id: "money-100", title: "100원 모으기", hint: "소지금이 100원을 넘는다", met: ({ stats: s }) => s.money >= 100 },
  { id: "first-scarf", title: "첫 스카프", hint: "스카프 가게에서 빨간 스카프를 산다", met: ({ stats: s }) => s.scarf },
  { id: "new-friend", title: "새 식구", hint: "길 잃은 강아지에게 식빵을 주어 식구로 맞는다", met: ({ social }) => social.pet === "adopted" },
  { id: "day-7", title: "7일 차", hint: "7일 차를 맞이한다", met: ({ stats: s }) => s.day >= 7 },
  {
    id: "room-done",
    title: "방 꾸미기 완성",
    hint: "스카프 가게의 방 소품을 모두 산다",
    met: ({ items }) => SHOP_ITEMS.every((i) => items.includes(i.id)),
  },
  {
    id: "full-upgrade",
    title: "풀 업그레이드",
    hint: "공장에서 모든 업그레이드를 끝까지 올린다",
    met: ({ upgrades }) => UPGRADE_KINDS.every((k) => upgrades[k] >= UPGRADE_SPECS[k].prices.length),
  },
  {
    id: "good-neighbor",
    title: "마을의 해결사",
    hint: "주민의 부탁을 모두 들어준다",
    met: ({ social }) => FAVORS.every((f) => social.favors[f.giver] === "done"),
  },
  {
    id: "best-friend",
    title: "절친 탄생",
    hint: "주민 한 명과 호감도를 최대로 올린다",
    met: ({ social }) => Object.values(social.affinity).some((n) => n >= MAX_AFFINITY),
  },
  {
    id: "festival-start",
    title: "축제 준비 시작",
    hint: "마을 축제 모금함에 처음으로 기부한다",
    met: ({ festival }) => festival.stage >= 1,
  },
  {
    id: "festival-done",
    title: "클로이드밸리 축제",
    hint: "모금을 모두 채워 광장에서 축제를 연다",
    met: ({ festival }) => festival.stage >= FESTIVAL_DONE,
  },
];

/** 이미 얻은 업적에 더해, 지금 상태로 새로 달성한 업적을 돌려준다. */
export function newlyUnlocked(progress: Progress, owned: readonly string[]): Achievement[] {
  return ACHIEVEMENTS.filter((a) => !owned.includes(a.id) && a.met(progress));
}

/** 알려진 업적만 남기고 중복을 없앤다. 저장 데이터를 읽을 때 쓴다. */
export function cleanOwned(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const known = new Set(ACHIEVEMENTS.map((a) => a.id));
  return [...new Set(raw.filter((id): id is string => typeof id === "string" && known.has(id)))];
}
