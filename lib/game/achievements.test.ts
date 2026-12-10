import { describe, expect, it } from "vitest";

import { cleanOwned, newlyUnlocked } from "@/lib/game/achievements";
import { INITIAL_STATS } from "@/lib/game/loop";

describe("업적", () => {
  it("처음 상태에서는 달성한 업적이 없다", () => {
    expect(newlyUnlocked(INITIAL_STATS, [])).toEqual([]);
  });

  it("조건을 채운 업적만 새로 돌려준다", () => {
    const ids = newlyUnlocked({ ...INITIAL_STATS, day: 2, money: 120 }, []).map((a) => a.id);
    expect(ids).toEqual(["first-charge", "money-100"]);
  });

  it("이미 얻은 업적은 다시 돌려주지 않는다", () => {
    const ids = newlyUnlocked({ ...INITIAL_STATS, scarf: true, day: 7 }, ["first-scarf"]).map((a) => a.id);
    expect(ids).toEqual(["first-charge", "day-7"]);
  });

  it("저장 데이터에서 모르는 값과 중복을 걸러 낸다", () => {
    expect(cleanOwned(["first-scarf", "first-scarf", "nope", 3])).toEqual(["first-scarf"]);
    expect(cleanOwned(undefined)).toEqual([]);
  });
});
