import type { Building } from "@/lib/game/village";

export type Stats = {
  day: number;
  money: number;
  battery: number;
  scarf: boolean;
  /** 주민의 집 집안일을 오늘 이미 했는지. 충전하면 초기화된다. */
  choreDone: boolean;
};

export const INITIAL_STATS: Stats = { day: 1, money: 0, battery: 100, scarf: false, choreDone: false };

export type JobId = "toast-shop" | "resident-home" | "lg-factory" | "scarf-shop";

export type Job = { title: string; pay: number; drain: number; oncePerDay: boolean };

export const JOBS: Record<JobId, Job> = {
  "toast-shop": { title: "빵 굽기 돕기", pay: 30, drain: 20, oncePerDay: false },
  "resident-home": { title: "집안일", pay: 20, drain: 10, oncePerDay: true },
  "lg-factory": { title: "부품 조립", pay: 60, drain: 40, oncePerDay: false },
  "scarf-shop": { title: "실 감기", pay: 40, drain: 25, oncePerDay: false },
};

export const SCARF_PRICE = 150;

export type Outcome = { ok: true; stats: Stats } | { ok: false; message: string };

export function isJobId(id: string): id is JobId {
  return id in JOBS;
}

export function work(stats: Stats, id: JobId): Outcome {
  const job = JOBS[id];
  if (job.oncePerDay && stats.choreDone) return { ok: false, message: "오늘은 도울 일이 없어요" };
  if (stats.battery < job.drain) return { ok: false, message: "배터리가 부족해요. 집에서 충전하세요" };
  return {
    ok: true,
    stats: {
      ...stats,
      money: stats.money + job.pay,
      battery: Math.max(0, stats.battery - job.drain),
      choreDone: job.oncePerDay ? true : stats.choreDone,
    },
  };
}

/** 배터리를 100%로 채우고 다음 날로 넘어간다. 소지금과 산 물건은 그대로다. */
export function recharge(stats: Stats): Stats {
  return { ...stats, battery: 100, day: stats.day + 1, choreDone: false };
}

export function buyScarf(stats: Stats): Outcome {
  if (stats.scarf) return { ok: false, message: "이미 스카프를 가지고 있어요" };
  if (stats.money < SCARF_PRICE) return { ok: false, message: "돈이 조금 부족해요" };
  return { ok: true, stats: { ...stats, money: stats.money - SCARF_PRICE, scarf: true } };
}

export type OptionId = "work" | "recharge" | "buy" | "exit";
export type Option = { id: OptionId; label: string };

const EXIT: Option = { id: "exit", label: "나가기" };

export function optionsOf(stats: Stats, b: Building): Option[] {
  const options: Option[] = [];
  if (isJobId(b.id)) options.push({ id: "work", label: `일하기 (${JOBS[b.id].title})` });
  if (b.id === "cloid-home") options.push({ id: "recharge", label: "충전하기" });
  if (b.id === "scarf-shop" && !stats.scarf) options.push({ id: "buy", label: `스카프 사기 (${SCARF_PRICE}원)` });
  return [...options, EXIT];
}
