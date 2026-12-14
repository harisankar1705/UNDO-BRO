import { sfx } from './audio.js';
import { UndoPictureGame } from './game.js';
import { UndoGrammarGame } from './games/undoGrammar.js';
import { UndoCodeGame } from './games/undoCode.js';
import { UndoInboxGame } from './games/undoInbox.js';
import { UndoCardGame, CARD_GAME_CONFIGS } from './games/undoCards.js';
import { UndoUIHellGame } from './games/undoUIHell.js';
import { UndoMapGame } from './games/undoMap.js';
import { UndoRelaxBallGame } from './games/undoRelaxBall.js';
import { UndoRiddleGame } from './games/undoRiddle.js';
import { UndoCrime3DGame } from './games/undoCrime3d.js';
import { UndoRopeHeroGame } from './games/undoRopeHero.js';
import { MissionManager, MISSION_META } from './missions.js';

const HUB_GROUPS = [
  {
    title: '🌿 Relax & Mindful',
    desc: 'Calm your nervous system, breathe, and solve gentle puzzles.',
    ids: ['lanternroot', 'ropehero', 'relaxball', 'riddle', 'picture', 'thoughts'],
  },
  {
    title: '🧭 Life & Clarity',
    desc: 'Undo daily clutter while protecting what actually matters.',
    ids: ['crime3d', 'map', 'calendar', 'budget', 'diet', 'alarm'],
  },
  {
    title: '⚡ Work & Digital Detox',
    desc: 'Playful Ctrl+Z therapy for modern screens and corporate noise.',
    ids: ['grammar', 'code', 'inbox', 'uihell'],
  },
];

const GAME_ICONS = {
  lanternroot: '🔦',
  ropehero: '🕷️',
  crime3d: '🕵️',
  relaxball: '🫧',
  riddle: '🔮',
  picture: '✂',
  thoughts: '🧠',
  map: '🗺',
  calendar: '📅',
  budget: '💸',
  diet: '🍕',
  alarm: '⏰',
  grammar: '📝',
  code: '💻',
  inbox: '🔥',
  uihell: '🍪',
};

