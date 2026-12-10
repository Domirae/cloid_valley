import { describe, expect, it } from "vitest";

import { INITIAL_STATS } from "@/lib/game/loop";
import { NEW_UPGRADES, buyUpgrade, cleanUpgrades, drainFor, nextPrice, speedFactor } from "@/lib/game/upgrades";

const rich = { ...INITIAL_STATS, money: 500 };

describe("업그레이드", () => {
  it("배터리 용량이 늘수록 같은 일의 소모량이 줄고 0이 되지 않는다", () => {
    expect([0, 1, 2, 3].map((l) => drainFor(40, l))).toEqual([40, 32, 27, 23]);
    expect(drainFor(10, 3)).toBeGreaterThan(0);
  });

  it("이동 속도 배율이 단계마다 15%씩 늘어난다", () => {
    expect(speedFactor(0)).toBe(1);
    expect(speedFactor(2)).toBeCloseTo(1.3);
  });

  it("사면 값이 빠지고 단계가 오른다", () => {
    const r = buyUpgrade(rich, NEW_UPGRADES, "battery");
    expect(r.ok && r.stats.money).toBe(400);
    expect(r.ok && r.upgrades).toEqual({ battery: 1, speed: 0 });
  });

  it("돈이 모자라면 사지 못한다", () => {
    expect(buyUpgrade({ ...INITIAL_STATS, money: 50 }, NEW_UPGRADES, "speed")).toEqual({ ok: false, message: "돈이 조금 부족해요" });
  });

  it("끝까지 올리면 더 사지 못하고 가격도 없다", () => {
    const max = { battery: 3, speed: 2 };
    expect(buyUpgrade(rich, max, "speed").ok).toBe(false);
    expect(nextPrice(max, "battery")).toBeNull();
    expect(nextPrice(NEW_UPGRADES, "speed")).toBe(80);
  });

  it("저장 데이터의 이상한 값은 걸러 낸다", () => {
    expect(cleanUpgrades(undefined)).toEqual(NEW_UPGRADES);
    expect(cleanUpgrades({ battery: 9, speed: -1 })).toEqual({ battery: 3, speed: 0 });
    expect(cleanUpgrades({ battery: "x", speed: 1.5 })).toEqual(NEW_UPGRADES);
  });
});
