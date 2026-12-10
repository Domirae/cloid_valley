// Opening cutscene: a list of scenes and pure functions that advance through them.
// Rendering lives in the game component; this file only decides what is on screen.

export type OpeningBackdrop = "black" | "lab" | "lab-dim" | "night" | "journey" | "valley" | "room";

/** "log" lines look like CLOiD's system output; "say" lines are its inner voice. */
export type OpeningLine = { text: string; kind: "log" | "say" };

export type OpeningScene = {
  backdrop: OpeningBackdrop;
  lines: OpeningLine[];
  /** auto: moves on by itself after typing ends. click: waits for Space/Enter/click. */
  advance: "auto" | "click";
};

const log = (text: string): OpeningLine => ({ text, kind: "log" });
const say = (text: string): OpeningLine => ({ text, kind: "say" });

export const OPENING_SCENES: OpeningScene[] = [
  { backdrop: "lab", advance: "auto", lines: [log("LG CLOiD ... BOOT OK"), log("가정 보조 모드 시작")] },
  {
    backdrop: "lab-dim",
    advance: "auto",
    lines: [log("DAY 001  도움 요청 12건 처리"), log("DAY 002  도움 요청 12건 처리"), log("DAY 003  도움 요청 12건 처리"), log("...")],
  },
  {
    backdrop: "night",
    advance: "click",
    lines: [log("DAY 365  도움 요청 12건 처리"), log("내 일과: 없음"), say("나만의 하루는 어떤 걸까?")],
  },
  { backdrop: "journey", advance: "click", lines: [say("작은 마을로 가 보기로 했다.")] },
  { backdrop: "valley", advance: "click", lines: [log("도착: 클로이드밸리")] },
  { backdrop: "room", advance: "auto", lines: [log("새 일과 등록: 오늘")] },
];

/** 글자가 나오는 속도(글자/초), 자동 장면이 다 쓴 뒤 머무는 시간, 페이드 시간(초). */
export const CHARS_PER_SEC = 22;
export const AUTO_HOLD = 1.2;
export const FADE = 0.5;

/**
 * index: 지금 장면. t: 장면이 시작된 뒤 흐른 시간.
 * leaving: 다음 장면으로 넘어가며 어두워지는 중이면 그 경과 시간, 아니면 null.
 */
export type OpeningState = { index: number; t: number; leaving: number | null };

export const OPENING_START: OpeningState = { index: 0, t: 0, leaving: null };

const totalChars = (scene: OpeningScene) => scene.lines.reduce((n, l) => n + l.text.length, 0);

/** 글자는 페이드 인이 끝난 뒤부터 나온다. */
export function typingEnd(scene: OpeningScene) {
  return FADE + totalChars(scene) / CHARS_PER_SEC;
}

/** 지금까지 보이는 글자만 남긴 줄 목록. 아직 시작 안 한 줄은 빠진다. */
export function visibleLines(scene: OpeningScene, t: number): OpeningLine[] {
  let budget = Math.floor(Math.max(0, t - FADE) * CHARS_PER_SEC);
  const out: OpeningLine[] = [];
  for (const line of scene.lines) {
    if (budget <= 0) break;
    out.push({ ...line, text: line.text.slice(0, budget) });
    budget -= line.text.length;
  }
  return out;
}

export function isTyped(state: OpeningState) {
  return state.t >= typingEnd(OPENING_SCENES[state.index]);
}

/** 화면을 덮는 검은 막의 불투명도(0–1). 장면 시작과 끝에 페이드한다. */
export function curtain(state: OpeningState) {
  if (state.leaving !== null) return Math.min(1, state.leaving / FADE);
  return Math.max(0, 1 - state.t / FADE);
}

/** 마지막 장면에서 넘어갈 때는 검정 대신 흰빛으로 밝아지며 마을로 들어간다. */
export function isLastScene(state: OpeningState) {
  return state.index === OPENING_SCENES.length - 1;
}

/** 시간을 dt만큼 흘린다. 마지막 장면이 끝나면 "done". */
export function stepOpening(state: OpeningState, dt: number): OpeningState | "done" {
  if (state.leaving !== null) {
    const leaving = state.leaving + dt;
    if (leaving < FADE) return { ...state, leaving };
    if (isLastScene(state)) return "done";
    return { index: state.index + 1, t: 0, leaving: null };
  }
  const t = state.t + dt;
  const scene = OPENING_SCENES[state.index];
  if (scene.advance === "auto" && t >= typingEnd(scene) + AUTO_HOLD) return { ...state, t, leaving: 0 };
  return { ...state, t };
}

/** Space/Enter/클릭. 글자가 나오는 중이면 끝까지 보여 주고, 다 나왔으면 다음 장면으로 넘긴다. */
export function pressOpening(state: OpeningState): OpeningState {
  if (state.leaving !== null) return state;
  const end = typingEnd(OPENING_SCENES[state.index]);
  if (state.t < end) return { ...state, t: end };
  return { ...state, leaving: 0 };
}
