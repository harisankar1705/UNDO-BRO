import { sfx } from '../audio.js';

/**
 * Reusable sarcastic card-smashing + Ctrl+Z engine for themed Undo games.
 */
export class UndoCardGame {
  constructor(root, config, onComplete) {
    this.root = root;
    this.cfg = config;
    this.onComplete = onComplete;
    this.undone = [];
    this.undoStack = [];
    this._renderShell();
    this.reset();
  }

  _renderShell() {
    this.root.innerHTML = `
      <div class="sub-hud">
        <div class="phase-pill">
          <span class="phase-step active">${this.cfg.banner}</span>
        </div>
        <div class="stats-group">
          <div class="stat-box">
            <span class="stat-label">${this.cfg.statLabel}</span>
            <span class="stat-value" data-el="statCount">0/${this.cfg.items.length}</span>
          </div>
          <div class="stat-box">
            <span class="stat-label">${this.cfg.regretLabel || 'Regret'}</span>
            <span class="stat-value" data-el="statRegret">0</span>
          </div>
        </div>
      </div>

      <div class="mini-stage">
        <p class="sarcasm-quote" data-el="quip">${this.cfg.quipDefault}</p>

        <div class="meter-wrap">
          <div class="meter-head">
            <span>${this.cfg.meterTitle}</span>
            <span data-el="meterLabel">0%</span>
          </div>
          <div class="meter-bar">
            <div class="meter-fill" data-el="meterFill" style="width:0%; background:#22c55e;"></div>
          </div>
        </div>

        <div class="inbox-grid" data-el="grid"></div>
      </div>

      <footer class="control-dock">
        <div class="dock-left">
          <button class="btn btn-secondary" data-el="reset">↺ Reset</button>
        </div>
        <div class="dock-center">
          <button class="btn btn-danger btn-cta" data-el="smashAll">${this.cfg.smashAllLabel}</button>
        </div>
        <div class="dock-right">
          <button class="btn btn-gold" data-el="undo" disabled>↩ Ctrl+Z (Undo)</button>
        </div>
      </footer>
    `;

    this.elGrid = this.root.querySelector('[data-el="grid"]');
    this.elQuip = this.root.querySelector('[data-el="quip"]');
    this.elCount = this.root.querySelector('[data-el="statCount"]');
    this.elRegret = this.root.querySelector('[data-el="statRegret"]');
    this.elMeterFill = this.root.querySelector('[data-el="meterFill"]');
    this.elMeterLabel = this.root.querySelector('[data-el="meterLabel"]');
    this.btnUndo = this.root.querySelector('[data-el="undo"]');

    this.root.querySelector('[data-el="reset"]').addEventListener('click', () => this.reset());
    this.root.querySelector('[data-el="smashAll"]').addEventListener('click', () => this._smashAll());
    this.btnUndo.addEventListener('click', () => this.undo());
  }

  reset() {
    this.undone = this.cfg.items.map(() => false);
    this.undoStack = [];
    this._sync();
  }

  _smash(i) {
    if (this.undone[i]) return;
    this.undoStack.push([...this.undone]);
    this.undone[i] = true;
    sfx.slice();
    this._sync();
  }

  _smashAll() {
    if (this.undone.every(Boolean)) return;
    this.undoStack.push([...this.undone]);
    this.undone = this.undone.map(() => true);
    sfx.scatter();
    this._sync();
  }

  undo() {
    if (this.undoStack.length === 0) return;
    this.undone = this.undoStack.pop();
    sfx.snap();
    this._sync();
  }

