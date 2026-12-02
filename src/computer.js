import { applyAction, getLegalActions } from "./game.js";

const WINNING_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

const DIFFICULTIES = new Set(["easy", "medium", "hard", "insane"]);

export function chooseComputerAction(game, difficulty = "medium", random = Math.random) {
  if (!DIFFICULTIES.has(difficulty)) {
    throw new Error(`Unknown computer difficulty: ${difficulty}`);
  }
  if (typeof random !== "function") {
    throw new TypeError("The random option must be a function.");
  }

  const actions = getLegalActions(game);
  if (actions.length === 0) {
    throw new Error("The computer has no legal moves.");
  }

  const player = game.currentPlayer;
  const depth = difficulty === "insane" ? 9 : difficulty === "hard" ? 3 : 0;
  let bestScore = -Infinity;
  let bestActions = [];
  const scoredActions = [];

  for (const action of actions) {
    const next = applyAction(game, action, { random: () => 0.5 });
    const tacticalWeight = difficulty === "insane" ? 2 : 1;
    const isTriangleUse = action.type === "useItem" &&
      game.board[action.index]?.type === "triangle";
    let score = evaluatePosition(isTriangleUse ? game.board : next.board, player) +
      evaluateAction(game, next, action, player) * tacticalWeight +
      evaluateFollowup(next, action, player) +
      evaluateOpeningPreference(game, action);

    if (action.type === "placeItem") {
      score -= evaluateEarlyPowerupPenalty(game);
    }

    if (next.winner === player) {
      score += 100_000;
    } else if (next.winner) {
      score -= 100_000;
    } else {
      const opponentWins = next.currentPlayer === player
        ? 0
        : getLegalActions(next).filter((reply) => {
          if (reply.type !== "placeMark") return false;
          return applyAction(next, reply, { random: () => 0.5 }).winner === next.currentPlayer;
        }).length;
      score -= opponentWins * 10_000;
      if (depth > 0 && next.currentPlayer !== player) {
        const remainingCells = next.board.filter((cell) => cell === null).length;
        score += minimax(
          next.board,
          next.currentPlayer,
          player,
          Math.min(depth, remainingCells),
          1,
          -Infinity,
          Infinity,
        );
      }
    }

    scoredActions.push({ action, score });
    if (score > bestScore) {
      bestScore = score;
      bestActions = [action];
    } else if (score === bestScore) {
      bestActions.push(action);
    }
  }

  if (difficulty === "easy") {
    const threshold = bestScore - 4;
    const reasonableActions = scoredActions
      .filter(({ score }) => score >= threshold)
      .map(({ action }) => action);
    return reasonableActions[randomIndex(reasonableActions.length, random)];
  }

  return bestActions[randomIndex(bestActions.length, random)];
}

function evaluateAction(game, next, action, player) {
  if (action.type === "useItem") {
    const item = game.board[action.index];
    if (item.type === "triangle") {
      return evaluateTriangleUse(game, action, player);
    }

    let score = -18;
    let removedTargets = 0;
    for (let index = 0; index < game.board.length; index += 1) {
      if (index === action.index || game.board[index] === null || next.board[index] !== null) {
        continue;
      }
      removedTargets += 1;
      score += removalValue(game.board[index], player);
    }
    const opponent = player === "X" ? "O" : "X";
    const threatReduction =
      countImmediateWins(game, opponent) - countImmediateWins(next, opponent);
    if (threatReduction > 0) {
      score += threatReduction * 40;
    } else if (removedTargets <= 1) {
      score -= 20;
    }
    return score;
  }

  if (action.type !== "placeItem") return 0;

  const potential = action.item === "triangle"
    ? evaluateTriangleSetup(next.board, player)
    : evaluateWeaponSetup(next, action.index, player);
  return potential * 0.9 - 8;
}

function evaluateTriangleUse(game, action, player) {
  const baseline = evaluatePosition(game.board, player);
  const opponent = player === "X" ? "O" : "X";
  const immediateThreats = countImmediateWins(game, opponent);
  let total = 0;
  const sampleCount = 24;

  for (let sample = 1; sample <= sampleCount; sample += 1) {
    const next = applyAction(game, action, { random: createSeededRandom(sample) });
    let score = evaluatePosition(next.board, player) - baseline - 5;
    for (let index = 0; index < game.board.length; index += 1) {
      if (game.board[index] !== null && next.board[index] === null) {
        score += removalValue(game.board[index], player);
      }
    }
    if (next.winner) score += next.winner === player ? 100 : -100;
    score += Math.max(0, immediateThreats - countImmediateWins(next, opponent)) * 40;
    total += score;
  }

  return total / sampleCount;
}

function evaluateEarlyPowerupPenalty(game) {
  const occupiedCells = game.board.filter((cell) => cell !== null).length;
  if (occupiedCells <= 1) return 28;
  if (occupiedCells <= 3) return 24;
  if (occupiedCells <= 5) return 20;
  if (occupiedCells <= 7) return 12;
  return 0;
}

function createSeededRandom(seed) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

