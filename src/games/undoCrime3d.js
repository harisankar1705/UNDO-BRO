import { sfx } from '../audio.js';

const THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const CASES = [
  {
    id: 'diamond',
    title: 'Case 01: The Vanishing Diamond',
    brief: 'A priceless pink diamond vanished from the locked study at midnight. Inspect all 5 clues in the house and name the culprit.',
    suspects: ['The Butler (Muddy Boots)', 'The Rival Collector', 'The Housekeeper'],
    culprit: 0,
    clues: [
      { id: 'c1', name: 'Empty Display Case', pos: [0, 1.05, -2.5], color: 0xff2e93, desc: 'Glass was cut from the INSIDE—no forced entry from outside.' },
      { id: 'c2', name: 'Muddy Bootprint', pos: [-3.2, 0.08, 1.6], color: 0xffe600, desc: 'Size 11 garden bootprint leading toward the back patio.' },
      { id: 'c3', name: 'Torn Receipt', pos: [3.4, 0.92, -1.8], color: 0x00e676, desc: 'A pawn shop deposit slip dated yesterday afternoon.' },
      { id: 'c4', name: 'Disabled Keypad', pos: [4.7, 1.4, 0.4], color: 0x38bdf8, desc: 'Alarm was turned off using the staff master PIN.' },
      { id: 'c5', name: 'Spare Key Under Rug', pos: [-1.4, 0.08, 3.1], color: 0xfb923c, desc: 'Only the butler knew the spare key was hidden here.' },
    ],
  },
  {
    id: 'espresso',
    title: 'Case 02: The Poisoned Espresso',
    brief: 'The host collapsed right after their midnight espresso. Search the rooms for 5 clues to undo the cover-up.',
    suspects: ['The Business Partner', 'The Chef', 'The Neighbor'],
    culprit: 0,
    clues: [
      { id: 'e1', name: 'Spilled Espresso Mug', pos: [-0.4, 0.72, 0.2], color: 0xff2e93, desc: 'Bitter almond scent—sleeping drops were stirred in after brewing.' },
      { id: 'e2', name: 'Empty Vial Behind Sofa', pos: [-3.6, 0.2, -2.2], color: 0xffe600, desc: 'Prescribed to the Business Partner for insomnia.' },
      { id: 'e3', name: 'Shredded Contract', pos: [3.3, 0.9, -2.0], color: 0x00e676, desc: 'Host was about to dissolve the partnership at 9 AM.' },
      { id: 'e4', name: 'Stopped Watch (11:42)', pos: [1.8, 0.12, 2.4], color: 0x38bdf8, desc: 'Shattered during a brief scuffle near the hallway.' },
      { id: 'e5', name: 'Locked Patio Latch', pos: [0, 1.3, -4.6], color: 0xfb923c, desc: 'Locked from inside—no outsider entered through the garden.' },
    ],
  },
  {
    id: 'server',
    title: 'Case 03: The Sabotaged Server',
    brief: 'Someone wiped the home-office server right before launch. Investigate the house and catch the insider.',
    suspects: ['The Disgruntled Intern', 'The Freelance Designer', 'The Delivery Driver'],
    culprit: 0,
    clues: [
      { id: 's1', name: 'Cut Ethernet Cable', pos: [3.6, 0.55, -1.6], color: 0xff2e93, desc: 'Snipped cleanly with wire cutters from the desk drawer.' },
      { id: 's2', name: 'Sticky Note Password', pos: [3.1, 1.15, -2.2], color: 0xffe600, desc: 'Reads "admin123" in hurried handwriting.' },
      { id: 's3', name: 'Rogue USB Drive', pos: [-2.8, 0.1, 0.5], color: 0x00e676, desc: 'Dropped under the rug—contains an auto-wipe script.' },
      { id: 's4', name: 'Half-Eaten Donut', pos: [-0.2, 0.72, 0.3], color: 0x38bdf8, desc: 'Strawberry glaze—only the Intern eats these at midnight.' },
      { id: 's5', name: 'Unlocked Safe', pos: [-4.1, 0.5, -3.4], color: 0xfb923c, desc: 'Backup drives were stolen before the wipe.' },
    ],
  },
];

