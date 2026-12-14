import { sfx } from '../audio.js';

/**
 * Rope Hero: Grapple onto buildings, swing across the city skyline,
 * and smash/undo floating Stress Drones in mid-air. Ctrl+Z rewinds falls!
 */
export class UndoRopeHeroGame {
  constructor(root, onComplete) {
    this.root = root;
    this.onComplete = onComplete;
    this.buildings = [];
    this.drones = [];
    this.particles = [];
    this.undoStack = [];
    this.keys = new Set();
    this.rope = null; // { ax, ay, len }
    this.hero = { x: 120, y: 180, vx: 0, vy: 0, r: 16 };
    this.camX = 0;
    this.completedOnce = false;

    this._renderShell();
    this._bindEvents();
    this.reset();
    requestAnimationFrame((t) => this._loop(t));
  }

  _renderShell() {
    this.root.innerHTML = `
      <div class="sub-hud">
        <div class="phase-pill">
          <span class="phase-step active">Click/Hold on buildings or sky to grapple &amp; swing • Ctrl+Z rewinds falls!</span>
        </div>
        <div class="stats-group">
          <div class="stat-box">
            <span class="stat-label">Drones</span>
            <span class="stat-value" data-el="drones">0/6</span>
          </div>
          <div class="stat-box">
            <span class="stat-label">Speed</span>
            <span class="stat-value" data-el="speed">0</span>
          </div>
        </div>
      </div>

      <div class="workbench-wrap">
        <canvas data-el="canvas"></canvas>
        <div class="hint-banner" data-el="hint">
          Hold Click / Touch anywhere above to shoot a rope &amp; swing! Hit all 6 Stress Drones.
        </div>
      </div>

      <footer class="control-dock">
        <div class="dock-left">
          <button class="btn btn-secondary" data-el="reset">↺ Reset City</button>
        </div>
        <div class="dock-center">
          <button class="btn btn-primary btn-cta" data-el="boost">⚡ Air Boost (Space)</button>
        </div>
        <div class="dock-right">
          <button class="btn btn-gold" data-el="undo" disabled>↩ Ctrl+Z (Rewind Fall)</button>
        </div>
      </footer>
    `;

    this.canvas = this.root.querySelector('[data-el="canvas"]');
    this.ctx = this.canvas.getContext('2d');
    this.elDrones = this.root.querySelector('[data-el="drones"]');
    this.elSpeed = this.root.querySelector('[data-el="speed"]');
    this.elHint = this.root.querySelector('[data-el="hint"]');
    this.btnUndo = this.root.querySelector('[data-el="undo"]');
  }

