// انواع و ثابت‌های بازی اسم‌فامیل
export const CATS: readonly [key: string, label: string, emoji: string][] = [
  ["name", "اسم", "👦"],
  ["family", "فامیل", "👨‍👩‍👧"],
  ["city", "شهر", "🏙️"],
  ["country", "کشور", "🌍"],
  ["food", "غذا", "🍽️"],
  ["animal", "حیوان", "🐾"],
  ["fruit", "میوه", "🍎"],
  ["color", "رنگ", "🎨"],
  ["object", "اشیا", "📦"],
  ["job", "شغل", "💼"],
] as const;

export const LETTERS = Array.from("ابپتثجچحخدذرزژسشصضطظعغفقکگلمنوهی");

export const MAX_PLAYERS = 12;
export const MIN_LOCAL_PLAYERS = 2;
export const MAX_ANSWER_LEN = 35;
export const MIN_TIMER = 10;
export const MAX_TIMER = 600;

export type Phase = "lobby" | "playing" | "results";
export type LetterMode = "random" | "manual";

export interface Player {
  id: string;
  name: string;
  score: number;
}

export interface GameSettings {
  timerEnabled: boolean;
  timerSeconds: number;
  letterMode: LetterMode;
  selectedLetter: string;
  categories: Record<string, boolean>;
  enforceLetter: boolean;
  duplicatePoints: boolean;
  autoFinishAll: boolean;
  noRepeatLetter: boolean;
  showScoreboard: boolean;
  allowHostStop: boolean;
}

export interface RoundResult {
  id: string;
  name: string;
  answers: Record<string, string>;
  points: number;
}

export interface GameState {
  room: string;
  host: string;
  players: Player[];
  phase: Phase;
  round: number;
  letter: string;
  deadline: number; // 0 = بدون تایمر
  answers: Record<string, Record<string, string>>;
  results: RoundResult[];
  usedLetters: string[];
  submitted: string[];
  settings: GameSettings;
  roundSettings: GameSettings;
}

export type GameActionType = "start" | "submit" | "stop" | "settings" | "next";

export interface GameAction {
  type: GameActionType;
  payload?: {
    answers?: Record<string, string>;
    settings?: GameSettings;
  };
}

/** نسخهٔ محض state که برای بازیکن‌ها فرستاده می‌شود (پاسخ‌های دور جاری پنهان است) */
export type PublicState = Omit<GameState, "answers"> & {
  answers: Record<string, never>;
};

export function defaultSettings(): GameSettings {
  return {
    timerEnabled: true,
    timerSeconds: 60,
    letterMode: "random",
    selectedLetter: "ا",
    categories: Object.fromEntries(CATS.map(([k]) => [k, true])),
    enforceLetter: true,
    duplicatePoints: true,
    autoFinishAll: true,
    noRepeatLetter: true,
    showScoreboard: true,
    allowHostStop: true,
  };
}
