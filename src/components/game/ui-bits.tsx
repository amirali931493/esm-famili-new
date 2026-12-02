"use client";
// قطعات کوچک مشترک UI بازی
import { ReactNode, useEffect } from "react";

export function Dot({ color, pulse = false }: { color: string; pulse?: boolean }) {
  return <span className={`ef-dot ${pulse ? "ef-pulse" : ""}`} style={{ background: color }} />;
}

export function Toggle({
  on,
  onChange,
  label,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className="ef-toggle"
      data-on={on ? "true" : "false"}
      onClick={() => onChange(!on)}
    />
  );
}

export function TimerBar({ fill, warn }: { fill: number; warn: boolean }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-white/10" aria-hidden="true">
      <div
        className="h-full rounded-full transition-[width] duration-300"
        style={{
          width: `${Math.max(0, Math.min(100, fill))}%`,
          background: warn
            ? "linear-gradient(90deg, var(--ef-red), var(--ef-gold))"
            : "linear-gradient(90deg, var(--ef-purple), var(--ef-cyan))",
        }}
      />
    </div>
  );
}

export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  const letter = (name || "؟").trim().slice(0, 1) || "؟";
  return (
    <div
      className="grid shrink-0 place-items-center rounded-2xl font-extrabold text-white"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.45,
        background: "linear-gradient(135deg, var(--ef-purple), var(--ef-cyan))",
        boxShadow: "0 8px 18px rgba(139,92,246,.3)",
      }}
      aria-hidden="true"
    >
      {letter}
    </div>
  );
}

export function Card({
  children,
  className = "",
  rise = false,
}: {
  children: ReactNode;
  className?: string;
  rise?: boolean;
}) {
  return (
    <div className={`ef-card p-4 sm:p-5 ${rise ? "ef-rise" : ""} ${className}`}>{children}</div>
  );
}

export function SectionTitle({ icon, title, hint }: { icon: string; title: string; hint?: string }) {
  return (
    <div className="mb-3 flex items-center gap-2.5">
      <span className="text-xl" aria-hidden="true">
        {icon}
      </span>
      <div>
        <h2 className="text-base font-extrabold leading-6">{title}</h2>
        {hint && <p className="ef-muted text-xs">{hint}</p>}
      </div>
    </div>
  );
}

export function Toasts({
  items,
  onDone,
}: {
  items: string[];
  onDone: (msg: string) => void;
}) {
  useEffect(() => {
    if (!items.length) return;
    const t = setTimeout(() => onDone(items[0]), 3000);
    return () => clearTimeout(t);
  }, [items, onDone]);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex flex-col items-center gap-2 px-4">
      {items.slice(0, 3).map((msg, i) => (
        <div
          key={`${msg}-${i}`}
          className="ef-toast max-w-[92vw] rounded-2xl border border-white/15 bg-[#1a2142]/95 px-4 py-2.5 text-sm font-bold shadow-2xl backdrop-blur"
          role="status"
        >
          {msg}
        </div>
      ))}
    </div>
  );
}

export function NetStatus({ text, status }: { text: string; status: string }) {
  if (!text) return null;
  const color =
    status === "ok" ? "var(--ef-green)" : status === "busy" ? "var(--ef-cyan)" : "var(--ef-gold)";
  return (
    <div className="ef-muted flex items-center gap-2 text-xs" role="status">
      <Dot color={color} pulse={status !== "ok"} />
      <span>{text}</span>
    </div>
  );
}

/** امتیاز با ارقام فارسی */
export function FaNum({ value, className = "" }: { value: string | number; className?: string }) {
  const fa = String(value).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]);
  return <span className={className}>{fa}</span>;
}
