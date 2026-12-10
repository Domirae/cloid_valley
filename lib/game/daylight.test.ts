import { describe, expect, it } from "vitest";

import { lightOf, tintCss, tintOf } from "@/lib/game/daylight";

describe("등불", () => {
  it("낮에는 꺼져 있고 어두워질수록 켜지며 밤에는 다 켜진다", () => {
    expect(lightOf(100)).toBe(0);
    expect(lightOf(35)).toBe(0);
    expect(lightOf(12)).toBe(1);
    expect(lightOf(0)).toBe(1);
    const levels = [35, 28, 22, 16, 12].map(lightOf);
    expect([...levels].sort((a, b) => a - b)).toEqual(levels);
  });
});

describe("마을 색", () => {
  it("낮 구간에는 덧칠이 없다", () => {
    expect(tintOf(70).a).toBe(0);
    expect(tintOf(55).a).toBe(0);
    expect(tintOf(40).a).toBe(0);
  });

  it("충전 직후는 아침빛, 바닥나면 가장 어두운 밤빛이다", () => {
    expect(tintOf(100).a).toBeCloseTo(0.1);
    expect(tintOf(0).a).toBeCloseTo(0.5);
    expect(tintOf(0).b).toBeGreaterThan(tintOf(0).r);
  });

  it("배터리가 줄수록 덧칠이 이어서 짙어진다", () => {
    const alphas = [40, 30, 25, 18, 10, 5, 0].map((b) => tintOf(b).a);
    for (let i = 1; i < alphas.length; i++) expect(alphas[i]).toBeGreaterThanOrEqual(alphas[i - 1]);
  });

  it("범위를 벗어난 값도 안전하게 읽고 CSS 색을 만든다", () => {
    expect(tintOf(-5)).toEqual(tintOf(0));
    expect(tintOf(500)).toEqual(tintOf(100));
    expect(tintCss(tintOf(100))).toMatch(/^rgba\(\d+, \d+, \d+, 0\.\d{3}\)$/);
  });
});
