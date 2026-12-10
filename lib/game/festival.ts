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
