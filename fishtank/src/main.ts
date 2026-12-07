import "./style.css";
import { Game } from "./game/game";
import { UI } from "./ui/ui";

function boot() {
  const canvas = document.getElementById("game-canvas") as HTMLCanvasElement | null;
  if (!canvas) {
    console.error("FISHTANK: #game-canvas not found");
    return;
  }

  const ui = new UI();

  const game = new Game(canvas, {
    onStateChange: (state) => ui.onStateChange(state),
    onScoreChange: (score) => ui.setScore(score),
    onScorePop: () => ui.popScore(),
    onCoinPop: (worldX, worldY) => {
      const { xRatio, yRatio } = game.worldToScreenRatio(worldX, worldY);
      ui.popCoinFx(xRatio, yRatio);
    },
    onGameOver: (result) => ui.showGameOver(result),
  });

  ui.attachGame(game);

  // Lightweight dev/QA hook — not used by gameplay itself, just lets an
  // automated test or a console session inspect live game state.
  (window as unknown as { __fishtank?: { game: Game } }).__fishtank = { game };
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}