  _bindEvents() {
    window.addEventListener('resize', () => this._resize());
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.key.toLowerCase());
      if (e.key === ' ' && this.root.classList.contains('active')) {
        e.preventDefault();
        this._airBoost();
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });

    this.root.querySelector('[data-el="reset"]').addEventListener('click', () => this.reset());
    this.root.querySelector('[data-el="boost"]').addEventListener('click', () => this._airBoost());
    this.btnUndo.addEventListener('click', () => this.undo());

    this.canvas.addEventListener('pointerdown', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const wx = e.clientX - rect.left + this.camX;
      const wy = e.clientY - rect.top;
      this.undoStack.push({ x: this.hero.x, y: this.hero.y, vx: this.hero.vx, vy: this.hero.vy });
      if (this.undoStack.length > 20) this.undoStack.shift();
      this.btnUndo.disabled = false;

      const len = Math.max(60, Math.hypot(wx - this.hero.x, wy - this.hero.y));
      this.rope = { ax: wx, ay: wy, len };
      sfx.rotate();
    });

    window.addEventListener('pointerup', () => {
      this.rope = null;
    });
  }

  _resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const dpr = window.devicePixelRatio || 1;
    this.viewW = rect.width;
    this.viewH = rect.height;
    this.canvas.width = Math.floor(rect.width * dpr);
    this.canvas.height = Math.floor(rect.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  onShow() {
    this._resize();
  }

  reset() {
    this._resize();
    this.hero = { x: 140, y: 160, vx: 3.5, vy: 0, r: 16 };
    this.camX = 0;
    this.rope = null;
    this.undoStack = [];
    this.particles = [];
    this.completedOnce = false;

    const bColors = ['#ff2e93', '#ffe600', '#00e676'];
    this.buildings = [];
    for (let i = 0; i < 18; i++) {
      const bw = 95 + (i % 3) * 28;
      const bh = 130 + ((i * 53) % 170);
      this.buildings.push({
        x: i * 175,
        w: bw,
        h: bh,
        color: bColors[i % bColors.length],
      });
    }

    const labels = ['DEADLINE', 'SPAM', 'MONDAY', 'BUG', 'MEETING', 'PANIC'];
    this.drones = labels.map((label, i) => ({
      label,
      x: 340 + i * 330,
      y: 120 + (i % 2) * 85,
      r: 24,
      undone: false,
    }));

    this._syncUI();
  }

  _airBoost() {
    this.hero.vy -= 6.5;
    this.hero.vx += 3.2;
    this._spawnSparks(this.hero.x, this.hero.y, '#00e676', 8);
    sfx.rotate();
  }

  undo() {
    if (this.undoStack.length === 0) return;
    const prev = this.undoStack.pop();
    this.hero.x = prev.x;
    this.hero.y = prev.y;
    this.hero.vx = prev.vx;
    this.hero.vy = prev.vy;
    this.rope = null;
    sfx.snap();
    this._syncUI();
  }

  _spawnSparks(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 2 + Math.random() * 5;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 32,
        color,
      });
    }
  }

  _syncUI() {
    const done = this.drones.filter((d) => d.undone).length;
    const total = this.drones.length;
    this.elDrones.textContent = `${done}/${total}`;
    this.btnUndo.disabled = this.undoStack.length === 0;

    if (done === total) {
      this.elHint.textContent = 'City saved! All 6 Stress Drones undone in mid-air!';
      if (!this.completedOnce) {
        this.completedOnce = true;
        this.onComplete?.();
      }
    } else {
      this.elHint.textContent = 'Hold Click / Touch anywhere above to shoot a rope & swing! Hit all 6 Stress Drones.';
    }
  }

  _loop() {
    requestAnimationFrame((t) => this._loop(t));
    if (!this.viewW || !this.viewH || !this.root.classList.contains('active')) return;

    const h = this.hero;
    // Gravity
    h.vy += 0.34;

    if (this.keys.has('a') || this.keys.has('arrowleft')) h.vx -= 0.25;
    if (this.keys.has('d') || this.keys.has('arrowright')) h.vx += 0.25;

    h.x += h.vx;
    h.y += h.vy;

    // Pendulum rope constraint
    if (this.rope) {
      const dx = h.x - this.rope.ax;
      const dy = h.y - this.rope.ay;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist > this.rope.len) {
        const nx = dx / dist;
        const ny = dy / dist;
        h.x = this.rope.ax + nx * this.rope.len;
        h.y = this.rope.ay + ny * this.rope.len;
        // Remove outward radial velocity
        const dot = h.vx * nx + h.vy * ny;
        if (dot > 0) {
          h.vx -= dot * nx;
          h.vy -= dot * ny;
        }
        h.vx *= 0.995;
        h.vy *= 0.995;
      }
    }

    // Floor bounce / fall rescue
    if (h.y > this.viewH - 22) {
      h.y = this.viewH - 22;
      h.vy = -Math.abs(h.vy) * 0.55 - 2;
    }
    if (h.y < 20) {
      h.y = 20;
      h.vy = Math.abs(h.vy) * 0.3;
    }

    // Check Stress Drone collisions
    for (const d of this.drones) {
      if (!d.undone && Math.hypot(h.x - d.x, h.y - d.y) < h.r + d.r + 6) {
        d.undone = true;
        this._spawnSparks(d.x, d.y, '#ffe600', 14);
        sfx.snap();
        this._syncUI();
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    this.camX += (h.x - this.viewW * 0.35 - this.camX) * 0.1;
    this.elSpeed.textContent = String(Math.round(Math.hypot(h.vx, h.vy) * 10));

    this._render();
  }

  _render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.viewW, this.viewH);

    ctx.save();
    ctx.translate(-this.camX, 0);

    // Buildings
    for (const b of this.buildings) {
      if (b.x + b.w < this.camX - 50 || b.x > this.camX + this.viewW + 50) continue;
      const by = this.viewH - b.h;
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, by, b.w, b.h);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      for (let wy = by + 16; wy < this.viewH - 24; wy += 24) {
        for (let wx = b.x + 12; wx < b.x + b.w - 18; wx += 22) {
          ctx.fillRect(wx, wy, 10, 14);
        }
      }
    }

    // Rope line
    if (this.rope) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(this.hero.x, this.hero.y);
      ctx.lineTo(this.rope.ax, this.rope.ay);
      ctx.stroke();

      ctx.fillStyle = '#ffe600';
      ctx.beginPath();
      ctx.arc(this.rope.ax, this.rope.ay, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Stress Drones
    for (const d of this.drones) {
      if (d.undone) continue;
      ctx.fillStyle = '#ff2e93';
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe600';
      ctx.font = '900 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(d.label, d.x, d.y + 4);
    }

    // Particles
    for (const p of this.particles) {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.life / 32;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Rope Hero
    ctx.fillStyle = '#00e676';
    ctx.beginPath();
    ctx.arc(this.hero.x, this.hero.y, this.hero.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(this.hero.x + 5, this.hero.y - 4, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
