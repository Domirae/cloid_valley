import { describe, expect, it } from "vitest";

import { BATTERY_COLORS, batteryTone, buildingAtDoor, greetingOf } from "@/lib/game/interaction";
import { buildings, doorOf } from "@/lib/game/village";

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
