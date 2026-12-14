/**
 * Built-in procedural artworks rendered to offscreen canvases,
 * plus user-uploaded image loader.
 */

function makeCanvas(w = 640, h = 480) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawNeonSkyline(w = 640, h = 480) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rand = seededRand(42);

  // Sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#09061a');
  sky.addColorStop(0.55, '#2b1055');
  sky.addColorStop(1, '#ff4d8d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Retro sun
  const sunGrad = ctx.createLinearGradient(0, 70, 0, 270);
  sunGrad.addColorStop(0, '#ffe66d');
  sunGrad.addColorStop(0.5, '#ff7b54');
  sunGrad.addColorStop(1, '#ff2e93');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(w * 0.5, 195, 110, 0, Math.PI * 2);
  ctx.fill();

  // Sun horizontal scanline cutouts
  ctx.fillStyle = '#2b1055';
  for (let y = 175; y < 305; y += 14) {
    ctx.fillRect(w * 0.5 - 120, y, 240, 4 + (y - 175) * 0.04);
  }

  // Stars
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 65; i++) {
    ctx.globalAlpha = 0.3 + rand() * 0.7;
    ctx.beginPath();
    ctx.arc(rand() * w, rand() * 190, 0.8 + rand() * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Back skyline
  ctx.fillStyle = '#140c2e';
  for (let x = 0; x < w; x += 38) {
    const bh = 90 + rand() * 150;
    ctx.fillRect(x, 330 - bh, 34, bh);
  }

  // Front neon buildings
  const colors = ['#00f5d4', '#ff2e93', '#fee440', '#38bdf8'];
  for (let x = 10; x < w; x += 52) {
    const bw = 42 + rand() * 12;
    const bh = 70 + rand() * 170;
    const by = 350 - bh;
    ctx.fillStyle = '#0c0820';
    ctx.fillRect(x, by, bw, bh);

    const accent = colors[Math.floor(rand() * colors.length)];
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, by + 1, bw - 2, bh - 2);

    ctx.fillStyle = accent;
    for (let wy = by + 12; wy < 335; wy += 16) {
      for (let wx = x + 7; wx < x + bw - 8; wx += 10) {
        if (rand() > 0.35) {
          ctx.globalAlpha = 0.55 + rand() * 0.45;
          ctx.fillRect(wx, wy, 5, 8);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  // Perspective grid floor
  ctx.fillStyle = '#070414';
  ctx.fillRect(0, 350, w, h - 350);
  ctx.strokeStyle = 'rgba(0, 245, 212, 0.45)';
  ctx.lineWidth = 1.5;
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(w / 2 + i * 28, 350);
    ctx.lineTo(w / 2 + i * 110, h);
    ctx.stroke();
  }
  for (let y = 358; y < h; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  return c;
}

function drawSunsetPeaks(w = 640, h = 480) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rand = seededRand(99);

  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  sky.addColorStop(0, '#0f172a');
  sky.addColorStop(0.35, '#7c2d12');
  sky.addColorStop(0.72, '#f97316');
  sky.addColorStop(1, '#fde047');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Glowing sun
  const sun = ctx.createRadialGradient(w * 0.65, 190, 8, w * 0.65, 190, 90);
  sun.addColorStop(0, '#fffbeb');
  sun.addColorStop(0.35, '#fde047');
  sun.addColorStop(1, 'rgba(249, 115, 22, 0)');
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(w * 0.65, 190, 90, 0, Math.PI * 2);
  ctx.fill();

  // Mountain layers
  const layers = [
    { y: 215, amp: 70, color: '#431407' },
    { y: 265, amp: 58, color: '#2c1118' },
    { y: 315, amp: 46, color: '#1a1025' },
  ];
  layers.forEach((layer, idx) => {
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, layer.y);
    for (let x = 0; x <= w; x += 32) {
      const peak = Math.sin(x * 0.015 + idx * 2.1) * layer.amp + (rand() - 0.5) * 26;
      ctx.lineTo(x, layer.y - Math.abs(peak));
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  });

  // Lake reflection
  const lake = ctx.createLinearGradient(0, 345, 0, h);
  lake.addColorStop(0, '#fb923c');
  lake.addColorStop(0.4, '#3b1c32');
  lake.addColorStop(1, '#090d16');
  ctx.fillStyle = lake;
  ctx.fillRect(0, 345, w, h - 345);

  // Shimmer lines
  ctx.fillStyle = 'rgba(253, 224, 71, 0.5)';
  for (let i = 0; i < 28; i++) {
    const ry = 355 + i * 4.5;
    const rw = 24 + rand() * 80;
    ctx.fillRect(w * 0.65 - rw * 0.5 + (rand() - 0.5) * 35, ry, rw, 2);
  }

  // Pine silhouettes on left shore
  ctx.fillStyle = '#09090b';
  for (let i = 0; i < 9; i++) {
    const tx = 20 + i * 24;
    const th = 50 + rand() * 55;
    ctx.beginPath();
    ctx.moveTo(tx, 370);
    ctx.lineTo(tx + 12, 370 - th);
    ctx.lineTo(tx + 24, 370);
    ctx.closePath();
    ctx.fill();
  }

  return c;
}

function drawCosmicNebula(w = 640, h = 480) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rand = seededRand(777);

  ctx.fillStyle = '#050814';
  ctx.fillRect(0, 0, w, h);

  // Nebula clouds
  const clouds = [
    { x: 180, y: 170, r: 190, c1: 'rgba(168, 85, 247, 0.55)', c2: 'rgba(168, 85, 247, 0)' },
    { x: 430, y: 270, r: 210, c1: 'rgba(14, 165, 233, 0.5)', c2: 'rgba(14, 165, 233, 0)' },
    { x: 310, y: 220, r: 150, c1: 'rgba(236, 72, 153, 0.45)', c2: 'rgba(236, 72, 153, 0)' },
  ];
  for (const cl of clouds) {
    const g = ctx.createRadialGradient(cl.x, cl.y, 10, cl.x, cl.y, cl.r);
    g.addColorStop(0, cl.c1);
    g.addColorStop(1, cl.c2);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cl.x, cl.y, cl.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stars
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = i % 7 === 0 ? '#93c5fd' : '#ffffff';
    ctx.globalAlpha = 0.25 + rand() * 0.75;
    ctx.beginPath();
    ctx.arc(rand() * w, rand() * h, 0.7 + rand() * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Ringed Planet
  const px = 390;
  const py = 210;
  const planetGrad = ctx.createLinearGradient(px - 75, py - 75, px + 75, py + 75);
  planetGrad.addColorStop(0, '#38bdf8');
  planetGrad.addColorStop(0.55, '#6366f1');
  planetGrad.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = planetGrad;
  ctx.beginPath();
  ctx.arc(px, py, 76, 0, Math.PI * 2);
  ctx.fill();

  // Planet rings
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(-0.32);
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.75)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.ellipse(0, 0, 145, 32, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 165, 38, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Small moon
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(145, 130, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.arc(138, 124, 6, 0, Math.PI * 2);
  ctx.arc(154, 138, 4, 0, Math.PI * 2);
  ctx.fill();

  return c;
}

function drawKoiPond(w = 640, h = 480) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  const pond = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, 420);
  pond.addColorStop(0, '#0f766e');
  pond.addColorStop(0.6, '#115e59');
  pond.addColorStop(1, '#042f2e');
  ctx.fillStyle = pond;
  ctx.fillRect(0, 0, w, h);

  // Water ripples
  ctx.strokeStyle = 'rgba(153, 246, 228, 0.16)';
  ctx.lineWidth = 2;
  for (const [rx, ry, rr] of [
    [200, 180, 65],
    [200, 180, 95],
    [450, 310, 75],
    [450, 310, 110],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, rr, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Lily pads
  const pads = [
    [130, 120, 48, 0.3],
    [510, 140, 56, 2.2],
    [140, 370, 52, 1.1],
    [495, 380, 44, 4.1],
  ];
  for (const [lx, ly, lr, ang] of pads) {
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.arc(lx, ly, lr, ang + 0.25, ang + Math.PI * 2 - 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Lotus flower
  ctx.save();
  ctx.translate(510, 140);
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = i % 2 === 0 ? '#f472b6' : '#fbcfe8';
    ctx.beginPath();
    ctx.ellipse(0, -18, 9, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Koi fish helper
  const drawKoi = (x, y, angle, mainColor, spotColor) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    // Tail
    ctx.fillStyle = mainColor;
    ctx.beginPath();
    ctx.moveTo(-42, 0);
    ctx.quadraticCurveTo(-72, -26, -80, -12);
    ctx.quadraticCurveTo(-65, 0, -80, 16);
    ctx.quadraticCurveTo(-70, 26, -42, 0);
    ctx.fill();
    // Body
    ctx.beginPath();
    ctx.ellipse(0, 0, 48, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    // Spots
    ctx.fillStyle = spotColor;
    ctx.beginPath();
    ctx.ellipse(12, -5, 16, 10, 0.2, 0, Math.PI * 2);
    ctx.ellipse(-18, 4, 12, 8, -0.3, 0, Math.PI * 2);
    ctx.fill();
    // Eyes
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(36, -9, 3, 0, Math.PI * 2);
    ctx.arc(36, 9, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawKoi(280, 210, -0.45, '#f97316', '#ffffff');
  drawKoi(360, 295, 2.65, '#f8fafc', '#ef4444');

  return c;
}

function drawBauhaus(w = 640, h = 480) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#f5f0e6';
  ctx.fillRect(0, 0, w, h);

  // Bold geometric composition
  ctx.fillStyle = '#1d3557';
  ctx.fillRect(0, 0, 240, 240);

  ctx.fillStyle = '#e63946';
  ctx.beginPath();
  ctx.arc(240, 240, 150, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f4a261';
  ctx.beginPath();
  ctx.moveTo(400, 40);
  ctx.lineTo(600, 40);
  ctx.lineTo(600, 240);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#2a9d8f';
  ctx.fillRect(360, 240, 240, 200);

  ctx.fillStyle = '#e9c46a';
  ctx.beginPath();
  ctx.arc(480, 340, 68, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#111827';
  ctx.fillRect(60, 280, 140, 160);

  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(40, 40);
  ctx.lineTo(600, 440);
  ctx.stroke();

  return c;
}

export const BUILTIN_ARTWORKS = [
  { id: 'neon', title: 'Neon Skyline', render: drawNeonSkyline },
  { id: 'sunset', title: 'Sunset Peaks', render: drawSunsetPeaks },
  { id: 'nebula', title: 'Cosmic Nebula', render: drawCosmicNebula },
  { id: 'koi', title: 'Koi & Lotus', render: drawKoiPond },
  { id: 'bauhaus', title: 'Bauhaus Geometry', render: drawBauhaus },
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
