import { CEILING_Y, FLOOR_Y } from "./constants";
import type { GapObstacle, JellyfishObstacle } from "./types";

function drawUrchin(ctx: CanvasRenderingContext2D, x: number, y: number, flip: 1 | -1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, flip);
  ctx.fillStyle = "#3a1f3d";
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#1f0f22";
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI * 2 * i) / 10;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
    ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15);
    ctx.stroke();
  }
  ctx.restore();
}

function pillarFill(ctx: CanvasRenderingContext2D, variant: GapObstacle["variant"], x: number, width: number) {
  const palette: Record<GapObstacle["variant"], [string, string]> = {
    coral: ["#ff8a65", "#e8623a"],
    pipe: ["#3fae7a", "#2c8a5e"],
    rock: ["#8a7b6c", "#6b5d4f"],
    seaweed: ["#3fae5a", "#2c7e3e"],
  };
  const [c1, c2] = palette[variant];
  const grad = ctx.createLinearGradient(x, 0, x + width, 0);
  grad.addColorStop(0, c2);
  grad.addColorStop(0.5, c1);
  grad.addColorStop(1, c2);
  return grad;
}

export function drawGapObstacle(ctx: CanvasRenderingContext2D, o: GapObstacle) {
  const topH = o.gapY - o.gapHeight / 2 - CEILING_Y;
  const bottomY = o.gapY + o.gapHeight / 2;
  const bottomH = FLOOR_Y - bottomY;
  const grad = pillarFill(ctx, o.variant, o.x, o.width);

  ctx.fillStyle = grad;

  if (o.variant === "seaweed") {
    drawSeaweedWall(ctx, o, topH, bottomY, bottomH);
  } else if (o.variant === "coral") {
    drawCoralPillars(ctx, o, topH, bottomY, bottomH, grad);
  } else {
    // pipe / rock: simple rounded rectangle pillars with a cap, flappy-bird-style but reskinned.
    roundedPillar(ctx, o.x, CEILING_Y, o.width, Math.max(0, topH), false, grad);
    roundedPillar(ctx, o.x, bottomY, o.width, Math.max(0, bottomH), true, grad);
  }

  if (o.hasUrchins && topH > 0) drawUrchin(ctx, o.x + o.width / 2, o.gapY - o.gapHeight / 2 + 6, 1);
  if (o.hasUrchins && bottomH > 0) drawUrchin(ctx, o.x + o.width / 2, o.gapY + o.gapHeight / 2 - 6, -1);

  if (o.coin && !o.coin.collected) drawCoin(ctx, o.coin.x, o.coin.y, o.coin.r);
}

function roundedPillar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  capAtTop: boolean,
  fill: string | CanvasGradient
) {
  if (h <= 0) return;
  const capH = 20;
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.fillRect(x + w * 0.12, y, w * 0.18, h);
  ctx.restore();
  const capY = capAtTop ? y : y + h - capH;
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.fillRect(x - 4, capY, w + 8, capH);
}

function drawCoralPillars(
  ctx: CanvasRenderingContext2D,
  o: GapObstacle,
  topH: number,
  bottomY: number,
  bottomH: number,
  grad: string | CanvasGradient
) {
  const bumpy = (x: number, y: number, h: number, up: boolean) => {
    if (h <= 0) return;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, y + (up ? h : 0));
    const steps = 5;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const bulge = Math.sin(t * Math.PI * 3) * 8;
      ctx.lineTo(x + t * o.width, y + (up ? h - t * h : t * h) + (up ? -Math.abs(bulge) : 0));
    }
    ctx.lineTo(x + o.width, y + (up ? 0 : h));
    ctx.lineTo(x, y + (up ? 0 : h));
    ctx.closePath();
    ctx.fill();
  };
  ctx.fillRect(o.x, CEILING_Y, o.width, Math.max(0, topH));
  ctx.fillRect(o.x, bottomY, o.width, Math.max(0, bottomH));
  bumpy(o.x, CEILING_Y + topH - 20, 20, true);
  bumpy(o.x, bottomY, 20, false);
}

function drawSeaweedWall(ctx: CanvasRenderingContext2D, o: GapObstacle, topH: number, bottomY: number, bottomH: number) {
  const strands = 5;
  const strandW = o.width / strands;
  for (let i = 0; i < strands; i++) {
    const sx = o.x + i * strandW + strandW / 2;
    ctx.strokeStyle = i % 2 === 0 ? "#3fae5a" : "#2f8f47";
    ctx.lineWidth = strandW * 0.7;
    ctx.lineCap = "round";
    if (topH > 0) {
      ctx.beginPath();
      ctx.moveTo(sx, CEILING_Y);
      ctx.quadraticCurveTo(sx + (i % 2 === 0 ? 10 : -10), CEILING_Y + topH * 0.5, sx, CEILING_Y + topH);
      ctx.stroke();
    }
    if (bottomH > 0) {
      ctx.beginPath();
      ctx.moveTo(sx, bottomY + bottomH);
      ctx.quadraticCurveTo(sx + (i % 2 === 0 ? -10 : 10), bottomY + bottomH * 0.5, sx, bottomY);
      ctx.stroke();
    }
  }
}

export function drawCoin(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const bob = Math.sin(performance.now() / 300 + x) * 3;
  const grad = ctx.createRadialGradient(x - r * 0.3, y + bob - r * 0.3, r * 0.1, x, y + bob, r);
  grad.addColorStop(0, "#fff2b8");
  grad.addColorStop(1, "#ffb703");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y + bob, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#c77d00";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = "#c77d00";
  ctx.font = `bold ${r * 1.1}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("★", x, y + bob + 1);
}

export function drawJellyfish(ctx: CanvasRenderingContext2D, j: JellyfishObstacle, y: number) {
  ctx.save();
  ctx.translate(j.x, y);
  const pulse = 1 + Math.sin(j.phase * 2) * 0.08;
  ctx.scale(pulse, 1 / pulse);
  const grad = ctx.createRadialGradient(0, -j.r * 0.3, j.r * 0.1, 0, 0, j.r);
  grad.addColorStop(0, "rgba(220,200,255,0.95)");
  grad.addColorStop(1, "rgba(170,140,230,0.65)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, j.r, Math.PI, 0);
  ctx.quadraticCurveTo(j.r, j.r * 0.3, 0, j.r * 0.5);
  ctx.quadraticCurveTo(-j.r, j.r * 0.3, -j.r, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 1;
  for (let i = -2; i <= 2; i++) {
    const tx = i * (j.r * 0.35);
    ctx.beginPath();
    ctx.moveTo(tx, j.r * 0.3);
    const sway = Math.sin(j.phase * 3 + i) * 6;
    ctx.quadraticCurveTo(tx + sway, j.r * 1.1, tx + sway * 0.6, j.r * 1.8);
    ctx.stroke();
  }
  ctx.restore();
}
