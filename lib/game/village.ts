export type Rect = { x: number; y: number; w: number; h: number };

export type BuildingStyle = "dome" | "cottage" | "toast" | "scarf" | "factory" | "academy" | "cabin" | "villa";

export type Building = Rect & {
  id: string;
  name: string;
  style: BuildingStyle;
  /** 외출 중이라 들어갈 수 없는 집. 문 앞에서 말만 나온다. */
  away?: boolean;
};

export const TILE = 16;
export const MAP_WIDTH = 40 * TILE;
export const MAP_HEIGHT = 26 * TILE;

// Main roads cross at the village plaza.
export const ROAD_H: Rect = { x: 0, y: 192, w: MAP_WIDTH, h: 32 };
export const ROAD_V: Rect = { x: 304, y: 0, w: 32, h: MAP_HEIGHT };
export const PLAZA = { cx: 320, cy: 208, r: 44 };

export const buildings: Building[] = [
  { id: "cloid-home", name: "클로이드의 집", style: "dome", x: 48, y: 56, w: 80, h: 56 },
  { id: "resident-home", name: "보리의 집", style: "cottage", x: 48, y: 264, w: 80, h: 64 },
  { id: "toast-shop", name: "구삭토스트", style: "toast", x: 208, y: 48, w: 80, h: 72 },
  { id: "scarf-shop", name: "스카프 가게", style: "scarf", x: 448, y: 256, w: 96, h: 72 },
  { id: "lg-factory", name: "LG 공장", style: "factory", x: 424, y: 32, w: 160, h: 88 },
  { id: "toycrane-home", name: "토이크레인쌤의 집", style: "academy", x: 356, y: 264, w: 80, h: 64 },
  { id: "away-sunflower", name: "해바라기 집", style: "cabin", away: true, x: 344, y: 100, w: 72, h: 56 },
  { id: "away-lark", name: "종달새 집", style: "villa", away: true, x: 176, y: 136, w: 72, h: 52 },
];

/** Door center at the bottom of a building. The toast shop's door sits right of center, as drawn in art.ts. */
export function doorOf(b: Building) {
  return { x: b.style === "toast" ? b.x + b.w - 20 : b.x + b.w / 2, y: b.y + b.h };
}

export type Tree = { x: number; y: number; kind: "round" | "blossom" };

export const TREE_W = 16;
export const TREE_H = 24;

export const trees: Tree[] = [
  { x: 160, y: 120, kind: "round" },
  { x: 150, y: 2, kind: "blossom" },
  { x: 176, y: 14, kind: "round" },
  { x: 360, y: 4, kind: "round" },
  { x: 384, y: 22, kind: "blossom" },
  { x: 612, y: 4, kind: "round" },
  { x: 6, y: 130, kind: "round" },
  { x: 8, y: 160, kind: "blossom" },
  { x: 4, y: 336, kind: "round" },
  { x: 10, y: 380, kind: "blossom" },
  { x: 60, y: 388, kind: "round" },
  { x: 120, y: 384, kind: "round" },
  { x: 292, y: 386, kind: "blossom" },
  { x: 384, y: 386, kind: "round" },
  { x: 420, y: 390, kind: "round" },
  { x: 560, y: 388, kind: "blossom" },
  { x: 604, y: 380, kind: "round" },
  { x: 616, y: 150, kind: "blossom" },
  { x: 612, y: 300, kind: "round" },
  { x: 340, y: 362, kind: "round" },
  { x: 260, y: 312, kind: "blossom" },
  { x: 556, y: 140, kind: "round" },
  { x: 250, y: 140, kind: "round" },
];

export function trunkOf(t: Tree): Rect {
  return { x: t.x + 5, y: t.y + 17, w: 6, h: 6 };
}

export const fences: Rect[] = [
  { x: 150, y: 256, w: 72, h: 6 },
  { x: 150, y: 330, w: 72, h: 6 },
  { x: 432, y: 132, w: 64, h: 6 },
  { x: 528, y: 132, w: 64, h: 6 },
];

