import assert from "node:assert/strict";
import test from "node:test";

class Element {
  constructor(dataset = {}) {
    this.dataset = dataset;
    this.textContent = "";
    this.children = [];
    this.listeners = new Map();
    this.attributes = new Map();
    this.classes = new Set();
    this.classList = {
      add: (...names) => names.forEach((name) => this.classes.add(name)),
      remove: (...names) => names.forEach((name) => this.classes.delete(name)),
      toggle: (name, force = !this.classes.has(name)) => {
        if (force) this.classes.add(name);
        else this.classes.delete(name);
        return force;
      },
      contains: (name) => this.classes.has(name),
    };
  }

  addEventListener(type, listener) {
    this.listeners.set(type, listener);
  }

  append(child) {
    this.children.push(child);
  }

  replaceChildren(...children) {
    this.children = children;
  }

  setAttribute(name, value) {
    this.attributes.set(name, value);
  }

  click() {
    this.listeners.get("click")?.();
  }
}

const itemModes = ["mark", "sword", "gun", "triangle"]
  .map((itemMode) => new Element({ itemMode }));
const elements = new Map();
const documentListeners = new Map();
const workers = [];
class FakeWorker {
  constructor(url, options) {
    this.url = url;
    this.options = options;
    this.listeners = new Map();
    this.terminated = false;
    workers.push(this);
  }

  addEventListener(type, listener) {
    this.listeners.set(type, listener);
  }

  postMessage(data) {
    this.data = data;
  }

  terminate() {
    this.terminated = true;
  }

  respond(data) {
    this.listeners.get("message")({ data });
  }
}
for (const selector of [
  "#board",
  "#start-menu",
  "#game-screen",
  "#status",
  "#message",
  "#help",
  "#inventory-X",
  "#inventory-O",
  "#bot-setup-modal",
  "#btn-ai",
  "#btn-close-bot-setup",
  "#btn-start-bot",
  "#menu-button",
  "#restart",
]) {
  elements.set(selector, new Element());
}

globalThis.document = {
  querySelector: (selector) => elements.get(selector),
  querySelectorAll: (selector) => {
    if (selector === "[data-item-mode]") return itemModes;
    return [];
  },
  createElement: () => new Element(),
  addEventListener: (type, listener) => documentListeners.set(type, listener),
};
globalThis.Worker = FakeWorker;

await import("../src/main.js");

test("player can save a weapon for a later turn and activate it, and wait before using a triangle", () => {
  documentListeners.get("ttc:start-game")({ detail: { mode: "players" } });
  const board = elements.get("#board");
  const clickCell = (index) => board.children[index].click();
  const selectMode = (mode) => itemModes.find((button) => button.dataset.itemMode === mode).click();

  selectMode("sword");
  clickCell(0);
  assert.equal(board.children[0].classList.contains("faction-x"), true);
  selectMode("mark");
  clickCell(4);
  clickCell(8);
  clickCell(2);
  selectMode("sword");
  clickCell(0);

  assert.equal(board.children[4].classList.contains("valid-target"), true);
  clickCell(4);
  assert.equal(board.children[0].classList.contains("item"), false);
  assert.equal(board.children[4].textContent, "");
  assert.equal(elements.get("#status").textContent, "Player X's turn");

  clickCell(1);
  assert.equal(board.children[1].classList.contains("vfx-place"), true);
  selectMode("triangle");
  clickCell(4);
  clickCell(3);

  selectMode("triangle");
  assert.equal(board.children[4].classList.contains("item"), true);
  clickCell(4);
  assert.equal(board.children[4].classList.contains("item"), false);
  assert.equal(elements.get("#status").textContent, "Player O's turn");
});

test("selecting a weapon lets it destroy another owned powerup", () => {
  const board = elements.get("#board");
  const clickCell = (index) => board.children[index].click();
  const selectMode = (mode) => itemModes.find((button) => button.dataset.itemMode === mode).click();

  elements.get("#restart").click();
  selectMode("sword");
  clickCell(0);
  selectMode("mark");
  clickCell(4);
  selectMode("sword");
  clickCell(1);
  selectMode("mark");
  clickCell(8);

  clickCell(0);
  clickCell(4);
  assert.equal(board.children[0].classList.contains("item"), false);
  assert.equal(board.children[4].classList.contains("vfx-hit"), true);
  assert.equal(board.children[1].classList.contains("item"), true);
  assert.equal(elements.get("#status").textContent, "Player X's turn");
});

