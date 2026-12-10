import type { Facing } from "@/lib/game/art";
import type { PetStage, Social } from "@/lib/game/favors";
import type { Vec } from "@/lib/game/movement";
import type { NpcLook } from "@/lib/game/village";

/** 반려동물 이야기: 2일 차에 식빵을 받고, 3일 차에 길 잃은 강아지에게 주면 식구가 된다. */
export const PET_NAME = "식빵이";
export const BREAD_GIVER = "toast-owner";
export const BREAD_GIVER_NAME = "이순채 사장님";
export const BREAD_GIVER_LOOK: NpcLook = "toast-owner";
/** 식빵을 받을 수 있게 되는 날과, 길 잃은 강아지가 마을에 나타나는 날. */
export const BREAD_DAY = 2;
export const PUP_DAY = 3;
/** 길 잃은 강아지가 앉아 있는 곳(발 밑 기준). 큰길 옆 풀밭이라 어디서든 눈에 띈다. */
export const PUP_SPOT: Vec = { x: 396, y: 244 };
const PUP_REACH_X = 22;
const PUP_REACH_Y = 18;

export type DialogLine = { title: string; body: string; speaker?: NpcLook };

/** 이 말을 건 상대가 식빵을 줄 차례인지. 이순채 사장님에게 2일 차부터 처음 말을 걸 때다. */
export function breadGiftDue(social: Social, day: number, npcId: string) {
  return npcId === BREAD_GIVER && day >= BREAD_DAY && social.pet === "none";
}

export function breadGiftLines(): DialogLine[] {
  return [
    { title: BREAD_GIVER_NAME, body: "어제 일 도와줘서 고마웠어. 이거 갓 구운 식빵인데 가져가렴!", speaker: BREAD_GIVER_LOOK },
    { title: "클로이드", body: "식빵을 받았다. 로봇은 빵을 먹지 않는데. 어디에 쓰지? 일단 주머니에 넣었다." },
  ];
}

/** 강아지가 마을에 있는지. 3일 차부터 나타나고, 식구가 되면 따라다니니 제자리에서는 사라진다. */
export const pupStray = (social: Social, day: number) => social.pet !== "adopted" && day >= PUP_DAY;

export function nearPup(p: Vec) {
  return Math.abs(p.x - PUP_SPOT.x) <= PUP_REACH_X && Math.abs(p.y - PUP_SPOT.y) <= PUP_REACH_Y;
}

/** 길 잃은 강아지에게 다가갔을 때의 장면과 그 뒤의 상태. */
export function meetPup(pet: PetStage): { lines: DialogLine[]; pet: PetStage } {
  if (pet === "bread") {
    return {
      pet: "adopted",
      lines: [
        { title: "길 잃은 강아지", body: "낑… 목줄도 없이 배를 곯고 있다. 주머니의 식빵을 꺼내 내밀었다." },
        { title: "길 잃은 강아지", body: "킁킁 냄새를 맡더니 허겁지겁 먹어 치웠다. 냠냠!" },
        { title: "새 식구", body: `꼬리를 흔들며 졸졸 따라온다. 이름은 "${PET_NAME}"로 하자!` },
      ],
    };
  }
  return {
    pet,
    lines: [{ title: "길 잃은 강아지", body: "낑… 배가 고픈 모양이다. 먹을 걸 구해 줘야겠는데, 구삭토스트 사장님이 뭔가 주시지 않을까?" }],
  };
}

const PET_LINES = ["꼬리를 신나게 흔든다. 멍!", "손을 핥는다. 간지럽다. 로봇인데도.", "발치에 동그랗게 앉아 쳐다본다.", "킁킁. 주머니에 빵이 더 없나 확인하는 중이다."];

/** 식구가 된 강아지를 쓰다듬었을 때의 장면. count번째로 쓰다듬는 것(0부터). */
export function petLine(count: number): DialogLine {
  return { title: PET_NAME, body: PET_LINES[count % PET_LINES.length] };
}

export type PupState = { x: number; y: number; facing: "left" | "right"; moving: boolean };

/** 따라다닐 때 주인과 유지하는 거리와 걷는 속도(px/s). */
const FOLLOW_GAP = 16;
const FOLLOW_SPEED = 90;

/** 식구가 된 강아지가 주인을 따라 한 걸음 움직인다. 가까우면 멈추고, 너무 멀면(순간이동 등) 곁으로 데려온다. */
export function followStep(pup: PupState, owner: Vec, ownerFacing: Facing, dt: number): PupState {
  const dx = owner.x - pup.x;
  const dy = owner.y - pup.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 160) {
    const behind = ownerFacing === "left" ? 14 : ownerFacing === "right" ? -14 : 0;
    return { x: owner.x + behind, y: owner.y + (ownerFacing === "up" ? 12 : 0), facing: pup.facing, moving: false };
  }
  if (dist <= FOLLOW_GAP) return { ...pup, moving: false };
  const move = Math.min(dist - FOLLOW_GAP, FOLLOW_SPEED * dt);
  return {
    x: pup.x + (dx / dist) * move,
    y: pup.y + (dy / dist) * move,
    facing: Math.abs(dx) > 1 ? (dx < 0 ? "left" : "right") : pup.facing,
    moving: true,
  };
}
