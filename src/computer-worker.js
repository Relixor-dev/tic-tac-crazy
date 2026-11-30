import { chooseComputerAction } from "./computer.js";

self.addEventListener("message", ({ data }) => {
  try {
    const action = chooseComputerAction(data.game, data.difficulty);
    self.postMessage({ action });
  } catch (error) {
    self.postMessage({
      error: error instanceof Error ? error.message : String(error),
    });
  }
});