  _sync() {
    this.elGrid.innerHTML = '';
    this.cfg.items.forEach((item, i) => {
      const isUndone = this.undone[i];
      const card = document.createElement('div');
      card.className = `mail-card ${isUndone ? 'shredded' : ''}`;
      card.innerHTML = `
        <span class="mail-tag ${item.keep ? 'tag-keep' : 'tag-spam'}">${isUndone ? item.afterTag : item.tag}</span>
        <div class="mail-subject"></div>
        <div class="mail-body"></div>
      `;
      card.querySelector('.mail-subject').textContent = isUndone ? item.afterTitle : item.title;
      card.querySelector('.mail-body').textContent = isUndone ? item.afterBody : item.body;
      card.addEventListener('click', () => this._smash(i));
      this.elGrid.appendChild(card);
    });

    const total = this.cfg.items.length;
    const doneCount = this.undone.filter(Boolean).length;
    const regretCount = this.cfg.items.filter((it, i) => it.keep && this.undone[i]).length;
    const targetsTotal = this.cfg.items.filter((it) => !it.keep).length;
    const targetsDone = this.cfg.items.filter((it, i) => !it.keep && this.undone[i]).length;
    const pct = targetsTotal > 0 ? Math.round((targetsDone / targetsTotal) * 100) : 100;

    this.elCount.textContent = `${doneCount}/${total}`;
    this.elRegret.textContent = String(regretCount);
    this.btnUndo.disabled = this.undoStack.length === 0;

    this.elMeterFill.style.width = `${pct}%`;
    this.elMeterFill.style.background = pct >= 80 ? '#22c55e' : pct >= 40 ? '#38bdf8' : '#f59e0b';
    this.elMeterLabel.textContent = `${pct}%`;

    if (regretCount > 0) {
      this.elQuip.textContent = this.cfg.quipRegret;
    } else if (targetsDone === targetsTotal) {
      this.elQuip.textContent = this.cfg.quipWin;
      this.onComplete?.();
    } else {
      this.elQuip.textContent = this.cfg.quipDefault;
    }
  }
}

