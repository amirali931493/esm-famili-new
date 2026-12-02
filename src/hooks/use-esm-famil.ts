"use client";
// هوک مرکزی بازی: مدیریت حالت محلی (دورهمی حضوری) و آنلاین (میزبان/مهمان)
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type Peer from "peerjs";
import type { DataConnection } from "peerjs";
import {
  GameAction,
  GameState,
  GameSettings,
  MAX_PLAYERS,
  PublicState,
} from "@/lib/esm-famil/types";
import {
  addLocalPlayers,
  handleAction,
  makeState,
  newPid,
  randCode,
  timeUp,
} from "@/lib/esm-famil/engine";
import { PEER_PREFIX, createPeerWithFallback, peerErrorText, NetMessage } from "@/lib/esm-famil/net";

export type GameMode = "idle" | "local" | "host" | "guest";
export type NetStatus = "idle" | "busy" | "ok" | "warn";

export interface EsmFamilGame {
  mode: GameMode;
  state: GameState | null;
  myId: string;
  myName: string;
  room: string;
  isHost: boolean;
  isLocal: boolean;
  netStatus: NetStatus;
  netText: string;
  serverName: "render" | "cloud" | null;
  startLocal: (names: string[]) => void;
  createRoom: (name: string) => Promise<void>;
  joinRoom: (name: string, code: string) => Promise<void>;
  act: (
    type: GameAction["type"],
    payload?: GameAction["payload"],
    actorPid?: string,
  ) => void;
  saveSettings: (cfg: GameSettings) => boolean;
  leave: () => void;
  toastQueue: string[];
  pushToast: (msg: string) => void;
  popToast: () => void;
}

function publicState(s: GameState): PublicState {
  return { ...structuredClone(s), answers: {} as PublicState["answers"] };
}

