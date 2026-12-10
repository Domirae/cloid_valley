import { describe, expect, it } from "vitest";

import { NEW_SOCIAL, cleanSocial, talk } from "@/lib/game/favors";

const REG = "평범한 인사";

describe("주민 호감도와 부탁", () => {
  it("하루 첫 대화에서 호감도가 1 오르고 평범한 대사가 나온다", () => {
    const r = talk(NEW_SOCIAL, "toast-owner", REG);
    expect(r.social.affinity["toast-owner"]).toBe(1);
    expect(r.line).toBe(REG);
  });

  it("같은 날 다시 말해도 호감도는 더 오르지 않는다", () => {
    const first = talk(NEW_SOCIAL, "resident", REG).social;
    expect(talk(first, "resident", REG).social.affinity.resident).toBe(1);
  });

  it("호감도가 생긴 뒤 이어서 말하면 부탁을 맡기고, 이후엔 안내만 한다", () => {
    const first = talk(NEW_SOCIAL, "toast-owner", REG).social;
    const ask = talk(first, "toast-owner", REG);
    expect(ask.social.favors["toast-owner"]).toBe("active");
    expect(ask.line).not.toBe(REG);
    const again = talk(ask.social, "toast-owner", REG);
    expect(again.social.favors["toast-owner"]).toBe("active");
    expect(again.reward).toBe(0);
  });

  it("대상에게 말하면 보상을 받고 부탁이 끝나며 맡긴 주민의 호감도가 오른다", () => {
    const first = talk(NEW_SOCIAL, "toast-owner", REG).social;
    const active = talk(first, "toast-owner", REG).social;
    const done = talk(active, "resident", REG);
    expect(done.reward).toBe(50);
    expect(done.social.favors["toast-owner"]).toBe("done");
    expect(done.social.affinity["toast-owner"]).toBe(3);
    expect(talk(done.social, "resident", REG).reward).toBe(0);
  });

  it("부탁이 없는 주민에게는 보상이 없다", () => {
    expect(talk(NEW_SOCIAL, "resident", REG).reward).toBe(0);
  });

  it("호감도는 5를 넘지 않는다", () => {
    const full = { ...NEW_SOCIAL, affinity: { resident: 5 } };
    expect(talk(full, "resident", REG).social.affinity.resident).toBe(5);
  });

  it("저장 데이터의 이상한 값은 걸러 낸다", () => {
    expect(cleanSocial(undefined)).toEqual(NEW_SOCIAL);
    const c = cleanSocial({ affinity: { a: 3, b: -1, c: "x", d: 99 }, favors: { "toast-owner": "done", zzz: "active" }, talked: ["a", "a", 1] });
    expect(c).toEqual({ affinity: { a: 3, d: 5 }, favors: { "toast-owner": "done" }, talked: ["a"], pet: "none" });
  });
});
