/** 주민과의 관계: 호감도, 부탁 진행, 오늘 말을 건 주민. */
export type Social = {
  affinity: Record<string, number>;
  /** 부탁을 맡긴 주민 id별 진행. 없으면 아직 부탁을 받지 않은 것. */
  favors: Record<string, "active" | "done">;
  /** 오늘 이미 말을 걸어 호감도를 올린 주민. 충전하면 비운다. */
  talked: string[];
  /** 반려동물 이야기의 진행. none은 아직 식빵을 못 받은 것, bread는 식빵을 들고 있는 것, adopted는 강아지가 식구가 된 것. */
  pet: PetStage;
};

export type PetStage = "none" | "bread" | "adopted";

export const NEW_SOCIAL: Social = { affinity: {}, favors: {}, talked: [], pet: "none" };

export const MAX_AFFINITY = 5;

/** giver가 맡기고 target에게 전하면 끝나는 배달 부탁. 주민 한 명당 하나. */
export type Favor = { giver: string; target: string; ask: string; reminder: string; deliver: string; reward: number };

export const FAVORS: readonly Favor[] = [
  {
    giver: "toast-owner",
    target: "resident",
    ask: "보리네 집에 식빵 좀 갖다 줄래? 전해 주면 품삯 줄게!",
    reminder: "식빵은 보리한테 갖다 주면 돼. 저 아래 집 앞에 있을 거야.",
    deliver: "어머, 이순채 사장님 식빵이네! 고마워, 이건 수고비야.",
    reward: 50,
  },
  {
    giver: "scarf-owner",
    target: "fridge-bot",
    ask: "털실 한 뭉치를 쿨봇한테 전해 줘. 공장 앞 큰길 쪽에 있을 거야.",
    reminder: "털실은 쿨봇한테 가져다주면 돼. 공장 쪽에 서 있어.",
    deliver: "삐빅. 털실 수령. 따뜻하다. 수고비 지급.",
    reward: 40,
  },
];

export type TalkResult = { social: Social; line: string; reward: number };

const bump = (affinity: Record<string, number>, id: string, by: number) => ({
  ...affinity,
  [id]: Math.min(MAX_AFFINITY, (affinity[id] ?? 0) + by),
});

/**
 * 주민에게 말을 걸었을 때의 결과. 하루에 처음 말을 걸면 호감도가 1 오른다.
 * 부탁을 받은 상태에서 대상에게 말을 걸면 배달이 끝나고 보상을 받는다.
 * 부탁은 호감도가 생긴 뒤 같은 주민과 이어서 이야기할 때 나온다.
 */
export function talk(social: Social, npcId: string, regularLine: string): TalkResult {
  const gained = !social.talked.includes(npcId);
  let next: Social = gained
    ? { ...social, affinity: bump(social.affinity, npcId, 1), talked: [...social.talked, npcId] }
    : social;

  const delivery = FAVORS.find((f) => f.target === npcId && next.favors[f.giver] === "active");
  if (delivery) {
    next = { ...next, favors: { ...next.favors, [delivery.giver]: "done" }, affinity: bump(next.affinity, delivery.giver, 2) };
    return { social: next, line: delivery.deliver, reward: delivery.reward };
  }

  const own = FAVORS.find((f) => f.giver === npcId);
  if (own) {
    const state = next.favors[npcId];
    if (state === "active") return { social: next, line: own.reminder, reward: 0 };
    if (state === undefined && !gained && (next.affinity[npcId] ?? 0) >= 1) {
      return { social: { ...next, favors: { ...next.favors, [npcId]: "active" } }, line: own.ask, reward: 0 };
    }
  }
  return { social: next, line: regularLine, reward: 0 };
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

/** 저장 데이터에서 알려진 주민과 올바른 값만 남긴다. 없거나 깨졌으면 빈 관계. */
export function cleanSocial(raw: unknown): Social {
  if (!isObject(raw)) return NEW_SOCIAL;
  const affinity: Record<string, number> = {};
  if (isObject(raw.affinity)) {
    for (const [id, n] of Object.entries(raw.affinity)) {
      if (typeof n === "number" && Number.isInteger(n) && n > 0) affinity[id] = Math.min(MAX_AFFINITY, n);
    }
  }
  const favors: Social["favors"] = {};
  if (isObject(raw.favors)) {
    for (const f of FAVORS) {
      const v = raw.favors[f.giver];
      if (v === "active" || v === "done") favors[f.giver] = v;
    }
  }
  const talked = Array.isArray(raw.talked) ? [...new Set(raw.talked.filter((x): x is string => typeof x === "string"))] : [];
  // pet은 나중에 생긴 필드라 없으면 아직 시작 전으로 읽는다.
  const pet: PetStage = raw.pet === "bread" || raw.pet === "adopted" ? raw.pet : "none";
  return { affinity, favors, talked, pet };
}
