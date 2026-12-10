import { NPC, buildings, doorOf, type Building } from "@/lib/game/village";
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
  "scarf-shop": "어서 오세요. 오늘은 포근한 색 스카프가 많이 들어왔어요.",
  "lg-factory": "클로이드 왔구나. 오늘도 할 일이 쌓여 있다네.",
};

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

const NPC_REACH_X = 20;
const NPC_REACH_Y = 18;

/** 주민 곁에 서 있는지. 주민은 장애물이라 앞뒤 어디서든 말을 걸 수 있다. */
export function nearNpc(p: Vec) {
  return Math.abs(p.x - NPC.x) <= NPC_REACH_X && Math.abs(p.y - NPC.y) <= NPC_REACH_Y;
}

export const NPC_GREETING = "안녕, 클로이드! 오늘도 마을이 참 평화롭지?";
