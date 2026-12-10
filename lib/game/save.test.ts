import { describe, expect, it } from "vitest";

import { SAVE_KEY, clearSave, loadSave, parseSave, writeSave, type SaveData } from "@/lib/game/save";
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
  v: 1,
  stats: { day: 3, money: 90, battery: 60, scarf: true, choreDone: true },
  player: { x: 200, y: 300 },
  facing: "left",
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
    ["버전이 다름", bad({ v: 2 })],
    ["날짜가 0", bad({ stats: { ...sample.stats, day: 0 } })],
    ["소지금이 음수", bad({ stats: { ...sample.stats, money: -1 } })],
    ["배터리가 100 초과", bad({ stats: { ...sample.stats, battery: 101 } })],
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
    const fresh: SaveData = { v: 1, stats: INITIAL_STATS, player: PLAYER_START, facing: "down" };
    expect(parseSave(JSON.stringify(fresh))).toEqual(fresh);
  });
});
