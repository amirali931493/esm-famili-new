"use client";
// ارکستراتور صفحه بازی — مدیریت ویوها بر اساس حالت
import { useEsmFamil } from "@/hooks/use-esm-famil";
import { HomeView } from "./home-view";
import { LobbyView } from "./lobby-view";
import { PlayView } from "./play-view";
import { ResultsView } from "./results-view";
import { Toasts } from "./ui-bits";

export function GameScreen() {
  const game = useEsmFamil();
  const state = game.state;

  const view = !state ? "home" : state.phase === "lobby" ? "lobby" : state.phase === "playing" ? "play" : "results";

  return (
    <div className="ef-app">
      <main className="mx-auto w-full max-w-[820px] px-3 pb-8 pt-[max(14px,env(safe-area-inset-top))] sm:px-5">
        {view === "home" && <HomeView game={game} />}
        {view === "lobby" && <LobbyView game={game} />}
        {view === "play" && <PlayView game={game} />}
        {view === "results" && <ResultsView game={game} />}
      </main>
      <Toasts items={game.toastQueue} onDone={() => game.popToast()} />
    </div>
  );
}
