import assert from "node:assert/strict";
import test from "node:test";
import { chooseComputerAction } from "../src/computer.js";
import { applyAction, createGame, getLegalActions } from "../src/game.js";

function makeThreatenedGame() {
  let game = createGame();
  game = applyAction(game, { type: "placeMark", index: 0 });
  game = applyAction(game, { type: "placeMark", index: 3 });
  return applyAction(game, { type: "placeMark", index: 1 });
}

function makeSwordAttackGame() {
  const game = createGame();
  game.currentPlayer = "O";
  game.board[0] = "X";
  game.board[1] = "X";
  game.board[3] = { type: "sword", owner: "O" };
  return game;
}

function makePiercingGunGame() {
  let game = createGame();
  game = applyAction(game, { type: "placeMark", index: 4 });
  game = applyAction(game, { type: "placeItem", item: "gun", index: 0 });
  return applyAction(game, { type: "placeMark", index: 8 });
}

function makeWeaponSetupGame() {
  let game = createGame();
  game = applyAction(game, { type: "placeMark", index: 1 });
  game = applyAction(game, { type: "placeMark", index: 8 });
  return applyAction(game, { type: "placeMark", index: 2 });
}

function makeTriangleDefenseGame() {
  let game = createGame();
  game = applyAction(game, { type: "placeMark", index: 0 });
  game = applyAction(game, { type: "placeItem", item: "triangle", index: 4 });
  game = applyAction(game, { type: "placeMark", index: 1 });
  game = applyAction(game, { type: "placeMark", index: 8 });
  return applyAction(game, { type: "placeMark", index: 3 });
}

function makeGoodTriangleGame() {
  const game = createGame();
  game.currentPlayer = "O";
  game.board[4] = { type: "triangle", owner: "O" };
  game.board[0] = "X";
  game.board[1] = "X";
  game.board[3] = "X";
  return game;
}

function makeSwordWinSetupGame() {
  const game = createGame();
  game.currentPlayer = "X";
  game.board[5] = { type: "sword", owner: "X" };
  game.board[6] = "X";
  game.board[7] = "X";
  game.board[8] = "O";
  return game;
}

function makeWastefulTriangleGame() {
  const game = createGame();
  game.currentPlayer = "O";
  game.board[4] = { type: "triangle", owner: "O" };
  game.board[0] = "X";
  game.board[8] = "O";
  return game;
}

test("easy computer chooses a legal move using the supplied random source", () => {
  const game = createGame();
  const action = chooseComputerAction(game, "easy", () => 0);

  assert.ok(getLegalActions(game).some((candidate) =>
    candidate.type === action.type &&
    candidate.index === action.index &&
    candidate.item === action.item &&
    candidate.targetIndex === action.targetIndex
  ));
});

for (const difficulty of ["easy", "medium", "hard", "insane"]) {
  test(`${difficulty} computer opens with a mark instead of placing a powerup`, () => {
    for (let index = 0; index < 9; index += 1) {
      const game = createGame();
      game.board[index] = "X";
      game.currentPlayer = "O";

      assert.equal(chooseComputerAction(game, difficulty, () => 0).type, "placeMark");
    }
  });

  test(`${difficulty} computer continues with marks after its first move`, () => {
    const game = createGame();
    game.board[0] = "X";
    game.board[2] = "O";
    game.board[6] = "X";
    game.currentPlayer = "O";

    assert.equal(chooseComputerAction(game, difficulty, () => 0).type, "placeMark");
  });

  test(`${difficulty} computer saves a weapon against a single harmless target`, () => {
    const game = createGame();
    game.currentPlayer = "O";
    game.board[0] = { type: "sword", owner: "O" };
    game.board[1] = "X";

    assert.equal(chooseComputerAction(game, difficulty, () => 0).type, "placeMark");
  });
}

test("medium computer activates Illuminati to clear an immediate losing threat", () => {
  const game = createGame();
  game.currentPlayer = "O";
  game.board[0] = "X";
  game.board[1] = "X";
  game.board[4] = { type: "triangle", owner: "O" };
  game.inventory.O.triangle = 0;

  assert.deepEqual(chooseComputerAction(game, "medium", () => 0), {
    type: "useItem",
    index: 4,
  });
});

