import { applyAction, createGame, getLegalActions } from "./game.js";

const boardElement = document.querySelector("#board");
const startMenuElement = document.querySelector("#start-menu");
const gameScreenElement = document.querySelector("#game-screen");
const statusElement = document.querySelector("#status");
const messageElement = document.querySelector("#message");
const helpElement = document.querySelector("#help");
const inventoryXElement = document.querySelector("#inventory-X");
const inventoryOElement = document.querySelector("#inventory-O");
const botSetupModal = document.querySelector("#bot-setup-modal");
const itemModeButtons = [...document.querySelectorAll("[data-item-mode]")];
const difficultyButtons = [...document.querySelectorAll("[data-difficulty]")];
const modeIconElements = [...document.querySelectorAll(".mode-icon")];

let game = createGame();
let selectedAttackIndex = null;
let placementMode = "mark";
let gameMode = "players";
let difficulty = "easy";
let matchStarted = false;
let computerWorker = null;

for (const iconElement of modeIconElements) {
  iconElement.append(createItemIcon(iconElement.parentElement.dataset.itemMode));
}

document.addEventListener("ttc:start-game", (event) => {
  if (event.detail?.mode === "players") startGame("players");
});

document.querySelector("#btn-ai").addEventListener("click", () => {
  for (const button of difficultyButtons) button.disabled = false;
  botSetupModal.classList.remove("hidden");
});

document.querySelector("#btn-close-bot-setup").addEventListener("click", () => {
  botSetupModal.classList.add("hidden");
});

document.querySelector("#btn-start-bot").addEventListener("click", () => {
  startGame("computer");
});

document.querySelector("#menu-button").addEventListener("click", () => {
  stopComputerMove();
  matchStarted = false;
  for (const button of difficultyButtons) button.disabled = false;
  gameScreenElement.hidden = true;
  startMenuElement.hidden = false;
});

document.querySelector("#restart").addEventListener("click", () => {
  stopComputerMove();
  game = createGame();
  selectedAttackIndex = null;
  messageElement.textContent = "";
  render();
});

for (const button of itemModeButtons) {
  button.addEventListener("click", () => {
    const clickedMode = button.dataset.itemMode;
    messageElement.textContent = "";

    if (clickedMode === "mark") {
      placementMode = "mark";
      updatePressedButtons(itemModeButtons, "itemMode", placementMode);
      render();
      return;
    }

    placementMode = clickedMode;
    messageElement.textContent = `Choose an empty square to place your ${clickedMode}. Select an existing item on the board separately to activate it.`;
    updatePressedButtons(itemModeButtons, "itemMode", placementMode);
    render();
  });
}

for (const button of difficultyButtons) {
  button.addEventListener("click", () => {
    if (matchStarted) return;
    difficulty = button.dataset.difficulty;
    updatePressedButtons(difficultyButtons, "difficulty", difficulty);
  });
}

function updatePressedButtons(buttons, dataKey, selectedValue) {
  for (const button of buttons) {
    const selected = button.dataset[dataKey] === selectedValue;
    button.classList.toggle("active", selected);
    button.setAttribute("aria-pressed", String(selected));
  }
}

function startGame(mode) {
  stopComputerMove();
  matchStarted = true;
  gameMode = mode;
  game = createGame();
  selectedAttackIndex = null;
  messageElement.textContent = "";
  botSetupModal.classList.add("hidden");
  for (const button of difficultyButtons) button.disabled = true;
  startMenuElement.hidden = true;
  gameScreenElement.hidden = false;
  render();
}

