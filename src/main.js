import { sfx } from './audio.js';
import { UndoPictureGame } from './game.js';
import { UndoGrammarGame } from './games/undoGrammar.js';
import { UndoCodeGame } from './games/undoCode.js';
import { UndoInboxGame } from './games/undoInbox.js';
import { UndoCardGame, CARD_GAME_CONFIGS } from './games/undoCards.js';
import { UndoUIHellGame } from './games/undoUIHell.js';

window.addEventListener('DOMContentLoaded', () => {
  const games = {
    picture: new UndoPictureGame(),
    grammar: new UndoGrammarGame(document.getElementById('view-grammar')),
    code: new UndoCodeGame(document.getElementById('view-code')),
    inbox: new UndoInboxGame(document.getElementById('view-inbox')),
    calendar: new UndoCardGame(document.getElementById('view-calendar'), CARD_GAME_CONFIGS.calendar),
    budget: new UndoCardGame(document.getElementById('view-budget'), CARD_GAME_CONFIGS.budget),
    uihell: new UndoUIHellGame(document.getElementById('view-uihell')),
    diet: new UndoCardGame(document.getElementById('view-diet'), CARD_GAME_CONFIGS.diet),
    alarm: new UndoCardGame(document.getElementById('view-alarm'), CARD_GAME_CONFIGS.alarm),
    thoughts: new UndoCardGame(document.getElementById('view-thoughts'), CARD_GAME_CONFIGS.thoughts),
  };

  let activeGame = 'picture';

  const tabs = document.querySelectorAll('#gameTabs .tab-btn');
  const views = document.querySelectorAll('.game-view');

  tabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.game;
      if (!target || target === activeGame) return;
      activeGame = target;

      tabs.forEach((t) => t.classList.toggle('active', t.dataset.game === target));
      views.forEach((v) => v.classList.toggle('active', v.id === `view-${target}`));

      if (target === 'picture' && games.picture.onShow) {
        games.picture.onShow();
      }
    });
  });

  const btnSound = document.getElementById('btnGlobalSound');
  btnSound.addEventListener('click', () => {
    sfx.enabled = !sfx.enabled;
    btnSound.classList.toggle('active', sfx.enabled);
    btnSound.textContent = sfx.enabled ? '🔊 Sound' : '🔇 Muted';
  });

  // Global Ctrl+Z routes to the active mini-game
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      if (activeGame !== 'picture' && games[activeGame]?.undo) {
        e.preventDefault();
        games[activeGame].undo();
      }
    }
  });
});
