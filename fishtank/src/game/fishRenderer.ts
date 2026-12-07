import type { FishDef } from "./types";

export interface FishDrawState {
  x: number;
  y: number;
  rotation: number;
  finPhase: number;
  scale: number;
  dead?: boolean;
}

/**
 * Draws a single stylized cartoon fish: body, tail, fins, eye and a
 * pattern layer that differs per species. Shared by gameplay, the menu
 * preview and the collection cards so every fish reads consistently.
 */
export function drawFish(ctx: CanvasRenderingContext2D, fish: FishDef, state: FishDrawState) {
  const { x, y, rotation, finPhase, scale, dead } = state;
  const r = 20 * scale;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(dead ? Math.PI * 0.55 : rotation);
  ctx.scale(scale, scale);

  const tailWag = Math.sin(finPhase) * (dead ? 0 : 0.55);
  const finWag = Math.sin(finPhase * 1.3 + 1) * (dead ? 0 : 0.3);

  // --- Tail fin ---
  ctx.save();
  ctx.translate(-r * 0.95, 0);
  ctx.rotate(tailWag * 0.6);
  ctx.fillStyle = fish.finColor;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-14, -16, -22, -4);
  ctx.quadraticCurveTo(-14, 0, -22, 4);
  ctx.quadraticCurveTo(-14, 16, 0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // --- Body ---
  const bodyGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.2, 0, 0, r * 1.3);
  bodyGrad.addColorStop(0, fish.bodyColor2);
  bodyGrad.addColorStop(1, fish.bodyColor);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.05, r * 0.78, 0, 0, Math.PI * 2);
  ctx.fill();

  // Belly highlight
  ctx.fillStyle = fish.bellyColor;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.ellipse(r * 0.05, r * 0.32, r * 0.72, r * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // --- Pattern layer ---
  drawPattern(ctx, fish, r);

  // --- Dorsal + pectoral fins ---
  ctx.save();
  ctx.fillStyle = fish.finColor;
  ctx.globalAlpha = 0.9;
  ctx.save();
  ctx.translate(-r * 0.1, -r * 0.7);
  ctx.rotate(finWag * 0.4 - 0.2);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(r * 0.3, -r * 0.6, r * 0.55, -r * 0.05);
  ctx.quadraticCurveTo(r * 0.2, -r * 0.1, 0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(r * 0.05, r * 0.35);
  ctx.rotate(finWag * 0.5 + 0.3);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.3, r * 0.14, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();

  // --- Shark dorsal add-on ---
  if (fish.pattern === "shark") {
    ctx.fillStyle = fish.bodyColor2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.1, -r * 0.6);
    ctx.lineTo(r * 0.15, -r * 1.25);
    ctx.lineTo(r * 0.35, -r * 0.55);
    ctx.closePath();
    ctx.fill();
  }

  // --- Eye ---
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(r * 0.55, -r * 0.12, r * 0.22, r * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = dead ? "#222" : "#0b1620";
  ctx.beginPath();
  ctx.arc(r * 0.6, -r * 0.1, r * 0.1, 0, Math.PI * 2);
  ctx.fill();
  if (dead) {
    // simple "x_x" style closed eye for the collision moment
    ctx.strokeStyle = "#222";
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    ctx.moveTo(r * 0.45, -r * 0.22);
    ctx.lineTo(r * 0.7, 0);
    ctx.moveTo(r * 0.7, -r * 0.22);
    ctx.lineTo(r * 0.45, 0);
    ctx.stroke();
  }

  // --- Mouth ---
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = 1.4 * scale;
  ctx.beginPath();
  ctx.arc(r * 0.95, r * 0.08, r * 0.18, 0.1, 1.1);
  ctx.stroke();

  ctx.restore();
}

function drawPattern(ctx: CanvasRenderingContext2D, fish: FishDef, r: number) {
  ctx.save();
  switch (fish.pattern) {
    case "stripes": {
      ctx.fillStyle = fish.finColor;
      for (let i = -1; i <= 1; i++) {
        ctx.save();
        ctx.translate(i * r * 0.5, 0);
        ctx.rotate(0.25);
        ctx.fillRect(-r * 0.09, -r * 0.75, r * 0.18, r * 1.5);
        ctx.restore();
      }
      break;
    }
    case "spots": {
      ctx.fillStyle = fish.accent;
      const spots = [
        [-r * 0.3, -r * 0.3],
        [r * 0.1, -r * 0.45],
        [-r * 0.1, r * 0.1],
        [r * 0.3, -r * 0.05],
        [-r * 0.45, r * 0.05],
      ];
      for (const [sx, sy] of spots) {
        ctx.beginPath();
        ctx.arc(sx, sy, r * 0.11, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case "fantasy": {
      const g = ctx.createLinearGradient(-r, 0, r, 0);
      g.addColorStop(0, fish.accent);
      g.addColorStop(1, fish.finColor);
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.1, r * 0.9, r * 0.35, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      break;
    }
    case "neon": {
      ctx.strokeStyle = fish.accent;
      ctx.lineWidth = r * 0.07;
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.95, r * 0.68, 0, 0.2, Math.PI - 0.2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      break;
    }
    case "scales":
    case "fins":
    default:
      break;
  }
  ctx.restore();
}