export class UndoCrime3DGame {
  constructor(root, onComplete) {
    this.root = root;
    this.onComplete = onComplete;
    this.THREE = null;
    this.initialized = false;
    this.caseIdx = 0;
    this.foundClues = new Set();
    this.undoStack = [];
    this.casesSolved = new Set();

    // Movement & camera state
    this.keys = new Set();
    this.yaw = 0;
    this.pitch = -0.08;
    this.camPos = { x: 0, y: 1.65, z: 3.8 };
    this.joyVec = { x: 0, y: 0 };
    this.lookDrag = null;
    this.clueMeshes = [];
    this.clockTime = 0;

    this._renderShell();
  }

  _renderShell() {
    this.root.innerHTML = `
      <div class="sub-hud">
        <div class="phase-pill">
          <span class="phase-step active" data-el="caseTitle">Case 01: The Vanishing Diamond</span>
        </div>
        <div class="stats-group">
          <select class="btn" data-el="caseSelect" aria-label="Select Crime Case">
            ${CASES.map((c, i) => `<option value="${i}">${c.title}</option>`).join('')}
          </select>
          <div class="stat-box">
            <span class="stat-label">Clues</span>
            <span class="stat-value" data-el="cluesStat">0/5</span>
          </div>
          <div class="stat-box">
            <span class="stat-label">Cases</span>
            <span class="stat-value" data-el="casesStat">0/3</span>
          </div>
        </div>
      </div>

      <div class="workbench-wrap crime3d-wrap" data-el="stageWrap">
        <div class="crime3d-loading" data-el="loading">Loading 3D Investigation House...</div>
        <div class="crime3d-mount" data-el="mount"></div>

        <div class="hint-banner" data-el="hint">
          PC: WASD/Arrows to walk, Drag to look, Click glowing clues • Mobile: Left Joystick + Drag to look
        </div>

        <!-- Clue Toast -->
        <div class="clue-log hidden" data-el="clueLog"></div>

        <!-- Mobile Virtual Joystick (bottom-left) -->
        <div class="joystick-zone" data-el="joyZone" aria-label="Movement Joystick">
          <div class="joystick-base">
            <div class="joystick-knob" data-el="joyKnob"></div>
          </div>
        </div>

        <!-- Mobile / Quick Inspect Button (bottom-right) -->
        <button class="btn btn-primary inspect-fab" data-el="inspectBtn">🔍 Inspect Nearby</button>

        <!-- Accusation Modal -->
        <div class="modal-overlay hidden" data-el="accuseModal">
          <div class="modal-card victory-card">
            <div class="victory-badge">ALL CLUES COLLECTED</div>
            <h2>Who Committed the Crime?</h2>
            <p class="victory-sub" data-el="accuseMsg">Review your evidence and pick the culprit. Wrong guess? Hit Ctrl+Z!</p>
            <div class="suspect-list" data-el="suspects"></div>
            <div class="modal-actions" style="margin-top:12px;">
              <button class="btn btn-gold hidden" data-el="undoAccuse">↩ Ctrl+Z (Undo Accusation)</button>
            </div>
          </div>
        </div>
      </div>

      <footer class="control-dock">
        <div class="dock-left">
          <button class="btn btn-secondary" data-el="resetCase">↺ Reset Case</button>
        </div>
        <div class="dock-center">
          <button class="btn btn-primary btn-cta" data-el="openAccuse" disabled>⚖️ Accuse Suspect (Find 5 Clues)</button>
        </div>
        <div class="dock-right">
          <button class="btn btn-gold" data-el="undo" disabled>↩ Ctrl+Z (Undo Clue)</button>
        </div>
      </footer>
    `;

    this.elMount = this.root.querySelector('[data-el="mount"]');
    this.elLoading = this.root.querySelector('[data-el="loading"]');
    this.elCaseTitle = this.root.querySelector('[data-el="caseTitle"]');
    this.elCaseSelect = this.root.querySelector('[data-el="caseSelect"]');
    this.elCluesStat = this.root.querySelector('[data-el="cluesStat"]');
    this.elCasesStat = this.root.querySelector('[data-el="casesStat"]');
    this.elClueLog = this.root.querySelector('[data-el="clueLog"]');
    this.elJoyZone = this.root.querySelector('[data-el="joyZone"]');
    this.elJoyKnob = this.root.querySelector('[data-el="joyKnob"]');
    this.btnInspect = this.root.querySelector('[data-el="inspectBtn"]');
    this.btnOpenAccuse = this.root.querySelector('[data-el="openAccuse"]');
    this.btnUndo = this.root.querySelector('[data-el="undo"]');
    this.accuseModal = this.root.querySelector('[data-el="accuseModal"]');
    this.elSuspects = this.root.querySelector('[data-el="suspects"]');
    this.elAccuseMsg = this.root.querySelector('[data-el="accuseMsg"]');
    this.btnUndoAccuse = this.root.querySelector('[data-el="undoAccuse"]');

    this.elCaseSelect.addEventListener('change', (e) => {
      this._loadCase(Number(e.target.value));
    });
    this.root.querySelector('[data-el="resetCase"]').addEventListener('click', () => {
      this._loadCase(this.caseIdx);
    });
    this.btnUndo.addEventListener('click', () => this.undo());
    this.btnOpenAccuse.addEventListener('click', () => this._showAccuseModal());
    this.btnInspect.addEventListener('click', () => this._inspectNearest());
    this.btnUndoAccuse.addEventListener('click', () => {
      this.btnUndoAccuse.classList.add('hidden');
      this.elAccuseMsg.textContent = 'Accusation undone! Pick the true culprit.';
      this._renderSuspects();
    });
  }

