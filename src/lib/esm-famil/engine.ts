// موتور محض بازی اسم‌فامیل — بدون وابستگی به React یا شبکه
import {
  CATS,
  GameAction,
  GameState,
  GameSettings,
  LETTERS,
  MAX_ANSWER_LEN,
  MAX_PLAYERS,
  MAX_TIMER,
  MIN_TIMER,
  Phase,
  Player,
  RoundResult,
  defaultSettings,
} from "./types";

export function randCode(n = 5): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let x = "";
  for (let i = 0; i < n; i++) x += chars[Math.floor(Math.random() * chars.length)];
  return x;
}

export function newPid(prefix = "p"): string {
  return (
    prefix + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
  );
}

/** نرمال‌سازی متن فارسی برای مقایسهٔ پاسخ‌ها (حذف فاصله/نیم‌فاصله، یکسان‌سازی ی و ک) */
export function normalize(s: string): string {
  return String(s || "")
    .trim()
    .replace(/[\u200c\u200f\u200e\s]+/g, "")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .toLowerCase();
}

/** تبدیل ارقام لاتین به فارسی برای نمایش */
export function fa(v: string | number): string {
  return String(v).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]);
}

export function escapeHtml(s: unknown): string {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string,
  );
}

export function activeCats(cfg?: GameSettings | null): [string, string, string][] {
  const settings = cfg;
  return CATS.filter(([k]) => settings?.categories?.[k] !== false) as [string, string, string][];
}

export function roundSettingsOf(state: GameState | null): GameSettings {
  return state?.roundSettings || state?.settings || defaultSettings();
}

export function makeState(code: string, hostPid: string, hostName: string): GameState {
  const cfg = defaultSettings();
  return {
    room: code,
    host: hostPid,
    players: [{ id: hostPid, name: hostName, score: 0 }],
    phase: "lobby",
    round: 0,
    letter: "؟",
    deadline: 0,
    answers: {},
    results: [],
    usedLetters: [],
    submitted: [],
    settings: cfg,
    roundSettings: structuredClone(cfg),
  };
}

export function addLocalPlayers(state: GameState, names: string[]): GameState {
  names.forEach((n) => {
    const nm = n.trim().slice(0, 18);
    if (nm && !state.players.some((p) => p.name === nm) && state.players.length < MAX_PLAYERS) {
      state.players.push({ id: newPid("L"), name: nm, score: 0 });
    }
  });
  return state;
}

export function canStart(state: GameState | null): boolean {
  if (!state) return false;
  const cats = activeCats(state.settings);
  const cfg = state.settings;
  if (!cats.length) return false;
  if (!cfg.timerEnabled && !cfg.autoFinishAll && !cfg.allowHostStop) return false;
  return state.players.length >= 1;
}

