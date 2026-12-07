import {
  CEILING_Y,
  COINS_PER_OBSTACLE_MILESTONE,
  FISH_X,
  FLOOR_Y,
  SCORE_MILESTONE_COIN_BONUS,
  WORLD_H,
  WORLD_W,
} from "./constants";
import { Player } from "./player";
import { ObstacleManager } from "./obstacles";
import { Background } from "./background";
import { ParticleSystem } from "./particles";
import { InputManager } from "./input";
import { audio } from "./audio";
import { loadSave, writeSave } from "./save";
import { getFishById } from "./fish";
import { drawFish } from "./fishRenderer";
import { drawCoin, drawGapObstacle, drawJellyfish } from "./obstacleRenderer";
import { checkCoinCollect, checkFloorCeilingDeath, checkObstacleCollision } from "./collision";
import type { GameStateName, Quality } from "./types";

export interface GameCallbacks {
  onStateChange: (state: GameStateName) => void;
  onScoreChange: (score: number) => void;
  onScorePop: () => void;
  onCoinPop: (worldX: number, worldY: number) => void;
  onGameOver: (result: { score: number; best: number; isRecord: boolean; coinsEarned: number }) => void;
}

const MAX_DT = 1 / 30; // clamp big frame gaps (tab-switch, slow device) so physics never jumps

export class Game {
  state: GameStateName = "MENU";
  score = 0;
  private runCoins = 0;
  private obstaclesPassedThisRun = 0;

  player = new Player();
  obstacles = new ObstacleManager();
  background: Background;
  particles: ParticleSystem;
  input: InputManager;

  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private rafId = 0;
  private lastTime = 0;
  private shakeTime = 0;
  private shakeMag = 0;
  private deathAnimTime = 0;
  private quality: Quality;

