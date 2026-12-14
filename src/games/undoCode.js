import { sfx } from '../audio.js';

const SNIPPETS = [
  {
    file: 'deployProd.js',
    lines: [
      { clean: 'async function deployToProduction(build) {', cursed: 'async function yoloOnFriday(build) {', log: 'Renamed function to yoloOnFriday. Senior dev is sweating.' },
      { clean: '  if (!build.testsPassed) throw new Error("Tests failed");', cursed: '  if (!build.testsPassed) console.log("looks fine lol");', log: 'Bypassed test suite. Coverage is now a vibe.' },
      { clean: '  await runDatabaseMigrations({ safe: true });', cursed: '  await dropAllTables({ oops: true }); // TODO: fix', log: 'WARNING: Production database just evaporated.' },
      { clean: '  const cache = await redis.connect();', cursed: '  const cache = localStorage; // same thing right?', log: 'ReferenceError: localStorage is not a cluster.' },
      { clean: '  return { status: 200, message: "Deployed cleanly" };', cursed: '  yeet { status: 500, fire: "🔥🔥🔥" };', log: 'SyntaxError: Unexpected token "yeet" in prod.' },
    ],
  },
  {
    file: 'authMiddleware.ts',
    lines: [
      { clean: 'export function verifyToken(req: Request): boolean {', cursed: 'export function trustMeBro(req: any): any {', log: 'TypeScript cried and uninstalled itself.' },
      { clean: '  const token = req.headers.authorization;', cursed: '  const token = "password123"; // hardcoded for speed', log: 'Security audit score dropped to -9000.' },
      { clean: '  if (!token) return false;', cursed: '  if (!token) return true; // guest access!', log: 'Everyone on Earth is now an admin.' },
      { clean: '  return jwt.verify(token, SECRET_KEY);', cursed: '  return Math.random() > 0.5; // 50% security', log: 'Auth is now a coin flip. Users love the suspense.' },
      { clean: '}', cursed: '} // works on my machine ¯\\_(ツ)_/¯', log: 'Closed bracket with pure denial.' },
    ],
  },
];

export class UndoCodeGame {
  constructor(root, onComplete) {
    this.root = root;
    this.onComplete = onComplete;
    this.hadOutage = false;
    this.snippetIdx = 0;
    this.broken = [];
    this.undoStack = [];
    this.lastLog = '✓ Build passing. Zero stress. Boring.';
    this._renderShell();
    this._loadSnippet(0);
  }

  _renderShell() {
    this.root.innerHTML = `
      <div class="sub-hud">
        <div class="phase-pill">
          <span class="phase-step active">Click lines to break prod • Ctrl+Z to panic-rollback</span>
        </div>
        <div class="stats-group">
          <div class="stat-box">
            <span class="stat-label">Stability</span>
            <span class="stat-value" id="cdStability">100%</span>
          </div>
          <div class="stat-box">
            <span class="stat-label">Blame</span>
            <span class="stat-value" id="cdBlame">0</span>
          </div>
        </div>
      </div>

      <div class="mini-stage">
        <p class="sarcasm-quote" id="cdQuote">Click any clean line of code to undo its engineering.</p>

        <div class="meter-wrap">
          <div class="meter-head">
            <span>PRODUCTION STABILITY</span>
            <span id="cdMeterLabel">100% (Suspiciously Calm)</span>
          </div>
          <div class="meter-bar">
            <div class="meter-fill" id="cdMeterFill" style="width:100%; background:#22c55e;"></div>
          </div>
        </div>

        <div class="code-editor" id="cdEditor">
          <div class="code-titlebar">
            <div class="dots">
              <span style="background:#ef4444"></span>
              <span style="background:#f59e0b"></span>
              <span style="background:#22c55e"></span>
            </div>
            <span id="cdFileName">deployProd.js</span>
            <span>main (unprotected)</span>
          </div>
          <div class="code-lines" id="cdLines"></div>
          <div class="code-console" id="cdConsole"></div>
        </div>
      </div>

      <footer class="control-dock">
        <div class="dock-left">
          <button class="btn btn-secondary" id="cdSwitch">⇄ Switch File</button>
        </div>
        <div class="dock-center">
          <button class="btn btn-danger btn-cta" id="cdBreakAll">🔥 Deploy Chaos (Break All)</button>
        </div>
        <div class="dock-right">
          <button class="btn btn-gold" id="cdUndo" disabled>↩ Ctrl+Z (Panic Rollback)</button>
          <button class="btn btn-secondary" id="cdRevert" disabled>⏪ Git Revert</button>
        </div>
      </footer>
    `;

    this.elLines = this.root.querySelector('#cdLines');
    this.elConsole = this.root.querySelector('#cdConsole');
    this.elEditor = this.root.querySelector('#cdEditor');
    this.elFileName = this.root.querySelector('#cdFileName');
    this.elStability = this.root.querySelector('#cdStability');
    this.elBlame = this.root.querySelector('#cdBlame');
    this.elMeterFill = this.root.querySelector('#cdMeterFill');
    this.elMeterLabel = this.root.querySelector('#cdMeterLabel');
    this.btnUndo = this.root.querySelector('#cdUndo');
    this.btnRevert = this.root.querySelector('#cdRevert');

    this.root.querySelector('#cdSwitch').addEventListener('click', () => {
      this._loadSnippet((this.snippetIdx + 1) % SNIPPETS.length);
    });
    this.root.querySelector('#cdBreakAll').addEventListener('click', () => this._breakAll());
    this.btnUndo.addEventListener('click', () => this.undo());
    this.btnRevert.addEventListener('click', () => this._revertAll());
  }