function render() {
  const finished = isFinished();
  const computerTurn = gameMode === "computer" && game.currentPlayer === "O";
  for (const button of itemModeButtons) {
    button.disabled = finished || computerTurn;
  }
  for (const iconElement of modeIconElements) {
    iconElement.replaceChildren(
      createItemIcon(iconElement.parentElement.dataset.itemMode, game.currentPlayer),
    );
  }
  const validTargets = new Set();
  const selectedAttack = game.board[selectedAttackIndex];
  if (
    selectedAttack &&
    (selectedAttack.type === "sword" || selectedAttack.type === "gun")
  ) {
    getLegalActions(game).forEach((action) => {
      if (action.type === "useItem" && action.index === selectedAttackIndex) {
        validTargets.add(action.targetIndex);
      }
    });
  }
  statusElement.textContent = game.winner
    ? gameMode === "computer" && game.winner === "O"
      ? "Computer wins!"
      : `Player ${game.winner} wins!`
    : game.draw
      ? "It's a draw!"
      : gameMode === "computer" && game.currentPlayer === "O"
        ? `Computer's turn (${difficulty})`
        : gameMode === "computer"
          ? "Your turn (X)"
          : `Player ${game.currentPlayer}'s turn`;
  boardElement.replaceChildren();

  game.board.forEach((cell, index) => {
    const button = document.createElement("button");
    button.className = "cell";
    if (index === selectedAttackIndex) button.classList.add("selected");
    if (cell === "X" || cell === "O") {
      button.textContent = cell;
      button.classList.add(`mark-${cell.toLowerCase()}`);
    } else if (cell) {
      button.classList.add("item", `item-${cell.type}`);
      button.classList.add(`faction-${cell.owner.toLowerCase()}`);
      button.append(createItemIcon(cell.type, cell.owner));
    }

    const description = cell === null
      ? "empty"
      : typeof cell === "string"
        ? `player ${cell}'s mark`
        : `player ${cell.owner}'s ${cell.type}`;
    const targetDescription = validTargets.has(index) ? ", valid powerup target" : "";
    button.setAttribute("aria-label", `Cell ${index + 1}, ${description}${targetDescription}`);
    if (validTargets.has(index)) button.classList.add("valid-target");
    button.disabled = finished || (gameMode === "computer" && game.currentPlayer === "O");
    button.addEventListener("click", () => handleCellClick(index));
    boardElement.append(button);
  });

  helpElement.textContent = getHelpText();
  inventoryXElement.textContent = inventoryText("X");
  inventoryOElement.textContent = inventoryText("O");
  inventoryXElement.classList.toggle("active-player", game.currentPlayer === "X");
  inventoryOElement.classList.toggle("active-player", game.currentPlayer === "O");
}

function handleCellClick(index) {
  if (isFinished() || (gameMode === "computer" && game.currentPlayer === "O")) return;

  const actions = getLegalActions(game);
  const cell = game.board[index];
  try {
    if (selectedAttackIndex !== null) {
      const selectedAttack = game.board[selectedAttackIndex];
      if (
        selectedAttack &&
        (selectedAttack.type === "sword" || selectedAttack.type === "gun") &&
        cell !== null &&
        actions.some((action) =>
          action.type === "useItem" &&
          action.index === selectedAttackIndex &&
          action.targetIndex === index
        )
      ) {
        applyLegalAction({
          type: "useItem",
          index: selectedAttackIndex,
          targetIndex: index,
        });
        return;
      }
    }

    if (cell && typeof cell === "object") {
      if (cell.type === "triangle") {
        selectedAttackIndex = index;
        applyLegalAction(actions.find((candidate) =>
          candidate.type === "useItem" && candidate.index === index
        ));
        return;
      }
      if (cell.type === "sword" || cell.type === "gun") {
        if (selectedAttackIndex === index) {
          selectedAttackIndex = null;
          messageElement.textContent = "";
          render();
          return;
        }
        selectedAttackIndex = index;
        messageElement.textContent = game.board.some((target, targetIndex) =>
          target !== null && targetIndex !== index
        )
          ? `Choose a highlighted target to use this ${cell.type}.`
          : `This ${cell.type} needs another occupied cell before it can be used.`;
        render();
        return;
      }
    }

    if (selectedAttackIndex !== null) {
      if (game.board[index] !== null) {
        messageElement.textContent = "Choose a highlighted target, or select a different item.";
        return;
      }
      selectedAttackIndex = null;
    }

    if (cell !== null && (placementMode === "sword" || placementMode === "gun")) {
      messageElement.textContent = `Select a ${placementMode} on the board to use it, or choose an empty square to place one.`;
      return;
    }
    if (cell !== null && placementMode === "triangle") {
      messageElement.textContent = "Choose an empty square to place a triangle, or select a triangle on the board to activate it.";
      return;
    }

    if (placementMode === "mark") {
      applyLegalAction(actions.find((candidate) =>
        candidate.type === "placeMark" && candidate.index === index
      ));
      return;
    }

    applyLegalAction(actions.find((candidate) =>
      candidate.type === "placeItem" &&
      candidate.item === placementMode &&
      candidate.index === index
    ));
  } catch (error) {
    messageElement.textContent = error.message;
  }
}

function applyLegalAction(action) {
  if (!action) throw new Error("That move isn't legal for this cell.");
  const previousGame = game;
  game = applyAction(game, action);
  const nextGame = game;
  selectedAttackIndex = null;
  messageElement.textContent = getActionFeedback(previousGame, game, action);
  render();
  if (gameMode === "computer" && game.currentPlayer === "O" && !isFinished()) {
    makeComputerMove();
    playItemVfx(previousGame, nextGame, action);
  } else {
    playItemVfx(previousGame, game, action);
  }
}

