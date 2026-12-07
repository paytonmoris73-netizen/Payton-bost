import { FISH_LIST, getFishById } from "../game/fish";
import { drawFish } from "../game/fishRenderer";
import { loadSave, resetSave, writeSave } from "../game/save";
import { audio } from "../game/audio";
import type { GameStateName } from "../game/types";
import type { Game } from "../game/game";

function $<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing #${id} in DOM`);
  return el as T;
}

/** Owns every DOM overlay (menu, game over, pause, collection, settings) and the HUD. */
export class UI {
  private game!: Game;

  private screens: Record<string, HTMLElement> = {};
  private hud = $<HTMLDivElement>("hud");
  private hudScore = $<HTMLDivElement>("hud-score");
  private fxLayer = $<HTMLDivElement>("fx-layer");
  private menuPreviewCtx: CanvasRenderingContext2D;
  private previewPhase = 0;
  private previewRaf = 0;

  constructor() {
    this.screens = {
      MENU: $("screen-menu"),
      READY: $("screen-ready"),
      GAME_OVER: $("screen-gameover"),
      PAUSED: $("screen-pause"),
      COLLECTION: $("screen-collection"),
      SETTINGS: $("screen-settings"),
    };

    const previewCanvas = $<HTMLCanvasElement>("fish-preview-canvas");
    const ctx = previewCanvas.getContext("2d");
    if (!ctx) throw new Error("preview canvas unsupported");
    this.menuPreviewCtx = ctx;

    this.wireButtons();
    this.applySettingsToControls();
    this.startPreviewLoop();
  }

  attachGame(game: Game) {
    this.game = game;
    this.refreshMenuStats();
    this.showExclusive("MENU");
  }

  // --- Screen management ---

  onStateChange(state: GameStateName) {
    this.hud.classList.toggle("hidden", state === "MENU");
    if (state === "MENU") {
      this.refreshMenuStats();
      this.showExclusive("MENU");
    } else if (state === "READY") {
      this.showExclusive("READY");
    } else if (state === "PLAYING") {
      this.hideAllModals();
    } else if (state === "PAUSED") {
      this.showExclusive("PAUSED");
    } else if (state === "GAME_OVER") {
      // Game-over panel is shown explicitly via showGameOver() once the
      // result (record check, coins) is known — see main.ts wiring.
    }
  }

  private hideAllModals() {
    for (const el of Object.values(this.screens)) el.classList.add("hidden");
  }

  private showExclusive(name: keyof typeof this.screens) {
    this.hideAllModals();
    this.screens[name].classList.remove("hidden");
  }

  showGameOver(result: { score: number; best: number; isRecord: boolean; coinsEarned: number }) {
    $("gameover-score").textContent = String(result.score);
    $("gameover-best").textContent = String(result.best);
    $("gameover-coins").textContent = String(result.coinsEarned);
    $("gameover-record").classList.toggle("hidden", !result.isRecord);
    this.showExclusive("GAME_OVER");
  }

  // --- HUD ---

  setScore(score: number) {
    this.hudScore.textContent = String(score);
  }

  popScore() {
    this.hudScore.classList.remove("pop");
    // Force reflow so the animation can restart on consecutive points.
    void this.hudScore.offsetWidth;
    this.hudScore.classList.add("pop");
  }

