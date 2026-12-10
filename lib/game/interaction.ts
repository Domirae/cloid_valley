import { FUND_BOX, GARDEN, NPCS, POND, buildings, doorOf, type Building, type Npc } from "@/lib/game/village";
import type { Vec } from "@/lib/game/movement";

/** 문 앞 판정 범위: 문 중심에서 좌우 이 거리 안, 문 아래로 이 거리 안. */
const DOOR_REACH_X = 16;
const DOOR_REACH_Y = 28;

export function buildingAtDoor(p: Vec): Building | null {
  for (const b of buildings) {
    const door = doorOf(b);
    if (Math.abs(p.x - door.x) <= DOOR_REACH_X && p.y >= door.y && p.y - door.y <= DOOR_REACH_Y) return b;
  }
  return null;
}

const GREETINGS: Record<string, string> = {
  "cloid-home": "어서 와, 클로이드. 충전기가 따뜻하게 기다리고 있어.",
  "resident-home": "어머, 클로이드! 마침 차 한잔 내리던 참이었어요.",
  "toast-shop": "어서 와, 클로이드! 갓 구운 토스트 냄새 좋지?",
  "scarf-shop": "어서 와. 오늘은 포근한 색 스카프가 많이 들어왔어.",
  "lg-factory": "클로이드 왔구나. 오늘도 할 일이 쌓여 있다네.",
  "toycrane-home": "어서 와, 클로이드! 오늘의 AI 미션 준비해 뒀어. 프롬프트부터 같이 써 보자.",
};

const AWAY_LINES: Record<string, string> = {
  "away-sunflower": "똑똑. 대답이 없다. 외출 중인가 보다…",
  "away-lark": "문을 두드려 봤지만 조용하다. 외출 중인가 보다…",
};

/** 외출 중인 집의 문을 두드렸을 때의 말. */
export function awayLineOf(b: Building) {
  return AWAY_LINES[b.id] ?? "외출 중인가 보다…";
}

export function greetingOf(b: Building) {
  return GREETINGS[b.id] ?? "어서 와요.";
}

export type BatteryTone = "green" | "yellow" | "red";

export const BATTERY_COLORS: Record<BatteryTone, string> = {
  green: "#5fcf5f",
  yellow: "#f0c63c",
  red: "#e5533d",
};

export function batteryTone(percent: number): BatteryTone {
  if (percent >= 50) return "green";
  if (percent >= 20) return "yellow";
  return "red";
}

/** 밭 가장자리에서 이 거리 안이면 밭을 돌볼 수 있다. */
const GARDEN_REACH = 18;

export function nearGarden(p: Vec) {
  return p.x >= GARDEN.x - GARDEN_REACH && p.x <= GARDEN.x + GARDEN.w + GARDEN_REACH && p.y >= GARDEN.y - GARDEN_REACH && p.y <= GARDEN.y + GARDEN.h + GARDEN_REACH + 8;
}

/** 연못 가장자리에서 이 거리 안이면 낚시할 수 있다. 연못 위쪽은 보리 집으로 가는 길이라 더 넉넉하다. */
const POND_REACH = 8;
const POND_REACH_TOP = 24;

export function nearPond(p: Vec) {
  return p.x >= POND.x - POND_REACH && p.x <= POND.x + POND.w + POND_REACH && p.y >= POND.y - POND_REACH_TOP && p.y <= POND.y + POND.h + POND_REACH + 8;
}

/** 모금함 가장자리에서 이 거리 안이면 모금함을 열 수 있다. */
const FUND_REACH = 16;

export function nearFundBox(p: Vec) {
  return p.x >= FUND_BOX.x - FUND_REACH && p.x <= FUND_BOX.x + FUND_BOX.w + FUND_REACH && p.y >= FUND_BOX.y - FUND_REACH && p.y <= FUND_BOX.y + FUND_BOX.h + FUND_REACH + 8;
}

const NPC_REACH_X = 20;
const NPC_REACH_Y = 18;

/** 곁에 선 주민. 주민은 장애물이라 앞뒤 어디서든 말을 걸 수 있다. 여럿이면 가장 가까운 주민. */
export function nearNpc(p: Vec): Npc | null {
  let best: Npc | null = null;
  let bestD = Infinity;
  for (const n of NPCS) {
    if (Math.abs(p.x - n.x) > NPC_REACH_X || Math.abs(p.y - n.y) > NPC_REACH_Y) continue;
    const d = Math.hypot(p.x - n.x, p.y - n.y);
    if (d < bestD) {
      best = n;
      bestD = d;
    }
  }
  return best;
}

/** talks번째로 말을 걸었을 때의 대사(0부터). 끝까지 가면 처음으로 돌아간다. */
export function lineOf(n: Npc, talks: number) {
  return n.lines[talks % n.lines.length];
}
