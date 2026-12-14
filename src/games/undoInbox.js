import { sfx } from '../audio.js';

const MAILS = [
  { tag: 'Meeting', keep: false, subject: 'Quick 5-min sync (booked for 45 mins)', body: 'No agenda attached. Just vibes and screen sharing.' },
  { tag: 'Urgent', keep: false, subject: 'URGENT: Pls fix before EOD (sent at 4:58 PM)', body: 'Also we changed all the requirements again.' },
  { tag: 'Money', keep: true, subject: 'Direct Deposit: Your Paycheck Arrived', body: 'Actual real currency for your survival. Do not shred.' },
  { tag: 'Reply-All', keep: false, subject: 'RE: RE: RE: Please remove me from this list', body: '42 people replying all to ask everyone to stop replying all.' },
  { tag: 'Food', keep: true, subject: 'Free Pizza in the Kitchen', body: 'Hot cheese. Zero meetings required.' },
  { tag: 'Calendar', keep: false, subject: 'Mandatory Fun: Virtual Icebreaker', body: 'Tell us two truths and a lie while your coffee gets cold.' },
];

export class UndoInboxGame {
  constructor(root, onComplete) {
    this.root = root;
    this.onComplete = onComplete;
    this.shredded = [];
    this.undoStack = [];
    this._renderShell();
    this.reset();
  }

  _renderShell() {
    this.root.innerHTML = `
      <div class="sub-hud">
        <div class="phase-pill">
          <span class="phase-step active">Click annoying emails to shred them • Ctrl+Z if you shredded your paycheck</span>
        </div>
        <div class="stats-group">
          <div class="stat-box">
            <span class="stat-label">Shredded</span>
            <span class="stat-value" id="inShredded">0/6</span>
          </div>
          <div class="stat-box">
            <span class="stat-label">Regret</span>
            <span class="stat-value" id="inRegret">0</span>
          </div>
        </div>
      </div>

      <div class="mini-stage">
        <p class="sarcasm-quote" id="inQuip">Shred the pointless meetings. Keep the paycheck and pizza. Hit Ctrl+Z when rage goes too far.</p>

        <div class="inbox-grid" id="inGrid"></div>
      </div>

      <footer class="control-dock">
        <div class="dock-left">
          <button class="btn btn-secondary" id="inReset">↺ Refill Inbox</button>
        </div>
        <div class="dock-center">
          <button class="btn btn-danger btn-cta" id="inShredAll">🗑 Shred Everything (Pure Rage)</button>
        </div>
        <div class="dock-right">
          <button class="btn btn-gold" id="inUndo" disabled>↩ Ctrl+Z (Un-shred)</button>
        </div>
      </footer>
    `;

    this.elGrid = this.root.querySelector('#inGrid');
    this.elQuip = this.root.querySelector('#inQuip');
    this.elShredded = this.root.querySelector('#inShredded');
    this.elRegret = this.root.querySelector('#inRegret');
    this.btnUndo = this.root.querySelector('#inUndo');

    this.root.querySelector('#inReset').addEventListener('click', () => this.reset());
    this.root.querySelector('#inShredAll').addEventListener('click', () => this._shredAll());
    this.btnUndo.addEventListener('click', () => this.undo());
  }

  reset() {
    this.shredded = MAILS.map(() => false);
    this.undoStack = [];
    this._sync();
  }

  _shred(i) {
    if (this.shredded[i]) return;
    this.undoStack.push([...this.shredded]);
    this.shredded[i] = true;
    sfx.slice();
    this._sync();
  }

  _shredAll() {
    if (this.shredded.every(Boolean)) return;
    this.undoStack.push([...this.shredded]);
    this.shredded = this.shredded.map(() => true);
    sfx.scatter();
    this._sync();
  }

  undo() {
    if (this.undoStack.length === 0) return;
    this.shredded = this.undoStack.pop();
    sfx.snap();
    this._sync();
  }

  _sync() {
    this.elGrid.innerHTML = '';
    MAILS.forEach((m, i) => {
      const isGone = this.shredded[i];
      const card = document.createElement('div');
      card.className = `mail-card ${isGone ? 'shredded' : ''}`;
      card.innerHTML = `
        <span class="mail-tag ${m.keep ? 'tag-keep' : 'tag-spam'}">${isGone ? 'SHREDDED' : m.tag}</span>
        <div class="mail-subject"></div>
        <div class="mail-body"></div>
      `;
      card.querySelector('.mail-subject').textContent = m.subject;
      card.querySelector('.mail-body').textContent = isGone
        ? 'Reduced to digital confetti. Hit Ctrl+Z if you miss it.'
        : m.body;
      card.addEventListener('click', () => this._shred(i));
      this.elGrid.appendChild(card);
    });

    const totalShredded = this.shredded.filter(Boolean).length;
    const regretCount = MAILS.filter((m, i) => m.keep && this.shredded[i]).length;
    const spamLeft = MAILS.filter((m, i) => !m.keep && !this.shredded[i]).length;

    this.elShredded.textContent = `${totalShredded}/${MAILS.length}`;
    this.elRegret.textContent = String(regretCount);
    this.btnUndo.disabled = this.undoStack.length === 0;

    if (regretCount > 0) {
      this.elQuip.textContent = 'Uh oh. You just shredded your paycheck or free pizza in blind rage. Smash Ctrl+Z!';
    } else if (spamLeft === 0) {
      this.elQuip.textContent = 'Inbox Zero achieved! Zero meetings, paycheck intact. Peak inner peace.';
      this.onComplete?.();
    } else {
      this.elQuip.textContent = 'Shred the pointless meetings. Keep the paycheck and pizza. Hit Ctrl+Z when rage goes too far.';
    }
  }
}
