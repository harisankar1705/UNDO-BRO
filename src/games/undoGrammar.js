import { sfx } from '../audio.js';

const SENTENCES = [
  {
    context: 'Corporate Email #402 — Passive-Aggressive Edition',
    tokens: [
      { base: 'Per my previous email,', tiers: ['As I literally just said,', 'READ. THE. EMAIL.', '👀📖💢'] },
      { base: 'let us', tiers: ['we gotta', 'pls dont make me', 'bruh'] },
      { base: 'synergize', tiers: ['smash together', 'duct-tape', 'yeet'] },
      { base: 'our core competencies', tiers: ['whatever we do here', 'our 2 brain cells', '✨vibes✨'] },
      { base: 'at your earliest convenience.', tiers: ['when you feel like it.', 'RIGHT NOW.', '⏰🔥'] },
    ],
  },
  {
    context: 'Monday 8:59 AM — Fake Politeness',
    tokens: [
      { base: 'I hope this message', tiers: ['I pray this ping', 'Ignore this if u want', '📧'] },
      { base: 'finds you well', tiers: ['finds you awake', 'doesnt ruin ur day', '💀'] },
      { base: 'during this', tiers: ['in this', 'inside this', 'uhh'] },
      { base: 'unprecedented', tiers: ['totally normal chaotic', 'dumpster-fire', '🔥🔥🔥'] },
      { base: 'fiscal quarter.', tiers: ['month of suffering.', 'money-time.', '💸'] },
    ],
  },
  {
    context: 'Slack Thread — "Quick Question"',
    tokens: [
      { base: 'Kindly', tiers: ['Please', 'Do it or else', '🙏😤'] },
      { base: 'do the needful', tiers: ['do the thing', 'press the button', '👉🔘'] },
      { base: 'and circle back', tiers: ['and yell at me', 'and boomerang', '🪃'] },
      { base: 'once you have bandwidth', tiers: ['when ur brain works', 'when u stop procrastinating', '🧠💤'] },
      { base: 'to align.', tiers: ['to agree with me.', 'to nod.', '🤝💥'] },
    ],
  },
  {
    context: 'Formal Essay — Overly Fancy',
    tokens: [
      { base: 'Whomsoever', tiers: ['Whoever', 'Any human', '🧍'] },
      { base: 'shall utilize', tiers: ['uses', 'touches', 'pokes'] },
      { base: 'the aforementioned', tiers: ['that', 'the cursed', 'that weird'] },
      { base: 'proactive deliverables', tiers: ['homework', 'stuff', '📦'] },
      { base: 'must be commended.', tiers: ['gets a cookie.', 'deserves a nap.', '🍪😴'] },
    ],
  },
];

const QUIPS = [
  'Click any polite word to aggressively undo its grammar.',
  'Nice. An English professor just felt a disturbance in the force.',
  'HR has entered the chat. Keep clicking.',
  'Grammar status: legally unrecognizable. Stress level: dropping.',
  'Peak caveman achieved. Hit Ctrl+Z if you suddenly care about your job.',
];

export class UndoGrammarGame {
  constructor(root, onComplete) {
    this.root = root;
    this.onComplete = onComplete;
    this.reachedMaxChaos = false;
    this.sentenceIdx = 0;
    this.levels = [];
    this.undoStack = [];
    this._renderShell();
    this._loadSentence(0);
  }