function evaluateFollowup(game, action, player) {
  if (action.type !== "useItem" || game.currentPlayer !== player) return 0;

  const currentScore = evaluatePosition(game.board, player);
  let bestImprovement = 0;
  for (const followup of getLegalActions(game)) {
    if (followup.type !== "placeMark" && followup.type !== "placeItem") continue;
    const next = applyAction(game, followup);
    let score = evaluatePosition(next.board, player) +
      evaluateAction(game, next, followup, player);
    if (next.winner) {
      score += next.winner === player ? 100_000 : -100_000;
    } else {
      score -= countImmediateWins(next, next.currentPlayer) * 10_000;
    }
    const improvement = score - currentScore;
    bestImprovement = Math.max(bestImprovement, improvement);
  }
  return bestImprovement;
}

function evaluateOpeningPreference(game, action) {
  const hasMark = game.board.some((cell) => cell === "X" || cell === "O");
  if (hasMark || action.type !== "placeMark") return 0;
  if (action.index === 4) return -8;
  return [0, 2, 6, 8].includes(action.index) ? 0.5 : 0;
}

function countImmediateWins(game, player) {
  const gameForPlayer = { ...game, currentPlayer: player, winner: null, draw: false };
  return getLegalActions(gameForPlayer).filter((action) => {
    if (action.type !== "placeMark") return false;
    return applyAction(gameForPlayer, action).winner === player;
  }).length;
}

function removalValue(cell, player) {
  if (cell === player) return -30;
  if (cell === (player === "X" ? "O" : "X")) return 30;
  if (cell && typeof cell === "object") return cell.owner === player ? -8 : 8;
  return 0;
}

function evaluateWeaponSetup(game, originIndex, player) {
  let bestTarget = 0;
  let bestTargetCount = 0;
  for (const action of getLegalActions(game)) {
    if (action.type !== "useItem" || action.index !== originIndex) continue;

    const result = applyAction(game, action);
    let value = 0;
    let targetCount = 0;
    for (let index = 0; index < game.board.length; index += 1) {
      if (index !== originIndex && game.board[index] !== null && result.board[index] === null) {
        value += removalValue(game.board[index], player);
        targetCount += 1;
      }
    }
    if (value > bestTarget) {
      bestTarget = value;
      bestTargetCount = targetCount;
    }
  }
  return Math.max(0, bestTarget - (bestTargetCount === 1 ? 20 : 0));
}

function evaluateTriangleSetup(board, player) {
  const ownPieces = board.filter((cell) => ownsCell(cell, player)).length;
  const opposingPieces = board.filter((cell) => ownsCell(cell, player === "X" ? "O" : "X")).length;
  return board.filter((cell) => cell !== null).length >= 4
    ? 2 + Math.max(0, opposingPieces - ownPieces) * 2
    : 0;
}

function ownsCell(cell, player) {
  return cell === player || (cell !== null && typeof cell === "object" && cell.owner === player);
}

function minimax(board, currentPlayer, computerPlayer, depth, ply, alpha, beta) {
  const winner = findWinner(board);
  if (winner) return winner === computerPlayer ? 100 - ply : ply - 100;
  if (depth === 0 || !board.includes(null)) return evaluatePosition(board, computerPlayer);

  const maximizing = currentPlayer === computerPlayer;
  let bestScore = maximizing ? -Infinity : Infinity;
  for (let index = 0; index < board.length; index += 1) {
    if (board[index] !== null) continue;
    board[index] = currentPlayer;
    const score = minimax(
      board,
      currentPlayer === "X" ? "O" : "X",
      computerPlayer,
      depth - 1,
      ply + 1,
      alpha,
      beta,
    );
    board[index] = null;

    if (maximizing) {
      bestScore = Math.max(bestScore, score);
      alpha = Math.max(alpha, bestScore);
    } else {
      bestScore = Math.min(bestScore, score);
      beta = Math.min(beta, bestScore);
    }
    if (beta <= alpha) break;
  }
  return bestScore;
}

function evaluatePosition(board, player) {
  const opponent = player === "X" ? "O" : "X";
  let score = 0;

  for (const [first, second, third] of WINNING_LINES) {
    const line = [board[first], board[second], board[third]];
    if (line.includes(opponent) && line.includes(player)) continue;
    if (line.some((cell) => cell !== null && cell !== player && cell !== opponent)) continue;
    const ownMarks = line.filter((cell) => cell === player).length;
    const opposingMarks = line.filter((cell) => cell === opponent).length;
    if (opposingMarks === 0) score += [0, 1, 12, 100][ownMarks];
    if (ownMarks === 0) score -= [0, 1, 12, 100][opposingMarks];
  }

  if (board[4] === player) score -= 1;
  if (board[4] === opponent) score += 1;
  for (const index of [0, 2, 6, 8]) {
    if (board[index] === player) score += 0.5;
    if (board[index] === opponent) score -= 0.5;
  }
  return score;
}

function findWinner(board) {
  for (const [first, second, third] of WINNING_LINES) {
    const mark = board[first];
    if ((mark === "X" || mark === "O") && mark === board[second] && mark === board[third]) {
      return mark;
    }
  }
  return null;
}

function randomIndex(length, random) {
  const value = random();
  if (!Number.isFinite(value) || value < 0 || value >= 1) {
    throw new RangeError("The random function must return a value in [0, 1).");
  }
  return Math.floor(value * length);
}
