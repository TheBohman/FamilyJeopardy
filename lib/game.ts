import { emptyGameProgress, type BoardData, type GameAction, type GameProgress } from "./types";

export function applyGameAction(data: BoardData, action: GameAction): GameProgress | null {
  if (action.type === "reset") return emptyGameProgress();
  if (!data.questions.some((question) => question.id === action.questionId)) return null;

  const progress = data.gameProgress;
  const viewedQuestionIds = progress.viewedQuestionIds.includes(action.questionId)
    ? progress.viewedQuestionIds
    : [...progress.viewedQuestionIds, action.questionId];
  if (action.type !== "complete" || progress.completedQuestionIds.includes(action.questionId)) {
    return { ...progress, viewedQuestionIds };
  }

  const currentIndex = data.players.findIndex((player) => player.id === progress.activePlayerId);
  const index = currentIndex < 0 ? 0 : currentIndex;
  return {
    viewedQuestionIds,
    completedQuestionIds: [...progress.completedQuestionIds, action.questionId],
    activePlayerId: data.players.length > 0
      ? data.players[(index + 1) % data.players.length].id
      : null,
  };
}
