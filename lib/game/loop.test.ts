import { describe, expect, it } from "vitest";

import { CATCHES, CROP_RIPE, HARVEST_BONUS, catchOfPay, rollCatch, INITIAL_STATS, JOBS, SCARF_PRICE, buyScarf, jobTitle, optionsOf, recharge, work, type Stats } from "@/lib/game/loop";
import { buildings } from "@/lib/game/village";

const stats = (patch: Partial<Stats> = {}): Stats => ({ ...INITIAL_STATS, ...patch });
const building = (id: string) => buildings.find((b) => b.id === id)!;

describe("아르바이트 표", () => {
  it("급여, 배터리 소모, 횟수가 승인된 표와 같다", () => {
    expect(JOBS["toast-shop"]).toMatchObject({ pay: 30, drain: 20, oncePerDay: false });
    expect(JOBS["resident-home"]).toMatchObject({ pay: 20, drain: 10, oncePerDay: true });
    expect(JOBS["lg-factory"]).toMatchObject({ pay: 60, drain: 40, oncePerDay: false });
    expect(JOBS["scarf-shop"]).toMatchObject({ title: "실 감기", pay: 40, drain: 25, oncePerDay: false });
    expect(JOBS["toycrane-home"]).toMatchObject({ title: "AI 프롬프트 미션", pay: 50, drain: 30, oncePerDay: false });
  });
});

describe("낚시", () => {
  it("난수에 따라 낚은 것의 값어치만큼 받고 배터리가 줄며, 하루에 여러 번 할 수 있다", () => {
    const first = work(stats(), "fishing", 0, () => 0);
    expect(first.ok && first.stats).toMatchObject({ money: 5, battery: 90 });
    const rare = work(stats(), "fishing", 0, () => 0.999);
    expect(rare.ok && rare.stats.money).toBe(150);
    expect(first.ok && work(first.stats, "fishing").ok).toBe(true);
  });

  it("낚은 것은 받은 돈으로 되짚을 수 있고 값어치가 겹치지 않는다", () => {
    expect(new Set(CATCHES.map((c) => c.pay)).size).toBe(CATCHES.length);
    expect(catchOfPay(55)?.name).toBe("잉어");
    expect(rollCatch(() => 0.5).name).toBe("붕어");
  });

  it("배터리가 모자라면 시작하지 않는다", () => {
    expect(work(stats({ battery: 5 }), "fishing").ok).toBe(false);
  });
});

describe("work", () => {
  it("급여를 받고 배터리가 줄어든다", () => {
    const r = work(stats(), "toast-shop");
    expect(r.ok && r.stats).toMatchObject({ money: 30, battery: 80 });
  });

  it("배터리가 소모량보다 적으면 시작하지 않고 안내한다", () => {
    const s = stats({ battery: 30 });
    const r = work(s, "lg-factory");
    expect(r).toEqual({ ok: false, message: "이슈 발생: 체력 이슈. 집에서 충전하세요" });
  });

  it("배터리가 소모량과 같으면 일할 수 있고 0%까지만 내려간다", () => {
    const r = work(stats({ battery: 40 }), "lg-factory");
    expect(r.ok && r.stats.battery).toBe(0);
  });

  it("집안일은 하루에 한 번만 된다", () => {
    const first = work(stats(), "resident-home");
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.stats.choreDone).toBe(true);
    expect(work(first.stats, "resident-home")).toEqual({ ok: false, message: "오늘 업무는 마감. 더 하면 야근이다" });
    expect(work(recharge(first.stats), "resident-home").ok).toBe(true);
  });

  it("밭 돌보기는 25원, 배터리 15%이고 하루에 한 번만 된다", () => {
    const first = work(stats(), "garden");
    expect(first.ok && [first.stats.money, first.stats.battery, first.stats.gardenDone, first.stats.crop]).toEqual([25, 85, true, 1]);
    if (!first.ok) return;
    expect(work(first.stats, "garden")).toEqual({ ok: false, message: "오늘 밭 업무는 마감. 작물도 퇴근했다" });
    // 집안일과는 따로 센다.
    expect(work(first.stats, "resident-home").ok).toBe(true);
    expect(work(recharge(first.stats), "garden").ok).toBe(true);
  });

  it("토스트 가게와 LG 공장은 횟수 제한이 없다", () => {
    let s = stats();
    for (let i = 0; i < 5; i++) {
      const r = work(s, "toast-shop");
      if (!r.ok) break;
      s = r.stats;
    }
    expect(s.money).toBe(150);
    expect(s.battery).toBe(0);
  });
});

