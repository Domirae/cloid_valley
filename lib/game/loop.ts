import { UPGRADE_KINDS, UPGRADE_SPECS, drainFor, nextPrice, type UpgradeKind, type Upgrades } from "@/lib/game/upgrades";
import type { ShopItem } from "@/lib/game/shop";
import type { Building } from "@/lib/game/village";

export type Stats = {
  day: number;
  money: number;
  battery: number;
  scarf: boolean;
  /** 주민의 집 집안일을 오늘 이미 했는지. 충전하면 초기화된다. */
  choreDone: boolean;
  /** 보리의 밭 돌보기를 오늘 이미 했는지. 충전하면 초기화된다. */
  gardenDone: boolean;
  /** 밭 작물이 자란 단계. 0은 씨앗이고, CROP_RIPE면 수확할 때가 된 것이다. */
  crop: number;
};

/** 밭을 이만큼 돌보면 작물이 다 자라고, 그다음 돌보기는 수확이 된다. */
export const CROP_RIPE = 3;
/** 수확하는 날 밭 돌보기 급여에 얹는 보너스. */
export const HARVEST_BONUS = 75;

export const INITIAL_STATS: Stats = { day: 1, money: 0, battery: 100, scarf: false, choreDone: false, gardenDone: false, crop: 0 };

export type JobId = "toast-shop" | "resident-home" | "lg-factory" | "scarf-shop" | "toycrane-home" | "garden" | "fishing";

/** 연못에서 낚을 수 있는 것. chance는 상대 확률이고, pay는 팔아서 받는 돈이다. 값어치가 겹치지 않아 pay로 무엇을 낚았는지 알 수 있다. */
export const CATCHES = [
  { name: "낡은 장화", pay: 5, chance: 15 },
  { name: "붕어", pay: 30, chance: 45 },
  { name: "잉어", pay: 55, chance: 28 },
  { name: "황금 잉어", pay: 150, chance: 12 },
] as const;

/** rng(0 이상 1 미만)로 낚시 결과를 하나 고른다. */
export function rollCatch(rng: () => number = Math.random) {
  const total = CATCHES.reduce((sum, c) => sum + c.chance, 0);
  let pick = rng() * total;
  for (const c of CATCHES) {
    pick -= c.chance;
    if (pick < 0) return c;
  }
  return CATCHES[CATCHES.length - 1];
}

/** 낚시로 번 돈으로 무엇을 낚았는지 알아낸다. */
export const catchOfPay = (pay: number) => CATCHES.find((c) => c.pay === pay);

export type Job = { title: string; pay: number; drain: number; oncePerDay: boolean };

export const JOBS: Record<JobId, Job> = {
  "toast-shop": { title: "빵 굽기 돕기", pay: 30, drain: 20, oncePerDay: false },
  "resident-home": { title: "집안일", pay: 20, drain: 10, oncePerDay: true },
  "lg-factory": { title: "부품 조립", pay: 60, drain: 40, oncePerDay: false },
  "scarf-shop": { title: "실 감기", pay: 40, drain: 25, oncePerDay: false },
  "toycrane-home": { title: "AI 프롬프트 미션", pay: 50, drain: 30, oncePerDay: false },
  // 건물이 아니라 마을의 밭 앞에서 한다.
  garden: { title: "밭 돌보기", pay: 25, drain: 15, oncePerDay: true },
  // 연못 앞에서 한다. 실제 급여는 낚은 것에 따라 달라서 pay는 쓰지 않는다.
  fishing: { title: "낚시", pay: 0, drain: 10, oncePerDay: false },
};

/** 하루 한 번만 되는 일이 오늘 끝났는지 담는 칸과, 이미 했을 때의 안내. */
const DAILY: Partial<Record<JobId, { flag: "choreDone" | "gardenDone"; message: string }>> = {
  "resident-home": { flag: "choreDone", message: "오늘 업무는 마감. 더 하면 야근이다" },
  garden: { flag: "gardenDone", message: "오늘 밭 업무는 마감. 작물도 퇴근했다" },
};

