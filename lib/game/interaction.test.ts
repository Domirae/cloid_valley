import { describe, expect, it } from "vitest";

import { BATTERY_COLORS, batteryTone, buildingAtDoor, greetingOf, nearNpc } from "@/lib/game/interaction";
import { step } from "@/lib/game/movement";
import { NPC, buildings, doorOf } from "@/lib/game/village";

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
  it("주민 곁에서만 말을 걸 수 있다", () => {
    expect(nearNpc({ x: NPC.x + 10, y: NPC.y + 8 })).toBe(true);
    expect(nearNpc({ x: NPC.x + 40, y: NPC.y })).toBe(false);
  });

  it("주민은 장애물이라 통과할 수 없다", () => {
    let p = { x: NPC.x + 30, y: NPC.y };
    for (let i = 0; i < 60; i++) p = step(p, { dx: -1, dy: 0 }, 0.05);
    expect(p.x).toBeGreaterThan(NPC.x + 6);
  });
});
