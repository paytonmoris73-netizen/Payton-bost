// Lightweight pooled particle system — bubbles, coin sparkles, collision debris.
// Particles are recycled from a fixed-size pool to avoid GC churn on repeated runs.

export type ParticleKind = "bubble" | "sparkle" | "debris";

interface Particle {
  alive: boolean;
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  color: string;
}

const POOL_SIZE_HIGH = 140;
const POOL_SIZE_LOW = 50;

export class ParticleSystem {
  private pool: Particle[] = [];
  private cursor = 0;
  private maxActive: number;

  constructor(quality: "high" | "low" = "high") {
    this.maxActive = quality === "high" ? POOL_SIZE_HIGH : POOL_SIZE_LOW;
    for (let i = 0; i < this.maxActive; i++) {
      this.pool.push({ alive: false, kind: "bubble", x: 0, y: 0, vx: 0, vy: 0, r: 2, life: 0, maxLife: 1, color: "#fff" });
    }
  }

  setQuality(quality: "high" | "low") {
    this.maxActive = quality === "high" ? POOL_SIZE_HIGH : POOL_SIZE_LOW;
  }

  private spawn(p: Omit<Particle, "alive">) {
    const slot = this.pool[this.cursor % this.pool.length];
    this.cursor++;
    Object.assign(slot, p, { alive: true });
  }

  bubble(x: number, y: number) {
    this.spawn({
      kind: "bubble",
      x,
      y,
      vx: (Math.random() - 0.5) * 12,
      vy: -30 - Math.random() * 40,
      r: 2 + Math.random() * 3,
      life: 0,
      maxLife: 0.9 + Math.random() * 0.6,
      color: "rgba(255,255,255,0.55)",
    });
  }

  coinBurst(x: number, y: number) {
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI * 2 * i) / 10;
      this.spawn({
        kind: "sparkle",
        x,
        y,
        vx: Math.cos(a) * (60 + Math.random() * 40),
        vy: Math.sin(a) * (60 + Math.random() * 40),
        r: 2 + Math.random() * 2,
        life: 0,
        maxLife: 0.45,
        color: "#ffd23f",
      });
    }
  }

  collisionBurst(x: number, y: number) {
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * 160;
      this.spawn({
        kind: "debris",
        x,
        y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 40,
        r: 2 + Math.random() * 3.5,
        life: 0,
        maxLife: 0.6 + Math.random() * 0.4,
        color: Math.random() > 0.5 ? "#ffffff" : "#ffb703",
      });
    }
  }

  update(dt: number) {
    for (const p of this.pool) {
      if (!p.alive) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.alive = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === "debris") p.vy += 260 * dt; // gravity on debris
      if (p.kind === "bubble") p.vx += Math.sin(p.life * 6) * 6 * dt;
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    for (const p of this.pool) {
      if (!p.alive) continue;
      const t = p.life / p.maxLife;
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (1 - t * 0.3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  clear() {
    for (const p of this.pool) p.alive = false;
  }
}
