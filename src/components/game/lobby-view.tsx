"use client";
// ویو لابی — اتاق انتظار، بازیکن‌ها، تنظیمات و شروع
import { useState } from "react";
import { GameState, GameSettings } from "@/lib/esm-famil/types";
import { activeCats } from "@/lib/esm-famil/engine";
import type { EsmFamilGame } from "@/hooks/use-esm-famil";
import { Avatar, Card, Dot, NetStatus, SectionTitle } from "./ui-bits";
import { SettingsPanel } from "./settings-panel";

export function LobbyView({ game }: { game: EsmFamilGame }) {
  const state = game.state as GameState;
  const [showSettings, setShowSettings] = useState(false);
  const [draft, setDraft] = useState<GameSettings | null>(null);

  const isHostUi = game.isHost;
  const catsOn = activeCats(draft || state.settings).length;

  const copyRoom = async () => {
    try {
      await navigator.clipboard.writeText(state.room);
      game.pushToast("کد اتاق کپی شد!");
    } catch {
      game.pushToast("کد اتاق: " + state.room);
    }
  };

  const shareRoom = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    const text = `اسم‌فامیل بازی کنیم! کد اتاق: ${state.room}\n${url}`;
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({ title: "اسم‌فامیل آنلاین", text, url });
      } else {
        await navigator.clipboard.writeText(text);
        game.pushToast("متن دعوت کپی شد؛ برای دوستانت بفرست!");
      }
    } catch {
      /* کاربر لغو کرد */
    }
  };

  const save = () => {
    if (!draft) return;
    if (game.saveSettings(draft)) {
      setDraft(null);
      setShowSettings(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* هدر اتاق */}
      <Card className="ef-hero">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="ef-muted text-xs">کد اتاق</p>
            <p dir="ltr" className="text-3xl font-extrabold tracking-[0.3em]">
              {game.isLocal ? "🛋️ حضوری" : state.room}
            </p>
          </div>
          <div className="flex gap-2">
            {!game.isLocal && (
              <>
                <button type="button" className="ef-btn ef-btn-ghost text-sm" onClick={copyRoom}>
                  📋 کپی
                </button>
                <button type="button" className="ef-btn ef-btn-cyan text-sm" onClick={shareRoom}>
                  📤 دعوت
                </button>
              </>
            )}
          </div>
        </div>
        {!game.isLocal && (
          <p className="ef-muted relative z-10 mt-2 text-[11px]">
            دوستانت با نصب همین سایت می‌توانند با این کد وارد شوند.
          </p>
        )}
      </Card>

      <NetStatus text={game.netText} status={game.netStatus} />

      {/* بازیکن‌ها */}
      <Card>
        <SectionTitle
          icon="👥"
          title={`بازیکن‌ها (${toFa(state.players.length)} نفر)`}
          hint={game.isLocal ? "روی یک دستگاه بازی می‌کنید." : "تا شروع دور، دوستانت را صبر کن."}
        />
        <div className="grid gap-2 sm:grid-cols-2">
          {state.players.map((p) => (
            <div
              key={p.id}
              className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] p-2.5"
            >
              <Avatar name={p.name} size={38} />
              <div className="min-w-0">
                <b className="block truncate text-sm">
                  {p.name} {p.id === state.host ? "👑" : ""}
                </b>
                <span className="ef-muted text-[11px]">
                  {p.id === game.myId ? "شما" : p.id === state.host ? "میزبان" : "بازیکن"}
                </span>
              </div>
            </div>
          ))}
        </div>
        {!game.isLocal && !game.isHost && (
          <p className="ef-muted mt-3 flex items-center gap-2 text-xs">
            <Dot color="var(--ef-cyan)" pulse />
            منتظر شروع بازی توسط میزبان…
          </p>
        )}
      </Card>

      {/* تنظیمات میزبان */}
      {isHostUi && (
        <Card>
          <button
            type="button"
            className="flex w-full items-center justify-between"
            aria-expanded={showSettings}
            onClick={() => setShowSettings(!showSettings)}
          >
            <span className="flex items-center gap-2 text-base font-extrabold">
              ⚙️ تنظیمات دور
            </span>
            <span className="ef-muted text-sm">{showSettings ? "▲" : "▼"}</span>
          </button>
          <p className="ef-muted mt-1 text-xs leading-5">
            {catsOn} دسته فعال • حرف: {""}
            {state.settings.letterMode === "random" ? "تصادفی 🎲" : state.settings.selectedLetter} •
            زمان: {state.settings.timerEnabled ? `${toFa(state.settings.timerSeconds)} ثانیه` : "نامحدود"}
          </p>
          {showSettings && (
            <div className="mt-4 space-y-3">
              <SettingsPanel
                cfg={draft || state.settings}
                onChange={setDraft}
                phaseLabel="قوانین و حال‌وهوای بازی را انتخاب کن."
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  className="ef-btn ef-btn-primary flex-1"
                  disabled={!draft}
                  onClick={save}
                >
                  💾 ذخیرهٔ تنظیمات
                </button>
                <button
                  type="button"
                  className="ef-btn ef-btn-ghost"
                  onClick={() => setDraft(null)}
                  disabled={!draft}
                >
                  بی‌خیال
                </button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* دکمه‌های اصلی */}
      {isHostUi && (
        <button
          type="button"
          className="ef-btn ef-btn-primary w-full text-lg"
          onClick={() => {
            if (draft && !game.saveSettings(draft)) return;
            game.act("start");
          }}
        >
          🚀 شروع دور جدید
        </button>
      )}
      <button
        type="button"
        className="ef-btn ef-btn-danger w-full text-sm"
        onClick={() => {
          if (game.isLocal || window.confirm("از اتاق خارج شوی؟")) game.leave();
        }}
      >
        🚪 خروج از بازی
      </button>
    </div>
  );
}

function toFa(v: string | number) {
  return String(v).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]);
}
