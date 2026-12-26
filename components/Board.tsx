"use client";

import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import Block from "./Block";
import FitText from "./FitText";
import PlayersList from "./PlayersList";
import { applyGameAction } from "@/lib/game";
import {
  categoryTitle,
  ROUND_LABELS,
  type BoardData,
  type GameAction,
  type GameProgress,
  type Round,
} from "@/lib/types";

const ROUNDS: Round[] = [1, 2, 3];
const WATCH_REFRESH_MS = 30_000;

export default function Board({
  data: initialData,
  showAdminControls = true,
  readOnly = false,
}: {
  data: BoardData;
  showAdminControls?: boolean;
  readOnly?: boolean;
}) {
  const [watchData, setWatchData] = useState(initialData);
  const data = readOnly ? watchData : initialData;
  const [selectedRound, setSelectedRound] = useState<Round>(1);
  const players = data.players;
  const [progress, setProgress] = useState(data.gameProgress);
  const [savingProgress, setSavingProgress] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [gameVersion, setGameVersion] = useState(0);
  const [gameError, setGameError] = useState("");
  const [gameMessage, setGameMessage] = useState("");
  const [refreshError, setRefreshError] = useState("");
  const questionOpen = useRef(false);
  const openVersion = useRef(0);
  const currentPlayerId = players.some((player) => player.id === progress.activePlayerId)
    ? progress.activePlayerId
    : players[0]?.id ?? null;

  useEffect(() => {
    if (!readOnly) return;

    let active = true;
    let request: AbortController | null = null;
    const interval = setInterval(async () => {
      if (questionOpen.current || request) return;
      const version = openVersion.current;
      const controller = new AbortController();
      request = controller;
      try {
        const response = await fetch("/api/board", { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error(`Could not refresh board (${response.status}).`);
        const fresh: BoardData = await response.json();
        if (!active || questionOpen.current || openVersion.current !== version) return;
        setWatchData(fresh);
        setProgress(fresh.gameProgress);
        setRefreshError("");
        document.title = fresh.title;
      } catch (error) {
        if (active && !controller.signal.aborted && !questionOpen.current && openVersion.current === version) {
          setRefreshError(error instanceof Error ? error.message : "Could not refresh board.");
        }
      } finally {
        request = null;
      }
    }, WATCH_REFRESH_MS);

    return () => {
      active = false;
      clearInterval(interval);
      request?.abort();
    };
  }, [readOnly]);

  function setQuestionVisible(visible: boolean) {
    questionOpen.current = visible;
    if (visible) openVersion.current++;
  }

  async function changeGame(action: GameAction) {
    if (readOnly) {
      const next = applyGameAction({ ...data, gameProgress: progress }, action);
      if (!next) throw new Error("Question not found.");
      setProgress(next);
      return;
    }

    setSavingProgress(true);
    setGameMessage("");
    try {
      const response = await fetch("/api/game", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action),
      });
      if (!response.ok) {
        const body: unknown = await response.json().catch(() => null);
        const message = body && typeof body === "object" && "error" in body && typeof body.error === "string"
          ? body.error
          : `Could not save game progress (${response.status}).`;
        throw new Error(message);
      }
      const saved: GameProgress = await response.json();
      setProgress(saved);
    } finally {
      setSavingProgress(false);
    }
  }

  async function startNewGame() {
    setResetting(true);
    setGameError("");
    try {
      await changeGame({ type: "reset" });
      setSelectedRound(1);
      setGameVersion((version) => version + 1);
      setGameMessage("New game started.");
    } catch (error) {
      setGameError(error instanceof Error ? error.message : "Could not start a new game.");
    } finally {
      setResetting(false);
    }
  }

  const round = data.roundMode === "multiple" ? selectedRound : 1;
  const colors: CSSProperties & Record<
    `--row-${"header" | "odd" | "even"}-${"color" | "text-color"}`,
    string
  > = {
    "--row-header-color": data.rowColors.header,
    "--row-odd-color": data.rowColors.odd,
    "--row-even-color": data.rowColors.even,
    "--row-header-text-color": data.textColors.header,
    "--row-odd-text-color": data.textColors.odd,
    "--row-even-text-color": data.textColors.even,
  };

  const headers = data.headers
    .filter((h) => h.for_round === round)
    .sort((a, b) => a.col - b.col);
  const questions = data.questions.filter((q) => q.for_round === round);

  // Lay the board out as one grid so headers (row 1) and each clue row share
  // a height across columns. Boards with fewer than three categories stay
  // centered at one-third width like the original three-column layout.
  const gridCols = Math.max(3, headers.length);
  const colOffset = Math.floor((gridCols - headers.length) / 2);

  const gameControls = (
    <div className="game_controls">
      <div className="game_toolbar">
        <button
          type="button"
          className="question_action"
          disabled={resetting || savingProgress}
          onClick={startNewGame}
        >
          {resetting ? "Starting..." : "Start a new game"}
        </button>
        <span role="status">{gameMessage}</span>
      </div>
      {gameError && <p className="game_error" role="alert">{gameError}</p>}
    </div>
  );

  return (
    <div className={`game_layout${players.length > 0 ? " has_players" : ""}`}>
      {players.length > 0 && (
        <div className="game_sidebar">
          <PlayersList
            players={players}
            activePlayerId={currentPlayerId}
            showManageLink={showAdminControls}
          />
          {showAdminControls && gameControls}
        </div>
      )}
      <div className="jd_container" style={colors}>
        {showAdminControls && players.length === 0 && gameControls}
        {refreshError && <p className="game_error" role="alert">{refreshError}</p>}
        {data.roundMode === "multiple" && (
          <nav className="round_selector" aria-label="Game rounds">
            {ROUNDS.map((option) => (
              <button
                type="button"
                key={option}
                aria-pressed={round === option}
                onClick={() => setSelectedRound(option)}
              >
                {ROUND_LABELS[option]} {data.title}
              </button>
            ))}
          </nav>
        )}
        <div
          className="cols"
          style={{ gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))` }}
        >
          {headers.map((h, i) => {
            const gridColumn = colOffset + i + 1;
            return (
              <Fragment key={h.id}>
                <div className="header jd_cell" style={{ gridColumn, gridRow: 1 }}>
                  <div className="block">
                    <FitText className="front" text={categoryTitle(h, data.title)} rotateOnOverflow />
                  </div>
                </div>
                {questions
                  .filter((q) => q.col === h.col)
                  .sort((a, b) => a.row - b.row)
                  .map((q) => (
                    <div
                      className="jd_cell"
                      key={`${gameVersion}-${round}-${q.id}`}
                      style={{ gridColumn, gridRow: q.row + 1 }}
                    >
                      <Block
                        question={q}
                        category={categoryTitle(h, data.title)}
                        done={progress.viewedQuestionIds.includes(q.id)}
                        disabled={savingProgress || resetting}
                        onView={() => changeGame({ type: "view", questionId: q.id })}
                        onComplete={() => changeGame({ type: "complete", questionId: q.id })}
                        onVisibilityChange={readOnly ? setQuestionVisible : undefined}
                      />
                    </div>
                  ))}
              </Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}