  async onShow() {
    if (!this.initialized) {
      this.initialized = true;
      await this._bootThree();
    } else {
      this._resize();
    }
  }

  async _bootThree() {
    try {
      this.THREE = await import(THREE_CDN);
      this.elLoading.classList.add('hidden');
      this._initScene();
      this._bindControls();
      this._loadCase(0);
      this._animate();
    } catch {
      this.elLoading.textContent = '3D Engine requires internet access to load Three.js CDN.';
    }
  }

  _initScene() {
    const THREE = this.THREE;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x141024);
    this.scene.fog = new THREE.FogExp2(0x141024, 0.045);

    this.camera = new THREE.PerspectiveCamera(62, 1, 0.1, 50);
    this.camera.rotation.order = 'YXZ';

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.elMount.appendChild(this.renderer.domElement);

    // Lighting
    const ambient = new THREE.AmbientLight(0xffd6e5, 0.55);
    this.scene.add(ambient);

    const mainLight = new THREE.PointLight(0xffe6a3, 1.4, 18);
    mainLight.position.set(0, 3.6, 0);
    mainLight.castShadow = true;
    this.scene.add(mainLight);

    const accentLight = new THREE.PointLight(0xff2e93, 0.85, 12);
    accentLight.position.set(-3.5, 2.4, -2.5);
    this.scene.add(accentLight);

