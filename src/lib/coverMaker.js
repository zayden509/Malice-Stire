// Fè kouvèti Store Cuenta FF otomatikman pou yon kont (1280 × 720), nan navigatè admin nan.
// Admin nan mete ekran pwofil kont lan; nou mete l nan modèl la ak foto Store Cuenta FF la (bra kwaze),
// dife wouj la, kouwòn nan, rang lan, nivo a, pri a ak logo a.
import bgUrl from "../assets/cover/bg.jpg";
import personUrl from "../assets/cover/person.webp";
import { LOGO_URL } from "./logo.js";

const W = 1280;
const H = 720;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Nou pa ka li foto a."));
    img.src = src;
  });
}

async function fontsReady() {
  try {
    await Promise.all([document.fonts.load('100px "Anton"'), document.fonts.load('40px "Permanent Marker"'), document.fonts.load('800 30px "Montserrat"')]);
  } catch {
    /* si polis yo pa chaje, navigatè a sèvi ak yon lòt */
  }
}

// Mete yon imaj nan yon rektang san defòme l (kouvri tout plas la)
function drawCover(ctx, img, x, y, w, h) {
  const scale = Math.max(w / img.width, h / img.height);
  const sw = w / scale;
  const sh = h / scale;
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}

function brushText(ctx, text, x, y, { font, fill, stroke = "#000", strokeWidth = 8, shadow = "rgba(0,0,0,.6)", angle = 0 }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.font = font;
  ctx.lineJoin = "round";
  ctx.shadowColor = shadow;
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.lineWidth = strokeWidth;
  ctx.strokeStyle = stroke;
  ctx.strokeText(text, 0, 0);
  ctx.shadowColor = "transparent";
  ctx.fillStyle = fill;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

function crown(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.2);
  ctx.scale(s, s);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 6;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.shadowColor = "#ff2d3d";
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.moveTo(10, 78);
  ctx.lineTo(4, 22);
  ctx.lineTo(34, 48);
  ctx.lineTo(58, 8);
  ctx.lineTo(80, 48);
  ctx.lineTo(114, 20);
  ctx.lineTo(106, 78);
  ctx.closePath();
  ctx.moveTo(14, 90);
  ctx.lineTo(104, 90);
  ctx.stroke();
  ctx.restore();
}

/**
 * @param {{ screenshot: string, rank?: string, level?: number|string, price?: number|string, currency?: string }} info
 * @returns {Promise<string>} imaj JPEG (data URL)
 */
