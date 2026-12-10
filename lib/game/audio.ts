// 외부 음원 없이 Web Audio로 직접 합성하는 배경음악과 효과음.

export const STEPS_PER_BAR = 8;
const BPM = 92;
/** 8분음표 하나의 길이(초). */
const STEP = 60 / BPM / 2;

export function midiToHz(midi: number) {
  return 440 * 2 ** ((midi - 69) / 12);
}

const _ = null;

/** 8마디 멜로디(C 오음계). null은 쉼표. 한 칸이 8분음표다. */
export const MELODY: (number | null)[] = [
  // C
  76, _, 79, _, 76, 74, 72, _,
  74, _, 72, _, 67, _, 69, _,
  // Am
  69, _, 72, _, 76, _, 74, 72,
  69, _, _, _, 72, 74, 76, _,
  // F
  72, _, 69, _, 72, _, 74, 76,
  79, _, 76, _, 74, _, 72, _,
  // G
  79, _, 76, 74, 79, _, 74, _,
  74, _, 76, 74, 72, _, _, _,
];

/** 마디마다 C, Am, F, G 순으로 근음과 5도를 번갈아 친다. 한 코드가 두 마디씩 이어진다. */
export const BASS: (number | null)[] = [48, 45, 41, 43].flatMap((root) => {
  const bar = [root, _, _, _, root + 7, _, _, _];
  return [...bar, ...bar];
});

export type SfxName = "open" | "move" | "close" | "select" | "pay" | "recharge" | "buy" | "deny";

type Tone = { midi: number; at: number; dur: number; type: OscillatorType; gain: number };

const tone = (midi: number, at: number, dur: number, type: OscillatorType = "square", gain = 0.12): Tone => ({ midi, at, dur, type, gain });

export const SFX: Record<SfxName, Tone[]> = {
  open: [tone(72, 0, 0.07), tone(79, 0.07, 0.12)],
  move: [tone(84, 0, 0.045, "square", 0.08)],
  close: [tone(79, 0, 0.07), tone(72, 0.07, 0.12)],
  select: [tone(76, 0, 0.06), tone(76, 0.08, 0.1)],
  pay: [tone(83, 0, 0.07), tone(88, 0.07, 0.3, "square", 0.1)],
  recharge: [tone(60, 0, 0.1, "triangle", 0.2), tone(64, 0.1, 0.1, "triangle", 0.2), tone(67, 0.2, 0.1, "triangle", 0.2), tone(72, 0.3, 0.3, "triangle", 0.2)],
  buy: [tone(72, 0, 0.07), tone(76, 0.07, 0.07), tone(79, 0.14, 0.07), tone(84, 0.21, 0.25)],
  deny: [tone(55, 0, 0.12, "sawtooth", 0.08), tone(52, 0.12, 0.2, "sawtooth", 0.08)],
};

const MASTER_GAIN = 0.5;
const MUTE_KEY = "cloidvalley.muted";

export type GameAudio = {
  /** 첫 사용자 입력 뒤에 호출한다. 그 전에는 AudioContext를 만들지 않아 자동 재생 오류가 없다. */
  start(): void;
  sfx(name: SfxName): void;
  toggleMute(): boolean;
  isMuted(): boolean;
  /** 설정 창의 배경음악/효과음 켜기. 전체 음소거(M)와 따로 저장된다. */
  isMusicOn(): boolean;
  setMusic(on: boolean): void;
  isSfxOn(): boolean;
  setSfx(on: boolean): void;
  /** 탭이 가려지면 멈추고 돌아오면 이어서 재생한다. */
  setHidden(hidden: boolean): void;
  dispose(): void;
  debug(): { state: string; steps: number } | null;
};

const MUSIC_OFF_KEY = "cloidvalley.musicOff";
const SFX_OFF_KEY = "cloidvalley.sfxOff";

/** 저장된 값이 없으면 fallback을 돌려준다. */
function readFlag(key: string, fallback = false) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : raw === "1";
  } catch {
    return fallback;
  }
}

function writeFlag(key: string, value: boolean) {
  try {
    window.localStorage.setItem(key, value ? "1" : "0");
  } catch {
    // 저장할 수 없어도 소리 설정은 이번 방문 동안 유지된다.
  }
}

export function createAudio(): GameAudio {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  let nextTime = 0;
  let step = 0;
  // 처음 방문한 사람에게는 소리 없이 시작한다. M 키나 스피커 버튼으로 켠 뒤에는 그 선택을 기억한다.
  let muted = readFlag(MUTE_KEY, true);
  let musicOn = !readFlag(MUSIC_OFF_KEY);
  let sfxOn = !readFlag(SFX_OFF_KEY);
  let hidden = false;

  const play = (when: number, midi: number, dur: number, type: OscillatorType, gain: number) => {
    if (!ctx || !master) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = midiToHz(midi);
    amp.gain.setValueAtTime(0.0001, when);
    amp.gain.exponentialRampToValueAtTime(gain, when + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(amp).connect(master);
    osc.start(when);
    osc.stop(when + dur + 0.02);
  };

  const schedule = () => {
    if (!ctx) return;
    while (nextTime < ctx.currentTime + 0.3) {
      const i = step % MELODY.length;
      const lead = MELODY[i];
      const bass = BASS[i];
      if (musicOn && lead !== null) play(nextTime, lead, STEP * 1.8, "square", 0.05);
      if (musicOn && bass !== null) play(nextTime, bass, STEP * 3.6, "triangle", 0.16);
      nextTime += STEP;
      step++;
    }
  };

  const applyMute = () => {
    if (!ctx || !master) return;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(muted ? 0 : MASTER_GAIN, ctx.currentTime);
  };

  return {
    start() {
      if (ctx || typeof window === "undefined") return;
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      ctx = new Ctor();
      master = ctx.createGain();
      master.connect(ctx.destination);
      applyMute();
      nextTime = ctx.currentTime + 0.1;
      timer = setInterval(schedule, 60);
      schedule();
      if (hidden) void ctx.suspend();
      else void ctx.resume();
    },
    sfx(name) {
      if (!ctx || muted || !sfxOn) return;
      const now = ctx.currentTime;
      for (const t of SFX[name]) play(now + t.at, t.midi, t.dur, t.type, t.gain);
    },
    toggleMute() {
      muted = !muted;
      writeFlag(MUTE_KEY, muted);
      applyMute();
      return muted;
    },
    isMuted: () => muted,
    isMusicOn: () => musicOn,
    setMusic(on) {
      musicOn = on;
      writeFlag(MUSIC_OFF_KEY, !on);
    },
    isSfxOn: () => sfxOn,
    setSfx(on) {
      sfxOn = on;
      writeFlag(SFX_OFF_KEY, !on);
    },
    setHidden(value) {
      hidden = value;
      if (!ctx) return;
      void (value ? ctx.suspend() : ctx.resume());
    },
    dispose() {
      if (timer) clearInterval(timer);
      void ctx?.close();
      ctx = null;
      master = null;
    },
    debug: () => (ctx ? { state: ctx.state, steps: step } : null),
  };
}