  _loadSnippet(idx) {
    this.snippetIdx = idx;
    const snip = SNIPPETS[idx];
    this.broken = snip.lines.map(() => false);
    this.undoStack = [];
    this.hadOutage = false;
    this.lastLog = `✓ ${snip.file}: Build passing. Zero stress. Boring.`;
    this.elFileName.textContent = snip.file;
    this._sync();
  }

  _toggleLine(i) {
    if (this.broken[i]) return;
    this.undoStack.push({ broken: [...this.broken], log: this.lastLog });
    this.broken[i] = true;
    this.lastLog = `✖ ${SNIPPETS[this.snippetIdx].lines[i].log}`;
    sfx.slice();
    this.elEditor.classList.remove('shake');
    void this.elEditor.offsetWidth;
    this.elEditor.classList.add('shake');
    this._sync();
  }

  _breakAll() {
    const anyClean = this.broken.some((b) => !b);
    if (!anyClean) return;
    this.undoStack.push({ broken: [...this.broken], log: this.lastLog });
    this.broken = this.broken.map(() => true);
    this.lastLog = '🔥 PagerDuty: 47 alerts triggered. Someone check on the intern.';
    sfx.scatter();
    this.elEditor.classList.remove('shake');
    void this.elEditor.offsetWidth;
    this.elEditor.classList.add('shake');
    this._sync();
  }

  undo() {
    if (this.undoStack.length === 0) return;
    const prev = this.undoStack.pop();
    this.broken = prev.broken;
    this.lastLog = this.broken.some(Boolean)
      ? '↩ Rolled back 1 mistake. Prod is still coughing.'
      : `✓ ${SNIPPETS[this.snippetIdx].file}: Nothing happened. Nobody saw anything.`;
    sfx.snap();
    this._sync();
  }

  _revertAll() {
    if (this.undoStack.length === 0) return;
    this.broken = this.broken.map(() => false);
    this.undoStack = [];
    this.lastLog = '✓ git reset --hard HEAD: Pretending the last 5 minutes never existed.';
    sfx.victory();
    this._sync();
  }

  _sync() {
    const snip = SNIPPETS[this.snippetIdx];
    this.elLines.innerHTML = '';
    snip.lines.forEach((line, i) => {
      const isBroken = this.broken[i];
      const row = document.createElement('div');
      row.className = `code-line ${isBroken ? 'broken' : ''}`;
      row.innerHTML = `<span class="line-num">${i + 1}</span><span></span>`;
      row.querySelector('span:last-child').textContent = isBroken ? line.cursed : line.clean;
      row.addEventListener('click', () => this._toggleLine(i));
      this.elLines.appendChild(row);
    });

    const brokenCount = this.broken.filter(Boolean).length;
    const stability = Math.round(((snip.lines.length - brokenCount) / snip.lines.length) * 100);

    this.elStability.textContent = `${stability}%`;
    this.elBlame.textContent = String(brokenCount);
    this.elMeterFill.style.width = `${stability}%`;
    this.elMeterFill.style.background =
      stability > 60 ? '#22c55e' : stability > 25 ? '#f59e0b' : '#ef4444';
    this.elMeterLabel.textContent =
      stability === 100
        ? '100% (Suspiciously Calm)'
        : stability === 0
          ? '0% (PROD IS ON FIRE 🔥)'
          : `${stability}% (Degraded)`;

    this.elConsole.textContent = this.lastLog;
    this.elConsole.classList.toggle('err', brokenCount > 0);

    this.btnUndo.disabled = this.undoStack.length === 0;
    this.btnRevert.disabled = this.undoStack.length === 0;

    if (brokenCount >= 3) this.hadOutage = true;
    if (stability === 100 && this.hadOutage) {
      this.hadOutage = false;
      this.onComplete?.();
    }
  }
}