export async function makeCover({ screenshot, rank, level, price, currency = "HTG" }) {
  await fontsReady();
  const [bg, person, shot, logo] = await Promise.all([loadImage(bgUrl), loadImage(personUrl), loadImage(screenshot), loadImage(LOGO_URL)]);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  // 1. Dife a
  ctx.drawImage(bg, 0, 0, W, H);

  // 2. Kat kont lan, ak yon kad lò ki klere (adwat)
  const cardW = 640;
  const cardH = Math.round(Math.min(330, (cardW * shot.height) / shot.width));
  const cardX = 600;
  const cardY = 318;
  ctx.save();
  ctx.translate(cardX + cardW / 2, cardY + cardH / 2);
  ctx.rotate(-0.025);
  ctx.shadowColor = "#fbbf24";
  ctx.shadowBlur = 40;
  ctx.fillStyle = "#f59e0b";
  ctx.fillRect(-cardW / 2 - 7, -cardH / 2 - 7, cardW + 14, cardH + 14);
  ctx.shadowBlur = 0;
  const gold = ctx.createLinearGradient(-cardW / 2, -cardH / 2, cardW / 2, cardH / 2);
  gold.addColorStop(0, "#fde68a");
  gold.addColorStop(0.5, "#f59e0b");
  gold.addColorStop(1, "#fde047");
  ctx.fillStyle = gold;
  ctx.fillRect(-cardW / 2 - 7, -cardH / 2 - 7, cardW + 14, cardH + 14);
  drawCover(ctx, shot, -cardW / 2, -cardH / 2, cardW, cardH);
  ctx.restore();

  // 3. Limyè wouj dèyè moun nan, epi moun nan (bra kwaze) agòch
  const glow = ctx.createRadialGradient(320, 420, 40, 320, 420, 380);
  glow.addColorStop(0, "rgba(255,60,40,.55)");
  glow.addColorStop(1, "rgba(255,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 700, H);
  // Moun nan anlè ba anba a, pou bra kwaze yo parèt nèt
  const ph = 618;
  const pw = (person.width * ph) / person.height;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.6)";
  ctx.shadowBlur = 30;
  ctx.drawImage(person, 70, 24, pw, ph);
  ctx.restore();
  crown(ctx, 455, 60, 0.9);

  // 4. Tèks vètikal non boutik la sou bò goch
  brushText(ctx, "STORE CUENTA FF", 58, 610, { font: '54px "Permanent Marker"', fill: "#ff2d3d", stroke: "#2a0005", strokeWidth: 6, angle: -Math.PI / 2 });

  // 5. Gwo tit la adwat: KONT / RANG
  const rankText = String(rank || "Free Fire").toUpperCase();
  const silver = ctx.createLinearGradient(0, 40, 0, 150);
  silver.addColorStop(0, "#ffffff");
  silver.addColorStop(0.55, "#d4d4d8");
  silver.addColorStop(1, "#9ca3af");
  brushText(ctx, "KONT", 700, 140, { font: '118px "Anton"', fill: silver, stroke: "#1a0003", strokeWidth: 12, angle: -0.08 });
  const fire = ctx.createLinearGradient(0, 150, 0, 270);
  fire.addColorStop(0, "#fff59d");
  fire.addColorStop(0.5, "#facc15");
  fire.addColorStop(1, "#f59e0b");
  let size = 128;
  ctx.font = `${size}px "Anton"`;
  while (ctx.measureText(rankText).width > 560 && size > 60) {
    size -= 6;
    ctx.font = `${size}px "Anton"`;
  }
  brushText(ctx, rankText, 720, 262, { font: `${size}px "Anton"`, fill: fire, stroke: "#1a0003", strokeWidth: 12, angle: -0.08 });
  const sub = [level ? `NIVO ${level}` : "", "KONT VERIFYE"].filter(Boolean).join(" · ");
  brushText(ctx, sub, 740, 304, { font: '34px "Permanent Marker"', fill: "#fff", stroke: "#1a0003", strokeWidth: 6, angle: -0.06 });

  // 6. "ACHTE L JODIA!" anba bra yo
  brushText(ctx, "ACHTE L", 120, 702, { font: '50px "Permanent Marker"', fill: "#fff", stroke: "#1a0003", strokeWidth: 8, angle: -0.05 });
  ctx.font = '50px "Permanent Marker"';
  brushText(ctx, "JODIA!", 132 + ctx.measureText("ACHTE L ").width, 694, { font: '50px "Permanent Marker"', fill: "#facc15", stroke: "#1a0003", strokeWidth: 8, angle: -0.05 });

  // 7. Ba anba adwat: logo + pri
  ctx.save();
  ctx.fillStyle = "rgba(10,0,2,.78)";
  ctx.beginPath();
  ctx.roundRect(640, 662, 600, 46, 23);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(668, 685, 20, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(logo, 648, 665, 40, 40);
  ctx.restore();
  ctx.font = '28px "Anton"';
  ctx.fillStyle = "#fff";
  ctx.fillText("STORE", 698, 697);
  ctx.fillStyle = "#ff2d3d";
  ctx.fillText("CUENTA FF", 698 + ctx.measureText("STORE ").width, 697);
  if (price) {
    const label = `${Number(price).toLocaleString("fr-FR")} ${currency}`;
    ctx.font = '30px "Anton"';
    const tw = ctx.measureText(label).width + 36;
    const px = 1240 - tw - 6;
    const pill = ctx.createLinearGradient(px, 0, px + tw, 0);
    pill.addColorStop(0, "#facc15");
    pill.addColorStop(1, "#f59e0b");
    ctx.fillStyle = pill;
    ctx.beginPath();
    ctx.roundRect(px, 666, tw, 38, 19);
    ctx.fill();
    ctx.fillStyle = "#1a0003";
    ctx.fillText(label, px + 18, 697);
  }
  ctx.restore();

  return canvas.toDataURL("image/jpeg", 0.86);
}
