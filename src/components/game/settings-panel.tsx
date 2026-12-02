"use client";
// پنل تنظیمات بازی — فقط میزبان یا حالت حضوری
import { GameSettings, LETTERS, MAX_TIMER, MIN_TIMER, CATS, defaultSettings } from "@/lib/esm-famil/types";
import { Toggle } from "./ui-bits";

export function SettingsPanel({
  cfg,
  onChange,
  phaseLabel,
}: {
  cfg: GameSettings;
  onChange: (cfg: GameSettings) => void;
  phaseLabel: string;
}) {
  const set = (patch: Partial<GameSettings>) => onChange({ ...cfg, ...patch });

  return (
    <div className="space-y-4">
      <p className="ef-muted text-xs leading-5">{phaseLabel}</p>

      {/* زمان‌سنج */}
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <b className="text-sm">زمان‌دار بودن دور</b>
            <p className="ef-muted text-xs">خاموشش کنی، شمارش معکوس حذف می‌شود.</p>
          </div>
          <Toggle
            on={cfg.timerEnabled}
            onChange={(v) => set({ timerEnabled: v })}
            label="زمان‌دار بودن دور"
          />
        </div>
        {cfg.timerEnabled && (
          <div className="mt-3">
            <label htmlFor="cfg-timer" className="ef-muted mb-1 block text-xs">
              مدت هر دور، به ثانیه ({MIN_TIMER} تا {MAX_TIMER})
            </label>
            <input
              id="cfg-timer"
              type="number"
              inputMode="numeric"
              min={MIN_TIMER}
              max={MAX_TIMER}
              step={5}
              value={cfg.timerSeconds}
              onChange={(e) =>
                set({ timerSeconds: Math.max(MIN_TIMER, Math.min(MAX_TIMER, Number(e.target.value) || 60)) })
              }
              className="ef-input"
            />
          </div>
        )}
      </div>

      {/* حرف */}
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
        <label className="ef-muted mb-1.5 block text-xs">روش انتخاب حرف</label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => set({ letterMode: "random" })}
            className={`ef-btn ${cfg.letterMode === "random" ? "ef-btn-primary" : "ef-btn-ghost"} text-sm`}
            aria-pressed={cfg.letterMode === "random"}
          >
            🎲 تصادفی
          </button>
          <button
            type="button"
            onClick={() => set({ letterMode: "manual" })}
            className={`ef-btn ${cfg.letterMode === "manual" ? "ef-btn-primary" : "ef-btn-ghost"} text-sm`}
            aria-pressed={cfg.letterMode === "manual"}
          >
            ✋ انتخاب از فهرست
          </button>
        </div>
        {cfg.letterMode === "manual" && (
          <div className="mt-3">
            <label htmlFor="cfg-letter" className="ef-muted mb-1 block text-xs">
              حرف موردنظر
            </label>
            <select
              id="cfg-letter"
              value={cfg.selectedLetter}
              onChange={(e) => set({ selectedLetter: e.target.value })}
              className="ef-input"
            >
              {LETTERS.map((l) => (
                <option key={l} value={l} className="bg-[#10162b]">
                  {l}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* قوانین */}
      <div className="space-y-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-3">
        <span className="ef-muted text-xs font-bold">امکانات اختیاری</span>
        <RuleToggle
          text="فقط جواب‌هایی امتیاز بگیرند که با حرف دور شروع می‌شوند"
          on={cfg.enforceLetter}
          onChange={(v) => set({ enforceLetter: v })}
        />
        <RuleToggle
          text="جواب تکراری هم ۵ امتیاز بگیرد"
          on={cfg.duplicatePoints}
          onChange={(v) => set({ duplicatePoints: v })}
        />
        <RuleToggle
          text="با ثبت پاسخ همهٔ بازیکنان، دور خودکار تمام شود"
          on={cfg.autoFinishAll}
          onChange={(v) => set({ autoFinishAll: v })}
        />
        <RuleToggle
          text="حروف تصادفی تا جای ممکن تکرار نشوند"
          on={cfg.noRepeatLetter}
          onChange={(v) => set({ noRepeatLetter: v })}
        />
        <RuleToggle
          text="نمایش جدول مجموع امتیازها"
          on={cfg.showScoreboard}
          onChange={(v) => set({ showScoreboard: v })}
        />
        <RuleToggle
          text="میزبان بتواند دور را زودتر تمام کند"
          on={cfg.allowHostStop}
          onChange={(v) => set({ allowHostStop: v })}
        />
      </div>

      {/* دسته‌ها */}
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
        <span className="ef-muted mb-2 block text-xs font-bold">دسته‌های فعال</span>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {CATS.map(([key, label, emoji]) => (
            <button
              key={key}
              type="button"
              aria-pressed={cfg.categories[key] !== false}
              onClick={() =>
                set({ categories: { ...cfg.categories, [key]: cfg.categories[key] === false } })
              }
              className={`flex min-h-11 items-center gap-1.5 rounded-xl border px-2.5 text-sm transition ${
                cfg.categories[key] !== false
                  ? "border-[#8b5cf6]/50 bg-[#8b5cf6]/15 text-white"
                  : "border-white/10 bg-white/[0.03] text-[#7c88ad]"
              }`}
            >
              <span aria-hidden="true">{emoji}</span>
              <span className="font-bold">{label}</span>
            </button>
          ))}
        </div>
        <p className="ef-muted mt-2 text-[11px] leading-5">
          هر دسته‌ای را خاموش کنی، از فرم پاسخ و امتیازدهی حذف می‌شود.
        </p>
      </div>

      <button
        type="button"
        className="ef-btn ef-btn-ghost w-full text-sm"
        onClick={() => onChange(defaultSettings())}
      >
        ♻️ بازگردانی تنظیمات پیش‌فرض
      </button>
    </div>
  );
}

function RuleToggle({
  text,
  on,
  onChange,
}: {
  text: string;
  on: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[13px] leading-5">{text}</span>
      <Toggle on={on} onChange={onChange} label={text} />
    </div>
  );
}