    this._buildHouse();
    this._resize();
  }

  _buildHouse() {
    const THREE = this.THREE;
    const addBox = (w, h, d, x, y, z, color, rough = 0.7) => {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshStandardMaterial({ color, roughness: rough })
      );
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      return mesh;
    };

    // Floor & Ceiling
    addBox(11, 0.2, 10, 0, -0.1, 0, 0x3b2d4a, 0.85);
    addBox(11, 0.2, 10, 0, 4.1, 0, 0x1e162b, 0.9);

    // Outer Walls
    addBox(11, 4, 0.3, 0, 2, -5, 0x2c223d);
    addBox(11, 4, 0.3, 0, 2, 5, 0x2c223d);
    addBox(0.3, 4, 10, -5.5, 2, 0, 0x271e36);
    addBox(0.3, 4, 10, 5.5, 2, 0, 0x271e36);

    // Rug in center
    addBox(4.2, 0.03, 3.2, -0.8, 0.02, 1.4, 0x9d174d, 0.95);

    // Sofa (left)
    addBox(2.4, 0.55, 1.0, -3.5, 0.28, -1.4, 0x4c1d95);
    addBox(2.4, 0.65, 0.25, -3.5, 0.72, -1.8, 0x5b21b6);

    // Coffee table (center)
    addBox(1.8, 0.1, 1.0, 0, 0.62, 0.2, 0x78350f, 0.5);
    addBox(0.1, 0.6, 0.1, -0.75, 0.3, -0.2, 0x451a03);
    addBox(0.1, 0.6, 0.1, 0.75, 0.3, -0.2, 0x451a03);
    addBox(0.1, 0.6, 0.1, -0.75, 0.3, 0.6, 0x451a03);
    addBox(0.1, 0.6, 0.1, 0.75, 0.3, 0.6, 0x451a03);

    // Study Desk (right)
    addBox(2.2, 0.12, 1.1, 3.4, 0.8, -1.9, 0x92400e, 0.5);
    addBox(0.15, 0.8, 1.0, 2.45, 0.4, -1.9, 0x451a03);
    addBox(0.15, 0.8, 1.0, 4.35, 0.4, -1.9, 0x451a03);

    // Display Pedestal (back center)
    addBox(0.9, 1.0, 0.9, 0, 0.5, -2.5, 0x334155, 0.4);

    // Safe (back left)
    addBox(1.0, 1.0, 0.9, -4.1, 0.5, -3.4, 0x1e293b, 0.35);
  }

  _bindControls() {
    window.addEventListener('resize', () => this._resize());
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.key.toLowerCase());
      if (e.key.toLowerCase() === 'e') this._inspectNearest();
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', (e) => {
      this.lookDrag = { x: e.clientX, y: e.clientY, moved: false };
    });
    window.addEventListener('pointermove', (e) => {
      if (!this.lookDrag) return;
      const dx = e.clientX - this.lookDrag.x;
      const dy = e.clientY - this.lookDrag.y;
      if (Math.hypot(dx, dy) > 4) this.lookDrag.moved = true;
      this.yaw -= dx * 0.0045;
      this.pitch = Math.max(-0.9, Math.min(0.85, this.pitch - dy * 0.0045));
      this.lookDrag.x = e.clientX;
      this.lookDrag.y = e.clientY;
    });
    window.addEventListener('pointerup', (e) => {
      if (this.lookDrag && !this.lookDrag.moved && e.target === dom) {
        this._raycastClue(e);
      }
      this.lookDrag = null;
    });

    // Mobile Virtual Joystick
    const updateJoy = (clientX, clientY) => {
      const rect = this.elJoyZone.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const maxR = rect.width * 0.38;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      this.elJoyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.joyVec.x = dx / maxR;
      this.joyVec.y = dy / maxR;
    };

    const resetJoy = () => {
      this.joyVec.x = 0;
      this.joyVec.y = 0;
      this.elJoyKnob.style.transform = 'translate(0px, 0px)';
    };

    let joyActive = false;
    this.elJoyZone.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      joyActive = true;
      updateJoy(e.clientX, e.clientY);
    });
    window.addEventListener('pointermove', (e) => {
      if (joyActive) updateJoy(e.clientX, e.clientY);
    });
    window.addEventListener('pointerup', () => {
      if (joyActive) {
        joyActive = false;
        resetJoy();
      }
    });
  }

  _resize() {
    if (!this.renderer || !this.elMount) return;
    const rect = this.elMount.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    this.camera.aspect = rect.width / rect.height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(rect.width, rect.height);
  }

  _loadCase(idx) {
    this.caseIdx = idx;
    this.foundClues = new Set();
    this.undoStack = [];
    this.camPos = { x: 0, y: 1.65, z: 3.8 };
    this.yaw = 0;
    this.pitch = -0.08;
    this.accuseModal.classList.add('hidden');
    this.elClueLog.classList.add('hidden');

    const c = CASES[idx];
    this.elCaseTitle.textContent = c.title;
    this.elCaseSelect.value = String(idx);

    // Clear old clue meshes
    for (const m of this.clueMeshes) {
      this.scene.remove(m.group);
    }
    this.clueMeshes = [];

    const THREE = this.THREE;
    c.clues.forEach((clue) => {
      const group = new THREE.Group();
      group.position.set(clue.pos[0], clue.pos[1], clue.pos[2]);

      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.22, 0),
        new THREE.MeshStandardMaterial({
          color: clue.color,
          emissive: clue.color,
          emissiveIntensity: 0.55,
          roughness: 0.2,
        })
      );
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.03, 12, 24),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      ring.rotation.x = Math.PI * 0.5;
      group.add(orb);
      group.add(ring);
      group.userData.clueId = clue.id;
      orb.userData.clueId = clue.id;

      this.scene.add(group);
      this.clueMeshes.push({ clue, group, orb, ring, baseY: clue.pos[1] });
    });

    this._syncUI();
  }

  _raycastClue(e) {
    const THREE = this.THREE;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, this.camera);
    const hits = raycaster.intersectObjects(this.clueMeshes.map((m) => m.orb));
    if (hits.length > 0) {
      this._collectClue(hits[0].object.userData.clueId);
    }
  }

  _inspectNearest() {
    let best = null;
    let bestDist = 3.2;
    for (const item of this.clueMeshes) {
      if (this.foundClues.has(item.clue.id)) continue;
      const d = Math.hypot(
        this.camPos.x - item.clue.pos[0],
        this.camPos.z - item.clue.pos[2]
      );
      if (d < bestDist) {
        bestDist = d;
        best = item.clue.id;
      }
    }
    if (best) this._collectClue(best);
  }

  _collectClue(clueId) {
    if (this.foundClues.has(clueId)) return;
    const c = CASES[this.caseIdx];
    const clue = c.clues.find((x) => x.id === clueId);
    if (!clue) return;

    this.undoStack.push([...this.foundClues]);
    this.foundClues.add(clueId);
    sfx.snap();

    this.elClueLog.innerHTML = `<strong>🔍 ${clue.name}:</strong> ${clue.desc}`;
    this.elClueLog.classList.remove('hidden');
    this._syncUI();
  }

  undo() {
    if (this.undoStack.length === 0) return;
    this.foundClues = new Set(this.undoStack.pop());
    sfx.rotate();
    this._syncUI();
  }

  _showAccuseModal() {
    this.accuseModal.classList.remove('hidden');
    this.btnUndoAccuse.classList.add('hidden');
    this.elAccuseMsg.textContent = 'Review your evidence and pick the culprit.';
    this._renderSuspects();
  }

  _renderSuspects() {
    const c = CASES[this.caseIdx];
    this.elSuspects.innerHTML = '';
    c.suspects.forEach((name, idx) => {
      const btn = document.createElement('button');
      btn.className = 'btn btn-secondary';
      btn.style.width = '100%';
      btn.textContent = name;
      btn.addEventListener('click', () => {
        if (idx === c.culprit) {
          sfx.victory();
          this.casesSolved.add(c.id);
          this.accuseModal.classList.add('hidden');
          this.elClueLog.innerHTML = `<strong>⚖️ CASE SOLVED!</strong> ${name} confessed! Switch cases above or replay.`;
          this.elClueLog.classList.remove('hidden');
          this._syncUI();
          this.onComplete?.();
        } else {
          sfx.slice();
          this.elAccuseMsg.textContent = `Wrong suspect (${name} has an alibi)! Hit Ctrl+Z to undo that accusation.`;
          this.btnUndoAccuse.classList.remove('hidden');
        }
      });
      this.elSuspects.appendChild(btn);
    });
  }

  _syncUI() {
    const c = CASES[this.caseIdx];
    const count = this.foundClues.size;
    const total = c.clues.length;
    this.elCluesStat.textContent = `${count}/${total}`;
    this.elCasesStat.textContent = `${this.casesSolved.size}/${CASES.length}`;
    this.btnUndo.disabled = this.undoStack.length === 0;
    this.btnOpenAccuse.disabled = count < total;
    this.btnOpenAccuse.textContent =
      count === total ? '⚖️ Accuse Suspect Now!' : `⚖️ Accuse Suspect (${count}/${total} Clues)`;

    for (const m of this.clueMeshes) {
      m.group.visible = !this.foundClues.has(m.clue.id);
    }
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    if (!this.renderer || !this.root.classList.contains('active')) return;

    this.clockTime += 0.016;
    const speed = 0.065;
    let moveZ = this.joyVec.y;
    let moveX = this.joyVec.x;

    if (this.keys.has('w') || this.keys.has('arrowup')) moveZ -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) moveZ += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) moveX -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) moveX += 1;

    const len = Math.hypot(moveX, moveZ);
    if (len > 0.05) {
      const nx = moveX / Math.max(1, len);
      const nz = moveZ / Math.max(1, len);
      const sin = Math.sin(this.yaw);
      const cos = Math.cos(this.yaw);
      this.camPos.x += (nx * cos + nz * sin) * speed;
      this.camPos.z += (nz * cos - nx * sin) * speed;
      this.camPos.x = Math.max(-4.6, Math.min(4.6, this.camPos.x));
      this.camPos.z = Math.max(-4.2, Math.min(4.2, this.camPos.z));
    }

    const bob = len > 0.1 ? Math.sin(this.clockTime * 10) * 0.035 : 0;
    this.camera.position.set(this.camPos.x, this.camPos.y + bob, this.camPos.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0);

    // Animate 3D clue crystals
    for (const m of this.clueMeshes) {
      if (!m.group.visible) continue;
      m.orb.rotation.y += 0.03;
      m.orb.position.y = Math.sin(this.clockTime * 3 + m.baseY) * 0.08;
      m.ring.scale.setScalar(1 + Math.sin(this.clockTime * 4) * 0.12);
    }

    this.renderer.render(this.scene, this.camera);
  }
}