/** Vegetable garden inside the fenced patch near the resident home. */
export const GARDEN: Rect = { x: 156, y: 270, w: 60, h: 52 };

export type NpcLook = "resident" | "toast-owner" | "scarf-owner" | "fridge-bot" | "toycrane" | "auntie";

/** A villager standing beside a door path. (x, y) is the bottom center; lines cycle each time CLOiD talks. */
export type Npc = { id: string; name: string; look: NpcLook; x: number; y: number; lines: string[]; /** 같은 모습의 주민끼리 색을 달리하는 번호. */ tone?: number };

export const NPCS: Npc[] = [
  {
    id: "resident",
    name: "보리",
    look: "resident",
    x: 116,
    y: 336,
    lines: ["안녕하세요, 클로이드! 오늘도 마을이 참 평화롭죠?", "텃밭 양배추가 제법 컸어요. 곧 수확해야겠어요.", "집안일 도와줘서 늘 고마워요."],
  },
  {
    id: "toast-owner",
    name: "이순채 사장님",
    look: "toast-owner",
    x: 244,
    y: 134,
    lines: ["오늘 버터 향 좋지? 새벽부터 반죽했단다.", "빵 굽는 건 타이밍이 전부야. 너라면 잘할 거야.", "바쁠 때 도와주면 품삯은 넉넉히 줄게!"],
  },
  {
    id: "scarf-owner",
    name: "우진 사장님",
    look: "scarf-owner",
    x: 524,
    y: 342,
    lines: ["실 감는 일 손이 모자라. 시간 되면 들어와.", "빨간 스카프는 클로이드한테 딱일 거야.", "털실은 천천히, 고르게 감아야 예쁘게 나와."],
  },
  {
    id: "fridge-bot",
    name: "쿨봇",
    look: "fridge-bot",
    x: 540,
    y: 152,
    lines: ["삐빅. 반갑다, 클로이드. 내부 온도 3도, 정상.", "공장 일은 힘들다. 배터리를 꼭 확인할 것.", "나도 언젠가 스카프를 두르고 싶다. 삐빅."],
  },
  {
    id: "toycrane",
    name: "토이크레인쌤",
    look: "toycrane",
    x: 428,
    y: 340,
    lines: [
      "어서 와, 클로이드! 직접 만들어 봐야 진짜 내 것이 되는 법이야.",
      "개발만 11년 했는데도 에러는 매번 새롭더라. 같이 고쳐 보자.",
      "AI한테 맡기기만 하지 말고, 왜 그렇게 짰는지 꼭 물어봐. 그게 공부야.",
      "인형 뽑기처럼 한 번에 안 잡혀도 괜찮아. 크레인은 다시 내려가면 되니까.",
      "내 집에서 AI 프롬프트 미션을 열고 있어. 로봇인 네가 AI를 배우면 제일 빠를걸?",
    ],
  },
  {
    id: "auntie-1",
    name: "수다쟁이 아주머니",
    look: "auntie",
    tone: 0,
    x: 460,
    y: 346,
    lines: ["이 집 스카프가 그렇게 포근하대. 나도 줄 서서 기다리는 중이야.", "우진 사장님 솜씨는 이 동네에서 알아주지."],
  },
  {
    id: "auntie-2",
    name: "털실 아주머니",
    look: "auntie",
    tone: 1,
    x: 474,
    y: 358,
    lines: ["털실 색이 올해는 유난히 곱더라. 뭘 고를지 고민이야.", "클로이드, 너도 스카프 사러 왔니? 빨간색이 참 잘 어울리겠다."],
  },
  {
    id: "auntie-3",
    name: "단골 아주머니",
    look: "auntie",
    tone: 2,
    x: 548,
    y: 350,
    lines: ["나는 여기 단골이야. 겨울마다 하나씩 사 간다니까.", "줄이 길어도 괜찮아. 기다리면서 수다 떠는 재미가 있거든."],
  },
  {
    id: "auntie-4",
    name: "꼼꼼 아주머니",
    look: "auntie",
    tone: 3,
    x: 566,
    y: 344,
    lines: ["이거 봐, 뜨개 코가 얼마나 촘촘한지. 사장님은 대충이 없어.", "오늘은 구경만 하려고 했는데, 또 사게 생겼네."],
  },
];

