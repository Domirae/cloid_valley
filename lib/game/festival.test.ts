import { describe, expect, it } from "vitest";

import { FESTIVAL_STAGES, NEW_FESTIVAL, cleanFestival, donate, festivalLineOf, fundOptions, gatherSpots, isFestivalOpen, nextDonation } from "@/lib/game/festival";
import { INITIAL_STATS } from "@/lib/game/loop";
import { NPCS } from "@/lib/game/village";

const rich = { ...INITIAL_STATS, money: 1000 };

describe("마을 축제 모금", () => {
  it("단계별 기부 금액은 150, 300, 350원이다", () => {
    expect(FESTIVAL_STAGES.map((s) => s.price)).toEqual([150, 300, 350]);
  });

  it("소지금이 모자라면 아무것도 바뀌지 않는다", () => {
    const r = donate({ ...INITIAL_STATS, money: 149 }, NEW_FESTIVAL);
    expect(r).toEqual({ ok: false, message: "마음만은 부자입니다" });
  });

  it("기부하면 돈이 빠지고 단계가 하나 오른다", () => {
    const r = donate(rich, NEW_FESTIVAL);
    expect(r.ok && r.stats.money).toBe(850);
    expect(r.ok && r.festival.stage).toBe(1);
  });

  it("단계는 순서대로 하나씩만 올라가고 다 내면 더 낼 수 없다", () => {
    let stats = rich;
    let festival = NEW_FESTIVAL;
    const seen: (number | null)[] = [];
    for (let i = 0; i < 3; i++) {
      seen.push(nextDonation(festival));
      const r = donate(stats, festival);
      if (!r.ok) throw new Error(r.message);
      stats = r.stats;
      festival = r.festival;
    }
    expect(seen).toEqual([150, 300, 350]);
    expect(stats.money).toBe(200);
    expect(isFestivalOpen(festival)).toBe(true);
    expect(nextDonation(festival)).toBeNull();
    expect(donate(stats, festival).ok).toBe(false);
  });

  it("다 낸 뒤 대화창에는 기부 선택지가 없다", () => {
    expect(fundOptions({ stage: 3, seen: true }).map((o) => o.id)).toEqual(["exit"]);
    expect(fundOptions(NEW_FESTIVAL).map((o) => o.id)).toEqual(["donate", "exit"]);
  });

  it("저장 데이터가 없거나 깨졌으면 시작 전으로 읽는다", () => {
    expect(cleanFestival(undefined)).toEqual(NEW_FESTIVAL);
    expect(cleanFestival({ stage: "x" })).toEqual(NEW_FESTIVAL);
    expect(cleanFestival({ stage: -1 })).toEqual(NEW_FESTIVAL);
    expect(cleanFestival({ stage: 9, seen: true })).toEqual({ stage: 3, seen: true });
  });

  it("축제가 열리기 전에는 본 것으로 읽지 않는다", () => {
    expect(cleanFestival({ stage: 1, seen: true })).toEqual({ stage: 1, seen: false });
  });
});

describe("축제 장면 배치", () => {
  it("주민마다 자리가 하나씩 있고 서로 겹치지 않는다", () => {
    const spots = gatherSpots(8);
    expect(spots).toHaveLength(8);
    expect(new Set(spots.map((s) => `${s.x},${s.y}`)).size).toBe(8);
  });

  it("자리는 모두 광장 둘레 좌우 80 안에 있다", () => {
    for (const s of gatherSpots(9)) expect(Math.abs(s.x - 320)).toBeLessThanOrEqual(80);
  });

  it("모든 주민에게 대사가 있다", () => {
    for (const n of NPCS) expect(festivalLineOf(n.id)).not.toBe("오늘은 정말 좋은 날이야!");
    expect(festivalLineOf("nobody")).toBe("오늘은 정말 좋은 날이야!");
  });
});
