import { describe, expect, test } from "vitest";

import { directionFromKeys, playerBox, step } from "@/lib/game/movement";
import {
  MAP_HEIGHT,
  MAP_WIDTH,
  PLAYER_START,
  buildings,
  overlapsSolid,
  trees,
} from "@/lib/game/village";

describe("directionFromKeys", () => {
  test.each([
    ["ArrowUp", 0, -1],
    ["ArrowDown", 0, 1],
    ["ArrowLeft", -1, 0],
    ["ArrowRight", 1, 0],
    ["KeyW", 0, -1],
    ["KeyS", 0, 1],
    ["KeyA", -1, 0],
    ["KeyD", 1, 0],
  ])("%s 키는 한 방향 이동이 된다", (code, dx, dy) => {
    expect(directionFromKeys(new Set([code]))).toEqual({ dx, dy });
  });

  test("아무 키도 누르지 않으면 멈춘다", () => {
    expect(directionFromKeys(new Set())).toEqual({ dx: 0, dy: 0 });
  });
});

function walk(
  from: { x: number; y: number },
  input: { dx: number; dy: number },
  seconds: number,
) {
  let pos = from;
  for (let t = 0; t < seconds; t += 1 / 60) pos = step(pos, input, 1 / 60);
  return pos;
}

describe("step", () => {
  test("빈 길에서는 누른 방향으로 움직인다", () => {
    const next = step(PLAYER_START, { dx: 1, dy: 0 }, 0.1);
    expect(next.x).toBeGreaterThan(PLAYER_START.x);
    expect(next.y).toBe(PLAYER_START.y);
  });

  test("건물 쪽으로 계속 가면 건물 앞에서 멈추고 겹치지 않는다", () => {
    const home = buildings.find((b) => b.id === "cloid-home")!;
    const below = { x: home.x + home.w / 2, y: home.y + home.h + 20 };
    const end = walk(below, { dx: 0, dy: -1 }, 3);
    expect(overlapsSolid(playerBox(end))).toBe(false);
    expect(end.y).toBeGreaterThanOrEqual(home.y + home.h);
    expect(end.y).toBeLessThan(home.y + home.h + 6);
  });

  test("나무 쪽으로 계속 가면 줄기 앞에서 멈춘다", () => {
    const tree = trees[0];
    const start = { x: tree.x + 8, y: tree.y + 40 };
    const end = walk(start, { dx: 0, dy: -1 }, 3);
    expect(overlapsSolid(playerBox(end))).toBe(false);
    expect(end.y).toBeGreaterThan(tree.y + 16);
  });

  test("마을 끝까지 가도 마을 밖으로 나가지 않는다", () => {
    for (const input of [
      { dx: -1, dy: 0 },
      { dx: 1, dy: 0 },
      { dx: 0, dy: -1 },
      { dx: 0, dy: 1 },
    ]) {
      const end = walk(PLAYER_START, input, 20);
      const box = playerBox(end);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.w).toBeLessThanOrEqual(MAP_WIDTH);
      expect(box.y + box.h).toBeLessThanOrEqual(MAP_HEIGHT);
      // the whole 18x28 sprite (drawn from y-27, x-9..x+9) stays on the map
      expect(end.y - 27).toBeGreaterThanOrEqual(0);
      expect(end.x - 9).toBeGreaterThanOrEqual(0);
      expect(end.x + 9).toBeLessThanOrEqual(MAP_WIDTH);
    }
  });
});

describe("village", () => {
  test("다섯 장소가 이름을 가진 건물로 마을 안에 있다", () => {
    expect(buildings.map((b) => b.name)).toEqual([
      "클로이드의 집",
      "주민의 집",
      "토스트 가게",
      "스카프 가게",
      "LG 공장",
    ]);
    for (const b of buildings) {
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.x + b.w).toBeLessThanOrEqual(MAP_WIDTH);
      expect(b.y + b.h).toBeLessThanOrEqual(MAP_HEIGHT);
    }
  });

  test("클로이드는 장애물과 겹치지 않는 곳에서 시작한다", () => {
    expect(overlapsSolid(playerBox(PLAYER_START))).toBe(false);
  });
});
