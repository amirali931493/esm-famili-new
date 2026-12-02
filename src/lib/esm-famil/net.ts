"use client";
// لایهٔ شبکه همتابه‌همتا (PeerJS) — میزبانی و اتصال به اتاق
import Peer, { DataConnection, PeerOptions } from "peerjs";

export const PEER_PREFIX = "esm-famil-";

/** سرور اصلی: سرور Render خود کاربر؛ در صورت قطعی به ابر PeerJS برمی‌گردیم */
const PRIMARY_SERVER: PeerOptions = {
  host: "esm-famili-peer-server.onrender.com",
  port: 443,
  path: "/peerjs",
  secure: true,
  debug: 1,
};

const FALLBACK_SERVER: PeerOptions = { debug: 1 };

const ICE_SERVERS = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:global.stun.twilio.com:3478" },
];

export interface PeerBundle {
  peer: Peer;
  serverName: "render" | "cloud";
}

function peerWithOptions(id: string | undefined, opts: PeerOptions): Peer {
  const finalOpts: PeerOptions = {
    ...opts,
    config: { iceServers: ICE_SERVERS, sdpSemantics: "unified-plan" },
  };
  return id ? new Peer(id, finalOpts) : new Peer(finalOpts);
}

function waitOpen(peer: Peer, timeoutMs: number): Promise<"render" | "cloud"> {
  return new Promise((resolve, reject) => {
    let done = false;
    const timer = setTimeout(() => {
      if (!done) {
        done = true;
        try {
          peer.destroy();
        } catch {
          /* ignore */
        }
        reject(new Error("timeout"));
      }
    }, timeoutMs);
    peer.on("open", () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve((peer.options as { host?: string })?.host ? "render" : "cloud");
    });
    peer.on("error", (err: unknown) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try {
        peer.destroy();
      } catch {
        /* ignore */
      }
      reject(err instanceof Error ? err : new Error(String(err)));
    });
  });
}

/** ساخت Peer با تلاش اول روی سرور خودمان و تلاش دوم روی ابر PeerJS */
export async function createPeerWithFallback(id?: string): Promise<PeerBundle> {
  const attempts: Array<[PeerOptions, "render" | "cloud"]> = [
    [PRIMARY_SERVER, "render"],
    [FALLBACK_SERVER, "cloud"],
  ];
  let lastErr: unknown = null;
  for (const [opts, name] of attempts) {
    try {
      const peer = peerWithOptions(id, opts);
      const serverName = await waitOpen(peer, name === "render" ? 32000 : 15000);
      return { peer, serverName };
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("اتصال برقرار نشد");
}

/** گرم‌کردن سرور Render (سرویس رایگان بعد از بی‌کاری خواب می‌شود) */
export function warmupSignalServer(): void {
  try {
    fetch("https://esm-famili-peer-server.onrender.com/", { mode: "no-cors" }).catch(() => {});
  } catch {
    /* ignore */
  }
}

export type { DataConnection };

export function peerErrorText(e: { type?: string; message?: string } | undefined): string {
  if (!e) return "خطای ناشناختهٔ شبکه.";
  if (e.type === "unavailable-id") return "این کد اتاق اشغال است؛ دوباره تلاش کن.";
  if (e.type === "peer-unavailable") return "اتاقی با این کد پیدا نشد؛ کد را بررسی کن.";
  if (e.type === "browser-incompatible") return "مرورگر شما از اتصال همتابه‌همتا پشتیبانی نمی‌کند.";
  if (e.type === "network") return "اتصال به سرویس آنلاین برقرار نشد؛ اینترنت را بررسی کن.";
  if (e.type === "disconnected") return "ارتباط با سرور قطع شد؛ تلاش برای اتصال مجدد…";
  return e.message || "خطای اتصال؛ دوباره تلاش کن.";
}

/** پیام‌های شبکه‌ای بین میزبان و بازیکن‌ها */
export type NetMessage =
  | { type: "join"; name: string; pid: string }
  | { type: "welcome"; room: string; state: unknown; pid: string }
  | { type: "denied"; message: string }
  | { type: "state"; state: unknown }
  | { action: string; payload?: unknown };