  popCoinFx(screenXRatio: number, screenYRatio: number) {
    const el = document.createElement("div");
    el.className = "fx-pop";
    el.textContent = "+1 🪙";
    el.style.left = `${screenXRatio * 100}%`;
    el.style.top = `${screenYRatio * 100}%`;
    this.fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 750);
  }

  // --- Menu stats ---

  private refreshMenuStats() {
    const save = loadSave();
    $("menu-best").textContent = String(save.best);
    $("menu-coins").textContent = String(save.coins);
  }

  // --- Fish preview (menu) ---

  private startPreviewLoop() {
    let last = performance.now();
    const tick = (now: number) => {
      this.previewRaf = requestAnimationFrame(tick);
      const dt = Math.min(1 / 20, (now - last) / 1000);
      last = now;
      this.previewPhase += dt * 4;
      const save = loadSave();
      const fish = getFishById(save.selectedFish);
      const ctx = this.menuPreviewCtx;
      ctx.clearRect(0, 0, 140, 140);
      drawFish(ctx, fish, {
        x: 70,
        y: 70 + Math.sin(this.previewPhase * 0.6) * 6,
        rotation: Math.sin(this.previewPhase * 0.6) * 0.08,
        finPhase: this.previewPhase,
        scale: 1.5,
      });
    };
    this.previewRaf = requestAnimationFrame(tick);
  }

  stopPreviewLoop() {
    cancelAnimationFrame(this.previewRaf);
  }

  // --- Collection screen ---

  private renderCollection() {
    const grid = $<HTMLDivElement>("collection-grid");
    const save = loadSave();
    $("collection-coins").textContent = String(save.coins);
    grid.innerHTML = "";

    for (const fish of FISH_LIST) {
      const unlocked = save.unlocked.includes(fish.id);
      const selected = save.selectedFish === fish.id;

      const card = document.createElement("div");
      card.className = `fish-card${selected ? " selected" : ""}${unlocked ? "" : " locked"}`;

      const canvas = document.createElement("canvas");
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext("2d")!;
      drawFish(ctx, fish, { x: 32, y: 34, rotation: 0, finPhase: 1.2, scale: 1.1 });

      const name = document.createElement("div");
      name.className = "fish-name";
      name.textContent = fish.name;

      const cost = document.createElement("div");
      cost.className = "fish-cost";
      cost.textContent = unlocked ? (selected ? "Selected" : "Tap to select") : `🪙 ${fish.cost}`;

      card.appendChild(canvas);
      card.appendChild(name);
      card.appendChild(cost);

      if (!unlocked) {
        const lock = document.createElement("div");
        lock.className = "lock-icon";
        lock.textContent = "🔒";
        card.appendChild(lock);
      }

      card.addEventListener("click", () => {
        audio.play("click");
        const current = loadSave();
        if (current.unlocked.includes(fish.id)) {
          writeSave({ selectedFish: fish.id });
          this.renderCollection();
        } else if (current.coins >= fish.cost) {
          writeSave({
            coins: current.coins - fish.cost,
            unlocked: [...current.unlocked, fish.id],
            selectedFish: fish.id,
          });
          this.renderCollection();
        } else {
          card.animate(
            [{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(0)" }],
            { duration: 220 }
          );
        }
      });

      grid.appendChild(card);
    }
  }

  // --- Settings screen ---

  private applySettingsToControls() {
    const save = loadSave();
    this.setToggle("toggle-music", save.musicOn);
    this.setToggle("toggle-sfx", save.sfxOn);
    const q = $<HTMLButtonElement>("toggle-quality");
    q.textContent = save.quality === "high" ? "HIGH" : "LOW";
    q.dataset.mode = save.quality;
    audio.setMusicOn(save.musicOn);
    audio.setSfxOn(save.sfxOn);
  }

  private setToggle(id: string, on: boolean) {
    const btn = $<HTMLButtonElement>(id);
    btn.textContent = on ? "ON" : "OFF";
    btn.dataset.on = String(on);
  }

  // --- Wiring ---

  private wireButtons() {
    $("btn-play").addEventListener("click", () => {
      audio.ensureStarted();
      audio.play("click");
      this.game.goToReady();
    });

    $("btn-collection").addEventListener("click", () => {
      audio.play("click");
      this.renderCollection();
      this.showExclusive("COLLECTION");
    });
    $("btn-collection-back").addEventListener("click", () => {
      audio.play("click");
      this.refreshMenuStats();
      this.showExclusive("MENU");
    });

    $("btn-settings").addEventListener("click", () => {
      audio.play("click");
      this.showExclusive("SETTINGS");
    });
    $("btn-settings-back").addEventListener("click", () => {
      audio.play("click");
      this.showExclusive("MENU");
    });

    $("btn-restart").addEventListener("click", () => {
      audio.play("click");
      this.game.restart();
    });
    $("btn-home").addEventListener("click", () => {
      audio.play("click");
      this.game.goToMenu();
    });

    $("pause-btn").addEventListener("click", () => {
      audio.play("click");
      this.game.pause();
    });
    $("btn-resume").addEventListener("click", () => {
      audio.play("click");
      this.game.resume();
    });
    $("btn-pause-home").addEventListener("click", () => {
      audio.play("click");
      this.game.goToMenu();
    });

    $<HTMLButtonElement>("toggle-music").addEventListener("click", (e) => {
      const btn = e.currentTarget as HTMLButtonElement;
      const next = btn.dataset.on !== "true";
      writeSave({ musicOn: next });
      audio.setMusicOn(next);
      this.setToggle("toggle-music", next);
      audio.play("click");
    });
    $<HTMLButtonElement>("toggle-sfx").addEventListener("click", (e) => {
      const btn = e.currentTarget as HTMLButtonElement;
      const next = btn.dataset.on !== "true";
      writeSave({ sfxOn: next });
      audio.setSfxOn(next);
      this.setToggle("toggle-sfx", next);
      if (next) audio.play("click");
    });
    $<HTMLButtonElement>("toggle-quality").addEventListener("click", (e) => {
      const btn = e.currentTarget as HTMLButtonElement;
      const next = btn.dataset.mode === "high" ? "low" : "high";
      writeSave({ quality: next });
      btn.textContent = next === "high" ? "HIGH" : "LOW";
      btn.dataset.mode = next;
      this.game.setQuality(next);
      audio.play("click");
    });

    $("btn-reset").addEventListener("click", () => {
      const btn = $<HTMLButtonElement>("btn-reset");
      if (btn.dataset.confirm !== "true") {
        btn.dataset.confirm = "true";
        btn.textContent = "Confirm?";
        setTimeout(() => {
          btn.dataset.confirm = "false";
          btn.textContent = "Reset";
        }, 2500);
        return;
      }
      resetSave();
      btn.dataset.confirm = "false";
      btn.textContent = "Reset";
      this.applySettingsToControls();
      this.refreshMenuStats();
      audio.play("click");
    });
  }
}
