import { sfx } from './audio.js';

export const MISSION_META = {
  picture: {
    title: 'Undo the Picture',
    goal: 'Slice a picture apart, scatter it, and rebuild it.',
    lesson: 'Chaos is easy to make; patience is putting the pieces back where they belong.',
  },
  grammar: {
    title: 'Undo the Grammar',
    goal: 'Degrade a corporate sentence to 100%, then Ctrl+Z back to sanity.',
    lesson: 'Venting feels great, but knowing when to hit Ctrl+Z saves your career.',
  },
  code: {
    title: 'Undo the Code',
    goal: 'Break production code, then roll it back cleanly to 100% stability.',
    lesson: 'Everyone breaks prod eventually. Real engineers just rollback faster.',
  },
  inbox: {
    title: 'Undo the Inbox',
    goal: 'Shred all 4 useless emails while keeping Paycheck & Pizza safe.',
    lesson: 'Productivity is not doing everything—it is shredding what never mattered.',
  },
  calendar: {
    title: 'Undo the Calendar',
    goal: 'Cancel all 5 pointless meetings without cancelling Lunch.',
    lesson: 'Protect your lunch break like your life depends on it. It kind of does.',
  },
  budget: {
    title: 'Undo the Budget',
    goal: 'Refund all 4 impulse buys while keeping Rent & Coffee safe.',
    lesson: 'Never shop after midnight. Your future self is tired of paying for it.',
  },
  uihell: {
    title: 'Undo UI Hell',
    goal: 'Destroy all 6 dark patterns blocking the page.',
    lesson: 'Your attention is not free real estate. Close the popups.',
  },
  diet: {
    title: 'Undo the Diet',
    goal: 'Swap all 5 sad diet foods for comfort food while keeping Water.',
    lesson: 'Joy matters—just drink a glass of water between the cookies.',
  },
  alarm: {
    title: 'Undo the Alarm',
    goal: 'Smash all 5 fake hustle alarms without missing your Flight.',
    lesson: 'Rest is not laziness; just do not sleep through the things you actually care about.',
  },
  thoughts: {
    title: 'Undo Overthinking',
    goal: 'Evict all 5 3:00 AM thoughts without disabling Breathing.',
    lesson: 'Nobody remembers your awkward 2014 moment except you. Go to sleep.',
  },
  map: {
    icon: '🗺',
    category: 'life',
    title: 'Undo the Map',
    goal: 'Clear all 5 traffic/route hazards while keeping your Taco Destination.',
    lesson: 'Most delays are just clutter on the route. Clear the noise, keep the destination.',
  },
  relaxball: {
    icon: '🫧',
    category: 'relax',
    title: 'Relaxing Ball',
    goal: 'Gently squish & breathe with the soft orb to unravel all 6 tension knots.',
    lesson: 'Not everything needs to be smashed. Sometimes slowing down undoes the knot.',
  },
  riddle: {
    icon: '🔮',
    category: 'relax',
    title: 'Riddle Knowledge Ball',
    goal: 'Solve all 5 riddles using the Knowledge Orb (and Ctrl+Z wrong guesses).',
    lesson: 'Curiosity turns confusion into clarity—one riddle at a time.',
  },
  crime3d: {
    icon: '🕵️',
    category: 'life',
    title: '3D Crime House',
    goal: 'Walk the 3D house, collect all 5 clues, and solve a mystery case.',
    lesson: 'Every messy mystery unravels when you inspect the details up close.',
  },
  ropehero: {
    icon: '🕷️',
    category: 'relax',
    title: 'Rope Hero',
    goal: 'Swing across the city skyline and undo all 6 floating Stress Drones.',
    lesson: 'Momentum beats gravity—and if you fall, you can always Ctrl+Z.',
  },
  lanternroot: {
    icon: '🔦',
    category: 'relax',
    title: 'Lanternroot',
    goal: 'Dig underground with your lantern robot and collect 20 crystals before light runs out.',
    lesson: 'Even in the dark, every small dig reveals a little more light.',
  },
};

const STORAGE_KEY = 'undo_mission_completed_v1';

export class MissionManager {
  constructor(onSelectGame) {
    this.onSelectGame = onSelectGame;
    this.completed = this._load();
    this.btnMissions = document.getElementById('btnMissions');
    this.modal = document.getElementById('missionsModal');
    this.listEl = document.getElementById('missionsList');
    this.progressEl = document.getElementById('missionsSummary');
    this.toastEl = document.getElementById('missionToast');
    this.toastTimer = null;

    document.getElementById('btnCloseMissions').addEventListener('click', () => {
      this.modal.classList.add('hidden');
    });
    document.getElementById('btnResetMissions').addEventListener('click', () => {
      this.completed = new Set();
      this._save();
      this.render();
    });
    this.btnMissions.addEventListener('click', () => {
      this.render();
      this.modal.classList.remove('hidden');
    });

    this.render();
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return new Set(raw ? JSON.parse(raw) : []);
    } catch {
      return new Set();
    }
  }

  _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...this.completed]));
    } catch {
      // Ignore storage quota errors
    }
  }

  complete(gameId) {
    const meta = MISSION_META[gameId];
    if (!meta) return;
    const isNew = !this.completed.has(gameId);
    if (isNew) {
      this.completed.add(gameId);
      this._save();
      sfx.victory();
      this._showToast(meta.title, meta.lesson);
      this.render();
    }
  }

  _showToast(title, lesson) {
    if (!this.toastEl) return;
    this.toastEl.innerHTML = `
      <div class="toast-badge">✓ MISSION CLEARED: ${title.toUpperCase()}</div>
      <div class="toast-lesson">${lesson}</div>
    `;
    this.toastEl.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastEl.classList.add('hidden');
    }, 5500);
  }

  render() {
    const total = Object.keys(MISSION_META).length;
    const done = this.completed.size;
    this.btnMissions.textContent = `🎯 Missions: ${done}/${total}`;
    if (this.progressEl) {
      this.progressEl.textContent =
        done === total
          ? `All ${total} missions cleared! You mastered the art of letting go (and Ctrl+Z).`
          : `${done} of ${total} life-stress missions cleared. Complete each game's real goal to unlock its takeaway.`;
    }

    if (!this.listEl) return;
    this.listEl.innerHTML = '';
    for (const [id, meta] of Object.entries(MISSION_META)) {
      const isDone = this.completed.has(id);
      const row = document.createElement('button');
      row.className = `mission-row ${isDone ? 'done' : ''}`;
      row.innerHTML = `
        <div class="mission-status">${isDone ? '✓' : '○'}</div>
        <div class="mission-info">
          <div class="mission-title">${meta.title}</div>
          <div class="mission-goal">${isDone ? `💡 ${meta.lesson}` : meta.goal}</div>
        </div>
      `;
      row.addEventListener('click', () => {
        this.modal.classList.add('hidden');
        this.onSelectGame(id);
      });
      this.listEl.appendChild(row);
    }
  }
}
