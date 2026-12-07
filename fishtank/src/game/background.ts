import { FLOOR_Y, WORLD_H, WORLD_W } from "./constants";

interface BgBubble { x: number; y: number; r: number; speed: number; drift: number; phase: number }
interface BgSeaweed { x: number; height: number; width: number; phase: number; hue: number }
interface BgFish { x: number; y: number; dir: 1 | -1; speed: number; scale: number; color: string; phase: number }
interface BgCoral { x: number; scale: number; hue: number; variant: number }

/**
 * Always-animated underwater backdrop: distant fish, bubbles, swaying seaweed,
 * glowing light shafts and coral silhouettes. Scrolls with the game at a
 * slower parallax rate than the obstacles so the world feels deep and alive
 * even when the player isn't moving.
 */
export class Background {
  private bubbles: BgBubble[] = [];
  private seaweed: BgSeaweed[] = [];
  private fish: BgFish[] = [];
  private coral: BgCoral[] = [];
  private scrollX = 0;
  private time = 0;

  constructor(private quality: "high" | "low" = "high") {
    this.populate();
  }

  setQuality(q: "high" | "low") {
    this.quality = q;
    this.populate();
  }

  private populate() {
    const bubbleCount = this.quality === "high" ? 22 : 10;
    this.bubbles = Array.from({ length: bubbleCount }, () => ({
      x: Math.random() * WORLD_W,
      y: Math.random() * WORLD_H,
      r: 2 + Math.random() * 5,
      speed: 14 + Math.random() * 26,
      drift: Math.random() * Math.PI * 2,
      phase: Math.random() * Math.PI * 2,
    }));

    this.seaweed = Array.from({ length: 7 }, (_, i) => ({
      x: (i / 7) * WORLD_W + Math.random() * 40,
      height: 70 + Math.random() * 90,
      width: 14 + Math.random() * 10,
      phase: Math.random() * Math.PI * 2,
      hue: 150 + Math.random() * 40,
    }));

    this.coral = Array.from({ length: 5 }, (_, i) => ({
      x: (i / 5) * WORLD_W + Math.random() * 60,
      scale: 0.7 + Math.random() * 0.8,
      hue: [12, 340, 28, 280][i % 4],
      variant: i % 3,
    }));

    const fishCount = this.quality === "high" ? 6 : 3;
    this.fish = Array.from({ length: fishCount }, () => ({
      x: Math.random() * WORLD_W,
      y: 80 + Math.random() * (WORLD_H - 260),
      dir: Math.random() > 0.5 ? 1 : -1,
      speed: 10 + Math.random() * 18,
      scale: 0.3 + Math.random() * 0.35,
      color: ["#4fb6e8", "#8ad1ff", "#6fd6c9", "#ffd166"][Math.floor(Math.random() * 4)],
      phase: Math.random() * Math.PI * 2,
    }));
  }

  update(dt: number, worldScrollDx: number) {
    this.time += dt;
    this.scrollX += worldScrollDx * 0.35; // parallax: slower than foreground obstacles

    for (const b of this.bubbles) {
      b.y -= b.speed * dt;
      b.x += Math.sin(this.time * 1.4 + b.phase) * 6 * dt;
      if (b.y < -10) {
        b.y = WORLD_H + 10;
        b.x = Math.random() * WORLD_W;
      }
    }

    for (const f of this.fish) {
      f.x += f.dir * f.speed * dt;
      if (f.dir === 1 && f.x > WORLD_W + 30) f.x = -30;
      if (f.dir === -1 && f.x < -30) f.x = WORLD_W + 30;
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    this.drawWaterGradient(ctx);
    this.drawLightShafts(ctx);
    this.drawDistantFish(ctx);
    this.drawCoralFloor(ctx);
    this.drawSeaweed(ctx);
    this.drawBubbles(ctx);
  }

  private drawWaterGradient(ctx: CanvasRenderingContext2D) {
    const g = ctx.createLinearGradient(0, 0, 0, WORLD_H);
    g.addColorStop(0, "#0f6a93");
    g.addColorStop(0.45, "#0a4e74");
    g.addColorStop(1, "#042c45");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  }

  private drawLightShafts(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.globalAlpha = 0.08 + Math.sin(this.time * 0.5) * 0.02;
    for (let i = 0; i < 3; i++) {
      const x = ((i * 180 + this.time * 8) % (WORLD_W + 200)) - 100;
      const grad = ctx.createLinearGradient(x, 0, x + 120, WORLD_H);
      grad.addColorStop(0, "rgba(255,255,255,0.5)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 90, 0);
      ctx.lineTo(x + 180, WORLD_H);
      ctx.lineTo(x + 40, WORLD_H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawDistantFish(ctx: CanvasRenderingContext2D) {
    for (const f of this.fish) {
      const bob = Math.sin(this.time * 2 + f.phase) * 4;
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.translate(f.x, f.y + bob);
      ctx.scale(f.dir * f.scale, f.scale);
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(-24, -7);
      ctx.lineTo(-24, 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  private drawCoralFloor(ctx: CanvasRenderingContext2D) {
    // Sandy ocean floor
    ctx.fillStyle = "#1c5270";
    ctx.fillRect(0, FLOOR_Y, WORLD_W, WORLD_H - FLOOR_Y);
    ctx.fillStyle = "#13405a";
    ctx.fillRect(0, FLOOR_Y, WORLD_W, 6);

    for (const c of this.coral) {
      const x = (((c.x - this.scrollX * 0.2) % (WORLD_W + 80)) + WORLD_W + 80) % (WORLD_W + 80) - 40;
      ctx.save();
      ctx.translate(x, FLOOR_Y);
      ctx.scale(c.scale, c.scale);
      ctx.fillStyle = `hsl(${c.hue}, 70%, 45%)`;
      if (c.variant === 0) {
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.ellipse(i * 10, -14 - Math.abs(i) * 8, 7, 16, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (c.variant === 1) {
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.quadraticCurveTo(-20, -20, -6, -34);
        ctx.quadraticCurveTo(2, -20, 0, 0);
        ctx.closePath();
        ctx.fill();
      } else {
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(-9 + i * 6, -6 - (i % 2) * 6, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  private drawSeaweed(ctx: CanvasRenderingContext2D) {
    for (const s of this.seaweed) {
      const x = (((s.x - this.scrollX * 0.5) % (WORLD_W + 60)) + WORLD_W + 60) % (WORLD_W + 60) - 30;
      ctx.save();
      ctx.translate(x, FLOOR_Y);
      ctx.strokeStyle = `hsl(${s.hue}, 55%, 38%)`;
      ctx.lineWidth = s.width * 0.35;
      ctx.lineCap = "round";
      const sway = Math.sin(this.time * 1.3 + s.phase) * 14;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(sway, -s.height * 0.5, sway * 1.4, -s.height);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawBubbles(ctx: CanvasRenderingContext2D) {
    for (const b of this.bubbles) {
      ctx.save();
      ctx.globalAlpha = 0.45;
      ctx.strokeStyle = "rgba(255,255,255,0.7)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}
