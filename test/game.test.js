import assert from "node:assert/strict";
import test from "node:test";
import { applyAction, createGame, getLegalActions, getWeaponAction } from "../src/game.js";

function play(game, action) {
  return applyAction(game, action);
}

test("starts a 3x3 game with the stated stock for both players", () => {
  const game = createGame();

  assert.equal(game.board.length, 9);
  assert.equal(game.currentPlayer, "X");
  assert.deepEqual(game.inventory.X, { sword: 2, gun: 2, triangle: 1 });
  assert.deepEqual(game.inventory.O, { sword: 2, gun: 2, triangle: 1 });
});

test("places swords on any non-center cell and guns only in corners", () => {
  let game = createGame();

  assert.throws(
    () => applyAction(game, { type: "placeItem", item: "sword", index: 4 }),
    /not legal/,
  );
  assert.throws(
    () => applyAction(game, { type: "placeItem", item: "gun", index: 1 }),
    /not legal/,
  );

  game = play(game, { type: "placeItem", item: "sword", index: 0 });
  game = play(game, { type: "placeMark", index: 4 });
  assert.deepEqual(game.board[0], { type: "sword", owner: "X" });
  assert.equal(game.inventory.X.sword, 1);
});

test("a sword hits adjacent opponents but not its owner or distant targets", () => {
  let game = createGame();
  game = play(game, { type: "placeMark", index: 4 });
  game = play(game, { type: "placeMark", index: 1 });
  game = play(game, { type: "placeItem", item: "sword", index: 0 });
  game = play(game, { type: "placeMark", index: 2 });

  assert.equal(
    getLegalActions(game).some(
      (action) =>
        action.type === "useItem" &&
        action.index === 0 &&
        action.targetIndex === 4,
    ),
    false,
  );
  assert.ok(
    getLegalActions(game).some(
      (action) =>
        action.type === "useItem" &&
        action.index === 0 &&
        action.targetIndex === 1,
    ),
  );
  assert.equal(
    getLegalActions(game).some((action) =>
      action.type === "useItem" && action.index === 0 && action.targetIndex === 8
    ),
    false,
  );
  game = play(game, { type: "useItem", index: 0, targetIndex: 1 });
  assert.equal(game.board[0], null);
  assert.equal(game.board[4], "X");
  assert.equal(game.board[1], null);
});

test("a sword removes an opponent's piece when activated", () => {
  let game = createGame();
  game = play(game, { type: "placeItem", item: "sword", index: 0 });
  game = play(game, { type: "placeMark", index: 1 });
  game = play(game, { type: "placeMark", index: 8 });
  game = play(game, { type: "placeMark", index: 2 });

  game = play(game, { type: "useItem", index: 0, targetIndex: 1 });

  assert.equal(game.board[0], null);
  assert.equal(game.board[1], null);
  assert.equal(game.board[8], "X");
  assert.equal(game.currentPlayer, "X");
  assert.equal(
    getLegalActions(game).some((action) =>
      action.type === "useItem" && action.index === 0
    ),
    false,
  );
});

test("either player can activate an item placed by the opposing player", () => {
  let game = createGame();
  game = play(game, { type: "placeItem", item: "sword", index: 0 });
  game = play(game, { type: "placeMark", index: 1 });
  game = play(game, { type: "placeMark", index: 4 });

  assert.ok(getLegalActions(game).some((action) =>
    action.type === "useItem" &&
    action.index === 0 &&
    action.targetIndex === 1
  ));

  game = play(game, { type: "useItem", index: 0, targetIndex: 1 });
  assert.equal(game.board[0], null);
  assert.equal(game.board[1], null);
  assert.equal(game.board[4], "X");
  assert.equal(game.currentPlayer, "O");
});

test("a sword cannot hit the opposite corner, but a gun can", () => {
  let game = createGame();
  game = play(game, { type: "placeItem", item: "sword", index: 0 });
  game = play(game, { type: "placeMark", index: 8 });

  assert.equal(getLegalActions(game).some((action) =>
    action.type === "useItem" && action.index === 0 && action.targetIndex === 8
  ), false);

  game = play(game, { type: "placeItem", item: "gun", index: 2 });
  assert.ok(getLegalActions(game).some((action) =>
    action.type === "useItem" && action.index === 2 && action.targetIndex === 8
  ));
  game = play(game, { type: "useItem", index: 2, targetIndex: 8 });
  assert.deepEqual(game.board[0], { type: "sword", owner: "X" });
  assert.equal(game.board[8], null);
  assert.equal(game.board[2], null);
});

test("sword targeting can choose an adjacent opposing mark", () => {
  let game = createGame();
  game = play(game, { type: "placeMark", index: 6 });
  game = play(game, { type: "placeItem", item: "sword", index: 0 });
  game = play(game, { type: "placeMark", index: 2 });
  game = play(game, { type: "placeItem", item: "sword", index: 3 });
  game = play(game, { type: "placeMark", index: 5 });

  const action = getWeaponAction(game, "sword", 6);
  assert.equal(action.type, "useItem");
  assert.equal(action.targetIndex, 6);
  assert.equal(game.board[action.index].type, "sword");
});