  _renderShell() {
    this.root.innerHTML = `
      <div class="sub-hud">
        <div class="phase-pill">
          <span class="phase-step active">Click words to degrade grammar • Ctrl+Z to pretend nothing happened</span>
        </div>
        <div class="stats-group">
          <div class="stat-box">
            <span class="stat-label">Undone</span>
            <span class="stat-value" id="grUndone">0%</span>
          </div>
          <div class="stat-box">
            <span class="stat-label">History</span>
            <span class="stat-value" id="grHistory">0</span>
          </div>
        </div>
      </div>

      <div class="mini-stage">
        <p class="sarcasm-quote" id="grQuip">${QUIPS[0]}</p>

        <div class="meter-wrap">
          <div class="meter-head">
            <span>POLITENESS REMAINING</span>
            <span id="grMeterLabel">100% (Painfully Corporate)</span>
          </div>
          <div class="meter-bar">
            <div class="meter-fill" id="grMeterFill" style="width:100%; background:#22c55e;"></div>
          </div>
        </div>

        <div class="grammar-card" id="grCard">
          <div class="grammar-context" id="grContext"></div>
          <div class="word-cloud" id="grWords"></div>
        </div>
      </div>

      <footer class="control-dock">
        <div class="dock-left">
          <button class="btn btn-secondary" id="grPrev">← Prev</button>
          <button class="btn btn-secondary" id="grNext">Next Sentence →</button>
        </div>
        <div class="dock-center">
          <button class="btn btn-danger btn-cta" id="grSmash">💥 Ruin Random Word</button>
        </div>
        <div class="dock-right">
          <button class="btn btn-gold" id="grUndo" disabled>↩ Ctrl+Z (Undo)</button>
          <button class="btn btn-secondary" id="grUndoAll" disabled>⏪ Undo All</button>
        </div>
      </footer>
    `;

    this.elWords = this.root.querySelector('#grWords');
    this.elContext = this.root.querySelector('#grContext');
    this.elCard = this.root.querySelector('#grCard');
    this.elQuip = this.root.querySelector('#grQuip');
    this.elUndone = this.root.querySelector('#grUndone');
    this.elHistory = this.root.querySelector('#grHistory');
    this.elMeterFill = this.root.querySelector('#grMeterFill');
    this.elMeterLabel = this.root.querySelector('#grMeterLabel');
    this.btnUndo = this.root.querySelector('#grUndo');
    this.btnUndoAll = this.root.querySelector('#grUndoAll');

    this.root.querySelector('#grPrev').addEventListener('click', () => {
      this._loadSentence((this.sentenceIdx - 1 + SENTENCES.length) % SENTENCES.length);
    });
    this.root.querySelector('#grNext').addEventListener('click', () => {
      this._loadSentence((this.sentenceIdx + 1) % SENTENCES.length);
    });
    this.root.querySelector('#grSmash').addEventListener('click', () => this._smashRandom());
    this.btnUndo.addEventListener('click', () => this.undo());
    this.btnUndoAll.addEventListener('click', () => this._undoAll());
  }

  _loadSentence(idx) {
    this.sentenceIdx = idx;
    const s = SENTENCES[idx];
    this.levels = s.tokens.map(() => 0);
    this.undoStack = [];
    this.reachedMaxChaos = false;
    this.elContext.textContent = s.context;
    this._sync();
  }

  _smashWord(i) {
    if (this.levels[i] >= 3) return;
    this.undoStack.push([...this.levels]);
    this.levels[i]++;
    sfx.slice();
    this.elCard.classList.remove('shake');
    void this.elCard.offsetWidth;
    this.elCard.classList.add('shake');
    this._sync();
  }

  _smashRandom() {
    const candidates = this.levels
      .map((lvl, i) => (lvl < 3 ? i : -1))
      .filter((i) => i !== -1);
    if (candidates.length === 0) return;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    this._smashWord(pick);
  }

  undo() {
    if (this.undoStack.length === 0) return;
    this.levels = this.undoStack.pop();
    sfx.snap();
    this._sync();
  }

  _undoAll() {
    if (this.undoStack.length === 0) return;
    this.levels = this.levels.map(() => 0);
    this.undoStack = [];
    sfx.scatter();
    this._sync();
  }

  _sync() {
    const s = SENTENCES[this.sentenceIdx];
    this.elWords.innerHTML = '';
    s.tokens.forEach((tok, i) => {
      const lvl = this.levels[i];
      const btn = document.createElement('button');
      btn.className = `word-chip ${lvl > 0 ? `tier-${lvl}` : ''}`;
      btn.textContent = lvl === 0 ? tok.base : tok.tiers[lvl - 1];
      btn.title = lvl < 3 ? 'Click to undo grammar' : 'Max chaos reached';
      btn.addEventListener('click', () => this._smashWord(i));
      this.elWords.appendChild(btn);
    });

    const maxPts = s.tokens.length * 3;
    const curPts = this.levels.reduce((a, b) => a + b, 0);
    const chaosPct = Math.round((curPts / maxPts) * 100);
    const politePct = 100 - chaosPct;

    this.elUndone.textContent = `${chaosPct}%`;
    this.elHistory.textContent = String(this.undoStack.length);
    this.elMeterFill.style.width = `${politePct}%`;
    this.elMeterFill.style.background =
      politePct > 65 ? '#22c55e' : politePct > 30 ? '#f59e0b' : '#ef4444';
    this.elMeterLabel.textContent =
      politePct === 100
        ? '100% (Painfully Corporate)'
        : politePct === 0
          ? '0% (Pure Caveman Bliss)'
          : `${politePct}%`;

    const quipIdx = Math.min(QUIPS.length - 1, Math.floor((chaosPct / 100) * (QUIPS.length - 1)));
    this.elQuip.textContent = QUIPS[quipIdx];

    this.btnUndo.disabled = this.undoStack.length === 0;
    this.btnUndoAll.disabled = this.undoStack.length === 0;

    if (chaosPct === 100) this.reachedMaxChaos = true;
    if (politePct === 100 && this.reachedMaxChaos) {
      this.reachedMaxChaos = false;
      this.onComplete?.();
    }
  }
}
