import { sfx } from '../audio.js';

const DARK_PATTERNS = [
  { id: 'cookie', title: '🍪 Cookie Consent Wall', text: 'We value your privacy! Click "Accept" to share your soul with 9,412 partners.', btn: 'Smash Cookie Banner' },
  { id: 'newsletter', title: '📩 Wait! Before You Leave!', text: 'Enter your email for 0.5% off and 47 daily spam emails.', btn: 'Yeet Newsletter' },
  { id: 'notif', title: '🔔 Allow Notifications?', text: 'Can we scream at you at 3 AM about deals you do not want?', btn: 'Block Forever' },
  { id: 'autoplay', title: '📢 Autoplay Video Ad (100% Vol)', text: 'Loud unmutable car commercial playing in the corner.', btn: 'Mute & Destroy' },
  { id: 'chatbot', title: '🤖 Clippy AI Support', text: '"Hi!! Need help?!" (Covers the exact button you wanted to click.)', btn: 'Close Bot' },
  { id: 'paywall', title: '🔒 1 Free Article Remaining', text: 'Create a 19-character password with 1 hieroglyph to read.', btn: 'Undo Paywall' },
];

export class UndoUIHellGame {
  constructor(root, onComplete) {
    this.root = root;
    this.onComplete = onComplete;
    this.closed = [];
    this.undoStack = [];
    this._renderShell();
    this.reset();
  }

  _renderShell() {
    this.root.innerHTML = `
      <div class="sub-hud">
        <div class="phase-pill">
          <span class="phase-step active">Smash annoying website dark patterns • Ctrl+Z to suffer again</span>
        </div>
        <div class="stats-group">
          <div class="stat-box">
            <span class="stat-label">Sanity</span>
            <span class="stat-value" data-el="sanity">0%</span>
          </div>
          <div class="stat-box">
            <span class="stat-label">Popups</span>
            <span class="stat-value" data-el="left">6</span>
          </div>
        </div>
      </div>

      <div class="mini-stage">
        <p class="sarcasm-quote" data-el="quip">Every modern website in 2026. Undo these popups to reclaim your screen.</p>

        <div class="meter-wrap">
          <div class="meter-head">
            <span>BROWSER SANITY</span>
            <span data-el="meterLabel">0% (Unusable)</span>
          </div>
          <div class="meter-bar">
            <div class="meter-fill" data-el="meterFill" style="width:0%; background:#ef4444;"></div>
          </div>
        </div>

        <div class="inbox-grid" data-el="grid"></div>
      </div>

      <footer class="control-dock">
        <div class="dock-left">
          <button class="btn btn-secondary" data-el="reset">↺ Reload Dark Patterns</button>
        </div>
        <div class="dock-center">
          <button class="btn btn-danger btn-cta" data-el="adblock">🛡 Enable Rage AdBlocker (Destroy All)</button>
        </div>
        <div class="dock-right">
          <button class="btn btn-gold" data-el="undo" disabled>↩ Ctrl+Z (Bring Popup Back)</button>
        </div>
      </footer>
    `;

    this.elGrid = this.root.querySelector('[data-el="grid"]');
    this.elSanity = this.root.querySelector('[data-el="sanity"]');
    this.elLeft = this.root.querySelector('[data-el="left"]');
    this.elQuip = this.root.querySelector('[data-el="quip"]');
    this.elMeterFill = this.root.querySelector('[data-el="meterFill"]');
    this.elMeterLabel = this.root.querySelector('[data-el="meterLabel"]');
    this.btnUndo = this.root.querySelector('[data-el="undo"]');

    this.root.querySelector('[data-el="reset"]').addEventListener('click', () => this.reset());
    this.root.querySelector('[data-el="adblock"]').addEventListener('click', () => this._destroyAll());
    this.btnUndo.addEventListener('click', () => this.undo());
  }

  reset() {
    this.closed = DARK_PATTERNS.map(() => false);
    this.undoStack = [];
    this._sync();
  }

  _closeOne(i) {
    if (this.closed[i]) return;
    this.undoStack.push([...this.closed]);
    this.closed[i] = true;
    sfx.slice();
    this._sync();
  }

  _destroyAll() {
    if (this.closed.every(Boolean)) return;
    this.undoStack.push([...this.closed]);
    this.closed = this.closed.map(() => true);
    sfx.victory();
    this._sync();
  }

  undo() {
    if (this.undoStack.length === 0) return;
    this.closed = this.undoStack.pop();
    sfx.snap();
    this._sync();
  }

  _sync() {
    this.elGrid.innerHTML = '';
    DARK_PATTERNS.forEach((dp, i) => {
      const isGone = this.closed[i];
      const card = document.createElement('div');
      card.className = `mail-card ${isGone ? 'shredded' : ''}`;
      card.innerHTML = `
        <span class="mail-tag ${isGone ? 'tag-keep' : 'tag-spam'}">${isGone ? 'DESTROYED' : 'DARK PATTERN'}</span>
        <div class="mail-subject"></div>
        <div class="mail-body"></div>
        ${isGone ? '' : `<button class="btn btn-danger" style="margin-top:6px; font-size:12px;">${dp.btn}</button>`}
      `;
      card.querySelector('.mail-subject').textContent = dp.title;
      card.querySelector('.mail-body').textContent = isGone
        ? 'Popup obliterated. You can actually read the page now.'
        : dp.text;
      card.addEventListener('click', () => this._closeOne(i));
      this.elGrid.appendChild(card);
    });

    const closedCount = this.closed.filter(Boolean).length;
    const total = DARK_PATTERNS.length;
    const pct = Math.round((closedCount / total) * 100);

    this.elSanity.textContent = `${pct}%`;
    this.elLeft.textContent = String(total - closedCount);
    this.btnUndo.disabled = this.undoStack.length === 0;

    this.elMeterFill.style.width = `${pct}%`;
    this.elMeterFill.style.background = pct === 100 ? '#22c55e' : pct >= 50 ? '#38bdf8' : '#ef4444';
    this.elMeterLabel.textContent =
      pct === 100 ? '100% (Pure Bliss ✨)' : pct === 0 ? '0% (Unusable)' : `${pct}%`;

    this.elQuip.textContent =
      pct === 100
        ? 'All dark patterns eliminated! Hit Ctrl+Z if you weirdly miss being tracked.'
        : 'Every modern website in 2026. Undo these popups to reclaim your screen.';

    if (pct === 100) this.onComplete?.();
  }
}
