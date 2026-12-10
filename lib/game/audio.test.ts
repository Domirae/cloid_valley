import { describe, expect, it } from "vitest";

import { BASS, MELODY, SFX, STEPS_PER_BAR, midiToHz, type SfxName } from "@/lib/game/audio";

describe("음 높이", () => {
  it("A4는 440Hz, 한 옥타브 위는 두 배다", () => {
    expect(midiToHz(69)).toBeCloseTo(440);
    expect(midiToHz(81)).toBeCloseTo(880);
  });
});

describe("배경음악 악보", () => {
  it("멜로디와 베이스가 같은 길이의 마디로 이루어져 반복할 수 있다", () => {
    expect(MELODY.length % STEPS_PER_BAR).toBe(0);
    expect(BASS.length).toBe(MELODY.length);
  });

  it("멜로디가 C 오음계 안에 머문다", () => {
    const pentatonic = new Set([0, 2, 4, 7, 9]);
    for (const n of MELODY) if (n !== null) expect(pentatonic.has(n % 12)).toBe(true);
  });
});

describe("효과음", () => {
  const names = Object.keys(SFX) as SfxName[];

  it("필요한 효과음이 모두 있다", () => {
    expect(names.sort()).toEqual(["buy", "close", "deny", "move", "open", "pay", "recharge", "select"]);
  });

  it("모든 효과음이 짧고 서로 다른 음 높낮이를 가진다", () => {
    const shapes = new Set<string>();
    for (const name of names) {
      const notes = SFX[name];
      expect(notes.length).toBeGreaterThan(0);
      const total = Math.max(...notes.map((n) => n.at + n.dur));
      expect(total).toBeLessThanOrEqual(0.8);
      shapes.add(notes.map((n) => `${n.midi}@${n.at}`).join(","));
    }
    expect(shapes.size).toBe(names.length);
  });
});
