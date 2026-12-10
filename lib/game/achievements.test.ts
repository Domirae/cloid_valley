import { describe, expect, it } from "vitest";

import { cleanOwned, newlyUnlocked } from "@/lib/game/achievements";
import { NEW_FESTIVAL } from "@/lib/game/festival";
import { NEW_SOCIAL } from "@/lib/game/favors";
import { INITIAL_STATS } from "@/lib/game/loop";
import { SHOP_ITEMS } from "@/lib/game/shop";
import { NEW_UPGRADES } from "@/lib/game/upgrades";

const start = { stats: INITIAL_STATS, items: [], upgrades: NEW_UPGRADES, social: NEW_SOCIAL, festival: NEW_FESTIVAL };

describe("업적", () => {
  it("처음 상태에서는 달성한 업적이 없다", () => {
    expect(newlyUnlocked(start, [])).toEqual([]);
  });

  it("조건을 채운 업적만 새로 돌려준다", () => {
    const ids = newlyUnlocked({ ...start, stats: { ...INITIAL_STATS, day: 2, money: 120 } }, []).map((a) => a.id);
    expect(ids).toEqual(["first-charge", "money-100"]);
  });

  it("이미 얻은 업적은 다시 돌려주지 않는다", () => {
    const ids = newlyUnlocked({ ...start, stats: { ...INITIAL_STATS, scarf: true, day: 7 } }, ["first-scarf"]).map((a) => a.id);
    expect(ids).toEqual(["first-charge", "day-7"]);
  });

  it("소품을 모두 사면 방 꾸미기 업적을 얻는다", () => {
    const some = { ...start, items: SHOP_ITEMS.slice(1).map((i) => i.id) };
    expect(newlyUnlocked(some, []).map((a) => a.id)).toEqual([]);
    const all = { ...start, items: SHOP_ITEMS.map((i) => i.id) };
    expect(newlyUnlocked(all, []).map((a) => a.id)).toEqual(["room-done"]);
  });

  it("업그레이드를 끝까지 올리면 풀 업그레이드 업적을 얻는다", () => {
    const part = { ...start, upgrades: { battery: 3, speed: 1 } };
    expect(newlyUnlocked(part, []).map((a) => a.id)).toEqual([]);
    const full = { ...start, upgrades: { battery: 3, speed: 2 } };
    expect(newlyUnlocked(full, []).map((a) => a.id)).toEqual(["full-upgrade"]);
  });

  it("부탁을 모두 끝내면 해결사, 호감도가 최대면 절친 업적을 얻는다", () => {
    const social = { affinity: { resident: 5 }, favors: { "toast-owner": "done", "scarf-owner": "done" } as const, talked: [], pet: "none" as const };
    const ids = newlyUnlocked({ ...start, social }, []).map((a) => a.id);
    expect(ids).toEqual(["good-neighbor", "best-friend"]);
    const one = { ...social, favors: { "toast-owner": "done" } as const };
    expect(newlyUnlocked({ ...start, social: one }, []).map((a) => a.id)).toEqual(["best-friend"]);
  });

  it("모금하면 축제 준비 시작, 3단계를 채우면 축제 업적을 얻는다", () => {
    const first = { ...start, festival: { stage: 1, seen: false } };
    expect(newlyUnlocked(first, []).map((a) => a.id)).toEqual(["festival-start"]);
    const done = { ...start, festival: { stage: 3, seen: false } };
    expect(newlyUnlocked(done, []).map((a) => a.id)).toEqual(["festival-start", "festival-done"]);
  });

  it("저장 데이터에서 모르는 값과 중복을 걸러 낸다", () => {
    expect(cleanOwned(["first-scarf", "first-scarf", "nope", 3])).toEqual(["first-scarf"]);
    expect(cleanOwned(undefined)).toEqual([]);
  });
});