window.addEventListener('DOMContentLoaded', () => {
  let activeGame = 'hub';
  const tabs = document.querySelectorAll('#gameTabs .tab-btn');
  const views = document.querySelectorAll('.game-view');

  const switchGame = (target) => {
    if (!target) return;
    activeGame = target;
    tabs.forEach((t) => t.classList.toggle('active', t.dataset.game === target));
    views.forEach((v) => v.classList.toggle('active', v.id === `view-${target}`));
    if (target === 'hub') renderHub();
    if (games[target]?.onShow) games[target].onShow();
  };

  const missions = new MissionManager(switchGame);

  const games = {
    picture: new UndoPictureGame(() => missions.complete('picture')),
    grammar: new UndoGrammarGame(document.getElementById('view-grammar'), () => missions.complete('grammar')),
    code: new UndoCodeGame(document.getElementById('view-code'), () => missions.complete('code')),
    inbox: new UndoInboxGame(document.getElementById('view-inbox'), () => missions.complete('inbox')),
    calendar: new UndoCardGame(document.getElementById('view-calendar'), CARD_GAME_CONFIGS.calendar, () => missions.complete('calendar')),
    budget: new UndoCardGame(document.getElementById('view-budget'), CARD_GAME_CONFIGS.budget, () => missions.complete('budget')),
    uihell: new UndoUIHellGame(document.getElementById('view-uihell'), () => missions.complete('uihell')),
    diet: new UndoCardGame(document.getElementById('view-diet'), CARD_GAME_CONFIGS.diet, () => missions.complete('diet')),
    alarm: new UndoCardGame(document.getElementById('view-alarm'), CARD_GAME_CONFIGS.alarm, () => missions.complete('alarm')),
    thoughts: new UndoCardGame(document.getElementById('view-thoughts'), CARD_GAME_CONFIGS.thoughts, () => missions.complete('thoughts')),
    map: new UndoMapGame(document.getElementById('view-map'), () => missions.complete('map')),
    relaxball: new UndoRelaxBallGame(document.getElementById('view-relaxball'), () => missions.complete('relaxball')),
    riddle: new UndoRiddleGame(document.getElementById('view-riddle'), () => missions.complete('riddle')),
    crime3d: new UndoCrime3DGame(document.getElementById('view-crime3d'), () => missions.complete('crime3d')),
    ropehero: new UndoRopeHeroGame(document.getElementById('view-ropehero'), () => missions.complete('ropehero')),
  };

  window.addEventListener('message', (e) => {
    if (e.data?.type === 'lanternroot-won') {
      missions.complete('lanternroot');
    }
  });

  const hubRoot = document.getElementById('view-hub');
  function renderHub() {
    const doneSet = missions.completed;
    const total = Object.keys(MISSION_META).length;
    hubRoot.innerHTML = `
      <div class="hub-container">
        <div class="hub-hero">
          <div>
            <h2>Welcome to UNDO MISSION</h2>
            <p>A calm, playful space to untangle stress, test your wit with riddles, and hit <strong>Ctrl+Z</strong> on daily chaos.</p>
          </div>
          <div class="hub-score">
            <span>${doneSet.size} / ${total}</span>
            <small>Missions Cleared</small>
          </div>
        </div>
        <div class="hub-columns">
        ${HUB_GROUPS.map(
          (g) => `
          <section class="hub-section">
            <div class="hub-section-head">
              <h3>${g.title}</h3>
              <span>${g.desc}</span>
            </div>
            <div class="hub-grid">
              ${g.ids
                .map((id) => {
                  const meta = MISSION_META[id];
                  const done = doneSet.has(id);
                  return `
                    <button class="hub-card ${done ? 'done' : ''}" data-launch="${id}">
                      <div class="hub-card-top">
                        <span class="hub-icon">${GAME_ICONS[id] || '🎮'}</span>
                        <span class="hub-badge ${done ? 'badge-done' : ''}">${done ? '✓ CLEARED' : 'PLAY'}</span>
                      </div>
                      <div class="hub-card-title">${meta.title}</div>
                      <div class="hub-card-goal">${meta.goal}</div>
                    </button>
                  `;
                })
                .join('')}
            </div>
          </section>
        `
        ).join('')}
        </div>
      </div>
    `;
    hubRoot.querySelectorAll('[data-launch]').forEach((card) => {
      card.addEventListener('click', () => switchGame(card.dataset.launch));
    });
  }

  renderHub();

  tabs.forEach((btn) => {
    btn.addEventListener('click', () => switchGame(btn.dataset.game));
  });

  const btnSound = document.getElementById('btnGlobalSound');
  btnSound.addEventListener('click', () => {
    sfx.enabled = !sfx.enabled;
    btnSound.classList.toggle('active', sfx.enabled);
    btnSound.textContent = sfx.enabled ? '🔊 Sound' : '🔇 Muted';
  });

  // Fullscreen & Enlarge Stage toggle
  const shell = document.querySelector('.app-shell');
  const btnFullscreen = document.getElementById('btnFullscreen');
  const btnExitEnlarge = document.getElementById('btnExitEnlarge');

  const toggleEnlarge = async () => {
    const entering = !shell.classList.contains('enlarged');
    shell.classList.toggle('enlarged', entering);
    btnExitEnlarge.classList.toggle('hidden', !entering);
    if (entering) {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        try { await document.documentElement.requestFullscreen(); } catch {}
      }
    } else if (document.fullscreenElement && document.exitFullscreen) {
      try { await document.exitFullscreen(); } catch {}
    }
    setTimeout(() => window.dispatchEvent(new Event('resize')), 80);
  };

  btnFullscreen.addEventListener('click', toggleEnlarge);
  btnExitEnlarge.addEventListener('click', toggleEnlarge);
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && shell.classList.contains('enlarged')) {
      shell.classList.remove('enlarged');
      btnExitEnlarge.classList.add('hidden');
      setTimeout(() => window.dispatchEvent(new Event('resize')), 80);
    }
  });

  // Global Ctrl+Z routes to the active mini-game
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      if (activeGame !== 'picture' && activeGame !== 'hub' && games[activeGame]?.undo) {
        e.preventDefault();
        games[activeGame].undo();
      }
    }
  });
});
