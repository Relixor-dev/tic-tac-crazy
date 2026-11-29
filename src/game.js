export function initGame(mode = 'pvp') {
  const startMenu = document.getElementById('start-menu');
  const gameScreen = document.getElementById('game-screen');
  const gameModeTitle = document.getElementById('game-mode-title');
  const board = document.getElementById('board');

  if (startMenu) startMenu.classList.add('hidden');
  if (gameScreen) gameScreen.classList.remove('hidden');

  if (gameModeTitle) {
    gameModeTitle.textContent = mode === 'pvp' ? 'Player vs Friend' : 'Player vs Bot';
  }

  if (board) {
    board.innerHTML = `<p>Mode: <strong>${mode.toUpperCase()}</strong> — Your friend can build the 3x3 board logic here!</p>`;
  }
  if (item === "sword") {
    return index !== 4;
  }
  if (item === "gun") {
    return GUN_CORNERS.has(index);
  }
  return item === "triangle";
}

function canHit(item, originIndex, targetIndex) {
  if (
    !Number.isInteger(targetIndex) ||
    targetIndex < 0 ||
    targetIndex >= BOARD_CELLS ||
    targetIndex === originIndex
  ) {
    return false;
  }

  const rowDistance = Math.abs(
    Math.floor(originIndex / BOARD_SIZE) -
      Math.floor(targetIndex / BOARD_SIZE),
  );
  const columnDistance = Math.abs(
    (originIndex % BOARD_SIZE) - (targetIndex % BOARD_SIZE),
  );

  if (item === "sword") {
    return rowDistance <= 1 && columnDistance <= 1;
  }
  if (item === "gun" && GUN_CORNERS.has(originIndex)) {
    return (
      rowDistance === 0 ||
      columnDistance === 0 ||
      rowDistance === columnDistance
    );
  }
  return false;
}

function isOwnedItem(cell, player) {
  return (
    cell !== null &&
    typeof cell === "object" &&
    cell.owner === player &&
    ITEMS.includes(cell.type)
  );
}

function requireCellIndex(index) {
  if (!Number.isInteger(index) || index < 0 || index >= BOARD_CELLS) {
    throw new RangeError(`Cell index must be between 0 and ${BOARD_CELLS - 1}.`);
  }
}

function requireEmptyCell(board, index) {
  requireCellIndex(index);
  if (board[index] !== null) {
    throw new Error("That cell is already occupied.");
  }
}

function getRandom(options) {
  const random = options.random ?? Math.random;
  if (typeof random !== "function") {
    throw new TypeError("The random option must be a function.");
  }
  return random;
}

function removeRandomHalfForEachPlayer(board, random) {
  for (const player of PLAYERS) {
    const ownedIndexes = [];
    for (let index = 0; index < board.length; index += 1) {
      const cell = board[index];
      if (
        cell === player ||
        (cell && typeof cell === "object" && cell.owner === player)
      ) {
        ownedIndexes.push(index);
      }
    }

    const removeCount = Math.floor(ownedIndexes.length / 2);
    for (let index = 0; index < removeCount; index += 1) {
      const remaining = ownedIndexes.length - index;
      const value = random();
      if (!Number.isFinite(value) || value < 0 || value >= 1) {
        throw new RangeError("The random function must return a value in [0, 1).");
      }
      const selected = index + Math.floor(value * remaining);
      [ownedIndexes[index], ownedIndexes[selected]] = [
        ownedIndexes[selected],
        ownedIndexes[index],
      ];
      board[ownedIndexes[index]] = null;
    }
  }
}

function findWinner(board) {
  const lines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];

  for (const [first, second, third] of lines) {
    const mark = board[first];
    if (
      (mark === "X" || mark === "O") &&
      mark === board[second] &&
      mark === board[third]
    ) {
      return mark;
    }
  }
  return null;
}

if (typeof window === 'undefined') {
  const http = require('http');
  const fs = require('fs');
  const path = require('path');

  http.createServer((req, res) => {
    let filePath = '.' + (req.url === '/' ? '/index.html' : req.url);
    const ext = path.extname(filePath);
    const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };

    fs.readFile(filePath, (err, content) => {
      if (err) {
        res.writeHead(404);
        res.end('File not found');
      } else {
        res.writeHead(200, { 'Content-Type': types[ext] || 'text/plain' });
        res.end(content);
      }
    });
  }).listen(5000, () => {
    console.log('Game running at http://localhost:5000');
  });
}