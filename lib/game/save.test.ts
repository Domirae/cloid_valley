import { describe, expect, it } from "vitest";

import { SAVE_BACKUP_KEY, SAVE_KEY, clearSave, loadSave, parseSave, writeSave, type SaveData } from "@/lib/game/save";
import { ROOM_START } from "@/lib/game/room";
import { INITIAL_STATS } from "@/lib/game/loop";
import { PLAYER_START } from "@/lib/game/village";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

const sample: SaveData = {
  v: 2,
  place: "village",
  stats: { day: 3, money: 90, battery: 60, scarf: true, choreDone: true, gardenDone: true, crop: 2 },
  player: { x: 200, y: 300 },
  facing: "left",
  achievements: ["first-charge"],
  social: { affinity: { resident: 2 }, favors: { "toast-owner": "active" }, talked: ["resident"], pet: "bread" },
  items: ["wall-clock"],
  upgrades: { battery: 1, speed: 2 },
  festival: { stage: 2, seen: false },
};

describe("저장과 불러오기", () => {
  it("저장한 진행을 그대로 읽어 온다", () => {
    const storage = memoryStorage();
    writeSave(storage, sample);
    expect(loadSave(storage)).toEqual(sample);
  });

  it("저장된 것이 없으면 null이다", () => {
    expect(loadSave(memoryStorage())).toBeNull();
  });

  it("지우면 읽을 수 없다", () => {
    const storage = memoryStorage();
    writeSave(storage, sample);
    clearSave(storage);
    expect(loadSave(storage)).toBeNull();
  });

  it("본 저장이 깨지면 직전 백업을 읽는다", () => {
    const storage = memoryStorage();
    writeSave(storage, sample);
    writeSave(storage, { ...sample, stats: { ...sample.stats, money: 200 } });
    storage.setItem(SAVE_KEY, "{broken");
    expect(loadSave(storage)?.stats.money).toBe(90);
  });

  it("지우면 백업도 함께 지워진다", () => {
    const storage = memoryStorage();
    writeSave(storage, sample);
    writeSave(storage, sample);
    clearSave(storage);
    expect(storage.getItem(SAVE_BACKUP_KEY)).toBeNull();
  });

  it("깨진 JSON은 오류 없이 null이다", () => {
    expect(loadSave(memoryStorage({ [SAVE_KEY]: "{not json" }))).toBeNull();
  });

  it("저장소가 예외를 던져도 오류 없이 null이고 저장은 조용히 실패한다", () => {
    const broken = {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("denied");
      },
      removeItem: () => {
        throw new Error("denied");
      },
    };
    expect(loadSave(broken)).toBeNull();
    expect(() => writeSave(broken, sample)).not.toThrow();
    expect(() => clearSave(broken)).not.toThrow();
  });
});

describe("parseSave", () => {
  const bad = (patch: object) => JSON.stringify({ ...sample, ...patch });

  it.each([
    ["지금보다 새 버전", bad({ v: 3 })],
    ["장소가 이상함", bad({ place: "moon" })],
    ["방 안 위치가 방 밖", bad({ place: "room", player: { x: 300, y: 60 } })],
    ["날짜가 0", bad({ stats: { ...sample.stats, day: 0 } })],
    ["소지금이 음수", bad({ stats: { ...sample.stats, money: -1 } })],
    ["배터리가 100 초과", bad({ stats: { ...sample.stats, battery: 101 } })],
    ["작물 단계가 범위 밖", bad({ stats: { ...sample.stats, crop: 4 } })],
    ["스카프가 문자열", bad({ stats: { ...sample.stats, scarf: "yes" } })],
    ["위치가 지도 밖", bad({ player: { x: 99999, y: 10 } })],
    ["위치가 숫자가 아님", bad({ player: { x: "a", y: 10 } })],
    ["방향이 이상함", bad({ facing: "sideways" })],
    ["객체가 아님", "123"],
  ])("%s이면 null", (_, raw) => {
    expect(parseSave(raw)).toBeNull();
  });

  it("건물 안에 들어간 위치는 시작 위치로 바꿔 읽는다", () => {
    const parsed = parseSave(bad({ player: { x: 80, y: 80 } }));
    expect(parsed?.player).toEqual(PLAYER_START);
  });

  it("새 게임 상태도 저장 형식에 맞는다", () => {
    const fresh: SaveData = { v: 2, stats: INITIAL_STATS, place: "village", player: PLAYER_START, facing: "down", achievements: [], social: { affinity: {}, favors: {}, talked: [], pet: "none" }, items: [], upgrades: { battery: 0, speed: 0 }, festival: { stage: 0, seen: false } };
    expect(parseSave(JSON.stringify(fresh))).toEqual(fresh);
  });

  it("업적이 없는 옛 저장은 빈 업적으로 읽는다", () => {
    const old = { ...sample, achievements: undefined };
    expect(parseSave(JSON.stringify(old))?.achievements).toEqual([]);
  });

  it("작물 단계가 없는 옛 저장은 씨앗 단계로 읽는다", () => {
    const rest: Record<string, unknown> = { ...sample.stats };
    delete rest.crop;
    expect(parseSave(JSON.stringify({ ...sample, stats: rest }))?.stats.crop).toBe(0);
  });

  it("v1 저장은 마을에 있는 것으로 읽는다", () => {
    const v1 = JSON.stringify({ v: 1, stats: sample.stats, player: sample.player, facing: sample.facing });
    expect(parseSave(v1)).toEqual({ ...sample, place: "village", achievements: [], social: { affinity: {}, favors: {}, talked: [], pet: "none" }, items: [], upgrades: { battery: 0, speed: 0 }, festival: { stage: 0, seen: false } });
  });

  it("모금 정보가 없는 옛 저장은 0단계로 읽는다", () => {
    const old = { ...sample, festival: undefined };
    expect(parseSave(JSON.stringify(old))?.festival).toEqual({ stage: 0, seen: false });
  });

  it("방 안의 저장은 방 안 위치로 읽는다", () => {
    const inRoom = { ...sample, place: "room" as const, player: { x: 90, y: 100 } };
    expect(parseSave(JSON.stringify(inRoom))).toEqual(inRoom);
  });

  it("산 소품 자리에 놓인 위치는 방 시작 위치로 바꿔 읽는다", () => {
    const parsed = parseSave(bad({ place: "room", items: ["teddy"], player: { x: 152, y: 112 } }));
    expect(parsed?.player).toEqual(ROOM_START);
  });

  it("방의 가구 안에 놓인 위치는 방 시작 위치로 바꿔 읽는다", () => {
    const parsed = parseSave(bad({ place: "room", player: { x: 30, y: 60 } }));
    expect(parsed?.player).toEqual(ROOM_START);
  });
});
