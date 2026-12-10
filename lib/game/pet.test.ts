import { describe, expect, it } from "vitest";

import { newlyUnlocked } from "@/lib/game/achievements";
import { NEW_FESTIVAL } from "@/lib/game/festival";
import { NEW_SOCIAL, cleanSocial, type Social } from "@/lib/game/favors";
import { INITIAL_STATS } from "@/lib/game/loop";
import { PUP_SPOT, breadGiftDue, followStep, meetPup, nearPup, pupStray } from "@/lib/game/pet";
import { NEW_UPGRADES } from "@/lib/game/upgrades";
import { overlapsSolid } from "@/lib/game/village";

const start = { stats: INITIAL_STATS, items: [], upgrades: NEW_UPGRADES, social: NEW_SOCIAL, festival: NEW_FESTIVAL };
const social = (pet: Social["pet"]): Social => ({ ...NEW_SOCIAL, pet });

describe("식빵 선물", () => {
  it("이순채 사장님에게 2일 차부터, 한 번만 받는다", () => {
    expect(breadGiftDue(social("none"), 1, "toast-owner")).toBe(false);
    expect(breadGiftDue(social("none"), 2, "toast-owner")).toBe(true);
    expect(breadGiftDue(social("none"), 2, "resident")).toBe(false);
    expect(breadGiftDue(social("bread"), 3, "toast-owner")).toBe(false);
    expect(breadGiftDue(social("adopted"), 3, "toast-owner")).toBe(false);
  });
});

describe("길 잃은 강아지", () => {
  it("3일 차부터 나타나고 식구가 되면 제자리에서 사라진다", () => {
    expect(pupStray(social("none"), 2)).toBe(false);
    expect(pupStray(social("none"), 3)).toBe(true);
    expect(pupStray(social("bread"), 4)).toBe(true);
    expect(pupStray(social("adopted"), 4)).toBe(false);
  });

  it("앉아 있는 자리는 장애물과 겹치지 않고, 가까이 가야 말을 건다", () => {
    expect(overlapsSolid({ x: PUP_SPOT.x - 6, y: PUP_SPOT.y - 4, w: 12, h: 4 })).toBe(false);
    expect(nearPup({ x: PUP_SPOT.x + 10, y: PUP_SPOT.y + 8 })).toBe(true);
    expect(nearPup({ x: PUP_SPOT.x + 60, y: PUP_SPOT.y })).toBe(false);
  });

  it("식빵이 있으면 식구가 되고, 없으면 먹을 것을 구하라고만 한다", () => {
    const fed = meetPup("bread");
    expect(fed.pet).toBe("adopted");
    expect(fed.lines.length).toBeGreaterThan(1);
    const hungry = meetPup("none");
    expect(hungry.pet).toBe("none");
    expect(hungry.lines).toHaveLength(1);
  });

  it("식구가 되면 업적을 얻는다", () => {
    expect(newlyUnlocked({ ...start, social: social("bread") }, []).map((a) => a.id)).not.toContain("new-friend");
    expect(newlyUnlocked({ ...start, social: social("adopted") }, []).map((a) => a.id)).toContain("new-friend");
  });
});

describe("따라다니기", () => {
  const owner = { x: 100, y: 100 };

  it("멀면 다가가고 가까우면 멈춘다", () => {
    const far = followStep({ x: 40, y: 100, facing: "left", moving: false }, owner, "down", 0.1);
    expect(far.x).toBeGreaterThan(40);
    expect(far.moving).toBe(true);
    expect(far.facing).toBe("right");
    const near = followStep({ x: 90, y: 100, facing: "right", moving: true }, owner, "down", 0.1);
    expect(near).toMatchObject({ x: 90, moving: false });
  });

  it("너무 멀리 떨어지면 곁으로 데려온다", () => {
    const warped = followStep({ x: 600, y: 300, facing: "left", moving: false }, owner, "down", 0.016);
    expect(Math.hypot(warped.x - owner.x, warped.y - owner.y)).toBeLessThan(20);
  });
});

describe("저장", () => {
  it("pet이 없거나 이상하면 시작 전으로 읽는다", () => {
    expect(cleanSocial({}).pet).toBe("none");
    expect(cleanSocial({ pet: "dragon" }).pet).toBe("none");
    expect(cleanSocial({ pet: "bread" }).pet).toBe("bread");
    expect(cleanSocial({ pet: "adopted" }).pet).toBe("adopted");
  });
});
