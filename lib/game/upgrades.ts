import type { Stats } from "@/lib/game/loop";

/** 공장에서 올리는 클로이드 업그레이드 단계. 0이 기본이다. */
export type Upgrades = { battery: number; speed: number };
export type UpgradeKind = keyof Upgrades;

export const NEW_UPGRADES: Upgrades = { battery: 0, speed: 0 };

type Spec = { name: string; prices: readonly number[]; effect: (level: number) => string };

export const UPGRADE_SPECS: Record<UpgradeKind, Spec> = {
  battery: { name: "배터리 용량", prices: [100, 200, 300], effect: (l) => `용량 ${100 + l * BATTERY_STEP}%` },
  speed: { name: "이동 속도", prices: [80, 160], effect: (l) => `속도 +${l * 15}%` },
};

const BATTERY_STEP = 25;
const SPEED_STEP = 0.15;

export const UPGRADE_KINDS = Object.keys(UPGRADE_SPECS) as UpgradeKind[];

/** 용량이 커진 만큼 같은 일이 배터리를 덜 쓴다. 0%로 줄지 않게 올림한다. */
export function drainFor(base: number, batteryLevel: number) {
  return Math.ceil((base * 100) / (100 + batteryLevel * BATTERY_STEP));
}

export function speedFactor(speedLevel: number) {
  return 1 + speedLevel * SPEED_STEP;
}

/** 다음 단계의 값. 끝까지 올렸으면 null. */
export function nextPrice(up: Upgrades, kind: UpgradeKind): number | null {
  return UPGRADE_SPECS[kind].prices[up[kind]] ?? null;
}

export type UpgradeOutcome = { ok: true; stats: Stats; upgrades: Upgrades; message: string } | { ok: false; message: string };

export function buyUpgrade(stats: Stats, up: Upgrades, kind: UpgradeKind): UpgradeOutcome {
  const spec = UPGRADE_SPECS[kind];
  const price = nextPrice(up, kind);
  if (price === null) return { ok: false, message: `${spec.name}은(는) 이미 가장 높아요` };
  if (stats.money < price) return { ok: false, message: "마음만은 부자입니다" };
  const level = up[kind] + 1;
  return {
    ok: true,
    stats: { ...stats, money: stats.money - price },
    upgrades: { ...up, [kind]: level },
    message: `${spec.name}을(를) 올렸어요! (${spec.effect(level)})`,
  };
}

export function cleanUpgrades(raw: unknown): Upgrades {
  if (typeof raw !== "object" || raw === null) return NEW_UPGRADES;
  const r = raw as Record<string, unknown>;
  const level = (kind: UpgradeKind) => {
    const v = r[kind];
    return typeof v === "number" && Number.isInteger(v) && v >= 0 ? Math.min(v, UPGRADE_SPECS[kind].prices.length) : 0;
  };
  return { battery: level("battery"), speed: level("speed") };
}
