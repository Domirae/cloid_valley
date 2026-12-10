import { describe, expect, it } from "vitest";

import { BATTERY_COLORS, batteryTone, buildingAtDoor, greetingOf, lineOf, nearNpc } from "@/lib/game/interaction";
import { step } from "@/lib/game/movement";
import { NPCS, buildings, doorOf, intersects, npcBox } from "@/lib/game/village";

describe("buildingAtDoor", () => {
  it.each(buildings)("$name 문 앞에서 그 건물을 찾는다", (b) => {
    const door = doorOf(b);
    expect(buildingAtDoor({ x: door.x, y: door.y + 8 })?.id).toBe(b.id);
  });

  it("문 앞이 아닌 곳에서는 찾지 못한다", () => {
    expect(buildingAtDoor({ x: 320, y: 214 })).toBeNull();
    const door = doorOf(buildings[0]);
    expect(buildingAtDoor({ x: door.x + 60, y: door.y + 8 })).toBeNull();
    expect(buildingAtDoor({ x: door.x, y: door.y + 60 })).toBeNull();
  });
});

describe("greetingOf", () => {
  it("건물마다 서로 다른 인사말이 있다", () => {
    const lines = buildings.map(greetingOf);
    expect(lines.every((l) => l.length > 0)).toBe(true);
    expect(new Set(lines).size).toBe(buildings.length);
  });
});

describe("batteryTone", () => {
  it("50% 이상 초록, 20% 이상 노랑, 그 아래 빨강", () => {
    expect(batteryTone(100)).toBe("green");
    expect(batteryTone(50)).toBe("green");
    expect(batteryTone(49)).toBe("yellow");
    expect(batteryTone(20)).toBe("yellow");
    expect(batteryTone(19)).toBe("red");
    expect(batteryTone(0)).toBe("red");
    expect(new Set(Object.values(BATTERY_COLORS)).size).toBe(3);
  });
});

describe("주민", () => {
  it("다섯 주민이 있고 가게 앞 사장님, 공장 로봇, 강사 토이크레인이 포함된다", () => {
    expect(NPCS.map((n) => n.look).sort()).toEqual(["fridge-bot", "resident", "scarf-owner", "toast-owner", "toycrane"]);
  });

  it.each(NPCS)("$name 곁에서만 말을 걸 수 있다", (n) => {
    expect(nearNpc({ x: n.x + 10, y: n.y + 8 })?.id).toBe(n.id);
    expect(nearNpc({ x: n.x + 40, y: n.y })).toBeNull();
  });

  it.each(NPCS)("$name 은(는) 건물 문 앞을 막지 않는다", (n) => {
    for (const b of buildings) {
      const door = doorOf(b);
      const approach = { x: door.x - 9, y: door.y, w: 18, h: 30 };
      expect(intersects(npcBox(n), approach)).toBe(false);
    }
  });

  it.each(NPCS)("$name 은(는) 장애물이라 통과할 수 없다", (n) => {
    let p = { x: n.x + 30, y: n.y };
    for (let i = 0; i < 60; i++) p = step(p, { dx: -1, dy: 0 }, 0.05);
    expect(p.x).toBeGreaterThan(n.x + 6);
  });

  it("말을 걸 때마다 다음 대사가 나오고 끝나면 처음으로 돌아간다", () => {
    const n = NPCS[0];
    expect(lineOf(n, 0)).toBe(n.lines[0]);
    expect(lineOf(n, 1)).toBe(n.lines[1]);
    expect(lineOf(n, n.lines.length)).toBe(n.lines[0]);
  });
});