test("a sword can destroy an opposing powerup in the center", () => {
  let game = createGame();
  game = play(game, { type: "placeItem", item: "sword", index: 0 });
  game = play(game, { type: "placeItem", item: "triangle", index: 4 });

  assert.ok(getLegalActions(game).some((action) =>
    action.type === "useItem" &&
    action.index === 0 &&
    action.targetIndex === 4
  ));

  game = play(game, { type: "useItem", index: 0, targetIndex: 4 });
  assert.equal(game.board[0], null);
  assert.equal(game.board[4], null);
});

test("a placed sword remains available after several turns and can be destroyed by a weapon", () => {
  let game = createGame();
  game = play(game, { type: "placeItem", item: "sword", index: 0 });
  game = play(game, { type: "placeItem", item: "gun", index: 8 });
  game = play(game, { type: "placeMark", index: 4 });

  assert.ok(
    getLegalActions(game).some((action) =>
      action.type === "useItem" &&
      action.index === 8 &&
      action.targetIndex === 0
    ),
  );

  game = play(game, { type: "useItem", index: 8, targetIndex: 0 });
  assert.equal(game.board[0], null);
  assert.equal(game.board[8], null);
});

test("a gun hits opposing pieces along its row, column, and diagonal", () => {
  let game = createGame();
  game = play(game, { type: "placeItem", item: "gun", index: 0 });
  game = play(game, { type: "placeMark", index: 1 });
  game = play(game, { type: "placeMark", index: 8 });
  game = play(game, { type: "placeMark", index: 4 });

  assert.ok(
    getLegalActions(game).some(
      (action) =>
        action.type === "useItem" &&
        action.index === 0 &&
        action.targetIndex === 4,
    ),
  );
  assert.ok(
    !getLegalActions(game).some(
      (action) =>
        action.type === "useItem" &&
        action.index === 0 &&
        [5, 7].includes(action.targetIndex),
    ),
  );

  game = play(game, { type: "useItem", index: 0, targetIndex: 4 });
  assert.equal(game.board[0], null);
  assert.equal(game.board[4], null);
  assert.equal(game.board[1], "O");
});

test("weapons reject friendly-fire actions and can hit the center cell", () => {
  const game = createGame();
  game.currentPlayer = "X";
  game.board[0] = { type: "gun", owner: "X" };
  game.board[4] = "X";
  game.board[8] = "O";

  assert.throws(
    () => applyAction(game, { type: "useItem", index: 0, targetIndex: 4 }),
    /not legal/,
  );
  game.board[4] = "O";
  assert.deepEqual(
    applyAction(game, { type: "useItem", index: 0, targetIndex: 4 }).board,
    [null, null, null, null, null, null, null, null, "O"],
  );
});

test("a gun can hit an occupied cell off its firing lines without piercing", () => {
  let game = createGame();
  game = play(game, { type: "placeItem", item: "gun", index: 0 });
  game = play(game, { type: "placeMark", index: 5 });
  game = play(game, { type: "placeMark", index: 4 });

  assert.ok(getLegalActions(game).some((action) =>
    action.type === "useItem" &&
    action.index === 0 &&
    action.targetIndex === 5
  ));

  game = play(game, { type: "useItem", index: 0, targetIndex: 5 });
  assert.equal(game.board[0], null);
  assert.equal(game.board[5], null);
  assert.equal(game.board[4], "X");
});

test("swords and guns can remove occupied cells from every legal origin", () => {
  const origins = {
    sword: [0, 1, 2, 3, 5, 6, 7, 8],
    gun: [0, 2, 6, 8],
  };

  for (const [type, itemOrigins] of Object.entries(origins)) {
    for (const originIndex of itemOrigins) {
      for (let targetIndex = 0; targetIndex < 9; targetIndex += 1) {
        if (targetIndex === originIndex) continue;

        const game = createGame();
        game.currentPlayer = "O";
        game.board[originIndex] = { type, owner: "X" };
        game.board[targetIndex] = "O";
        const rowDistance = Math.abs(Math.floor(originIndex / 3) - Math.floor(targetIndex / 3));
        const columnDistance = Math.abs((originIndex % 3) - (targetIndex % 3));
        const expectedLegal = type === "gun" || Math.max(rowDistance, columnDistance) === 1;
        const isLegal = getLegalActions(game).some((action) =>
          action.type === "useItem" &&
          action.index === originIndex &&
          action.targetIndex === targetIndex
        );

        assert.equal(
          isLegal,
          expectedLegal,
          `${type} at ${originIndex} targeting ${targetIndex}`,
        );
        if (!expectedLegal) continue;

        const next = applyAction(game, {
          type: "useItem",
          index: originIndex,
          targetIndex,
        });
        assert.equal(next.board[originIndex], null);
        assert.equal(next.board[targetIndex], null);
      }
    }
  }
});

