import { describe, expect, it } from "vitest";

import {
  AUTO_HOLD,
  FADE,
  OPENING_SCENES,
  OPENING_START,
  curtain,
  pressOpening,
  stepOpening,
  typingEnd,
  visibleLines,
  type OpeningState,
} from "@/lib/game/opening";

/** 끝날 때까지 시간을 흘리면서, 클릭 장면에서는 글자가 다 나온 뒤 누른다. */
function playThrough() {
  let s: OpeningState | "done" = OPENING_START;
  const seen: number[] = [];
  for (let i = 0; i < 10000 && s !== "done"; i++) {
    if (seen.at(-1) !== s.index) seen.push(s.index);
    const scene = OPENING_SCENES[s.index];
    if (scene.advance === "click" && s.leaving === null && s.t >= typingEnd(scene)) s = pressOpening(s);
    s = stepOpening(s, 0.05);
  }
  return { done: s === "done", seen };
}

describe("오프닝", () => {
  it("아홉 장면이 이야기 순서대로 있다", () => {
    expect(OPENING_SCENES.map((s) => s.backdrop)).toEqual(["lab", "lab", "lab-dim", "night", "night", "journey", "journey", "room", "room"]);
  });

  it("모든 장면을 순서대로 지나 끝난다", () => {
    expect(playThrough()).toEqual({ done: true, seen: [0, 1, 2, 3, 4, 5, 6, 7, 8] });
  });

  it("글자는 페이드 인 뒤부터 한 글자씩 나온다", () => {
    const scene = OPENING_SCENES[0];
    expect(visibleLines(scene, FADE)).toEqual([]);
    expect(visibleLines(scene, typingEnd(scene)).map((l) => l.text)).toEqual(scene.lines.map((l) => l.text));
    const partial = visibleLines(scene, FADE + 0.2);
    expect(partial).toHaveLength(1);
    expect(partial[0].text.length).toBeLessThan(scene.lines[0].text.length);
  });

  it("클릭 장면은 누르기 전까지 기다린다", () => {
    const index = OPENING_SCENES.findIndex((s) => s.advance === "click");
    let s: OpeningState | "done" = { index, t: 0, leaving: null };
    for (let i = 0; i < 400; i++) s = stepOpening(s as OpeningState, 0.05);
    expect(s).toMatchObject({ index, leaving: null });
  });

  it("글자가 나오는 중에 누르면 끝까지 보이고, 다시 누르면 넘어간다", () => {
    const first = pressOpening({ index: 2, t: FADE, leaving: null });
    expect(first).toEqual({ index: 2, t: typingEnd(OPENING_SCENES[2]), leaving: null });
    expect(pressOpening(first).leaving).toBe(0);
  });

  it("자동 장면은 다 쓴 뒤 잠시 머물고 넘어간다", () => {
    const last = OPENING_SCENES.length - 1;
    const end = typingEnd(OPENING_SCENES[last]);
    expect(stepOpening({ index: last, t: end, leaving: null }, AUTO_HOLD / 2)).toMatchObject({ leaving: null });
    expect(stepOpening({ index: last, t: end + AUTO_HOLD, leaving: null }, 0.01)).toMatchObject({ leaving: 0 });
  });

  it("장면 시작은 어둠에서 밝아지고 끝은 다시 어두워진다", () => {
    expect(curtain(OPENING_START)).toBe(1);
    expect(curtain({ index: 0, t: FADE, leaving: null })).toBe(0);
    expect(curtain({ index: 0, t: 5, leaving: FADE / 2 })).toBeCloseTo(0.5);
  });
});