function makeComputerMove() {
  stopComputerMove();
  const worker = new Worker(new URL("./computer-worker.js", import.meta.url), {
    type: "module",
  });
  computerWorker = worker;
  worker.addEventListener("message", (event) => {
    if (computerWorker !== worker) return;
    stopComputerMove();
    if (event.data.error) {
      messageElement.textContent = `Computer move failed: ${event.data.error}`;
      return;
    }

    try {
      const previousGame = game;
      game = applyAction(game, event.data.action);
      selectedAttackIndex = null;
      messageElement.textContent = getActionFeedback(previousGame, game, event.data.action);
      render();
      playItemVfx(previousGame, game, event.data.action);
      if (gameMode === "computer" && game.currentPlayer === "O" && !isFinished()) {
        makeComputerMove();
      }
    } catch (error) {
      messageElement.textContent = `Computer move failed: ${error.message}`;
    }
  });
  worker.addEventListener("error", (event) => {
    if (computerWorker !== worker) return;
    stopComputerMove();
    messageElement.textContent = `Computer move failed: ${event.message}`;
  });
  worker.postMessage({ game, difficulty });
}

function stopComputerMove() {
  computerWorker?.terminate();
  computerWorker = null;
}

function getActionFeedback(previousGame, nextGame, action) {
  if (action.type === "placeItem") {
    const itemName = action.item === "triangle" ? "Illuminati" : action.item;
    return `${itemName} placed. Select it on a later turn to activate it.`;
  }
  if (action.type !== "useItem") return "";

  const item = previousGame.board[action.index];
  const removedCount = previousGame.board.reduce((count, cell, index) =>
    index !== action.index && cell !== null && nextGame.board[index] === null
      ? count + 1
      : count,
  0);
  const itemName = item.type === "triangle" ? "Illuminati" : item.type;
  const pieceLabel = removedCount === 1 ? "piece" : "pieces";
  return `${itemName} activated and removed ${removedCount} ${pieceLabel}.`;
}

function createItemIcon(type, faction = game.currentPlayer) {
  const icon = document.createElement("span");
  icon.className = `icon faction-${faction.toLowerCase()}`;
  icon.setAttribute("aria-hidden", "true");
  const icons = {
    sword: '<svg viewBox="0 0 48 48" focusable="false"><path d="m37 4 7-2-2 8-24 25-7-7L37 4Z" fill="currentColor"/><path d="m35 8-19 20 3 3L39 8z" fill="currentColor" opacity=".3"/><path d="m8 25 15 15-4 4L4 29zM11 34l4 4-7 7-4-4z" fill="currentColor"/><circle cx="5" cy="43" r="3" fill="currentColor"/></svg>',
    gun: '<svg viewBox="0 0 48 48" focusable="false"><path d="M4 13h29l8 6h4v9H27l-6-4h-6l-1 10H8L7 25H4zM17 26h6l2 2-2 4h-3l1-4h-4z" fill="currentColor" fill-rule="evenodd"/><path d="M8 17h23" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2" opacity=".35"/></svg>',
    triangle: '<svg viewBox="0 0 48 48" focusable="false"><path d="M24 4 46 43H2L24 4Z" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="3"/><path d="M13 23c3-4 7-6 11-6s8 2 11 6c-3 4-7 6-11 6s-8-2-11-6Z" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="2.5"/><circle cx="24" cy="23" r="3.5" fill="currentColor"/><circle cx="24" cy="23" r="1.3" fill="#0c2118"/><path d="M24 11v3m-7 13-2 2m16-2 2 2" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2"/></svg>',
  };
  icon.innerHTML = icons[type];
  return icon;
}

function playItemVfx(previousGame, nextGame, action) {
  if (action.type === "placeMark" || action.type === "placeItem") {
    boardElement.children[action.index]?.classList.add("vfx-place");
    return;
  }
  if (action.type !== "useItem") return;
  const item = previousGame.board[action.index];
  if (!item) return;

  const origin = boardElement.children[action.index];
  origin?.classList.add(`vfx-${item.type}`);
  for (let index = 0; index < previousGame.board.length; index += 1) {
    if (
      index !== action.index &&
      previousGame.board[index] !== null &&
      nextGame.board[index] === null
    ) {
      boardElement.children[index]?.classList.add("vfx-hit");
    }
  }
}

function inventoryText(player) {
  const inventory = game.inventory[player];
  return `Player ${player}: ${inventory.sword} swords · ${inventory.gun} guns · ${inventory.triangle} Illuminati`;
}

function getHelpText() {
  if (isFinished()) return "Start a new game to play again.";
  if (selectedAttackIndex !== null) {
    const selectedItem = game.board[selectedAttackIndex];
    return selectedItem?.type === "gun"
      ? "Tap any highlighted occupied cell. A gun pierces opposing pieces along its firing line."
      : "Tap a highlighted adjacent occupied cell to activate the selected sword.";
  }
  if (placementMode === "mark") return "Choose an empty cell for your X or O, or select any item on the board to activate it.";
  return placementMode === "triangle"
    ? "Choose an empty cell to place a triangle, or select any triangle on the board to activate it."
    : `Choose an empty cell to place a ${placementMode}, or select an existing ${placementMode} on the board to use it.`;
}

function isFinished() {
  return Boolean(game.winner || game.draw);
}

render();
