import type { Scene } from "@babylonjs/core/scene";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";

type Ctx = CanvasRenderingContext2D;

export function paintTexture(scene: Scene, name: string, width: number, height: number, paint: (ctx: Ctx, w: number, h: number) => void, alpha = false): DynamicTexture {
  const tex = new DynamicTexture(name, { width, height }, scene, true);
  const ctx = tex.getContext() as Ctx;
  paint(ctx, width, height);
  tex.update();
  tex.hasAlpha = alpha;
  return tex;
}

let seed = 1337;
function rand(): number {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}

function speckle(ctx: Ctx, w: number, h: number, count: number, light: string, dark: string, size = 2): void {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = rand() > 0.5 ? light : dark;
    ctx.fillRect(rand() * w, rand() * h, size, size);
  }
}

function motif(ctx: Ctx, cx: number, cy: number, s: number): void {
  ctx.beginPath();
  ctx.moveTo(cx, cy - s);
  ctx.bezierCurveTo(cx + s * 0.9, cy - s * 0.5, cx + s * 0.5, cy + s * 0.3, cx, cy + s * 0.55);
  ctx.bezierCurveTo(cx - s * 0.5, cy + s * 0.3, cx - s * 0.9, cy - s * 0.5, cx, cy - s);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.5);
  ctx.bezierCurveTo(cx + s * 0.9, cy + s * 0.3, cx + s * 1.1, cy + s * 0.9, cx + s * 0.4, cy + s * 1.1);
  ctx.bezierCurveTo(cx + s * 0.2, cy + s * 0.9, cx, cy + s * 0.8, cx, cy + s * 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.5);
  ctx.bezierCurveTo(cx - s * 0.9, cy + s * 0.3, cx - s * 1.1, cy + s * 0.9, cx - s * 0.4, cy + s * 1.1);
  ctx.bezierCurveTo(cx - s * 0.2, cy + s * 0.9, cx, cy + s * 0.8, cx, cy + s * 0.5);
  ctx.fill();
}

export function wallpaper(ctx: Ctx, w: number, h: number): void {
  ctx.fillStyle = "#4a1a2e";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#5e2440";
  for (let x = 0; x < w; x += w / 2) ctx.fillRect(x, 0, w / 4, h);
  ctx.fillStyle = "#8a3a58";
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 2; c++) {
      const off = r % 2 === 0 ? 0 : w / 4;
      motif(ctx, c * (w / 2) + w / 4 + off, r * (h / 4) + h / 8, h / 11);
    }
  }
  ctx.fillStyle = "#c9a24a";
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 2; c++) {
      const off = r % 2 === 0 ? 0 : w / 4;
      ctx.beginPath();
      ctx.arc(c * (w / 2) + w / 4 + off, r * (h / 4) + h / 8 - 4, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  speckle(ctx, w, h, 1400, "#ffffff10", "#00000018");
  const shade = ctx.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, "rgba(0,0,0,0.55)");
  shade.addColorStop(0.12, "rgba(0,0,0,0)");
  shade.addColorStop(0.8, "rgba(0,0,0,0)");
  shade.addColorStop(1, "rgba(0,0,0,0.5)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);
}

export function woodFloor(ctx: Ctx, w: number, h: number): void {
  const rows = 8;
  for (let i = 0; i < rows; i++) {
    const y = (i * h) / rows;
    const base = 34 + Math.floor(rand() * 22);
    ctx.fillStyle = `rgb(${base + 34},${base + 14},${base - 6})`;
    ctx.fillRect(0, y, w, h / rows);
    for (let g = 0; g < 14; g++) {
      ctx.strokeStyle = `rgba(20,8,0,${0.12 + rand() * 0.15})`;
      ctx.lineWidth = 1;
      const gy = y + rand() * (h / rows);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(w * 0.3, gy + rand() * 4 - 2, w * 0.6, gy + rand() * 4 - 2, w, gy);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.fillRect(0, y, w, 2);
    const cut = rand() * w;
    ctx.fillRect(cut, y, 2, h / rows);
  }
}

export function darkWood(ctx: Ctx, w: number, h: number): void {
  ctx.fillStyle = "#4a2c18";
  ctx.fillRect(0, 0, w, h);
  for (let g = 0; g < 40; g++) {
    ctx.strokeStyle = `rgba(15,5,0,${0.15 + rand() * 0.2})`;
    const gy = rand() * h;
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.bezierCurveTo(w * 0.3, gy + rand() * 6 - 3, w * 0.6, gy + rand() * 6 - 3, w, gy);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(0,0,0,0.45)";
  ctx.lineWidth = 3;
  ctx.strokeRect(6, 6, w - 12, h - 12);
}

export function stoneFloor(ctx: Ctx, w: number, h: number): void {
  ctx.fillStyle = "#1a1a24";
  ctx.fillRect(0, 0, w, h);
  const n = 4;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const g = 52 + Math.floor(rand() * 26);
      ctx.fillStyle = `rgb(${g},${g + 2},${g + 12})`;
      ctx.fillRect((c * w) / n + 3, (r * h) / n + 3, w / n - 6, h / n - 6);
    }
  }
  speckle(ctx, w, h, 1800, "#ffffff14", "#00000030", 2);
}

export function rug(ctx: Ctx, w: number, h: number): void {
  ctx.fillStyle = "#c9a24a";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#4a0c1c";
  ctx.fillRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = "#c9a24a";
  ctx.lineWidth = 4;
  ctx.strokeRect(26, 26, w - 52, h - 52);
  ctx.fillStyle = "#7a1a34";
  ctx.beginPath();
  ctx.ellipse(w / 2, h / 2, w * 0.3, h * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#c9a24a";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "#c9a24a";
  motif(ctx, w / 2, h / 2 - 6, h * 0.12);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = "#c9a24a";
    ctx.beginPath();
    ctx.arc(46 + i * ((w - 92) / 7), 18, 4, 0, Math.PI * 2);
    ctx.arc(46 + i * ((w - 92) / 7), h - 18, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  speckle(ctx, w, h, 2500, "#ffffff10", "#00000025");
}

export function glowSpot(color: string): (ctx: Ctx, w: number, h: number) => void {
  return (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, color);
    g.addColorStop(0.4, color.replace(/[\d.]+\)$/, "0.35)"));
    g.addColorStop(1, color.replace(/[\d.]+\)$/, "0)"));
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  };
}

