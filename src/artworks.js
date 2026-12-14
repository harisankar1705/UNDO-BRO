/**
 * Built-in comical cartoon artworks rendered to offscreen canvases,
 * plus user-uploaded image loader.
 */

function makeCanvas(w = 640, h = 480) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function drawHalftoneBg(ctx, w, h, c1, c2, dotColor) {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = dotColor;
  for (let y = 12; y < h; y += 22) {
    for (let x = 12; x < w; x += 22) {
      ctx.beginPath();
      ctx.arc(x + ((y / 22) % 2) * 10, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSpeechBubble(ctx, x, y, w, h, text, bg = '#ffffff') {
  ctx.save();
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.roundRect(x + 5, y + 5, w, h, 18);
  ctx.fill();

  ctx.fillStyle = bg;
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#09090b';
  ctx.font = '900 20px "Comic Sans MS", "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w * 0.5, y + h * 0.5);
  ctx.restore();
}

function drawBurst(ctx, cx, cy, outerR, innerR, points, fill, label) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / points;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#09090b';
  ctx.stroke();

  if (label) {
    ctx.fillStyle = '#09090b';
    ctx.font = '900 22px Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, cy);
  }
  ctx.restore();
}

function drawMondayCat(w = 640, h = 480) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  drawHalftoneBg(ctx, w, h, '#ffd6e5', '#ff9ebb', 'rgba(29, 78, 216, 0.14)');

  // Comic border
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  // Grumpy cat body
  ctx.fillStyle = '#fb923c';
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(270, 360, 120, 110, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Ears
  ctx.beginPath();
  ctx.moveTo(185, 200);
  ctx.lineTo(165, 110);
  ctx.lineTo(240, 165);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(355, 200);
  ctx.lineTo(375, 110);
  ctx.lineTo(300, 165);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Head
  ctx.beginPath();
  ctx.arc(270, 225, 95, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Half-asleep grumpy eyes
  ctx.fillStyle = '#ffffff';
  for (const ex of [232, 308]) {
    ctx.beginPath();
    ctx.arc(ex, 220, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(ex, 224, 8, 0, Math.PI * 2);
    ctx.fill();
    // Heavy eyelids
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.rect(ex - 23, 195, 46, 22);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(ex - 22, 217);
    ctx.lineTo(ex + 22, 217);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
  }

  // Frown
  ctx.beginPath();
  ctx.arc(270, 272, 20, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  // Coffee mug
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(390, 290, 95, 105);
  ctx.strokeRect(390, 290, 95, 105);
  ctx.beginPath();
  ctx.arc(485, 342, 24, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NOPE', 437, 348);

  drawSpeechBubble(ctx, 360, 50, 240, 72, 'MONDAY? UNDO IT.', '#ffd43b');
  return c;
}

function drawLaptopFire(w = 640, h = 480) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  drawHalftoneBg(ctx, w, h, '#1d4ed8', '#ff7aa8', 'rgba(255, 255, 255, 0.18)');

  // Flames behind laptop
  const flameColors = ['#ff2e2e', '#fb923c', '#ffd43b'];
  flameColors.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(170 + i * 22, 320);
    ctx.quadraticCurveTo(220, 90 + i * 35, 320, 170 + i * 25);
    ctx.quadraticCurveTo(410, 80 + i * 30, 470 - i * 22, 320);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  // Laptop screen
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 5;
  ctx.fillRect(195, 200, 250, 155);
  ctx.strokeRect(195, 200, 250, 155);

  ctx.fillStyle = '#4ade80';
  ctx.font = '900 22px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PROD: 100% FINE', 320, 275);
  ctx.fillStyle = '#ff2e2e';
  ctx.font = '900 15px monospace';
  ctx.fillText('(47,000 ERRORS)', 320, 308);

  // Laptop base
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(195, 355);
  ctx.lineTo(445, 355);
  ctx.lineTo(485, 415);
  ctx.lineTo(155, 415);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  drawBurst(ctx, 515, 130, 74, 52, 10, '#ffd43b', 'CTRL+Z!');
  drawSpeechBubble(ctx, 45, 55, 255, 68, 'WORKS ON MY PC!', '#ffffff');
  return c;
}

function drawTacoUfo(w = 640, h = 480) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  drawHalftoneBg(ctx, w, h, '#2563eb', '#ffd6e5', 'rgba(255, 212, 59, 0.25)');

  // Desert floor
  ctx.fillStyle = '#f59e0b';
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 5;
  ctx.fillRect(0, 385, w, 95);
  ctx.strokeRect(-5, 385, w + 10, 100);

  // Tractor beam
  ctx.fillStyle = 'rgba(255, 212, 59, 0.45)';
  ctx.beginPath();
  ctx.moveTo(270, 145);
  ctx.lineTo(370, 145);
  ctx.lineTo(455, 405);
  ctx.lineTo(185, 405);
  ctx.closePath();
  ctx.fill();

  // UFO
  ctx.fillStyle = '#93c5fd';
  ctx.beginPath();
  ctx.arc(320, 110, 58, Math.PI, 0);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ff2e2e';
  ctx.beginPath();
  ctx.ellipse(320, 128, 125, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Giant Taco
  ctx.save();
  ctx.translate(320, 310);
  ctx.rotate(-0.12);
  ctx.fillStyle = '#ffd43b';
  ctx.beginPath();
  ctx.arc(0, 20, 82, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Taco eyes
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.arc(-22, -12, 6, 0, Math.PI * 2);
  ctx.arc(22, -12, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -2, 10, 0, Math.PI);
  ctx.stroke();
  ctx.restore();

  drawSpeechBubble(ctx, 40, 48, 210, 66, 'BEAM ME UP!', '#fff0f5');
  drawBurst(ctx, 520, 260, 62, 42, 9, '#ff7aa8', 'YOINK!');
  return c;
}

function drawAlarmBonk(w = 640, h = 480) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  drawHalftoneBg(ctx, w, h, '#ff2e2e', '#ffd43b', 'rgba(255, 255, 255, 0.22)');

  // Screaming Alarm Clock
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(380, 285, 110, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Bells
  for (const bx of [295, 465]) {
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.arc(bx, 175, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Panicked face
  ctx.fillStyle = '#09090b';
  ctx.font = '900 36px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('5:30 AM', 380, 275);
  ctx.fillStyle = '#ff2e2e';
  ctx.font = '900 22px sans-serif';
  ctx.fillText('RINGGGG!!', 380, 325);

  // Giant Snooze Boxing Glove
  ctx.fillStyle = '#ff7aa8';
  ctx.beginPath();
  ctx.roundRect(60, 210, 165, 125, 45);
  ctx.fill();
  ctx.stroke();

  drawBurst(ctx, 245, 165, 76, 52, 11, '#ffd43b', 'BONK!');
  drawSpeechBubble(ctx, 40, 55, 250, 68, 'SNOOZE +99 YRS', '#ffffff');
  return c;
}

function drawPizzaHeist(w = 640, h = 480) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  drawHalftoneBg(ctx, w, h, '#ff7aa8', '#1d4ed8', 'rgba(255, 255, 255, 0.2)');

  // Huge Pepperoni Pizza Slice
  ctx.fillStyle = '#ffd43b';
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(150, 120);
  ctx.lineTo(490, 220);
  ctx.lineTo(240, 410);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crust
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.moveTo(135, 130);
  ctx.lineTo(235, 420);
  ctx.lineTo(195, 435);
  ctx.lineTo(95, 145);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Pepperoni
  ctx.fillStyle = '#ff2e2e';
  for (const [px, py] of [
    [245, 200],
    [340, 235],
    [255, 305],
  ]) {
    ctx.beginPath();
    ctx.arc(px, py, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  drawBurst(ctx, 495, 120, 74, 52, 10, '#ffd43b', 'CHEESE!');
  drawSpeechBubble(ctx, 355, 350, 245, 72, 'DIET? UNDONE.', '#ffffff');
  return c;
}

export const BUILTIN_ARTWORKS = [
  { id: 'cat', title: 'Monday Cat', render: drawMondayCat },
  { id: 'laptop', title: 'Prod Is Fine', render: drawLaptopFire },
  { id: 'taco', title: 'Taco Abduction', render: drawTacoUfo },
  { id: 'alarm', title: 'Alarm Bonk', render: drawAlarmBonk },
  { id: 'pizza', title: 'Diet Undone', render: drawPizzaHeist },
];

export function loadImageFileToCanvas(file, maxW = 640, maxH = 480) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(maxW / img.width, maxH / img.height, 1);
      const w = Math.max(200, Math.round(img.width * scale));
      const h = Math.max(150, Math.round(img.height * scale));
      const c = makeCanvas(w, h);
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve({ title: file.name.replace(/\.[^.]+$/, ''), canvas: c });
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}
