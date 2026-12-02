"use client";
// صفحهٔ خانه — معرفی، ورود به بازی آنلاین و حالت حضوری
import { useEffect, useState } from "react";
import { MIN_LOCAL_PLAYERS, MAX_PLAYERS } from "@/lib/esm-famil/types";
import { warmupSignalServer } from "@/lib/esm-famil/net";
import { Avatar, Card, NetStatus, SectionTitle } from "./ui-bits";
import { PortfolioSection } from "./portfolio-section";
import type { EsmFamilGame } from "@/hooks/use-esm-famil";

export function HomeView({ game }: { game: EsmFamilGame }) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [tab, setTab] = useState<"online" | "local">("online");
  const [localNames, setLocalNames] = useState<string[]>(["", ""]);

  // هر وقت تب آنلاین باز شد، سرور سیگنال‌دهی را گرم کن
  useEffect(() => {
    if (tab === "online") warmupSignalServer();
  }, [tab]);

  const busy = game.netStatus === "busy";

  const submitOnline = async (mode: "create" | "join") => {
    if (mode === "create") await game.createRoom(name);
    else await game.joinRoom(name, code);
  };

  const startLocal = () => game.startLocal(localNames);

  return (
    <div className="space-y-4">
      {/* هدر */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div
            className="ef-float grid h-12 w-12 place-items-center rounded-2xl text-2xl"
            style={{
              background: "linear-gradient(135deg, var(--ef-purple), #0891b2)",
              boxShadow: "0 10px 26px rgba(139,92,246,.35)",
            }}
            aria-hidden="true"
          >
            🎯
          </div>
          <div>
            <h1 className="text-lg font-extrabold">اسم‌فامیل آنلاین</h1>
            <p className="ef-muted text-[11px]">دورهمی‌ات را با یک حرف آتش بزن!</p>
          </div>
        </div>
        <span className="ef-chip hidden text-[#c4b5fd] sm:inline-flex">نسخهٔ وب ۲.۰</span>
      </div>

      {/* هیرو */}
      <Card className="ef-hero">
        <div className="relative z-10">
          <h2 className="text-xl font-extrabold leading-8 sm:text-2xl">
            حرف بیاید، قلم‌ها برق بزنند! ⚡
          </h2>
          <p className="ef-muted mt-2 text-sm leading-6">
            کلاسیک‌ترین بازی دورهمی، این‌بار آنلاین و حضوری. اتاق بساز، کد را بفرست و با تا ۱۲
            نفر مسابقه بده؛ یا همه روی یک دستگاه بازی کنید.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="ef-chip">🎲 ۳۲ حرف فارسی</span>
            <span className="ef-chip">🗂️ ۱۰ دستهٔ قابل تنظیم</span>
            <span className="ef-chip">⏱️ زمان‌سنج دلخواه</span>
            <span className="ef-chip">🏆 امتیازدهی هوشمند</span>
          </div>
        </div>
      </Card>

      {/* تب‌ها */}
      <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="انتخاب حالت بازی">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "online"}
          onClick={() => setTab("online")}
          className={`ef-btn ${tab === "online" ? "ef-btn-primary" : "ef-btn-ghost"}`}
        >
          🌐 بازی آنلاین
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "local"}
          onClick={() => setTab("local")}
          className={`ef-btn ${tab === "local" ? "ef-btn-primary" : "ef-btn-ghost"}`}
        >
          🛋️ دورهمی حضوری
        </button>
      </div>

      {tab === "online" ? (
        <Card rise>
          <SectionTitle icon="🌐" title="بازی آنلاین" hint="هر کجا که هستی، با کد اتاق دوستانت بپیوند." />
          <div className="space-y-3">
            <div>
              <label htmlFor="name" className="ef-muted mb-1 block text-xs">
                اسم تو
              </label>
              <input
                id="name"
                className="ef-input"
                placeholder="مثلاً امیرعلی"
                maxLength={18}
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="off"
              />
            </div>
            <button
              type="button"
              className="ef-btn ef-btn-primary w-full"
              disabled={busy}
              onClick={() => submitOnline("create")}
            >
              {busy ? "در حال ساخت…" : "✨ ساخت اتاق جدید"}
            </button>
            <div className="flex items-center gap-2">
              <div className="h-px flex-1 bg-white/10" />
              <span className="ef-muted text-[11px]">یا</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>
            <div>
              <label htmlFor="code" className="ef-muted mb-1 block text-xs">
                کد اتاق دوستت
              </label>
              <input
                id="code"
                className="ef-input text-center font-extrabold tracking-[0.35em]"
                placeholder="ABCDE"
                maxLength={5}
                dir="ltr"
                value={code}
                onChange={(e) =>
                  setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5))
                }
                autoComplete="off"
                inputMode="text"
              />
            </div>
            <button
              type="button"
              className="ef-btn ef-btn-cyan w-full"
              disabled={busy || code.length !== 5}
              onClick={() => submitOnline("join")}
            >
              {busy ? "در حال ورود…" : "🚪 ورود به اتاق"}
            </button>
            <NetStatus text={game.netText} status={game.netStatus} />
          </div>
        </Card>
      ) : (
        <Card rise>
          <SectionTitle
            icon="🛋️"
            title="دورهمی حضوری"
            hint="همه دور یک دستگاه؛ گوشی یا لپ‌تاپ دست‌به‌دست شود."
          />
          <div className="space-y-3">
            {localNames.map((n, i) => (
              <div key={i} className="flex items-center gap-2">
                <Avatar name={n || `${i + 1}`} size={40} />
                <input
                  className="ef-input"
                  placeholder={`اسم بازیکن ${i + 1}`}
                  maxLength={18}
                  value={n}
                  aria-label={`اسم بازیکن ${i + 1}`}
                  onChange={(e) => {
                    const next = [...localNames];
                    next[i] = e.target.value;
                    setLocalNames(next);
                  }}
                  autoComplete="off"
                />
                {localNames.length > MIN_LOCAL_PLAYERS && (
                  <button
                    type="button"
                    className="ef-btn ef-btn-danger size-11 shrink-0 !p-0 text-lg"
                    aria-label={`حذف بازیکن ${i + 1}`}
                    onClick={() => setLocalNames(localNames.filter((_, j) => j !== i))}
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
            {localNames.length < MAX_PLAYERS && (
              <button
                type="button"
                className="ef-btn ef-btn-ghost w-full text-sm"
                onClick={() => setLocalNames([...localNames, ""])}
              >
                ＋ افزودن بازیکن
              </button>
            )}
            <button
              type="button"
              className="ef-btn ef-btn-primary w-full"
              disabled={localNames.filter((n) => n.trim()).length < MIN_LOCAL_PLAYERS}
              onClick={startLocal}
            >
              🎉 شروع دورهمی حضوری
            </button>
          </div>
        </Card>
      )}

      {/* چطور بازی کنیم */}
      <Card>
        <SectionTitle icon="❓" title="چطور بازی کنیم؟" />
        <ol className="ef-muted list-inside list-decimal space-y-2 text-[13px] leading-6">
          <li>اسم خودت را بنویس و اتاق بساز یا با کد وارد شو.</li>
          <li>میزبان حرف و دسته‌ها را تنظیم می‌کند و دور را شروع می‌کند.</li>
          <li>برای هر دسته (اسم، فامیل، شهر،…) یک پاسخ می‌نویسی و ثبت می‌کنی.</li>
          <li>
            پاسخ تکراری ۵ امتیاز، پاسخ تکرارنشدنی ۱۰ امتیاز دارد؛ پاسخ خالی امتیازی ندارد.
          </li>
          <li>در پایان دور، امتیازها اعلام می‌شود و میزبان دور بعد را می‌چیند.</li>
        </ol>
      </Card>

      <PortfolioSection />

      <footer className="ef-muted mt-8 pb-2 text-center text-[11px] leading-5">
        ساخته‌شده با ❤️ و Next.js — کدها در{" "}
        <a
          className="font-bold text-[#8b5cf6] hover:text-[#a78bfa]"
          href="https://github.com/amirali931493"
          target="_blank"
          rel="noopener noreferrer"
        >
          گیت‌هاب
        </a>{" "}
        هستند.
      </footer>
    </div>
  );
}