test("choosing a placement type does not activate a weapon until that weapon is selected", () => {
  const board = elements.get("#board");
  const clickCell = (index) => board.children[index].click();
  const selectMode = (mode) => itemModes.find((button) => button.dataset.itemMode === mode).click();

  elements.get("#restart").click();
  selectMode("sword");
  clickCell(0);
  selectMode("mark");
  clickCell(4);
  clickCell(8);
  clickCell(2);

  selectMode("sword");
  clickCell(4);
  assert.equal(board.children[0].classList.contains("item"), true);
  assert.equal(board.children[4].textContent, "O");

  clickCell(0);
  assert.equal(board.children[4].classList.contains("valid-target"), true);
  clickCell(4);

  assert.equal(board.children[0].classList.contains("item"), false);
  assert.equal(board.children[4].textContent, "");
  assert.equal(elements.get("#status").textContent, "Player X's turn");
});

test("a player can select and activate the opposing player's weapon", () => {
  const board = elements.get("#board");
  const clickCell = (index) => board.children[index].click();
  const selectMode = (mode) => itemModes.find((button) => button.dataset.itemMode === mode).click();

  elements.get("#restart").click();
  selectMode("sword");
  clickCell(0);
  selectMode("mark");
  clickCell(1);
  clickCell(4);
  clickCell(0);

  assert.equal(board.children[1].classList.contains("valid-target"), true);
  assert.equal(itemModes[0].classList.contains("active"), true);
  clickCell(1);
  assert.equal(board.children[0].classList.contains("item"), false);
  assert.equal(board.children[1].textContent, "");
  assert.equal(elements.get("#status").textContent, "Player O's turn");
});

test("changing placement type preserves a sword attack against a center cell", () => {
  const board = elements.get("#board");
  const clickCell = (index) => board.children[index].click();
  const selectMode = (mode) => itemModes.find((button) => button.dataset.itemMode === mode).click();

  elements.get("#restart").click();
  selectMode("sword");
  clickCell(0);
  selectMode("mark");
  clickCell(4);
  clickCell(8);
  clickCell(1);

  clickCell(0);
  assert.equal(board.children[4].classList.contains("valid-target"), true);
  selectMode("gun");
  assert.equal(board.children[4].classList.contains("valid-target"), true);
  clickCell(4);
  assert.equal(board.children[0].classList.contains("item"), false);
  assert.equal(board.children[4].textContent, "");
  assert.equal(elements.get("#status").textContent, "Player X's turn");
});

test("a selected gun hits a non-line occupied cell outside its placement corner", () => {
  const board = elements.get("#board");
  const clickCell = (index) => board.children[index].click();
  const selectMode = (mode) => itemModes.find((button) => button.dataset.itemMode === mode).click();

  elements.get("#restart").click();
  selectMode("gun");
  clickCell(0);
  selectMode("mark");
  clickCell(5);
  clickCell(4);

  clickCell(0);
  assert.equal(board.children[5].classList.contains("valid-target"), true);
  clickCell(5);

  assert.equal(board.children[0].classList.contains("item"), false);
  assert.equal(board.children[5].textContent, "");
  assert.equal(elements.get("#status").textContent, "Player O's turn");
});

test("computer moves run asynchronously and lock input during the bot turn", () => {
  elements.get("#btn-ai").click();
  elements.get("#btn-start-bot").click();
  const board = elements.get("#board");
  board.children[0].click();

  const worker = workers.at(-1);
  assert.equal(worker.data.game.currentPlayer, "O");
  assert.equal(board.children.every((cell) => cell.disabled), true);
  assert.equal(elements.get("#status").textContent, "Computer's turn (easy)");

  worker.respond({ action: { type: "placeMark", index: 4 } });

  assert.equal(board.children[4].textContent, "O");
  assert.equal(elements.get("#status").textContent, "Your turn (X)");
  assert.equal(worker.terminated, true);
});

test("computer uses its extra action to place after activating an item", () => {
  const board = elements.get("#board");
  elements.get("#restart").click();
  board.children[0].click();
  const firstWorker = workers.at(-1);
  firstWorker.respond({ action: { type: "placeItem", item: "sword", index: 1 } });

  board.children[8].click();
  const secondWorker = workers.at(-1);
  secondWorker.respond({ action: { type: "useItem", index: 1, targetIndex: 0 } });

  const thirdWorker = workers.at(-1);
  assert.notEqual(thirdWorker, secondWorker);
  assert.equal(thirdWorker.data.game.currentPlayer, "O");
  assert.equal(elements.get("#status").textContent, "Computer's turn (easy)");

  thirdWorker.respond({ action: { type: "placeMark", index: 4 } });
  assert.equal(board.children[4].textContent, "O");
  assert.equal(elements.get("#status").textContent, "Your turn (X)");
});