/** اجرای یک اکشن توسط میزبان؛ در صورت تغییر، state جدید برمی‌گرداند */
export function handleAction(pid: string, state: GameState, action: GameAction): GameState | null {
  if (!state) return null;
  const isHost = pid === state.host;
  const type = action.type;
  const payload = action.payload || {};

  if (type === "start") {
    if (!isHost || state.phase === "playing") return null;
    if (!canStart(state)) return null;
    const cfg = state.settings;
    const next = structuredClone(state);
    next.round += 1;
    let letter: string;
    if (cfg.letterMode === "manual") {
      letter = LETTERS.includes(cfg.selectedLetter) ? cfg.selectedLetter : "ا";
    } else {
      const pool =
        cfg.noRepeatLetter && state.usedLetters.length < LETTERS.length
          ? LETTERS.filter((l) => !state.usedLetters.includes(l))
          : LETTERS;
      letter = pool[Math.floor(Math.random() * pool.length)];
    }
    next.letter = letter;
    if (cfg.letterMode === "random" && cfg.noRepeatLetter) {
      next.usedLetters = [...next.usedLetters, letter];
      if (next.usedLetters.length >= LETTERS.length) next.usedLetters = [];
    }
    next.roundSettings = structuredClone(cfg);
    next.answers = {};
    next.submitted = [];
    next.results = [];
    next.deadline = cfg.timerEnabled
      ? Date.now() + Math.max(MIN_TIMER, Math.min(MAX_TIMER, cfg.timerSeconds || 60)) * 1000
      : 0;
    next.phase = "playing";
    return next;
  }

  if (type === "submit") {
    if (state.phase !== "playing") return null;
    if (state.roundSettings?.timerEnabled && Date.now() >= state.deadline) {
      const done = finishRound(state);
      return done;
    }
    if (state.submitted.includes(pid)) return null;
    const next = structuredClone(state);
    const answers: Record<string, string> = {};
    activeCats(next.roundSettings).forEach(([key]) => {
      answers[key] = String(payload.answers?.[key] || "")
        .trim()
        .slice(0, MAX_ANSWER_LEN);
    });
    next.answers[pid] = answers;
    next.submitted = [...next.submitted, pid];
    if (next.roundSettings?.autoFinishAll && next.submitted.length >= next.players.length) {
      return finishRound(next);
    }
    return next;
  }

  if (type === "stop") {
    if (!isHost || state.phase !== "playing" || !roundSettingsOf(state).allowHostStop) return null;
    return finishRound(state);
  }

  if (type === "settings") {
    if (!isHost || !["lobby", "results"].includes(state.phase)) return null;
    const next = structuredClone(state);
    next.settings = action.payload?.settings || next.settings;
    return next;
  }

  if (type === "next") {
    if (!isHost || state.phase !== "results") return null;
    const next = structuredClone(state);
    next.phase = "lobby";
    next.answers = {};
    next.results = [];
    next.submitted = [];
    return next;
  }

  return null;
}

/** امتیازدهی پایان دور */
export function finishRound(state: GameState): GameState {
  if (state.phase !== "playing") return state;
  const cfg = roundSettingsOf(state);
  const cats = activeCats(cfg);
  const totals: Record<string, number> = {};
  for (const [cat] of cats) {
    const groups: Record<string, string[]> = {};
    for (const p of state.players) {
      const raw = state.answers[p.id]?.[cat] || "";
      const val = normalize(raw);
      if (!val) continue;
      if (cfg.enforceLetter && !val.startsWith(normalize(state.letter))) continue;
      (groups[val] ??= []).push(p.id);
    }
    for (const ids of Object.values(groups)) {
      const points = ids.length === 1 ? 10 : cfg.duplicatePoints ? 5 : 0;
      ids.forEach((id) => (totals[id] = (totals[id] || 0) + points));
    }
  }
  const results: RoundResult[] = state.players
    .map((p: Player) => {
      const answers = state.answers[p.id] || Object.fromEntries(cats.map(([key]) => [key, ""]));
      const points = totals[p.id] || 0;
      return { id: p.id, name: p.name, answers, points } as RoundResult;
    })
    .sort((a: RoundResult, b: RoundResult) => b.points - a.points);

  const next = structuredClone(state);
  results.forEach((r) => {
    const pl = next.players.find((x: Player) => x.id === r.id);
    if (pl) pl.score = (pl.score || 0) + r.points;
  });
  next.results = results;
  next.phase = "results" as Phase;
  return next;
}

/** آیا زمان دور به پایان رسیده است؟ (فقط میزبان اجرا می‌کند) */
export function timeUp(state: GameState): boolean {
  if (state.phase !== "playing") return false;
  const cfg = roundSettingsOf(state);
  return !!cfg.timerEnabled && Date.now() >= state.deadline;
}

/** ثانیه‌های باقی‌مانده دور */
export function remainingSeconds(state: GameState): number {
  if (!state.roundSettings?.timerEnabled) return 0;
  return Math.max(0, Math.ceil((state.deadline - Date.now()) / 1000));
}