describe("밭 작물 성장", () => {
  it("돌볼 때마다 한 단계 자라고, 다 자라기 전에는 보너스가 없다", () => {
    let s = stats();
    for (let day = 1; day <= CROP_RIPE; day++) {
      const r = work(s, "garden");
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.stats.money - s.money).toBe(25);
      expect(r.stats.crop).toBe(day);
      s = recharge(r.stats);
    }
    expect(jobTitle("garden", s)).toBe("수확");
  });

  it("다 자란 밭을 돌보면 수확 보너스를 받고 다시 씨앗이 된다", () => {
    const r = work(stats({ crop: CROP_RIPE }), "garden");
    expect(r.ok && [r.stats.money, r.stats.crop]).toEqual([25 + HARVEST_BONUS, 0]);
  });

  it("수확도 하루에 한 번이고, 다른 일은 작물에 영향이 없다", () => {
    const first = work(stats({ crop: CROP_RIPE }), "garden");
    if (!first.ok) throw new Error("수확 실패");
    expect(work(first.stats, "garden").ok).toBe(false);
    const other = work(stats({ crop: 2 }), "toast-shop");
    expect(other.ok && other.stats.crop).toBe(2);
  });

  it("일 이름은 다 자랐을 때만 수확으로 바뀐다", () => {
    expect(jobTitle("garden", stats({ crop: CROP_RIPE - 1 }))).toBe("밭 돌보기");
    expect(jobTitle("toast-shop", stats({ crop: CROP_RIPE }))).toBe("빵 굽기 돕기");
  });
});

describe("recharge", () => {
  it("배터리 100%, 날짜 +1, 소지금과 스카프는 그대로", () => {
    const s = recharge(stats({ day: 1, money: 90, battery: 10, scarf: true, choreDone: true, gardenDone: true, crop: 2 }));
    // 작물은 밤새 그대로 남는다.
    expect(s).toEqual({ day: 2, money: 90, battery: 100, scarf: true, choreDone: false, gardenDone: false, crop: 2 });
  });
});

describe("buyScarf", () => {
  it("150원 이상이면 150원이 빠지고 스카프를 갖는다", () => {
    const r = buyScarf(stats({ money: 170 }));
    expect(r.ok && r.stats).toMatchObject({ money: 20, scarf: true });
    expect(SCARF_PRICE).toBe(150);
  });

  it("정확히 150원이어도 살 수 있다", () => {
    const r = buyScarf(stats({ money: 150 }));
    expect(r.ok && r.stats.money).toBe(0);
  });

  it("150원 미만이면 사지 않고 안내한다", () => {
    expect(buyScarf(stats({ money: 149 }))).toEqual({ ok: false, message: "마음만은 부자입니다" });
  });

  it("이미 샀으면 다시 살 수 없다", () => {
    expect(buyScarf(stats({ money: 500, scarf: true }))).toEqual({ ok: false, message: "이미 스카프를 가지고 있어요" });
  });
});

describe("optionsOf", () => {
  it("공장에는 아직 올릴 수 있는 업그레이드가 선택지로 붙는다", () => {
    const o = optionsOf(stats(), building("lg-factory"), [], { battery: 3, speed: 0 });
    expect(o.map((x) => [x.id, x.kind])).toEqual([["work", undefined], ["upgrade", "speed"], ["exit", undefined]]);
  });

  it("배터리 용량 단계가 높으면 일의 소모량이 줄어든다", () => {
    const r = work(stats({ battery: 100 }), "lg-factory", 1);
    expect(r.ok && r.stats.battery).toBe(68);
  });

  it("스카프 가게에는 살 수 있는 소품이 선택지로 붙는다", () => {
    const forSale = [{ id: "lamp", name: "스탠드", price: 90, line: "" }];
    const o = optionsOf(stats(), building("scarf-shop"), forSale);
    expect(o.map((x) => x.id)).toEqual(["work", "buy", "buy-item", "exit"]);
    expect(o[2].item).toBe("lamp");
    expect(optionsOf(stats(), building("toast-shop"), forSale).map((x) => x.id)).toEqual(["work", "exit"]);
  });

  it("건물별 선택지가 있고 항상 나가기로 끝난다", () => {
    expect(optionsOf(stats(), building("toast-shop")).map((o) => o.id)).toEqual(["work", "exit"]);
    expect(optionsOf(stats(), building("resident-home")).map((o) => o.id)).toEqual(["work", "exit"]);
    expect(optionsOf(stats(), building("lg-factory")).map((o) => o.id)).toEqual(["work", "exit"]);
    expect(optionsOf(stats(), building("cloid-home")).map((o) => o.id)).toEqual(["recharge", "exit"]);
    expect(optionsOf(stats(), building("scarf-shop")).map((o) => o.id)).toEqual(["work", "buy", "exit"]);
  });

  it("스카프를 산 뒤에는 스카프 가게에 구매 선택지가 없다", () => {
    expect(optionsOf(stats({ scarf: true }), building("scarf-shop")).map((o) => o.id)).toEqual(["work", "exit"]);
  });
});
