import { describe, expect, it } from "vitest";

import { INITIAL_STATS } from "@/lib/game/loop";
import { SHOP_ITEMS, buyItem, cleanItems, unowned } from "@/lib/game/shop";

const rich = { ...INITIAL_STATS, money: 100 };

describe("소품 상점", () => {
  it("모자와 배지는 입는 물건이고 방에 자리를 차지하지 않는다", () => {
    const worn = SHOP_ITEMS.filter((i) => i.wear);
    expect(worn.map((i) => i.id)).toEqual(["hat", "badge"]);
    expect(worn.every((i) => !i.solid)).toBe(true);
  });

  it("돈이 있으면 사고 값이 빠지며 소품이 늘어난다", () => {
    const r = buyItem(rich, [], "wall-clock");
    expect(r).toEqual({ ok: true, stats: { ...rich, money: 60 }, items: ["wall-clock"] });
  });

  it("돈이 모자라면 사지 못한다", () => {
    const r = buyItem({ ...INITIAL_STATS, money: 10 }, [], "lamp");
    expect(r).toEqual({ ok: false, message: "돈이 조금 부족해요" });
  });

  it("이미 산 것은 다시 사지 못한다", () => {
    expect(buyItem(rich, ["teddy"], "teddy").ok).toBe(false);
  });

  it("없는 소품은 사지 못한다", () => {
    expect(buyItem(rich, [], "nope").ok).toBe(false);
  });

  it("산 것을 뺀 소품만 목록에 남는다", () => {
    expect(unowned(["teddy"]).map((i) => i.id)).toEqual(SHOP_ITEMS.filter((i) => i.id !== "teddy").map((i) => i.id));
  });

  it("저장 데이터에서 모르는 값과 중복을 걸러 낸다", () => {
    expect(cleanItems(["lamp", "lamp", "x", 1])).toEqual(["lamp"]);
    expect(cleanItems(undefined)).toEqual([]);
  });
});
