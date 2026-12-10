/**
 * 마을 화면 색. 게임 안에 시계가 없으므로(docs/decisions/time-and-days.md) 배터리로 하루의 흐름을 보여 준다.
 * 충전한 아침에는 따뜻한 빛, 일할수록 해가 기울고, 바닥나면 밤빛이 된다. 색만 바꾸고 플레이는 제한하지 않는다.
 */
export type Tint = { r: number; g: number; b: number; a: number };

/** 배터리 퍼센트(내림차순)별 덧칠 색. 사이 값은 이어서 섞는다. */
const KEYS: readonly { at: number; tint: Tint }[] = [
  { at: 100, tint: { r: 255, g: 214, b: 140, a: 0.1 } }, // 아침
  { at: 70, tint: { r: 255, g: 255, b: 255, a: 0 } }, // 낮
  { at: 40, tint: { r: 255, g: 255, b: 255, a: 0 } },
  { at: 25, tint: { r: 255, g: 150, b: 70, a: 0.16 } }, // 저녁노을
  { at: 10, tint: { r: 110, g: 60, b: 120, a: 0.32 } },
  { at: 0, tint: { r: 20, g: 30, b: 95, a: 0.5 } }, // 밤
];

export function tintOf(battery: number): Tint {
  const p = Math.min(100, Math.max(0, battery));
  for (let i = 0; i < KEYS.length - 1; i++) {
    const hi = KEYS[i];
    const lo = KEYS[i + 1];
    if (p <= hi.at && p >= lo.at) {
      const k = (p - lo.at) / (hi.at - lo.at);
      const mix = (a: number, b: number) => a * k + b * (1 - k);
      return {
        r: Math.round(mix(hi.tint.r, lo.tint.r)),
        g: Math.round(mix(hi.tint.g, lo.tint.g)),
        b: Math.round(mix(hi.tint.b, lo.tint.b)),
        a: mix(hi.tint.a, lo.tint.a),
      };
    }
  }
  return KEYS[KEYS.length - 1].tint;
}

/** 해가 기울며 등불과 창문 불빛이 켜지는 정도(0–1). 배터리 35% 아래에서 켜지기 시작해 12%면 다 켜진다. */
export function lightOf(battery: number) {
  const p = Math.min(100, Math.max(0, battery));
  const k = Math.min(1, Math.max(0, (35 - p) / (35 - 12)));
  return k * k * (3 - 2 * k);
}

export function tintCss(t: Tint) {
  return `rgba(${t.r}, ${t.g}, ${t.b}, ${t.a.toFixed(3)})`;
}
