import { describe, expect, it } from "vitest";

import { BATTERY_COLORS, awayLineOf, nearGarden, batteryTone, buildingAtDoor, greetingOf, lineOf, nearNpc } from "@/lib/game/interaction";
import { step } from "@/lib/game/movement";
import { BENCHES, GARDEN, NPCS, POND, WELL, buildings, trees, trunkOf, doorOf, intersects, npcBox } from "@/lib/game/village";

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
    const open = buildings.filter((b) => !b.away);
    const lines = open.map(greetingOf);
    expect(lines.every((l) => l.length > 0)).toBe(true);
    expect(new Set(lines).size).toBe(open.length);
  });

  it("외출 중인 집은 들어갈 수 없고 서로 다른 안내가 나온다", () => {
    const away = buildings.filter((b) => b.away);
    expect(away.length).toBeGreaterThanOrEqual(2);
    const lines = away.map(awayLineOf);
    expect(lines.every((l) => l.includes("외출 중"))).toBe(true);
    expect(new Set(lines).size).toBe(away.length);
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
  it("다섯 주민과 스카프 가게 앞 아주머니 네 명이 있다", () => {
    const looks = NPCS.map((n) => n.look);
    expect(looks.filter((l) => l !== "auntie").sort()).toEqual(["fridge-bot", "resident", "scarf-owner", "toast-owner", "toycrane"]);
    expect(looks.filter((l) => l === "auntie")).toHaveLength(4);
  });

  it.each(NPCS)("$name 곁에서만 말을 걸 수 있다", (n) => {
    expect(nearNpc({ x: n.x, y: n.y + 8 })?.id).toBe(n.id);
    // 멀리 떨어지면 이 주민에게는 말을 걸 수 없다. (가게 앞에서는 다른 주민이 응할 수 있다)
    expect(nearNpc({ x: n.x + 40, y: n.y })?.id).not.toBe(n.id);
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

describe("마을 소품", () => {
  const solidsOfDecor = [POND, WELL, ...BENCHES];

  it("연못, 우물, 벤치는 건물과 나무, 주민, 서로를 겹치지 않는다", () => {
    const others = [...buildings, ...trees.map(trunkOf), ...NPCS.map(npcBox)];
    for (const d of solidsOfDecor) for (const o of others) expect(intersects(d, o)).toBe(false);
    for (let i = 0; i < solidsOfDecor.length; i++) {
      for (let j = i + 1; j < solidsOfDecor.length; j++) expect(intersects(solidsOfDecor[i], solidsOfDecor[j])).toBe(false);
    }
  });

  it("연못과 벤치는 건물 문 앞 길을 막지 않는다", () => {
    for (const b of buildings) {
      const door = doorOf(b);
      const approach = { x: door.x - 9, y: door.y, w: 18, h: 30 };
      for (const d of solidsOfDecor) expect(intersects(d, approach)).toBe(false);
    }
  });
});

describe("밭", () => {
  it("밭 안과 가장자리에서는 돌볼 수 있고 멀리서는 안 된다", () => {
    expect(nearGarden({ x: GARDEN.x + 30, y: GARDEN.y + 26 })).toBe(true);
    expect(nearGarden({ x: GARDEN.x - 10, y: GARDEN.y + 26 })).toBe(true);
    expect(nearGarden({ x: GARDEN.x + 200, y: GARDEN.y + 26 })).toBe(false);
    expect(nearGarden({ x: GARDEN.x + 30, y: GARDEN.y - 80 })).toBe(false);
  });

  it("건물 문 앞에서는 밭 상호작용이 잡히지 않는다", () => {
    for (const b of buildings) {
      const door = doorOf(b);
      expect(nearGarden({ x: door.x, y: door.y + 6 })).toBe(false);
    }
  });
});