export const SCARF_PRICE = 150;

export type Outcome = { ok: true; stats: Stats } | { ok: false; message: string };

export function isJobId(id: string): id is JobId {
  return id in JOBS;
}

export function work(stats: Stats, id: JobId, batteryLevel = 0, rng: () => number = Math.random): Outcome {
  const job = { ...JOBS[id], drain: drainFor(JOBS[id].drain, batteryLevel) };
  const daily = job.oncePerDay ? DAILY[id] : undefined;
  if (daily && stats[daily.flag]) return { ok: false, message: daily.message };
  if (stats.battery < job.drain) return { ok: false, message: "이슈 발생: 체력 이슈. 집에서 충전하세요" };
  const harvest = id === "garden" && isHarvest(stats);
  const pay = id === "fishing" ? rollCatch(rng).pay : job.pay;
  return {
    ok: true,
    stats: {
      ...stats,
      money: stats.money + pay + (harvest ? HARVEST_BONUS : 0),
      battery: Math.max(0, stats.battery - job.drain),
      ...(daily ? { [daily.flag]: true } : {}),
      // 돌볼 때마다 한 단계 자라고, 수확하면 다시 씨앗부터 시작한다.
      ...(id === "garden" ? { crop: harvest ? 0 : stats.crop + 1 } : {}),
    },
  };
}

/** 작물이 다 자라서 이번 밭 일이 수확인지. */
export const isHarvest = (stats: Stats) => stats.crop >= CROP_RIPE;

/** 화면에 보이는 일 이름. 밭은 다 자랐으면 수확이 된다. */
export function jobTitle(id: JobId, stats: Stats) {
  return id === "garden" && isHarvest(stats) ? "수확" : JOBS[id].title;
}

/** 배터리를 100%로 채우고 다음 날로 넘어간다. 소지금과 산 물건은 그대로다. */
export function recharge(stats: Stats): Stats {
  return { ...stats, battery: 100, day: stats.day + 1, choreDone: false, gardenDone: false };
}

export function buyScarf(stats: Stats): Outcome {
  if (stats.scarf) return { ok: false, message: "이미 스카프를 가지고 있어요" };
  if (stats.money < SCARF_PRICE) return { ok: false, message: "마음만은 부자입니다" };
  return { ok: true, stats: { ...stats, money: stats.money - SCARF_PRICE, scarf: true } };
}

export type OptionId = "work" | "recharge" | "buy" | "buy-item" | "upgrade" | "donate" | "exit";
/** item은 buy-item 선택지가 사려는 소품 id. */
export type Option = { id: OptionId; label: string; item?: string; kind?: UpgradeKind };

const EXIT: Option = { id: "exit", label: "나가기" };

/** forSale은 스카프 가게에서 아직 살 수 있는 소품. */
export function optionsOf(stats: Stats, b: Building, forSale: readonly ShopItem[] = [], upgrades?: Upgrades): Option[] {
  const options: Option[] = [];
  if (isJobId(b.id)) options.push({ id: "work", label: `일하기 (${JOBS[b.id].title})` });
  if (b.id === "cloid-home") options.push({ id: "recharge", label: "충전하기" });
  if (b.id === "scarf-shop" && !stats.scarf) options.push({ id: "buy", label: `스카프 사기 (${SCARF_PRICE}원)` });
  if (b.id === "scarf-shop") for (const i of forSale) options.push({ id: "buy-item", label: `${i.name} 사기 (${i.price}원)`, item: i.id });
  if (b.id === "lg-factory" && upgrades) {
    for (const kind of UPGRADE_KINDS) {
      const price = nextPrice(upgrades, kind);
      if (price !== null) options.push({ id: "upgrade", label: `${UPGRADE_SPECS[kind].name} 올리기 (${UPGRADE_SPECS[kind].effect(upgrades[kind] + 1)}, ${price}원)`, kind });
    }
  }
  return [...options, EXIT];
}