/** 가게나 집에 들어갔을 때 맞아 주는 주인. 대화창에 이 사람의 얼굴이 나온다. */
export const HOST_OF: Record<string, NpcLook> = {
  "resident-home": "resident",
  "toast-shop": "toast-owner",
  "scarf-shop": "scarf-owner",
  "lg-factory": "fridge-bot",
  "toycrane-home": "toycrane",
};

export function npcBox(n: Npc): Rect {
  return { x: n.x - 6, y: n.y - 4, w: 12, h: 4 };
}

/** 마을을 꾸미는 소품. 연못, 벤치, 우물은 통과할 수 없고 꽃밭은 바닥에 깔린 장식이다. */
// 보리 집으로 가는 길(y 340–352) 아래에 둔다. 길을 가로막으면 안 된다.
export const POND: Rect = { x: 196, y: 362, w: 84, h: 36 };
export const WELL: Rect = { x: 136, y: 232, w: 16, h: 16 };
export const BENCHES: Rect[] = [
  { x: 252, y: 170, w: 16, h: 10 },
  { x: 352, y: 238, w: 16, h: 10 },
];
export const FLOWER_BEDS: Rect[] = [
  { x: 104, y: 172, w: 36, h: 10 },
  { x: 256, y: 236, w: 28, h: 8 },
  { x: 440, y: 176, w: 36, h: 10 },
  { x: 560, y: 176, w: 32, h: 10 },
  { x: 150, y: 364, w: 36, h: 10 },
];
export const BUTTERFLY_SPOTS = [
  { x: 110, y: 160 },
  { x: 200, y: 110 },
  { x: 380, y: 190 },
  { x: 500, y: 170 },
  { x: 160, y: 360 },
  { x: 560, y: 380 },
];

/** 광장의 마을 축제 모금함. 길을 막지 않는 광장 남서쪽에 둔다. */
export const FUND_BOX: Rect = { x: 290, y: 228, w: 12, h: 10 };

/** 2단계 이후 광장 북서쪽에 놓이는 축제 탁자. 통과할 수 없다. */
export const FESTIVAL_TABLE: Rect = { x: 282, y: 164, w: 16, h: 10 };
/** 3단계 이후 광장 북동쪽에 깔리는 낮은 무대. 걸어서 올라설 수 있다. */
export const FESTIVAL_STAGE: Rect = { x: 338, y: 170, w: 32, h: 20 };

export const PLAYER_START = { x: 320, y: 214 };

export const solids: Rect[] = [...buildings, ...trees.map(trunkOf), ...fences, ...NPCS.map(npcBox), POND, WELL, FUND_BOX, ...BENCHES];

export function intersects(a: Rect, b: Rect) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

export function overlapsSolid(box: Rect) {
  return solids.some((s) => intersects(box, s));
}

/** 걸어 다닐 수 있는 장소 하나: 크기와 장애물. 이동과 충돌은 월드를 받아 계산한다. */
export type World = { width: number; height: number; solids: readonly Rect[] };

export const VILLAGE_WORLD: World = { width: MAP_WIDTH, height: MAP_HEIGHT, solids };
const FESTIVAL_WORLD: World = { ...VILLAGE_WORLD, solids: [...solids, FESTIVAL_TABLE] };

/** 축제 모금 단계에 따른 마을. 탁자가 놓인 2단계부터 장애물이 하나 늘어난다. */
export function villageWorldOf(festivalStage: number): World {
  return festivalStage >= 2 ? FESTIVAL_WORLD : VILLAGE_WORLD;
}

export function overlapsWorld(world: World, box: Rect) {
  return world.solids.some((s) => intersects(box, s));
}
