import type { Option } from "@/lib/game/loop";
import type { Stats } from "@/lib/game/loop";

/** 마을 축제 모금: 단계별로 한 번에 내고, 끝까지 내면 축제가 열린다. */
export type Festival = {
  /** 기부를 마친 단계 수. 0이면 아직 시작 전. */
  stage: number;
  /** 축제 장면을 이미 봤는지. */
  seen: boolean;
};

export const NEW_FESTIVAL: Festival = { stage: 0, seen: false };

type StageSpec = { price: number; /** 기부 직후 클로이드의 한마디. */ line: string };

export const FESTIVAL_STAGES: readonly StageSpec[] = [
  { price: 150, line: "깃발 줄이 걸렸다. 광장이 벌써 들뜬 분위기다." },
  { price: 300, line: "등불과 탁자가 놓였다. 이제 정말 축제 같다." },
  { price: 350, line: "무대와 꽃 장식이 완성됐다. 마을 사람들이 모이기 시작한다." },
];

export const FESTIVAL_DONE = FESTIVAL_STAGES.length;

export const isFestivalOpen = (f: Festival) => f.stage >= FESTIVAL_DONE;

/** 다음에 낼 금액. 다 냈으면 null. */
export function nextDonation(f: Festival): number | null {
  return FESTIVAL_STAGES[f.stage]?.price ?? null;
}

/** 모금함 대화창의 첫 말. */
export function fundGreeting(f: Festival): string {
  const price = nextDonation(f);
  if (price === null) return "축제는 끝났어요. 모두 고마워요, 클로이드!";
  if (f.stage === 0) return `마을 축제 모금함이야. 광장을 꾸미려면 ${price}원이 필요해.`;
  return `${f.stage}단계까지 모였어. 다음 단계는 ${price}원이야.`;
}

const EXIT: Option = { id: "exit", label: "나가기" };

export function fundOptions(f: Festival): Option[] {
  const price = nextDonation(f);
  return price === null ? [EXIT] : [{ id: "donate", label: `기부하기 (${price}원)` }, EXIT];
}

export type DonateOutcome = { ok: true; stats: Stats; festival: Festival; message: string } | { ok: false; message: string };

export function donate(stats: Stats, f: Festival): DonateOutcome {
  const spec = FESTIVAL_STAGES[f.stage];
  if (!spec) return { ok: false, message: "축제는 이미 열렸어요" };
  if (stats.money < spec.price) return { ok: false, message: "마음만은 부자입니다" };
  return {
    ok: true,
    stats: { ...stats, money: stats.money - spec.price },
    festival: { ...f, stage: f.stage + 1 },
    message: spec.line,
  };
}

/** 저장 데이터에서 올바른 값만 남긴다. 없거나 깨졌으면 시작 전. */
export function cleanFestival(raw: unknown): Festival {
  if (typeof raw !== "object" || raw === null) return NEW_FESTIVAL;
  const r = raw as Record<string, unknown>;
  const stage = typeof r.stage === "number" && Number.isInteger(r.stage) && r.stage >= 0 ? Math.min(r.stage, FESTIVAL_DONE) : 0;
  return { stage, seen: r.seen === true && stage >= FESTIVAL_DONE };
}

/** 축제 장면에서 주민마다 한마디. 없는 주민은 FALLBACK_LINE. */
export const FESTIVAL_LINES: Record<string, string> = {
  resident: "마을에 이런 날이 오다니! 클로이드 덕분이에요.",
  "toast-owner": "축제 빵은 내가 책임질게! 오늘은 공짜로 나눠 줄 거야.",
  "scarf-owner": "축제엔 스카프지. 다들 목이 따뜻하게 놀다 가요.",
  "fridge-bot": "삐빅. 분위기 온도 상승. 나는 아직 3도, 정상.",
  toycrane: "와, 클로이드가 해냈네. 이건 한 번에 잡힌 인형이야!",
  "auntie-1": "어머, 등불 좀 봐. 이렇게 예쁠 줄이야.",
  "auntie-2": "털실로 장식도 할 걸 그랬나 봐. 내년엔 내가 맡을게.",
  "auntie-3": "나는 앞줄에서 볼래. 단골은 자리부터 달라야지.",
  "auntie-4": "깃발 줄이 반듯하네. 누가 달았는지 칭찬해 줘야겠어.",
};

const FALLBACK_LINE = "오늘은 정말 좋은 날이야!";

export const festivalLineOf = (npcId: string) => FESTIVAL_LINES[npcId] ?? FALLBACK_LINE;

type Spot = { x: number; y: number };

/**
 * 축제 장면에서 주민이 서는 자리. 클로이드(광장 한가운데) 둘레의 앞뒤 두 줄이다.
 * 위쪽 줄은 무대 쪽을 향해 서고, 아래쪽 줄은 클로이드를 둘러싼다.
 */
export function gatherSpots(count: number): Spot[] {
  const top = Math.ceil(count / 2);
  const spots: Spot[] = [];
  for (let i = 0; i < count; i++) {
    const inTop = i < top;
    const n = inTop ? top : count - top;
    const k = inTop ? i : i - top;
    spots.push({ x: Math.round(320 + (k - (n - 1) / 2) * 20), y: inTop ? 190 : 238 });
  }
  return spots;
}
