import { sfx } from '../audio.js';

/**
 * Relaxing Ball: Gently squish, drag, or breathe with the soft orb
 * to unravel floating tension knots into calm ripples.
 */
export class UndoRelaxBallGame {
  constructor(root, onComplete) {
    this.root = root;
    this.onComplete = onComplete;
    this.knots = [];
    this.ripples = [];
    this.undoStack = [];
    this.orb = { x: 0, y: 0, r: 78, squishX: 1, squishY: 1, dragging: false };
    this.breathePhase = 0;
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
          <span class="phase-step active">Hold &amp; squish the orb or touch floating knots to gently undo tension</span>
        </div>
        <div class="stats-group">
          <div class="stat-box">
            <span class="stat-label">Calm</span>
            <span class="stat-value" data-el="calm">0%</span>
          </div>
          <div class="stat-box">
            <span class="stat-label">Breath</span>
            <span class="stat-value" data-el="breath">Inhale</span>
          </div>
        </div>
      </div>

      <div class="workbench-wrap">
        <canvas data-el="canvas"></canvas>
        <div class="hint-banner" data-el="hint">
          Press &amp; drag the soft orb gently—or tap the tension knots to unravel them.
        </div>
      </div>

      <footer class="control-dock">
        <div class="dock-left">
          <button class="btn btn-secondary" data-el="reset">↺ Fresh Breath</button>
        </div>
        <div class="dock-center">
          <button class="btn btn-primary btn-cta" data-el="pulse">🫧 Gentle Exhale Pulse</button>
        </div>
        <div class="dock-right">
          <button class="btn btn-gold" data-el="undo" disabled>↩ Ctrl+Z (Undo)</button>
        </div>
      </footer>
    `;

    this.canvas = this.root.querySelector('[data-el="canvas"]');
    this.ctx = this.canvas.getContext('2d');
    this.elCalm = this.root.querySelector('[data-el="calm"]');
    this.elBreath = this.root.querySelector('[data-el="breath"]');
    this.elHint = this.root.querySelector('[data-el="hint"]');
    this.btnUndo = this.root.querySelector('[data-el="undo"]');
  }

  _bindEvents() {
    window.addEventListener('resize', () => this._resize());
    this.root.querySelector('[data-el="reset"]').addEventListener('click', () => this.reset());
    this.root.querySelector('[data-el="pulse"]').addEventListener('click', () => this._exhalePulse());
    this.btnUndo.addEventListener('click', () => this.undo());

    this.canvas.addEventListener('pointerdown', (e) => {
      const pt = this._coords(e);
      // Check if user tapped a knot
      for (let i = 0; i < this.knots.length; i++) {
        const k = this.knots[i];
        if (!k.undone && Math.hypot(pt.x - k.x, pt.y - k.y) <= k.r + 14) {
          this._undoKnot(i);
          return;
        }
      }
      // Otherwise squish/drag the orb
      if (Math.hypot(pt.x - this.orb.x, pt.y - this.orb.y) <= this.orb.r + 25) {
        this.orb.dragging = true;
        this.orb.squishX = 1.22;
        this.orb.squishY = 0.82;
        this._spawnRipple(this.orb.x, this.orb.y, '#ff7aa8');
        sfx.rotate();
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.orb.dragging) return;
      const pt = this._coords(e);
      this.orb.x = Math.max(80, Math.min(this.viewW - 80, pt.x));
      this.orb.y = Math.max(80, Math.min(this.viewH - 80, pt.y));
      this.orb.squishX = 1.15;
      this.orb.squishY = 0.86;

      // Gently unravel any knot the orb touches
      this.knots.forEach((k, i) => {
        if (!k.undone && Math.hypot(this.orb.x - k.x, this.orb.y - k.y) < this.orb.r + k.r) {
          this._undoKnot(i);
        }
      });
    });

    window.addEventListener('pointerup', () => {
      this.orb.dragging = false;
    });
  }

  _coords(e) {
    const rect = this.canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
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
    if (this.orb.x === 0 && this.orb.y === 0) {
      this.orb.x = this.viewW * 0.5;
      this.orb.y = this.viewH * 0.5;
    }
  }

  onShow() {
    this._resize();
    if (this.knots.length === 0) this.reset();
  }

  reset() {
    this._resize();
    const w = this.viewW || 640;
    const h = this.viewH || 420;
    this.orb.x = w * 0.5;
    this.orb.y = h * 0.5;
    this.undoStack = [];
    this.ripples = [];
    this.completedOnce = false;

    const labels = ['Tight Shoulders', 'Fast Heartbeat', 'Screen Fatigue', 'Rush Mode', 'Heavy Sigh', 'Overwhelm'];
    this.knots = labels.map((label, i) => {
      const ang = (i / labels.length) * Math.PI * 2;
      const dist = Math.min(w, h) * 0.32;
      return {
        label,
        x: w * 0.5 + Math.cos(ang) * dist,
        y: h * 0.5 + Math.sin(ang) * dist,
        r: 26,
        phase: i * 1.1,
        undone: false,
      };
    });
    this._syncUI();
  }

  _undoKnot(i) {
    if (this.knots[i].undone) return;
    this.undoStack.push(this.knots.map((k) => k.undone));
    this.knots[i].undone = true;
    this._spawnRipple(this.knots[i].x, this.knots[i].y, '#1d4ed8');
    sfx.snap();
    this._syncUI();
  }

  _exhalePulse() {
    const nextIdx = this.knots.findIndex((k) => !k.undone);
    this._spawnRipple(this.orb.x, this.orb.y, '#ff7aa8');
    this.orb.squishX = 1.24;
    this.orb.squishY = 1.24;
    if (nextIdx !== -1) {
      this._undoKnot(nextIdx);
    } else {
      sfx.rotate();
    }
  }

  undo() {
    if (this.undoStack.length === 0) return;
    const prev = this.undoStack.pop();
    this.knots.forEach((k, i) => {
      k.undone = prev[i];
    });
    sfx.rotate();
    this._syncUI();
  }

  _spawnRipple(x, y, color) {
    this.ripples.push({ x, y, r: 20, alpha: 0.9, color });
  }

  _syncUI() {
    const total = this.knots.length || 1;
    const done = this.knots.filter((k) => k.undone).length;
    const pct = Math.round((done / total) * 100);
    this.elCalm.textContent = `${pct}%`;
    this.btnUndo.disabled = this.undoStack.length === 0;

    if (pct === 100) {
      this.elHint.textContent = 'All tension knots unraveled. Take one slow breath.';
      if (!this.completedOnce) {
        this.completedOnce = true;
        this.onComplete?.();
      }
    } else {
      this.elHint.textContent = 'Press & drag the soft orb gently—or tap the tension knots to unravel them.';
    }
  }

  _loop(now) {
    this.breathePhase = (now / 1000) % 8; // 8-second calm cycle
    if (this.elBreath) {
      this.elBreath.textContent =
        this.breathePhase < 3.5 ? 'Inhale' : this.breathePhase < 4.8 ? 'Hold' : 'Exhale';
    }

    // Spring orb squish back to 1
    this.orb.squishX += (1 - this.orb.squishX) * 0.12;
    this.orb.squishY += (1 - this.orb.squishY) * 0.12;

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.r += 2.2;
      rp.alpha -= 0.018;
      if (rp.alpha <= 0) this.ripples.splice(i, 1);
    }

    this._render(now / 1000);
    requestAnimationFrame((t) => this._loop(t));
  }

  _render(t) {
    if (!this.viewW || !this.viewH) return;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.viewW, this.viewH);

    // Breathing guide halo
    const breathScale = 1 + Math.sin((t / 8) * Math.PI * 2) * 0.16;
    ctx.save();
    ctx.strokeStyle = 'rgba(29, 78, 216, 0.25)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(this.orb.x, this.orb.y, this.orb.r * 1.45 * breathScale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Ripples
    for (const rp of this.ripples) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, rp.alpha);
      ctx.strokeStyle = rp.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Floating tension knots
    for (const k of this.knots) {
      if (k.undone) continue;
      const bobY = k.y + Math.sin(t * 1.8 + k.phase) * 6;
      ctx.save();
      ctx.fillStyle = '#ffd43b';
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#09090b';
      ctx.shadowOffsetX = 3;
      ctx.shadowOffsetY = 3;
      ctx.beginPath();
      ctx.arc(k.x, bobY, k.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#09090b';
      ctx.font = '800 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(k.label, k.x, bobY + k.r + 15);
      ctx.restore();
    }

    // Soft Neobrutalist Relaxing Ball
    ctx.save();
    ctx.translate(this.orb.x, this.orb.y);
    ctx.scale(this.orb.squishX * breathScale * 0.96, this.orb.squishY * breathScale * 0.96);

    ctx.shadowColor = '#09090b';
    ctx.shadowOffsetX = 6;
    ctx.shadowOffsetY = 6;
    const grad = ctx.createRadialGradient(-20, -20, 10, 0, 0, this.orb.r);
    grad.addColorStop(0, '#ffd6e5');
    grad.addColorStop(0.6, '#ff7aa8');
    grad.addColorStop(1, '#1d4ed8');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, this.orb.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SQUISH ME', 0, 5);
    ctx.restore();
  }
}
