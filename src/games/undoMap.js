import { sfx } from '../audio.js';

const MAP_PINS = [
  { id: 'traffic', x: 24, y: 34, icon: '🚗', tag: '+45 MIN', title: 'Bumper-to-Bumper Traffic', body: 'Everyone forgot how to merge.', keep: false },
  { id: 'toll', x: 46, y: 24, icon: '💸', tag: '$14.50', title: 'Surprise Toll Booth', body: 'Pay money to sit on concrete.', keep: false },
  { id: 'construction', x: 64, y: 52, icon: '🚧', tag: '2018–??', title: 'Eternal Construction', body: '3 cones, 0 workers since 2018.', keep: false },
  { id: 'speedtrap', x: 38, y: 68, icon: '🚓', tag: 'TRAP', title: 'Speed Trap Behind Billboard', body: 'Limit dropped from 65 to 25 for 10 feet.', keep: false },
  { id: 'coworker', x: 76, y: 30, icon: '👋', tag: 'AWKWARD', title: 'Coworker Walking Dog', body: 'Risk of forced small talk.', keep: false },
  { id: 'dest', x: 84, y: 74, icon: '🌮', tag: 'KEEP', title: 'Actual Destination (Tacos)', body: 'Do NOT delete where you are going.', keep: true },
];

export class UndoMapGame {
  constructor(root, onComplete) {
    this.root = root;
    this.onComplete = onComplete;
    this.removed = [];
    this.undoStack = [];
    this._renderShell();
    this.reset();
  }

  _renderShell() {
    this.root.innerHTML = `
      <div class="sub-hud">
        <div class="phase-pill">
          <span class="phase-step active">Click traffic &amp; hazards on the map to undo them • Ctrl+Z if you delete your destination</span>
        </div>
        <div class="stats-group">
          <div class="stat-box">
            <span class="stat-label">ETA</span>
            <span class="stat-value" data-el="eta">1h 48m</span>
          </div>
          <div class="stat-box">
            <span class="stat-label">Cleared</span>
            <span class="stat-value" data-el="cleared">0/5</span>
          </div>
        </div>
      </div>

      <div class="mini-stage">
        <p class="sarcasm-quote" data-el="quip">Your GPS picked the worst possible route. Undo the hazards on the map.</p>

        <div class="map-board" data-el="board">
          <svg class="map-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <!-- City blocks / park / river -->
            <path d="M0,78 Q35,62 65,82 T100,68 L100,100 L0,100 Z" fill="rgba(14, 165, 233, 0.14)" />
            <rect x="8" y="10" width="22" height="18" rx="2" fill="rgba(34, 197, 94, 0.08)" />
            <rect x="52" y="64" width="18" height="16" rx="2" fill="rgba(34, 197, 94, 0.08)" />
            <!-- Grid streets -->
            <path d="M0,34 H100 M0,52 H100 M0,70 H100 M24,0 V100 M46,0 V100 M74,0 V100" stroke="rgba(148, 163, 184, 0.14)" stroke-width="0.8" />
            <!-- Active GPS route -->
            <path data-el="route" d="M10,20 L24,34 L46,24 L64,52 L38,68 L84,74" fill="none" stroke="#ef4444" stroke-width="2" stroke-dasharray="3 2" stroke-linecap="round" />
          </svg>
          <div class="map-origin">📍 YOU</div>
          <div class="map-pins" data-el="pins"></div>
        </div>
      </div>

      <footer class="control-dock">
        <div class="dock-left">
          <button class="btn btn-secondary" data-el="reset">↺ Reset Traffic</button>
        </div>
        <div class="dock-center">
          <button class="btn btn-danger btn-cta" data-el="clearAll">🛸 Clear All Roads</button>
        </div>
        <div class="dock-right">
          <button class="btn btn-gold" data-el="undo" disabled>↩ Ctrl+Z (Undo)</button>
        </div>
      </footer>
    `;

    this.elPins = this.root.querySelector('[data-el="pins"]');
    this.elRoute = this.root.querySelector('[data-el="route"]');
    this.elEta = this.root.querySelector('[data-el="eta"]');
    this.elCleared = this.root.querySelector('[data-el="cleared"]');
    this.elQuip = this.root.querySelector('[data-el="quip"]');
    this.btnUndo = this.root.querySelector('[data-el="undo"]');

    this.root.querySelector('[data-el="reset"]').addEventListener('click', () => this.reset());
    this.root.querySelector('[data-el="clearAll"]').addEventListener('click', () => this._clearAll());
    this.btnUndo.addEventListener('click', () => this.undo());
  }