test("a gun pierces the nearest occupied square before its selected target", () => {
  let game = createGame();
  game = play(game, { type: "placeItem", item: "gun", index: 0 });
  game = play(game, { type: "placeMark", index: 4 });
  game = play(game, { type: "placeMark", index: 1 });
  game = play(game, { type: "placeMark", index: 8 });

  game = play(game, { type: "useItem", index: 0, targetIndex: 8 });

  assert.equal(game.board[0], null);
  assert.equal(game.board[4], null);
  assert.equal(game.board[8], null);
  assert.equal(game.board[1], "X");
});

test("a gun shot can destroy a powerup in its path and at its target", () => {
  let game = createGame();
  game = play(game, { type: "placeItem", item: "gun", index: 0 });
  game = play(game, { type: "placeItem", item: "triangle", index: 4 });
  game = play(game, { type: "placeMark", index: 2 });
  game = play(game, { type: "placeItem", item: "sword", index: 8 });

  assert.ok(getLegalActions(game).some((action) =>
    action.type === "useItem" &&
    action.index === 0 &&
    action.targetIndex === 8
  ));

  game = play(game, { type: "useItem", index: 0, targetIndex: 8 });
  assert.equal(game.board[0], null);
  assert.equal(game.board[4], null);
  assert.equal(game.board[8], null);
});

test("gun targeting can choose a gun and any occupied target", () => {
  let game = createGame();
  game = play(game, { type: "placeMark", index: 7 });
  game = play(game, { type: "placeItem", item: "gun", index: 0 });
  game = play(game, { type: "placeMark", index: 2 });
  game = play(game, { type: "placeItem", item: "gun", index: 8 });
  game = play(game, { type: "placeMark", index: 1 });

  const action = getWeaponAction(game, "gun", 7);
  assert.equal(action.type, "useItem");
  assert.equal(action.targetIndex, 7);
  assert.equal(game.board[action.index].type, "gun");
});

test("a triangle removes half of each player's remaining pieces, rounding up", () => {
  let game = createGame();
  game = play(game, { type: "placeMark", index: 0 });
  game = play(game, { type: "placeMark", index: 1 });
  game = play(game, { type: "placeItem", item: "triangle", index: 4 });
  game = play(game, { type: "placeItem", item: "sword", index: 2 });
  game = play(game, { type: "placeMark", index: 8 });
  game = play(game, { type: "placeMark", index: 6 });
  const randomValues = [0, 0.5, 0];
  game = applyAction(
    game,
    { type: "useItem", index: 4 },
    { random: () => randomValues.shift() },
  );

  const countOwned = (player) =>
    game.board.filter(
      (cell) =>
        cell === player ||
        (cell !== null && typeof cell === "object" && cell.owner === player),
    ).length;

  assert.equal(countOwned("X"), 1);
  assert.equal(countOwned("O"), 1);
  assert.equal(game.board[4], null);
  assert.equal(game.board[2], null);
  assert.equal(game.inventory.X.triangle, 0);
});

test("a triangle removes pieces from both players on a small board", () => {
  let game = createGame();
  game = play(game, { type: "placeMark", index: 0 });
  game = play(game, { type: "placeMark", index: 1 });
  game = play(game, { type: "placeItem", item: "triangle", index: 4 });
  game = play(game, { type: "placeMark", index: 8 });

  game = applyAction(game, { type: "useItem", index: 4 }, { random: () => 0 });

  assert.equal(game.board[0], null);
  assert.equal(game.board[1], null);
  assert.equal(game.board[8], "O");
  assert.equal(game.board[4], null);
});

test("three in a row wins and ends the game", () => {
  let game = createGame();
  game = play(game, { type: "placeMark", index: 0 });
  game = play(game, { type: "placeMark", index: 1 });
  game = play(game, { type: "placeMark", index: 4 });
  game = play(game, { type: "placeMark", index: 2 });
  game = play(game, { type: "placeMark", index: 8 });

  assert.equal(game.winner, "X");
  assert.deepEqual(getLegalActions(game), []);
  assert.throws(
    () => applyAction(game, { type: "placeMark", index: 3 }),
    /already over/,
  );
});

test("using an item keeps the turn, then placing a piece passes it", () => {
  let game = createGame();
  game = play(game, { type: "placeItem", item: "sword", index: 0 });
  game = play(game, { type: "placeMark", index: 1 });
  game = play(game, { type: "placeMark", index: 4 });

  game = play(game, { type: "useItem", index: 0, targetIndex: 1 });
  assert.equal(game.currentPlayer, "O");

  game = play(game, { type: "placeMark", index: 2 });
  assert.equal(game.currentPlayer, "X");
});
