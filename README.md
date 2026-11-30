# Tic Tac Crazy

A green-themed, interactive Tic Tac Toe game with physics background pieces, live color themes, a working friends list & chat drawer, and chaotic gameplay twists.

## Rules implemented

- The board is 3×3. X goes first. Placing a mark or item passes the turn;
  activating an item grants the same player another action.
- Three marks in a row (horizontal, vertical, or diagonal) wins.
- Each player starts with 2 swords, 2 guns, and 1 triangle. Stock is spent
  when an item is placed. Either player can activate any placed item, including
  equipment placed by the opponent. Its icon keeps the faction color of its
  original owner.
- Swords can be placed in any empty cell except the center. When activated,
  they can remove an opposing player's piece in one of the eight surrounding
  cells, but never a piece belonging to the sword's owner.
- Guns can be placed in corners and can target an opposing player's piece. On
  the same row, column, or diagonal, a shot also removes every opposing piece
  along the path through the target; an off-line shot removes only its selected
  target. Friendly pieces do not block shots.
- Weapon attacks can remove either the opponent's marks or items. The used
  weapon is removed as well, with a brief activation effect on the board.
- Triangles can be placed in any empty cell. Activating one consumes it, then
  randomly removes `ceil(half)` of each player's marks. Other items remain.
  (The activated triangle itself is consumed before that count.)
- A player wins as soon as their three marks form a line. The game is a draw
  when the next player has no legal action.

## Using the game module

```js
import { applyAction, createGame, getLegalActions } from "./src/game.js";

let game = createGame();
game = applyAction(game, { type: "placeMark", index: 4 });
const actionsForTheCurrentPlayer = getLegalActions(game);
```

Actions are `placeMark` with an `index`, `placeItem` with an `item` and
`index`, and `useItem` with an item's `index` and (for swords/guns) a
`targetIndex`. Board cells are `null`, `"X"`, `"O"`, or an item object such as
`{ type: "sword", owner: "X" }`. `applyAction` returns a new game state and
throws an error for an illegal action. Pass `{ random: yourRandomFunction }`
as the third argument to `applyAction` to control triangle randomness.

Run the rules tests with `npm test`.

## Running the game

Run `npm start` to serve the game at <http://localhost:5000>. In VS Code, select
**Run Tic Tac Crazy (port 5000)** in Run and Debug to start the server and open
the game in a Chrome debugging session.

Choose **2 players** or **vs Computer**, then select a move type and a board
cell. The Sword, Gun, and Illuminati buttons toggle back to X/O when clicked
again. To use a placed sword or gun, tap one of your own weapons and then an
occupied target in range; tap an owned Illuminati pyramid to activate it.
Computer games use X for the human player and O for the computer. Choose Easy,
Medium, Hard, or Insane before or during a game.