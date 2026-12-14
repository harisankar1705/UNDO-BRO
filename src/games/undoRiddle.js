import { sfx } from '../audio.js';

const RIDDLES = [
  {
    q: 'I speak without a mouth and hear without ears. I have nobody, but I come alive with wind. What am I?',
    hint: 'Yell into a canyon and I will answer you.',
    options: ['A Shadow', 'An Echo', 'A Radio', 'A Cloud'],
    answer: 1,
    fact: 'Echoes reflect sound waves off surfaces—nature’s original audio delay.',
  },
  {
    q: 'The more you take away from me, the bigger I grow. What am I?',
    hint: 'Think about digging in the backyard.',
    options: ['A Debt', 'A Balloon', 'A Hole', 'A Secret'],
    answer: 2,
    fact: 'Removing dirt only expands the empty space!',
  },
  {
    q: 'I have cities, but no houses. I have mountains, but no trees. I have water, but no fish. What am I?',
    hint: 'You probably used one in Game #11.',
    options: ['A Dream', 'A Map', 'A Mirage', 'A Painting'],
    answer: 1,
    fact: 'Maps represent the world without holding any of its physical matter.',
  },
  {
    q: 'What has keys that open no locks, space but no room, and allows you to enter without going inside?',
    hint: 'You are probably looking at one right now.',
    options: ['A Piano', 'A Keyboard', 'A Jailer', 'A Diary'],
    answer: 1,
    fact: 'Spacebar, Enter, and Escape—every developer’s favorite room.',
  },
  {
    q: 'What goes up, never comes down, and makes you wiser every year?',
    hint: 'Birthday candles track it.',
    options: ['Inflation', 'Your Age', 'A Rocket', 'Smoke'],
    answer: 1,
    fact: 'Time only moves forward—which is why Undo buttons exist in software.',
  },
];

export class UndoRiddleGame {
  constructor(root, onComplete) {
    this.root = root;
    this.onComplete = onComplete;
    this.idx = 0;
    this.solved = [];
    this.hintShown = false;
    this.wrongGuesses = [];
    this.undoStack = [];
    this._renderShell();
    this.reset();
  }

  _renderShell() {
    this.root.innerHTML = `
      <div class="sub-hud">
        <div class="phase-pill">
          <span class="phase-step active">Tap the Knowledge Orb for a hint • Undo wrong guesses with Ctrl+Z</span>
        </div>
        <div class="stats-group">
          <div class="stat-box">
            <span class="stat-label">Solved</span>
            <span class="stat-value" data-el="solved">0/5</span>
          </div>
          <div class="stat-box">
            <span class="stat-label">Wisdom</span>
            <span class="stat-value" data-el="wisdom">0%</span>
          </div>
        </div>
      </div>

      <div class="mini-stage">
        <button class="knowledge-orb" data-el="orb" title="Click for a hint">
          <span class="orb-emoji">🔮</span>
          <span class="orb-sub" data-el="orbText">Tap Orb for Hint</span>
        </button>

        <div class="grammar-card" data-el="card">
          <div class="grammar-context" data-el="qNum">RIDDLE 1 OF 5</div>
          <p class="riddle-question" data-el="question"></p>
          <p class="riddle-hint hidden" data-el="hint"></p>
          <div class="riddle-options" data-el="options"></div>
          <p class="riddle-fact hidden" data-el="fact"></p>
        </div>
      </div>

      <footer class="control-dock">
        <div class="dock-left">
          <button class="btn btn-secondary" data-el="reset">↺ Restart Riddles</button>
        </div>
        <div class="dock-center">
          <button class="btn btn-primary btn-cta" data-el="next" disabled>Next Riddle →</button>
        </div>
        <div class="dock-right">
          <button class="btn btn-gold" data-el="undo" disabled>↩ Ctrl+Z (Undo Guess)</button>
        </div>
      </footer>
    `;

    this.elSolved = this.root.querySelector('[data-el="solved"]');
    this.elWisdom = this.root.querySelector('[data-el="wisdom"]');
    this.elQNum = this.root.querySelector('[data-el="qNum"]');
    this.elQuestion = this.root.querySelector('[data-el="question"]');
    this.elHint = this.root.querySelector('[data-el="hint"]');
    this.elOptions = this.root.querySelector('[data-el="options"]');
    this.elFact = this.root.querySelector('[data-el="fact"]');
    this.elOrb = this.root.querySelector('[data-el="orb"]');
    this.elOrbText = this.root.querySelector('[data-el="orbText"]');
    this.btnNext = this.root.querySelector('[data-el="next"]');
    this.btnUndo = this.root.querySelector('[data-el="undo"]');

    this.elOrb.addEventListener('click', () => {
      this.hintShown = true;
      sfx.rotate();
      this._sync();
    });
    this.root.querySelector('[data-el="reset"]').addEventListener('click', () => this.reset());
    this.btnNext.addEventListener('click', () => {
      this.idx = (this.idx + 1) % RIDDLES.length;
      this.hintShown = false;
      this.wrongGuesses = [];
      this.undoStack = [];
      this._sync();
    });
    this.btnUndo.addEventListener('click', () => this.undo());
  }

