"use client";
// ویو بازی — فرم پاسخ‌ها، زمان‌سنج، نوبت‌گردی حضوری
import { useEffect, useMemo, useRef, useState } from "react";
import { GameState, MAX_ANSWER_LEN } from "@/lib/esm-famil/types";
import { activeCats, roundSettingsOf } from "@/lib/esm-famil/engine";
import type { EsmFamilGame } from "@/hooks/use-esm-famil";
import { Avatar, Card, TimerBar } from "./ui-bits";

export function PlayView({ game }: { game: EsmFamilGame }) {
  const state = game.state as GameState;
  const cfg = roundSettingsOf(state);
  const cats = useMemo(() => activeCats(cfg), [cfg]);

  // پاسخ‌های محلی هر بازیکن (برای حالت حضوری و پیش‌نویس فرم خودم)
  const [drafts, setDrafts] = useState<Record<string, Record<string, string>>>({});
  const [activeLocal, setActiveLocal] = useState<string>("");
  const [tick, setTick] = useState(0);
  const firstRender = useRef(true);

  const submitted = state.submitted?.includes(game.myId) || false;
  const isMyTurnLocal = game.isLocal && !state.submitted.includes(activeLocal);

  // تیک زمان‌سنج
  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 300);
    return () => clearInterval(t);
  }, []);

  // وقتی دور عوض شد، پیش‌نویس‌ها پاک شود
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setDrafts({});
  }, [state.round]);

  // در حالت حضوری، نوبت پیش‌فرض: اولین بازیکنی که هنوز ثبت نکرده
  useEffect(() => {
    if (!game.isLocal) return;
    if (!activeLocal || state.submitted.includes(activeLocal)) {
      const next = state.players.find((p) => !state.submitted.includes(p.id));
      if (next) setActiveLocal(next.id);
    }
  }, [game.isLocal, state.players, state.submitted, activeLocal]);

  const rem = cfg.timerEnabled
    ? Math.max(0, Math.ceil((state.deadline - Date.now()) / 1000))
    : 0;
  const total = Math.max(1, cfg.timerSeconds || 60);
  const warn = cfg.timerEnabled && rem <= 10;
  void tick;

  const getDraft = (pid: string): Record<string, string> => drafts[pid] || {};
  const setDraftValue = (pid: string, key: string, value: string) =>
    setDrafts((d) => ({ ...d, [pid]: { ...(d[pid] || {}), [key]: value } }));

  const submitFor = (pid: string) => {
    game.act("submit", { answers: getDraft(pid) }, pid);
    game.pushToast("پاسخ ثبت شد ✅");
  };

  const editingPid = game.isLocal ? activeLocal : game.myId;
  const editingPlayer = state.players.find((p) => p.id === editingPid);
  const alreadySubmitted = game.isLocal
    ? state.submitted.includes(activeLocal)
    : submitted;

  return (
    <div className="space-y-4">
      {/* نوار وضعیت دور */}
      <Card className="ef-hero">
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="ef-letter-badge ef-float" aria-label={`حرف دور: ${state.letter}`}>
              {state.letter}
            </div>
            <div>
              <p className="text-lg font-extrabold">دور {toFa(state.round)}</p>
              <p className="ef-muted text-xs">
                {cats.length} دسته •{" "}
                {cfg.enforceLetter
                  ? `پاسخ با «${state.letter}» شروع شود`
                  : "هر پاسخی قبول است"}
              </p>
            </div>
          </div>
          {cfg.timerEnabled ? (
            <div className="text-center">
              <p
                className={`text-2xl font-extrabold tabular-nums ${warn ? "text-[#fb7185]" : ""}`}
                aria-live="polite"
              >
                {toFa(String(Math.floor(rem / 60)).padStart(2, "0"))}:
                {toFa(String(rem % 60).padStart(2, "0"))}
              </p>
              <p className="ef-muted text-[10px]">زمان باقی‌مانده</p>
            </div>
          ) : (
            <span className="ef-chip">بدون محدودیت زمانی</span>
          )}
        </div>
        {cfg.timerEnabled && (
          <div className="relative z-10 mt-3">
            <TimerBar fill={(rem / total) * 100} warn={warn} />
          </div>
        )}
      </Card>

      {/* نوبت‌گردی حضوری */}
      {game.isLocal && (
        <Card>
          <div className="mb-2 flex items-center justify-between">
            <b className="text-sm">📱 گوشی دستِ کیست؟</b>
            <span className="ef-muted text-xs">
              {toFa(state.submitted.length)} از {toFa(state.players.length)} ثبت شد
            </span>
          </div>
          <div className="ef-scroll flex gap-2 overflow-x-auto pb-1">
            {state.players.map((p) => {
              const done = state.submitted.includes(p.id);
              const active = p.id === activeLocal;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActiveLocal(p.id)}
                  disabled={done}
                  className={`flex min-w-[86px] flex-col items-center gap-1 rounded-xl border p-2 transition ${
                    active
                      ? "border-[#8b5cf6] bg-[#8b5cf6]/20"
                      : done
                        ? "border-white/10 bg-white/[0.02] opacity-40"
                        : "border-white/15 bg-white/[0.05]"
                  }`}
                >
                  <Avatar name={p.name} size={34} />
                  <span className="max-w-[74px] truncate text-[11px] font-bold">{p.name}</span>
                  <span className="text-[10px]">{done ? "✅ ثبت شد" : active ? "⏳ نوبت او" : "در نوبت"}</span>
                </button>
              );
            })}
          </div>
        </Card>
      )}

      {/* فرم پاسخ‌ها */}
      <Card>
        <div className="mb-3 flex items-center gap-2.5">
          <Avatar name={editingPlayer?.name || "؟"} size={40} />
          <div>
            <b className="text-sm">
              {game.isLocal ? `پاسخ‌های ${editingPlayer?.name}` : "پاسخ‌های تو"}
            </b>
            <p className="ef-muted text-[11px]">
              {alreadySubmitted
                ? "پاسخ ثبت شد ✅ منتظر بقیه بمون."
                : cfg.autoFinishAll
                  ? `ثبت ${toFa(state.submitted.length)} از ${toFa(state.players.length)} پاسخ`
                  : "برای هر دسته یک پاسخ بنویس."}
            </p>
          </div>
        </div>

        {alreadySubmitted ? (
          <div className="rounded-xl border border-[#34d399]/40 bg-[#34d399]/10 p-4 text-center text-sm font-bold text-[#34d399]">
            پاسخ‌ت رفت برای شمارش! 🎉
          </div>
        ) : (
          <div className="space-y-2.5">
            {cats.map(([key, label, emoji]) => (
              <div key={key}>
                <label
                  htmlFor={`ans-${key}`}
                  className="ef-muted mb-1 flex items-center gap-1.5 text-xs"
                >
                  <span aria-hidden="true">{emoji}</span> {label}
                </label>
                <input
                  id={`ans-${key}`}
                  className="ef-input"
                  maxLength={MAX_ANSWER_LEN}
                  autoComplete="off"
                  placeholder={`${label} با «${state.letter}»`}
                  value={getDraft(editingPid)[key] || ""}
                  onChange={(e) => setDraftValue(editingPid, key, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") submitFor(editingPid);
                  }}
                />
              </div>
            ))}
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                className="ef-btn ef-btn-primary flex-1"
                onClick={() => submitFor(editingPid)}
              >
                ✅ ثبت پاسخ‌ها
              </button>
              {game.isLocal &&
                state.players.filter((p) => !state.submitted.includes(p.id)).length > 1 && (
                  <button
                    type="button"
                    className="ef-btn ef-btn-ghost"
                    onClick={() => {
                      const idx = state.players.findIndex((p) => p.id === activeLocal);
                      for (let i = 1; i < state.players.length; i++) {
                        const cand = state.players[(idx + i) % state.players.length];
                        if (!state.submitted.includes(cand.id)) {
                          setActiveLocal(cand.id);
                          break;
                        }
                      }
                    }}
                  >
                    ⏭️ نفر بعدی
                  </button>
                )}
            </div>
          </div>
        )}
      </Card>

      {/* کنترل میزبان */}
      {game.isHost && cfg.allowHostStop && (
        <button
          type="button"
          className="ef-btn ef-btn-danger w-full text-sm"
          onClick={() => game.act("stop")}
        >
          ⏹️ پایان دادن به دور
        </button>
      )}
      {!game.isHost && !game.isLocal && !cfg.allowHostStop && !cfg.timerEnabled && !cfg.autoFinishAll && (
        <Card>
          <p className="ef-muted text-center text-xs">
            وقتی همه پاسخ دادند، میزبان دور را پایان می‌دهد.
          </p>
        </Card>
      )}
    </div>
  );
}

function toFa(v: string | number) {
  return String(v).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]);
}