  reset() {
    this.removed = MAP_PINS.map(() => false);
    this.undoStack = [];
    this._sync();
  }

  _removePin(i) {
    if (this.removed[i]) return;
    this.undoStack.push([...this.removed]);
    this.removed[i] = true;
    sfx.slice();
    this._sync();
  }

  _clearAll() {
    if (this.removed.every(Boolean)) return;
    this.undoStack.push([...this.removed]);
    this.removed = this.removed.map(() => true);
    sfx.scatter();
    this._sync();
  }

  undo() {
    if (this.undoStack.length === 0) return;
    this.removed = this.undoStack.pop();
    sfx.snap();
    this._sync();
  }

  _sync() {
    this.elPins.innerHTML = '';
    MAP_PINS.forEach((pin, i) => {
      const isGone = this.removed[i];
      const btn = document.createElement('button');
      btn.className = `map-pin ${pin.keep ? 'pin-keep' : 'pin-hazard'} ${isGone ? 'gone' : ''}`;
      btn.style.left = `${pin.x}%`;
      btn.style.top = `${pin.y}%`;
      btn.title = `${pin.title} — ${pin.body}`;
      btn.innerHTML = `
        <span class="pin-icon">${isGone ? '✓' : pin.icon}</span>
        <span class="pin-label">${isGone ? 'UNDONE' : pin.title}</span>
      `;
      btn.addEventListener('click', () => this._removePin(i));
      this.elPins.appendChild(btn);
    });

    const hazardsTotal = MAP_PINS.filter((p) => !p.keep).length;
    const hazardsGone = MAP_PINS.filter((p, i) => !p.keep && this.removed[i]).length;
    const destGone = MAP_PINS.some((p, i) => p.keep && this.removed[i]);

    this.elCleared.textContent = `${hazardsGone}/${hazardsTotal}`;
    this.btnUndo.disabled = this.undoStack.length === 0;

    if (destGone) {
      this.elEta.textContent = '∞ (Ocean)';
      this.elRoute.setAttribute('stroke', '#94a3b8');
      this.elRoute.setAttribute('d', 'M10,20 L50,92');
      this.elQuip.textContent = 'You deleted your destination! GPS is now routing you into the ocean. Hit Ctrl+Z!';
    } else {
      const minsLeft = Math.max(6, 108 - hazardsGone * 20);
      this.elEta.textContent = minsLeft >= 60 ? `1h ${minsLeft - 60}m` : `${minsLeft}m`;
      this.elRoute.setAttribute(
        'stroke',
        hazardsGone === hazardsTotal ? '#22c55e' : hazardsGone >= 2 ? '#f59e0b' : '#ef4444'
      );
      this.elRoute.setAttribute(
        'd',
        hazardsGone === hazardsTotal
          ? 'M10,20 L84,74'
          : 'M10,20 L24,34 L46,24 L64,52 L38,68 L84,74'
      );

      if (hazardsGone === hazardsTotal) {
        this.elQuip.textContent = 'Straight line unlocked! Zero traffic, zero tolls, pure taco speed.';
        this.onComplete?.();
      } else {
        this.elQuip.textContent = 'Your GPS picked the worst possible route. Undo the hazards on the map.';
      }
    }
  }
}