export function moonbeam(ctx: Ctx, w: number, h: number): void {
  ctx.clearRect(0, 0, w, h);
  const fade = ctx.createLinearGradient(0, 0, w, 0);
  fade.addColorStop(0, "rgba(150,180,255,0.3)");
  fade.addColorStop(1, "rgba(150,180,255,0)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = "#000";
  ctx.fillRect(0, h / 2 - 5, w, 10);
  ctx.fillRect(w * 0.42 - 5, 0, 10, h);
  ctx.globalCompositeOperation = "source-over";
}

export function windowMoon(ctx: Ctx, w: number, h: number): void {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#0c1440");
  sky.addColorStop(1, "#3a3a80");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  const halo = ctx.createRadialGradient(w * 0.65, h * 0.3, 2, w * 0.65, h * 0.3, w * 0.5);
  halo.addColorStop(0, "rgba(230,240,255,0.9)");
  halo.addColorStop(1, "rgba(230,240,255,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#fff8e0";
  ctx.beginPath();
  ctx.arc(w * 0.65, h * 0.3, w * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#05040a";
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.8);
  ctx.lineTo(w * 0.2, h * 0.7);
  ctx.lineTo(w * 0.3, h * 0.82);
  ctx.lineTo(w * 0.5, h * 0.74);
  ctx.lineTo(w, h * 0.85);
  ctx.lineTo(w, h);
  ctx.fill();
  ctx.fillStyle = "#1c1210";
  ctx.fillRect(0, 0, w, 6);
  ctx.fillRect(0, h - 6, w, 6);
  ctx.fillRect(0, 0, 6, h);
  ctx.fillRect(w - 6, 0, 6, h);
  ctx.fillRect(w / 2 - 3, 0, 6, h);
  ctx.fillRect(0, h * 0.42 - 3, w, 6);
}

export function sky(ctx: Ctx, w: number, h: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#050716");
  g.addColorStop(0.45, "#141838");
  g.addColorStop(0.62, "#3a2a58");
  g.addColorStop(0.7, "#1a1226");
  g.addColorStop(1, "#0a0812");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    const a = 0.3 + rand() * 0.7;
    ctx.fillStyle = `rgba(255,248,230,${a})`;
    const s = rand() > 0.93 ? 2.5 : 1.2;
    ctx.fillRect(rand() * w, rand() * h * 0.55, s, s);
  }
  const mx = w * 0.3;
  const my = h * 0.3;
  const halo = ctx.createRadialGradient(mx, my, 10, mx, my, h * 0.4);
  halo.addColorStop(0, "rgba(220,235,255,0.7)");
  halo.addColorStop(0.35, "rgba(140,170,255,0.2)");
  halo.addColorStop(1, "rgba(140,170,255,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#fffbe8";
  ctx.beginPath();
  ctx.arc(mx, my, h * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(200,210,230,0.5)";
  ctx.beginPath();
  ctx.arc(mx - h * 0.025, my - h * 0.02, h * 0.02, 0, Math.PI * 2);
  ctx.arc(mx + h * 0.03, my + h * 0.02, h * 0.014, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(60,50,100,0.35)";
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.ellipse(rand() * w, h * (0.35 + rand() * 0.25), 90 + rand() * 120, 8 + rand() * 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function mansionPainting(ctx: Ctx, w: number, h: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#0c1038");
  g.addColorStop(1, "#40285a");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#fff4d0";
  ctx.beginPath();
  ctx.arc(w * 0.75, h * 0.25, w * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#08060c";
  ctx.fillRect(w * 0.15, h * 0.5, w * 0.6, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(w * 0.1, h * 0.5);
  ctx.lineTo(w * 0.45, h * 0.22);
  ctx.lineTo(w * 0.8, h * 0.5);
  ctx.fill();
  ctx.fillRect(w * 0.2, h * 0.25, w * 0.06, h * 0.3);
  ctx.fillStyle = "#ff9a2a";
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) ctx.fillRect(w * (0.22 + c * 0.13), h * (0.58 + r * 0.17), w * 0.07, h * 0.1);
  ctx.fillStyle = "#04030a";
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(i * w * 0.07 - 4, h);
    ctx.lineTo(i * w * 0.07 + 8, h * 0.7);
    ctx.lineTo(i * w * 0.07 + 20, h);
    ctx.fill();
  }
}

export function nightPainting(ctx: Ctx, w: number, h: number): void {
  windowMoon(ctx, w, h);
}