export const CARD_GAME_CONFIGS = {
  calendar: {
    banner: 'Click pointless meetings to yeet them • Ctrl+Z if you cancel lunch',
    statLabel: 'Cleared',
    regretLabel: 'Oops',
    meterTitle: 'SOUL & FREE TIME RECOVERED',
    smashAllLabel: '💣 Nuke Entire Monday',
    quipDefault: 'Your Monday looks like a Tetris wall of suffering. Start cancelling.',
    quipRegret: 'You just cancelled Lunch or Payday in blind rage. Hit Ctrl+Z immediately!',
    quipWin: 'Calendar cleared! Zero synergy, maximum peace.',
    items: [
      { tag: '9:00 AM', afterTag: 'CANCELLED', title: '1-on-1 About the Next 1-on-1', body: 'Aligning on how we will align later.', afterTitle: 'Sleep In 😴', afterBody: 'Replaced with horizontal blinking.' },
      { tag: '10:30 AM', afterTag: 'DECLINED', title: 'Brainstorm: New Buzzwords', body: 'Mandatory camera-on enthusiasm.', afterTitle: 'Stare at Wall', afterBody: 'Much more productive.' },
      { tag: '12:00 PM', afterTag: 'SKIPPED?!', keep: true, title: 'Lunch Break (Actual Food)', body: 'Tacos. Do not cancel your own joy.', afterTitle: 'Starving at Desk', afterBody: 'Why would you undo tacos?! Ctrl+Z!' },
      { tag: '1:30 PM', afterTag: 'YEETED', title: 'Pre-Meeting Prep Sync', body: 'Preparing for the 3:00 PM meeting.', afterTitle: 'Walk Outside 🌳', afterBody: 'Touched grass. Doctor approves.' },
      { tag: '3:00 PM', afterTag: 'GHOSTED', title: 'The Actual Meeting (Could Be an Email)', body: '47 slides. 0 decisions.', afterTitle: 'Sent 1-Line Email', afterBody: 'Saved 58 minutes of human life.' },
      { tag: '4:45 PM', afterTag: 'BLOCKED', title: 'Post-Meeting Debrief', body: 'Discussing what we just discussed.', afterTitle: 'Logged Off Early', afterBody: 'See you tomorrow (maybe).' },
    ],
  },
  budget: {
    banner: 'Click impulse buys to refund them • Ctrl+Z if you refund rent',
    statLabel: 'Refunded',
    regretLabel: 'Evicted?',
    meterTitle: 'BANK ACCOUNT SURVIVAL',
    smashAllLabel: '💸 Refund Everything',
    quipDefault: 'Late-night online shopping struck again. Undo the financial damage.',
    quipRegret: 'Bro you just refunded Rent or Coffee. Hit Ctrl+Z before the landlord notices!',
    quipWin: 'Impulse buys undone! Your wallet is cautiously optimistic.',
    items: [
      { tag: '$189.00', afterTag: 'REFUNDED', title: '2:00 AM Mechanical Keyboard #4', body: 'You only have two hands.', afterTitle: '+$189.00 Saved', afterBody: 'Typed this on your existing keyboard.' },
      { tag: '$14.99/mo', afterTag: 'CANCELLED', title: 'Subscription You Forgot Exists', body: 'Billed since 2022 for a PDF converter.', afterTitle: 'Free At Last', afterBody: 'You can finally breathe.' },
      { tag: '$1,450', afterTag: 'UNPAID?!', keep: true, title: 'Monthly Rent (Roof Over Head)', body: 'Annoying, yet legally required.', afterTitle: 'Living in a Box', afterBody: 'Ctrl+Z! Undo the homelessness!' },
      { tag: '$11.50', afterTag: 'RETURNED', title: 'Artisanal Cloud-Filtered Water', body: 'It is literally just H2O in glass.', afterTitle: 'Tap Water', afterBody: 'Tastes like financial responsibility.' },
      { tag: '$64.00', afterTag: 'UNDONE', title: '3x Delivery Fees on $12 Tacos', body: 'Service fee + convenience fee + breath fee.', afterTitle: 'Walked 2 Blocks', afterBody: 'Got steps AND cheaper tacos.' },
      { tag: '$5.00', afterTag: 'SPILLED?!', keep: true, title: 'Morning Iced Coffee', body: 'Fuel for your remaining sanity.', afterTitle: 'Decaf Sadness', afterBody: 'Never undo coffee. Hit Ctrl+Z!' },
    ],
  },
  diet: {
    banner: 'Click sad diet food to undo it into comfort food • Ctrl+Z for guilt',
    statLabel: 'Ruined',
    regretLabel: 'Guilt',
    meterTitle: 'HAPPINESS & DOPAMINE LEVEL',
    smashAllLabel: '🍕 Cheat Day Protocol',
    quipDefault: 'Someone wrote "clean eating" on your fridge. Undo this tragedy.',
    quipRegret: 'You undid Water?! Stay hydrated, hit Ctrl+Z.',
    quipWin: '100% Comfort Food achieved. Gym bro is crying, soul is thriving.',
    items: [
      { tag: '0 CAL', afterTag: 'UPGRADED', title: 'Plain Steamed Kale Dust', body: 'Tastes like wet lawn clippings.', afterTitle: 'Double Cheeseburger 🍔', afterBody: 'Melted cheddar fixed your mood.' },
      { tag: 'SAD', afterTag: 'FIXED', title: '3 Unsalted Almonds', body: 'Recommended serving size: misery.', afterTitle: 'Loaded Garlic Fries 🍟', afterBody: 'Crispy, salty, zero regrets.' },
      { tag: 'HYDRO', afterTag: 'PARCHED', keep: true, title: 'Cold Glass of Water', body: 'Actually good for you. Keep it.', afterTitle: 'Dry Throat', afterBody: 'Drink water pls. Ctrl+Z!' },
      { tag: 'BLAND', afterTag: 'BLESSED', title: 'Boiled Chicken & Air', body: 'Seasoned with pure discipline.', afterTitle: 'Pepperoni Pizza 🍕', afterBody: 'Science confirms pizza cures Mondays.' },
      { tag: 'NO FUN', afterTag: 'SWEET', title: 'Sugar-Free Cardboard Bar', body: 'Contains 19g of disappointment.', afterTitle: 'Warm Choc Chip Cookies 🍪', afterBody: 'Fresh out of the oven.' },
      { tag: 'DETOX', afterTag: 'CHILL', title: '5:00 AM Celery Smoothie', body: 'Why is it chunky?!', afterTitle: 'Mango Milkshake 🥭', afterBody: 'Pure serotonin in a cup.' },
    ],
  },
  alarm: {
    banner: 'Smash screaming alarms to snooze them forever • Ctrl+Z if you have a flight',
    statLabel: 'Snoozed',
    regretLabel: 'Missed?',
    meterTitle: 'SLEEP QUALITY RESTORED',
    smashAllLabel: '🔨 Smash All Alarms',
    quipDefault: 'Your phone is screaming at 5:30 AM. Undo morning immediately.',
    quipRegret: 'You just snoozed your International Flight! Hit Ctrl+Z!',
    quipWin: 'All fake hustle alarms destroyed. Welcome to 11:00 AM.',
    items: [
      { tag: '5:30 AM', afterTag: '+99 YRS', title: 'Rise & Grind 💪', body: 'Podcast bro said billionaires wake up now.', afterTitle: 'Still Asleep 😴', afterBody: 'Billionaires can keep it.' },
      { tag: '5:35 AM', afterTag: 'MUTED', title: 'No Excuses!!', body: 'Loudest default ringtone enabled.', afterTitle: 'Blanket Cocoon', afterBody: 'Temperature: 10/10.' },
      { tag: '5:40 AM', afterTag: 'SMASHED', title: 'Hustle O’Clock', body: 'Time to cold-plunge in ice.', afterTitle: 'Warm Pillow', afterBody: 'Flipped to the cool side.' },
      { tag: '7:15 AM', afterTag: 'MISSED?!', keep: true, title: 'Actual Flight to Vacation ✈️', body: 'Do NOT snooze your plane.', afterTitle: 'Plane Left Without You', afterBody: 'CTRL+Z! RUN TO GATE B12!' },
      { tag: '6:00 AM', afterTag: 'DELETED', title: 'Morning Jog (In Rain)', body: 'Character building allegedly.', afterTitle: 'Dreaming About Dogs', afterBody: 'Much better cardio.' },
      { tag: '6:15 AM', afterTag: 'SILENCED', title: 'Backup Panic Alarm', body: 'Just in case you ignored the other 4.', afterTitle: 'Pure Silence', afterBody: 'Do not disturb until noon.' },
    ],
  },
  thoughts: {
    banner: 'Click 3 AM intrusive thoughts to evict them • Ctrl+Z if you miss anxiety',
    statLabel: 'Evicted',
    regretLabel: 'Oops',
    meterTitle: 'BRAIN PEACE ACHIEVED',
    smashAllLabel: '🫧 Clear Brain Cache',
    quipDefault: 'It is 3:14 AM and your brain wants to replay 2014. Undo these thoughts.',
    quipRegret: 'You evicted "Remember to Breathe"?! Ctrl+Z right now!',
    quipWin: 'Brain empty. No thoughts, just a frog on a lilypad.',
    items: [
      { tag: '3:02 AM', afterTag: 'EVICTED', title: 'That Embarrassing Thing From 2014', body: 'Nobody else remembers it. Brain disagrees.', afterTitle: 'Frog on a Lilypad 🐸', afterBody: 'No thoughts, just ribbit.' },
      { tag: '3:08 AM', afterTag: 'DISMISSED', title: 'Waiter Said "Enjoy Your Meal", You Said "You Too"', body: 'Still haunting you 6 years later.', afterTitle: 'Warm Blanket Mode', afterBody: 'Waiters hear it 40 times a day.' },
      { tag: 'ALWAYS', afterTag: 'FORGOT?!', keep: true, title: 'Automatic Breathing & Blinking', body: 'Keep this running in the background.', afterTitle: 'Manual Breathing Enabled', afterBody: 'Oops. Hit Ctrl+Z to go back to auto!' },
      { tag: '3:15 AM', afterTag: 'RESOLVED', title: 'Did I Lock the Front Door?', body: 'You checked it twice. Check again?', afterTitle: 'Door Is Locked 🔒', afterBody: 'Go back to sleep.' },
      { tag: '3:22 AM', afterTag: 'MUTED', title: 'Did My "Sounds good!" Text Sound Mad?', body: 'Should I have added 3 exclamation marks?', afterTitle: 'Literally Nobody Cares', afterBody: 'They read it and moved on.' },
      { tag: '3:30 AM', afterTag: 'DELETED', title: 'Inventing Fake Arguments in the Shower', body: 'Winning an imaginary debate.', afterTitle: 'Cloud Watching ☁️', afterBody: 'Peacefully unconscious.' },
    ],
  },
};