  constructor(canvas: HTMLCanvasElement, private callbacks: GameCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D canvas context unavailable");
    this.ctx = ctx;

    const save = loadSave();
    this.quality = save.quality;
    this.background = new Background(this.quality);
    this.particles = new ParticleSystem(this.quality);
    this.input = new InputManager(canvas);

    this.input.onDown(() => this.handleInputDown());

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        this.input.releaseAll();
        if (this.state === "PLAYING") this.setState("PAUSED");
      }
    });

    this.resizeCanvas();
    window.addEventListener("resize", () => this.resizeCanvas());

    this.resetRun();
    this.loop(performance.now());
  }

  setQuality(q: Quality) {
    this.quality = q;
    this.background.setQuality(q);
    this.particles.setQuality(q);
  }

  private computeFit() {
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    const scale = Math.min(cw / WORLD_W, ch / WORLD_H);
    return { cw, ch, scale, offX: (cw - WORLD_W * scale) / 2, offY: (ch - WORLD_H * scale) / 2 };
  }

  /** World-space coords -> normalized [0..1] ratio within the canvas element (for DOM fx overlays). */
  worldToScreenRatio(x: number, y: number) {
    const { cw, ch, scale, offX, offY } = this.computeFit();
    return { xRatio: (offX + x * scale) / cw, yRatio: (offY + y * scale) / ch };
  }

  private resizeCanvas() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
  }

  private setState(s: GameStateName) {
    this.state = s;
    this.callbacks.onStateChange(s);
  }

  // --- Public controls (wired from UI buttons) ---

  goToReady() {
    this.resetRun();
    this.setState("READY");
  }

  startPlaying() {
    audio.ensureStarted();
    this.setState("PLAYING");
    this.player.flap();
    audio.play("swim");
  }

  pause() {
    if (this.state !== "PLAYING") return;
    this.setState("PAUSED");
  }

  resume() {
    if (this.state !== "PAUSED") return;
    this.lastTime = performance.now();
    this.setState("PLAYING");
  }

  goToMenu() {
    this.resetRun();
    this.setState("MENU");
  }

  restart() {
    this.goToReady();
  }

  private resetRun() {
    this.player.reset(WORLD_H * 0.42);
    this.obstacles.reset();
    this.particles.clear();
    this.score = 0;
    this.runCoins = 0;
    this.obstaclesPassedThisRun = 0;
    this.shakeTime = 0;
    this.deathAnimTime = 0;
    this.callbacks.onScoreChange(0);
  }

  private handleInputDown() {
    if (this.state === "MENU") return; // menu buttons handle their own taps
    if (this.state === "READY") {
      this.startPlaying();
      return;
    }
    if (this.state === "PLAYING") {
      this.player.flap();
      audio.play("swim");
      this.particles.bubble(this.player.x - 14, this.player.y + 6);
      return;
    }
    // GAME_OVER / PAUSED: ignore raw taps on canvas, buttons handle those screens.
  }

  private loop = (now: number) => {
    this.rafId = requestAnimationFrame(this.loop);
    let dt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    if (!isFinite(dt) || dt < 0) dt = 0;
    dt = Math.min(MAX_DT, dt);

    this.update(dt);
    this.render();
  };

  private update(dt: number) {
    const playing = this.state === "PLAYING";
    const dying = this.state === "GAME_OVER" && this.player.hasFallenOffFloor() === false;

    this.background.update(dt, playing ? this.obstacles.currentScrollSpeed(this.score) * dt : 0);
    this.particles.update(dt);

    if (this.state === "READY") {
      // Gentle idle bob so the menu-adjacent ready screen still feels alive.
      this.player.y = WORLD_H * 0.42 + Math.sin(performance.now() / 500) * 10;
      this.player.finPhase += dt * 3;
      return;
    }

    if (playing) {
      this.player.update(dt, this.input.isDown, true);
      this.obstacles.update(dt, this.score);
      this.evaluateCollisions();
      this.evaluateScoring();

      if (checkFloorCeilingDeath(this.player.hitbox())) {
        this.die();
      }
    } else if (dying) {
      // Short death-fall animation before the game-over screen fully "settles".
      this.player.update(dt, false, true);
      this.deathAnimTime += dt;
    }

    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
  }

  private evaluateCollisions() {
    const hb = this.player.hitbox();
    for (const o of this.obstacles.obstacles) {
      if (o.kind === "gap") {
        if (checkObstacleCollision(hb, o)) {
          this.die();
          return;
        }
        if (o.coin && !o.coin.collected && checkCoinCollect(hb, o.coin)) {
          o.coin.collected = true;
          this.runCoins += 1;
          audio.play("coin");
          this.particles.coinBurst(o.coin.x, o.coin.y);
          this.callbacks.onCoinPop(o.coin.x, o.coin.y);
        }
      } else {
        const y = this.obstacles.jellyY(o);
        if (checkObstacleCollision(hb, o, y)) {
          this.die();
          return;
        }
      }
    }
  }

  private evaluateScoring() {
    for (const o of this.obstacles.obstacles) {
      if (o.kind !== "gap" || o.passed) continue;
      if (o.x + o.width < this.player.x - this.player.radius) {
        o.passed = true;
        this.score += 1;
        this.obstaclesPassedThisRun += 1;
        audio.play("pass");
        this.callbacks.onScoreChange(this.score);
        this.callbacks.onScorePop();

        if (this.obstaclesPassedThisRun % COINS_PER_OBSTACLE_MILESTONE === 0) {
          this.runCoins += SCORE_MILESTONE_COIN_BONUS;
          this.callbacks.onCoinPop(this.player.x, this.player.y - 30);
        }
      }
    }
  }

  private die() {
    if (this.state !== "PLAYING") return;
    this.player.alive = false;
    this.shakeTime = 0.35;
    this.shakeMag = 10;
    this.deathAnimTime = 0;
    audio.play("hit");
    this.particles.collisionBurst(this.player.x, this.player.y);
    this.setState("GAME_OVER");

    const save = loadSave();
    const isRecord = this.score > save.best;
    const best = Math.max(save.best, this.score);
    const totalCoins = save.coins + this.runCoins;
    writeSave({ best, coins: totalCoins, totalRuns: save.totalRuns + 1 });

    if (isRecord) audio.play("record");
    else setTimeout(() => audio.play("gameover"), 120);

    this.callbacks.onGameOver({ score: this.score, best, isRecord, coinsEarned: this.runCoins });
  }

  private render() {
    const ctx = this.ctx;
    // Fit WORLD_W x WORLD_H into the canvas (canvas.width/height already
    // include devicePixelRatio), preserving aspect ratio with letterboxing.
    const { cw, ch, scale, offX, offY } = this.computeFit();

    ctx.save();
    ctx.clearRect(0, 0, cw, ch);
    ctx.translate(offX, offY);
    ctx.scale(scale, scale);

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTime > 0) {
      const t = this.shakeTime;
      shakeX = (Math.random() - 0.5) * this.shakeMag * (t / 0.35);
      shakeY = (Math.random() - 0.5) * this.shakeMag * (t / 0.35);
    }
    ctx.translate(shakeX, shakeY);

    ctx.beginPath();
    ctx.rect(-shakeX - 20, -shakeY - 20, WORLD_W + 40, WORLD_H + 40);
    ctx.clip();

    this.background.draw(ctx);

    for (const o of this.obstacles.obstacles) {
      if (o.kind === "gap") drawGapObstacle(ctx, o);
      else drawJellyfish(ctx, o, this.obstacles.jellyY(o));
    }

    this.particles.draw(ctx);

    if (this.state !== "MENU") {
      const save = loadSave();
      const fish = getFishById(save.selectedFish);
      drawFish(ctx, fish, {
        x: this.player.x,
        y: this.player.y,
        rotation: this.player.rotation,
        finPhase: this.player.finPhase,
        scale: 1,
        dead: !this.player.alive,
      });
    }

    ctx.restore();
  }

  destroy() {
    cancelAnimationFrame(this.rafId);
  }
}

// Re-export for convenience where only drawing a coin icon is needed (settings/menu polish).
export { drawCoin };
export { FISH_X, CEILING_Y, FLOOR_Y };