export function useEsmFamil(): EsmFamilGame {
  const [mode, setMode] = useState<GameMode>("idle");
  const [state, setState] = useState<GameState | null>(null);
  const [myId, setMyId] = useState("");
  const [myName, setMyName] = useState("");
  const [room, setRoom] = useState("");
  const [netStatus, setNetStatus] = useState<NetStatus>("idle");
  const [netText, setNetText] = useState("");
  const [serverName, setServerName] = useState<"render" | "cloud" | null>(null);
  const [toastQueue, setToastQueue] = useState<string[]>([]);

  const peerRef = useRef<Peer | null>(null);
  const hostConnRef = useRef<DataConnection | null>(null);
  const connsRef = useRef<Map<string, DataConnection>>(new Map());
  const stateRef = useRef<GameState | null>(null);
  const modeRef = useRef<GameMode>("idle");
  const myIdRef = useRef("");

  useEffect(() => {
    stateRef.current = state;
  }, [state]);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);
  useEffect(() => {
    myIdRef.current = myId;
  }, [myId]);

  const popToast = useCallback(() => setToastQueue((q) => q.slice(1)), []);

  const pushToast = useCallback((msg: string) => {
    setToastQueue((q) => (q.includes(msg) ? q : [...q, msg]));
  }, []);

  const destroyPeer = useCallback(() => {
    const peer = peerRef.current;
    if (peer) {
      try {
        peer.destroy();
      } catch {
        /* ignore */
      }
    }
    peerRef.current = null;
    hostConnRef.current = null;
    connsRef.current.clear();
  }, []);

  const broadcast = useCallback((next: GameState) => {
    stateRef.current = next;
    setState(next);
    if (modeRef.current === "host") {
      const msg: NetMessage = { type: "state", state: publicState(next) };
      for (const [, c] of connsRef.current) {
        try {
          if (c.open) c.send(msg);
        } catch {
          /* ignore */
        }
      }
    }
  }, []);

  const hostAct = useCallback(
    (pid: string, action: GameAction) => {
      const cur = stateRef.current;
      if (!cur) return;
      const next = handleAction(pid, cur, action);
      if (next) broadcast(next);
    },
    [broadcast],
  );

  const act = useCallback(
    (
      type: GameAction["type"],
      payload?: GameAction["payload"],
      actorPid?: string,
    ) => {
      const m = modeRef.current;
      if (m === "local") {
        // در حالت حضوری، هر بازیکن با شناسهٔ خودش پاسخ می‌دهد
        hostAct(actorPid || myIdRef.current, { type, payload });
      } else if (m === "host") {
        hostAct(myIdRef.current, { type, payload });
      } else if (m === "guest") {
        const conn = hostConnRef.current;
        try {
          if (conn && conn.open) conn.send({ action: type, payload } satisfies NetMessage);
          else pushToast("هنوز به میزبان وصل نیستی.");
        } catch {
          pushToast("ارسال پیام ناموفق بود.");
        }
      }
    },
    [hostAct, pushToast],
  );

  const leave = useCallback(() => {
    destroyPeer();
    modeRef.current = "idle";
    setMode("idle");
    setState(null);
    stateRef.current = null;
    setMyId("");
    setMyName("");
    setRoom("");
    setNetStatus("idle");
    setNetText("");
    setServerName(null);
  }, [destroyPeer]);

  // حالت حضوری — همه روی یک دستگاه
  const startLocal = useCallback(
    (names: string[]) => {
      const valid = names.map((n) => n.trim()).filter(Boolean).slice(0, MAX_PLAYERS);
      if (valid.length < 2) {
        pushToast("حداقل دو بازیکن لازم است.");
        return;
      }
      const id = newPid("L");
      const st = makeState("حضوری", id, valid[0]);
      addLocalPlayers(st, valid.slice(1));
      setMyId(id);
      setMyName(valid[0]);
      setRoom("حضوری");
      modeRef.current = "local";
      setMode("local");
      setNetStatus("ok");
      setNetText("بازی حضوری روی این دستگاه");
      setServerName(null);
      broadcast(st);
    },
    [broadcast, pushToast],
  );

  // حالت میزبان آنلاین
  const createRoom = useCallback(
    async (name: string) => {
      const nm = name.trim().slice(0, 18);
      if (!nm) {
        pushToast("اول اسمت را بنویس.");
        return;
      }
      setNetStatus("busy");
      setNetText("در حال ساخت اتاق…");
      const id = newPid();
      let lastErr: unknown = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        const code = randCode();
        try {
          const { peer, serverName: sn } = await createPeerWithFallback(PEER_PREFIX + code);
          const gotCode = String(peer.id).slice(PEER_PREFIX.length);
          if (!/^[A-Z0-9]{5}$/.test(gotCode)) {
            try {
              peer.destroy();
            } catch {
              /* ignore */
            }
            throw new Error("badcode");
          }
          peerRef.current = peer;
          const st = makeState(gotCode, id, nm);
          setMyId(id);
          myIdRef.current = id;
          setMyName(nm);
          setRoom(gotCode);
          setServerName(sn);
          modeRef.current = "host";
          setMode("host");
          setNetStatus("ok");
          setNetText(
            sn === "render"
              ? "اتاق آماده است؛ منتظر دوستانت بمان."
              : "متصل به سرور جایگزین؛ اتاق آماده است.",
          );
          // راه‌اندازی state اولیه در UI و ارجاع میزبان
          stateRef.current = st;
          setState(st);
          pushToast("اتاق ساخته شد! کد را برای دوستانت بفرست.");

          peer.on("connection", (conn: DataConnection) => {
            conn.on("data", (raw: unknown) => {
              const msg = raw as NetMessage;
              if (!msg || typeof msg !== "object") return;
              const cur = stateRef.current;
              if (!cur) return;
              if ("action" in msg && typeof msg.action === "string") {
                const metaPid = (conn.metadata as { pid?: string } | null)?.pid;
                if (metaPid)
                  hostAct(metaPid, {
                    type: msg.action as GameAction["type"],
                    payload: msg.payload as GameAction["payload"],
                  });
                return;
              }
              if (!("type" in msg)) return;
              if (msg.type === "join") {
                const pid = String(msg.pid || "");
                const metaPid = (conn.metadata as { pid?: string } | null)?.pid;
                const playerName = String(msg.name || "").trim().slice(0, 18);
                if (!playerName || !pid || (metaPid && metaPid !== pid)) {
                  conn.send({
                    type: "denied",
                    message: "نام بازیکن نامعتبر است.",
                  } satisfies NetMessage);
                  return;
                }
                if (cur.phase !== "lobby") {
                  conn.send({
                    type: "denied",
                    message: "بازی شروع شده؛ برای دور بعدی وارد شو.",
                  } satisfies NetMessage);
                  return;
                }
                if (cur.players.length >= MAX_PLAYERS) {
                  conn.send({
                    type: "denied",
                    message: "ظرفیت اتاق ۱۲ نفر است.",
                  } satisfies NetMessage);
                  return;
                }
                if (cur.players.some((p) => p.id === pid)) return;
                connsRef.current.set(pid, conn);
                const next = structuredClone(cur);
                next.players.push({ id: pid, name: playerName, score: 0 });
                conn.send({
                  type: "welcome",
                  room: gotCode,
                  state: publicState(next),
                  pid,
                } satisfies NetMessage);
                broadcast(next);
                return;
              }
            });
            conn.on("close", () => {
              const pid = (conn.metadata as { pid?: string } | null)?.pid;
              if (pid) {
                connsRef.current.delete(pid);
                const cur = stateRef.current;
                if (cur && cur.phase === "lobby") {
                  const next = structuredClone(cur);
                  next.players = next.players.filter((p) => p.id !== pid);
                  broadcast(next);
                }
              }
            });
            conn.on("error", () => {
              /* ignore */
            });
          });
          peer.on("disconnected", () => {
            try {
              peer.reconnect();
            } catch {
              /* ignore */
            }
          });
          peer.on("error", (e: { type?: string }) => {
            if (e?.type === "disconnected") {
              setNetStatus("warn");
              setNetText("ارتباط سیگنال‌دهی قطع شد؛ تلاش برای اتصال مجدد…");
            } else {
              pushToast(peerErrorText(e));
            }
          });
          return;
        } catch (err) {
          lastErr = err;
          if ((err as { type?: string })?.type !== "unavailable-id" && !(err instanceof Error && err.message === "badcode"))
            break;
        }
      }
      setNetStatus("warn");
      setNetText("ساخت اتاق ناموفق بود؛ اینترنت را بررسی و دوباره تلاش کن.");
      pushToast(peerErrorText(lastErr as { type?: string; message?: string }));
      destroyPeer();
    },
    [broadcast, destroyPeer, hostAct, pushToast],
  );

  // حالت مهمان
  const joinRoom = useCallback(
    async (name: string, code: string) => {
      const nm = name.trim().slice(0, 18);
      const roomCode = code.trim().toUpperCase();
      if (!nm) {
        pushToast("اول اسمت را بنویس.");
        return;
      }
      if (!/^[A-Z0-9]{5}$/.test(roomCode)) {
        pushToast("کد اتاق باید ۵ حرف یا عدد انگلیسی باشد.");
        return;
      }
      setNetStatus("busy");
      setNetText("در حال ورود به اتاق…");
      const id = newPid();
      try {
        const { peer, serverName: sn } = await createPeerWithFallback();
        peerRef.current = peer;
        setServerName(sn);
        setMyId(id);
        myIdRef.current = id;
        setMyName(nm);
        setRoom(roomCode);

        const conn: DataConnection = await new Promise<DataConnection>((resolve, reject) => {
          const onPeerError = (e: { type?: string }) => {
            if (e?.type === "peer-unavailable") {
              reject(new Error("peer-unavailable"));
            }
          };
          peer.on("error", onPeerError);
          const c = peer.connect(PEER_PREFIX + roomCode, {
            reliable: true,
            metadata: { pid: id },
          });
          const t = setTimeout(() => reject(new Error("timeout")), 12000);
          c.on("open", () => {
            clearTimeout(t);
            peer.off("error", onPeerError);
            resolve(c);
          });
          c.on("error", (e: unknown) => {
            clearTimeout(t);
            peer.off("error", onPeerError);
            reject(e instanceof Error ? e : new Error(String(e)));
          });
        });

        hostConnRef.current = conn;
        conn.on("data", (raw: unknown) => {
          const msg = raw as NetMessage;
          if (!msg || typeof msg !== "object" || !("type" in msg)) return;
          if (msg.type === "denied") {
            pushToast(msg.message);
            leave();
            return;
          }
          if (msg.type === "welcome") {
            setRoom(msg.room);
            setMyId(msg.pid);
            myIdRef.current = msg.pid;
            stateRef.current = msg.state as GameState;
            setState(msg.state as GameState);
            modeRef.current = "guest";
            setMode("guest");
            setNetStatus("ok");
            setNetText("به اتاق وصل شدی!");
            pushToast("وارد اتاق شدی.");
            return;
          }
          if (msg.type === "state") {
            stateRef.current = msg.state as GameState;
            setState(msg.state as GameState);
          }
        });
        conn.on("close", () => {
          setNetStatus("warn");
          setNetText("اتصال به میزبان قطع شد.");
          pushToast("ارتباط با میزبان قطع شد.");
        });
        conn.on("error", (e: { type?: string }) => {
          if (e?.type !== "peer-unavailable") pushToast(peerErrorText(e));
        });
        conn.send({ type: "join", name: nm, pid: id } satisfies NetMessage);
      } catch (err) {
        setNetStatus("warn");
        const e = err as { type?: string; message?: string };
        if (e?.message === "peer-unavailable") {
          setNetText("اتاقی با این کد پیدا نشد؛ کد را بررسی کن.");
          pushToast("اتاقی با این کد پیدا نشد؛ کد را بررسی کن.");
        } else if (e?.message === "timeout") {
          setNetText("زمان ورود به اتاق به پایان رسید؛ دوباره تلاش کن.");
          pushToast("زمان ورود به اتاق به پایان رسید.");
        } else {
          setNetText("ورود به اتاق ناموفق بود؛ اینترنت را بررسی و دوباره تلاش کن.");
          pushToast(peerErrorText(e));
        }
        destroyPeer();
      }
    },
    [destroyPeer, leave, pushToast],
  );

  const saveSettings = useCallback(
    (cfg: GameSettings) => {
      const cur = stateRef.current;
      if (!cur) return false;
      const m = modeRef.current;
      if (m !== "host" && m !== "local") return false;
      if (!["lobby", "results"].includes(cur.phase)) return false;
      const catsOn = Object.values(cfg.categories).some(Boolean);
      if (!catsOn) {
        pushToast("حداقل یک دسته را روشن کن.");
        return false;
      }
      if (!cfg.timerEnabled && !cfg.autoFinishAll && !cfg.allowHostStop) {
        pushToast("اگر زمان‌سنج خاموش است، پایان خودکار یا پایان توسط میزبان را روشن کن.");
        return false;
      }
      act("settings", { settings: cfg });
      pushToast("تنظیمات ذخیره و همگام شد.");
      return true;
    },
    [act, pushToast],
  );

  // اگر میزبان است و زمان دور تمام شد، دور را پایان بده
  useEffect(() => {
    if (mode !== "host" && mode !== "local") return;
    const t = setInterval(() => {
      const cur = stateRef.current;
      if (cur && timeUp(cur)) hostAct(myIdRef.current, { type: "submit", payload: { answers: {} } });
    }, 500);
    return () => clearInterval(t);
  }, [mode, hostAct]);

  const isHost = useMemo(
    () => (mode === "local" || mode === "host") && !!state && state.host === myId,
    [mode, state, myId],
  );

  return {
    mode,
    state,
    myId,
    myName,
    room,
    isHost,
    isLocal: mode === "local",
    netStatus,
    netText,
    serverName,
    startLocal,
    createRoom,
    joinRoom,
    act,
    saveSettings,
    leave,
    toastQueue,
    pushToast,
    popToast,
  };
}
