const startScreen = document.querySelector("#start-screen");
const gameScreen = document.querySelector("#game-screen");
const playButton = document.querySelector("#play-button");
const backButton = document.querySelector("#back-button");
const howToPlayButton = document.querySelector("#how-to-play-button");
const howToPlay = document.querySelector("#how-to-play");
const gameRoot = document.querySelector("#game-root");

playButton.addEventListener("click", () => {
  startScreen.hidden = true;
  gameScreen.hidden = false;
  gameRoot.replaceChildren();
  gameRoot.focus();

  window.dispatchEvent(
    new CustomEvent("tic-tac-crazy:play", {
      detail: { root: gameRoot },
    }),
  );
});

backButton.addEventListener("click", () => {
  gameScreen.hidden = true;
  startScreen.hidden = false;
  playButton.focus();
});

howToPlayButton.addEventListener("click", () => {
  const isExpanded = howToPlayButton.getAttribute("aria-expanded") === "true";
  howToPlayButton.setAttribute("aria-expanded", String(!isExpanded));
  howToPlay.hidden = isExpanded;
});