for (const difficulty of ["easy", "medium", "hard", "insane"]) {
  test(`${difficulty} computer uses Illuminati when it strongly favors the board`, () => {
    const game = makeGoodTriangleGame();
    const action = chooseComputerAction(game, difficulty, () => 0);

    assert.deepEqual(action, { type: "useItem", index: 4 });
  });
}

for (const difficulty of ["medium", "hard", "insane"]) {
  test(`${difficulty} computer chains a sword attack into a winning placement`, () => {
    const game = makeSwordWinSetupGame();
    const action = chooseComputerAction(game, difficulty, () => 0);

    assert.deepEqual(action, { type: "useItem", index: 5, targetIndex: 8 });
    const afterAttack = applyAction(game, action);
    assert.equal(afterAttack.currentPlayer, "X");
    const winningFollowup = getLegalActions(afterAttack).find((candidate) =>
      candidate.type === "placeMark" &&
      candidate.index === 8 &&
      applyAction(afterAttack, candidate).winner === "X"
    );
    assert.ok(winningFollowup);
  });
}

for (const difficulty of ["medium", "hard", "insane"]) {
  test(`${difficulty} computer saves Illuminati when its expected effect is poor`, () => {
    const game = makeWastefulTriangleGame();
    const action = chooseComputerAction(game, difficulty, () => 0);

    assert.notDeepEqual(action, { type: "useItem", index: 4 });
  });
}

for (const difficulty of ["medium", "hard", "insane"]) {
  test(`${difficulty} computer does not default to the center on an open board`, () => {
    const action = chooseComputerAction(createGame(), difficulty, () => 0);

    assert.notEqual(action.index, 4);
  });
}

for (const difficulty of ["medium", "hard", "insane"]) {
  test(`${difficulty} computer blocks an immediate win`, () => {
    const game = makeThreatenedGame();
    const action = chooseComputerAction(game, difficulty, () => 0);

    assert.equal(action.index, 2);
  });
}

for (const difficulty of ["easy", "medium", "hard", "insane"]) {
  test(`${difficulty} computer answers an immediate threat without wasting a weapon`, () => {
    const game = makeSwordAttackGame();
    const action = chooseComputerAction(game, difficulty, () => 0);

    assert.ok(getLegalActions(game).some((candidate) =>
      candidate.type === action.type &&
      candidate.index === action.index &&
      candidate.item === action.item &&
      candidate.targetIndex === action.targetIndex
    ));
    if (action.type === "useItem") {
      assert.equal(game.board[action.index].type, "sword");
      assert.equal(game.board[action.targetIndex], "X");
      const next = applyAction(game, action);
      assert.equal(next.board[action.index], null);
      assert.equal(next.board[action.targetIndex], null);
    } else {
      assert.equal(action.type, "placeItem");
      assert.ok(action.item === "sword" || action.item === "gun");
      assert.equal(action.index, 2);
    }
  });

  test(`${difficulty} computer uses a gun to pierce two opponent marks`, () => {
    const game = makePiercingGunGame();
    const action = chooseComputerAction(game, difficulty, () => 0);

    assert.deepEqual(action, { type: "useItem", index: 0, targetIndex: 8 });
  });

  test(`${difficulty} computer places a weapon while an opponent is present`, () => {
    const game = makeWeaponSetupGame();
    const action = chooseComputerAction(game, difficulty, () => 0);

    assert.equal(action.type, "placeItem");
    assert.ok(action.item === "sword" || action.item === "gun");
  });

  test(`${difficulty} computer activates a triangle to break an immediate threat`, () => {
    const game = makeTriangleDefenseGame();
    const action = chooseComputerAction(game, difficulty, () => 0);

    assert.deepEqual(action, { type: "useItem", index: 4 });
  });
}

test("computer rejects an unknown difficulty", () => {
  assert.throws(() => chooseComputerAction(createGame(), "expert"), /Unknown computer difficulty/);
});