  reset() {
    this.idx = 0;
    this.solved = RIDDLES.map(() => false);
    this.hintShown = false;
    this.wrongGuesses = [];
    this.undoStack = [];
    this._sync();
  }

  _pick(optIdx) {
    if (this.solved[this.idx] || this.wrongGuesses.includes(optIdx)) return;
    const r = RIDDLES[this.idx];
    if (optIdx === r.answer) {
      this.solved[this.idx] = true;
      sfx.snap();
    } else {
      this.undoStack.push([...this.wrongGuesses]);
      this.wrongGuesses.push(optIdx);
      sfx.slice();
    }
    this._sync();
  }

  undo() {
    if (this.undoStack.length === 0) return;
    this.wrongGuesses = this.undoStack.pop();
    sfx.rotate();
    this._sync();
  }

  _sync() {
    const r = RIDDLES[this.idx];
    const isSolved = this.solved[this.idx];
    const solvedCount = this.solved.filter(Boolean).length;
    const wisdomPct = Math.round((solvedCount / RIDDLES.length) * 100);

    this.elSolved.textContent = `${solvedCount}/${RIDDLES.length}`;
    this.elWisdom.textContent = `${wisdomPct}%`;
    this.elQNum.textContent = `KNOWLEDGE ORB — RIDDLE ${this.idx + 1} OF ${RIDDLES.length}`;
    this.elQuestion.textContent = r.q;

    this.elHint.textContent = `💡 Hint: ${r.hint}`;
    this.elHint.classList.toggle('hidden', !this.hintShown);
    this.elOrbText.textContent = this.hintShown ? 'Hint Revealed' : 'Tap Orb for Hint';

    this.elFact.textContent = `✨ ${r.fact}`;
    this.elFact.classList.toggle('hidden', !isSolved);

    this.elOptions.innerHTML = '';
    r.options.forEach((opt, i) => {
      const btn = document.createElement('button');
      const isWrong = this.wrongGuesses.includes(i);
      const isRight = isSolved && i === r.answer;
      btn.className = `btn riddle-opt ${isRight ? 'opt-right' : ''} ${isWrong ? 'opt-wrong' : ''}`;
      btn.textContent = opt;
      btn.disabled = isSolved || isWrong;
      btn.addEventListener('click', () => this._pick(i));
      this.elOptions.appendChild(btn);
    });

    this.btnNext.disabled = !isSolved && solvedCount < RIDDLES.length;
    this.btnUndo.disabled = this.undoStack.length === 0;

    if (solvedCount === RIDDLES.length) {
      this.onComplete?.();
    }
  }
}
