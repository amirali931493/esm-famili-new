"use client";
// ویو نتایج — امتیازهای دور، پاسخ‌ها و جدول مجموع امتیازها
import { GameState } from "@/lib/esm-famil/types";
import { activeCats, roundSettingsOf } from "@/lib/esm-famil/engine";
import type { EsmFamilGame } from "@/hooks/use-esm-famil";
import { Avatar, Card, SectionTitle } from "./ui-bits";

export function ResultsView({ game }: { game: EsmFamilGame }) {
  const state = game.state as GameState;
  const cfg = roundSettingsOf(state);
  const cats = activeCats(cfg);

  const ruleNote =
    "پاسخ خالی امتیاز ندارد؛ پاسخ غیرتکراری ۱۰ امتیاز می‌گیرد." +
    (cfg.duplicatePoints ? " پاسخ تکراری ۵ امتیاز دارد." : " پاسخ تکراری امتیاز ندارد.") +
    (cfg.enforceLetter ? " پاسخ باید با حرف دور شروع شود." : "");

  const sortedPlayers = [...state.players].sort((a, b) => (b.score || 0) - (a.score || 0));

  return (
    <div className="space-y-4">
      <Card rise>
        <SectionTitle
          icon={`🔤 حرف این دور: «${state.letter}»`}
          title={`نتایج دور ${toFa(state.round)}`}
          hint={ruleNote}
        />
        <div className="space-y-2.5">
          {(state.results || []).map((r, i) => {
            const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : "▫️";
            return (
              <div
                key={r.id}
                className={`rounded-xl border p-3 ${
                  i === 0
                    ? "border-[#fbbf24]/40 bg-[#fbbf24]/10"
                    : "border-white/10 bg-white/[0.04]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Avatar name={r.name} size={38} />
                    <div className="min-w-0">
                      <b className="block truncate text-sm">
                        {medal} {r.name} {r.id === game.myId ? "(شما)" : ""}
                      </b>
                      <span className="ef-muted text-[11px]">
                        {toFa(r.points)} امتیاز این دور
                      </span>
                    </div>
                  </div>
                  <span
                    className="shrink-0 rounded-xl px-3 py-1.5 text-sm font-extrabold"
                    style={{
                      background:
                        r.points > 0 ? "rgba(52,211,153,.15)" : "rgba(255,255,255,.06)",
                      color: r.points > 0 ? "#34d399" : "#aab3d0",
                    }}
                    dir="ltr"
                  >
                    +{toFa(r.points)}
                  </span>
                </div>
                <div className="ef-scroll mt-2 flex flex-wrap gap-1.5">
                  {cats.map(([key, label]) => (
                    <span key={key} className="ef-chip text-[11px]">
                      <b className="text-[#c4b5fd]">{label}:</b>{" "}
                      <span className={r.answers[key] ? "" : "opacity-50"}>
                        {r.answers[key] || "—"}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
          {!state.results?.length && (
            <p className="ef-muted text-center text-sm">هنوز نتیجه‌ای نیست.</p>
          )}
        </div>
      </Card>

      {cfg.showScoreboard && (
        <Card>
          <SectionTitle icon="🏆" title="جدول مجموع امتیازها" />
          <div className="space-y-1.5">
            {sortedPlayers.map((p, i) => (
              <div
                key={p.id}
                className={`flex items-center gap-2.5 rounded-xl border p-2.5 ${
                  p.id === game.myId && !game.isLocal
                    ? "border-[#8b5cf6]/50 bg-[#8b5cf6]/12"
                    : "border-white/10 bg-white/[0.04]"
                }`}
              >
                <span className="w-6 text-center text-sm font-extrabold text-[#c4b5fd]">
                  {toFa(i + 1)}
                </span>
                <Avatar name={p.name} size={34} />
                <b className="min-w-0 flex-1 truncate text-sm">
                  {p.name} {p.id === state.host ? "👑" : ""}
                </b>
                <span className="text-base font-extrabold text-[#34d399]" dir="ltr">
                  {toFa(p.score || 0)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {game.isHost && (
        <button
          type="button"
          className="ef-btn ef-btn-primary w-full text-lg"
          onClick={() => game.act("next")}
        >
          🔁 دور بعدی
        </button>
      )}
      {!game.isHost && (
        <Card>
          <p className="ef-muted text-center text-xs">منتظر میزبان برای چیدن دور بعد…</p>
        </Card>
      )}
    </div>
  );
}

function toFa(v: string | number) {
  return String(v).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]);
}
