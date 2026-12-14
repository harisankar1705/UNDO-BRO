import { BUILTIN_ARTWORKS, loadImageFileToCanvas } from './artworks.js';
import {
  polygonCentroid,
  polygonArea,
  pointInPolygon,
  worldToImage,
  imageToWorld,
  findCutIntersections,
  splitPolygonBySegment,
} from './geometry.js';
import { sfx } from './audio.js';

const MIN_PIECES_TO_REARRANGE = 4;
const SNAP_DISTANCE = 18;
const MIN_PIECE_AREA = 1100;

class UndoMissionGame {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');

    // UI elements
    this.statPieces = document.getElementById('statPieces');
    this.statProgress = document.getElementById('statProgress');
    this.statTime = document.getElementById('statTime');
    this.statMoves = document.getElementById('statMoves');
    this.hintBanner = document.getElementById('hintBanner');
    this.phaseSteps = document.querySelectorAll('.phase-step');

    this.btnUndoCut = document.getElementById('btnUndoCut');
    this.btnReset = document.getElementById('btnReset');
    this.btnStartRearrange = document.getElementById('btnStartRearrange');
    this.btnGuide = document.getElementById('btnGuide');
    this.btnRotateMode = document.getElementById('btnRotateMode');
    this.btnSound = document.getElementById('btnSound');
    this.btnGallery = document.getElementById('btnGallery');

    this.victoryModal = document.getElementById('victoryModal');
    this.winPieces = document.getElementById('winPieces');
    this.winTime = document.getElementById('winTime');
    this.winMoves = document.getElementById('winMoves');
    this.btnReplaySame = document.getElementById('btnReplaySame');
    this.btnNextPicture = document.getElementById('btnNextPicture');

    this.galleryModal = document.getElementById('galleryModal');
    this.galleryGrid = document.getElementById('galleryGrid');
    this.btnCloseGallery = document.getElementById('btnCloseGallery');
    this.imageUpload = document.getElementById('imageUpload');

    // Game state
    this.artworkIndex = 0;
    this.sourceCanvas = null; // Original artwork canvas
    this.displayCanvas = null; // Scaled to fit target frame
    this.frameW = 520;
    this.frameH = 390;
    this.frameLeft = 0;
    this.frameTop = 0;

    this.phase = 'CUT'; // 'CUT' | 'REARRANGE' | 'SOLVED'
    this.pieces = [];
    this.cutHistory = [];
    this.nextPieceId = 1;
    this.nextGroupId = 1;

    this.showGuide = true;
    this.rotationEnabled = false;

    // Timing & score
    this.elapsedMs = 0;
    this.lastFrameTime = performance.now();
    this.moves = 0;

    // Interaction state
    this.pointer = { x: 0, y: 0, down: false };
    this.cutLine = null; // { x1, y1, x2, y2 }
    this.dragGroup = null; // { groupId, lastX, lastY, moved }
    this.hoveredPieceId = null;

    // Particles
    this.particles = [];

    this._initGallery();
    this._bindEvents();
    this._resize();
    this.loadBuiltinArtwork(0);
    requestAnimationFrame((t) => this._loop(t));
  }

  _initGallery() {
    this.galleryGrid.innerHTML = '';
    BUILTIN_ARTWORKS.forEach((art, idx) => {
      const preview = art.render(320, 240);
      const item = document.createElement('button');
      item.className = 'gallery-item';
      item.dataset.idx = String(idx);

      const img = document.createElement('img');
      img.src = preview.toDataURL();
      img.alt = art.title;

      const label = document.createElement('span');
      label.textContent = art.title;

      item.appendChild(img);
      item.appendChild(label);
      item.addEventListener('click', () => {
        this.loadBuiltinArtwork(idx);
        this.galleryModal.classList.add('hidden');
      });
      this.galleryGrid.appendChild(item);
    });
  }

  _bindEvents() {
    window.addEventListener('resize', () => this._resize());

    this.canvas.addEventListener('pointerdown', (e) => this._onPointerDown(e));
    window.addEventListener('pointermove', (e) => this._onPointerMove(e));
    window.addEventListener('pointerup', (e) => this._onPointerUp(e));
    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (this.phase === 'REARRANGE') {
        const pt = this._canvasCoords(e);
        const hit = this._hitTestPiece(pt.x, pt.y);
        if (hit) this._rotateGroup(hit.groupId, pt.x, pt.y);
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'r' || e.key === 'R') {
        if (this.phase === 'REARRANGE') {
          if (this.dragGroup) {
            this._rotateGroup(this.dragGroup.groupId, this.pointer.x, this.pointer.y);
          } else {
            const hit = this._hitTestPiece(this.pointer.x, this.pointer.y);
            if (hit) this._rotateGroup(hit.groupId, this.pointer.x, this.pointer.y);
          }
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (this.phase === 'CUT') this.undoCut();
      }
    });

    this.btnUndoCut.addEventListener('click', () => this.undoCut());
    this.btnReset.addEventListener('click', () => this.resetLevel());
    this.btnStartRearrange.addEventListener('click', () => this.startRearrange());

    this.btnGuide.addEventListener('click', () => {
      this.showGuide = !this.showGuide;
      this.btnGuide.classList.toggle('active', this.showGuide);
    });

    this.btnRotateMode.addEventListener('click', () => {
      this.rotationEnabled = !this.rotationEnabled;
      this.btnRotateMode.classList.toggle('active', this.rotationEnabled);
      this.btnRotateMode.textContent = `↻ Rotation: ${this.rotationEnabled ? 'On' : 'Off'}`;
    });

    this.btnSound.addEventListener('click', () => {
      sfx.enabled = !sfx.enabled;
      this.btnSound.classList.toggle('active', sfx.enabled);
      this.btnSound.textContent = sfx.enabled ? '🔊 Sound' : '🔇 Muted';
    });

    this.btnGallery.addEventListener('click', () => {
      this.galleryModal.classList.remove('hidden');
    });
    this.btnCloseGallery.addEventListener('click', () => {
      this.galleryModal.classList.add('hidden');
    });

    this.imageUpload.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const { canvas } = await loadImageFileToCanvas(file, 640, 480);
        this.sourceCanvas = canvas;
        this.galleryModal.classList.add('hidden');
        this.resetLevel();
      } catch {
        // Ignore invalid image
      }
      e.target.value = '';
    });

    this.btnReplaySame.addEventListener('click', () => {
      this.victoryModal.classList.add('hidden');
      this.resetLevel();
    });

    this.btnNextPicture.addEventListener('click', () => {
      this.victoryModal.classList.add('hidden');
      const next = (this.artworkIndex + 1) % BUILTIN_ARTWORKS.length;
      this.loadBuiltinArtwork(next);
    });
  }

  _resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    this.canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const prevLeft = this.frameLeft;
    const prevTop = this.frameTop;
    this.viewW = rect.width;
    this.viewH = rect.height;

    this._computeFrameMetrics();

    // Keep pieces relative to frame center on resize
    if (this.pieces.length > 0 && (prevLeft !== 0 || prevTop !== 0)) {
      const dx = this.frameLeft - prevLeft;
      const dy = this.frameTop - prevTop;
      for (const p of this.pieces) {
        p.x += dx;
        p.y += dy;
      }
    }
  }

  _computeFrameMetrics() {
    if (!this.sourceCanvas) return;
    const maxW = Math.min(this.viewW * 0.54, 560);
    const maxH = Math.min(this.viewH * 0.62, 420);
    const aspect = this.sourceCanvas.width / this.sourceCanvas.height;

    let w = maxW;
    let h = w / aspect;
    if (h > maxH) {
      h = maxH;
      w = h * aspect;
    }
    this.frameW = Math.max(220, Math.round(w));
    this.frameH = Math.max(160, Math.round(h));
    this.frameLeft = Math.round((this.viewW - this.frameW) * 0.5);
    this.frameTop = Math.round((this.viewH - this.frameH) * 0.5);

    // Rebuild scaled display canvas
    const dc = document.createElement('canvas');
    dc.width = this.frameW;
    dc.height = this.frameH;
    dc.getContext('2d').drawImage(this.sourceCanvas, 0, 0, this.frameW, this.frameH);
    this.displayCanvas = dc;
  }

  loadBuiltinArtwork(idx) {
    this.artworkIndex = idx;
    this.sourceCanvas = BUILTIN_ARTWORKS[idx].render(640, 480);
    document.querySelectorAll('.gallery-item').forEach((el, i) => {
      el.classList.toggle('selected', i === idx);
    });
    this.resetLevel();
  }

  resetLevel() {
    this._computeFrameMetrics();
    this.phase = 'CUT';
    this.cutHistory = [];
    this.particles = [];
    this.dragGroup = null;
    this.cutLine = null;
    this.elapsedMs = 0;
    this.moves = 0;
    this.nextPieceId = 1;
    this.nextGroupId = 1;

    const fullPoly = [
      { x: 0, y: 0 },
      { x: this.frameW, y: 0 },
      { x: this.frameW, y: this.frameH },
      { x: 0, y: this.frameH },
    ];
    const centroid = polygonCentroid(fullPoly);

    this.pieces = [
      {
        id: this.nextPieceId++,
        groupId: this.nextGroupId++,
        poly: fullPoly,
        centroid,
        x: this.frameLeft + centroid.x,
        y: this.frameTop + centroid.y,
        vx: 0,
        vy: 0,
        rotation: 0,
      },
    ];

    this.victoryModal.classList.add('hidden');
    this._syncUI();
  }

  _syncUI() {
    this.statPieces.textContent = String(this.pieces.length);
    this.statMoves.textContent = String(this.moves);

    // Progress = largest connected group / total pieces (when in REARRANGE or SOLVED)
    let progress = 0;
    if (this.phase === 'SOLVED') {
      progress = 100;
    } else if (this.phase === 'REARRANGE' && this.pieces.length > 1) {
      const counts = new Map();
      for (const p of this.pieces) {
        counts.set(p.groupId, (counts.get(p.groupId) || 0) + 1);
      }
      const maxGroup = Math.max(...counts.values());
      progress = maxGroup <= 1 ? 0 : Math.round((maxGroup / this.pieces.length) * 100);
    }
    this.statProgress.textContent = `${progress}%`;

    // Phase pill
    this.phaseSteps.forEach((step) => {
      const p = step.dataset.phase;
      step.classList.remove('active', 'done');
      if (this.phase === 'CUT') {
        if (p === 'CUT') step.classList.add('active');
      } else if (this.phase === 'REARRANGE') {
        if (p === 'CUT') step.classList.add('done');
        if (p === 'REARRANGE') step.classList.add('active');
      } else {
        step.classList.add('done');
      }
    });

    // Buttons & Hint
    if (this.phase === 'CUT') {
      const ready = this.pieces.length >= MIN_PIECES_TO_REARRANGE;
      this.btnUndoCut.disabled = this.cutHistory.length === 0;
      this.btnStartRearrange.disabled = !ready;
      this.btnStartRearrange.textContent = ready
        ? `Scatter & Rearrange (${this.pieces.length} pieces)`
        : `Scatter & Rearrange (Need ${MIN_PIECES_TO_REARRANGE}+ pieces)`;
      this.hintBanner.textContent = ready
        ? 'Keep slicing for more pieces, or click "Scatter & Rearrange" below!'
        : `Drag across the picture to slice it into puzzle pieces (${this.pieces.length}/${MIN_PIECES_TO_REARRANGE} min).`;
      this.canvas.style.cursor = 'crosshair';
    } else if (this.phase === 'REARRANGE') {
      this.btnUndoCut.disabled = true;
      this.btnStartRearrange.disabled = true;
      this.btnStartRearrange.textContent = 'Rearranging...';
      this.hintBanner.textContent = this.rotationEnabled
        ? 'Drag pieces to snap them together. Press R or Right-Click to rotate 90°.'
        : 'Drag pieces to snap them to neighbors or into the center frame.';
      this.canvas.style.cursor = this.dragGroup ? 'grabbing' : 'grab';
    } else {
      this.btnUndoCut.disabled = true;
      this.btnStartRearrange.disabled = true;
      this.hintBanner.textContent = 'Picture restored!';
      this.canvas.style.cursor = 'default';
    }
  }

  _canvasCoords(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  _hitTestPiece(wx, wy) {
    for (let i = this.pieces.length - 1; i >= 0; i--) {
      const p = this.pieces[i];
      const local = worldToImage(wx, wy, p);
      if (pointInPolygon(local, p.poly)) {
        return p;
      }
    }
    return null;
  }

  _onPointerDown(e) {
    if (e.button !== 0) return;
    const pt = this._canvasCoords(e);
    this.pointer = { x: pt.x, y: pt.y, down: true };

    if (this.phase === 'CUT') {
      this.cutLine = { x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y };
    } else if (this.phase === 'REARRANGE') {
      const hit = this._hitTestPiece(pt.x, pt.y);
      if (hit) {
        this._bringGroupToFront(hit.groupId);
        this.dragGroup = {
          groupId: hit.groupId,
          lastX: pt.x,
          lastY: pt.y,
          moved: false,
        };
        this.canvas.style.cursor = 'grabbing';
      }
    }
  }

  _onPointerMove(e) {
    const pt = this._canvasCoords(e);
    this.pointer.x = pt.x;
    this.pointer.y = pt.y;

    if (this.phase === 'CUT' && this.cutLine) {
      this.cutLine.x2 = pt.x;
      this.cutLine.y2 = pt.y;
    } else if (this.phase === 'REARRANGE') {
      if (this.dragGroup) {
        const dx = pt.x - this.dragGroup.lastX;
        const dy = pt.y - this.dragGroup.lastY;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) this.dragGroup.moved = true;

        for (const p of this.pieces) {
          if (p.groupId === this.dragGroup.groupId) {
            p.x += dx;
            p.y += dy;
          }
        }
        this.dragGroup.lastX = pt.x;
        this.dragGroup.lastY = pt.y;
      } else {
        const hit = this._hitTestPiece(pt.x, pt.y);
        this.hoveredPieceId = hit ? hit.id : null;
        this.canvas.style.cursor = hit ? 'grab' : 'default';
      }
    }
  }

  _onPointerUp() {
    this.pointer.down = false;

    if (this.phase === 'CUT' && this.cutLine) {
      this._executeCut(this.cutLine);
      this.cutLine = null;
    } else if (this.phase === 'REARRANGE' && this.dragGroup) {
      if (this.dragGroup.moved) {
        this.moves++;
        this._clampGroupToBoard(this.dragGroup.groupId);
        this._trySnapGroup(this.dragGroup.groupId);
      }
      this.dragGroup = null;
      this.canvas.style.cursor = 'grab';
      this._syncUI();
      this._checkVictory();
    }
  }

  _executeCut(line) {
    if (Math.hypot(line.x2 - line.x1, line.y2 - line.y1) < 16) return;

    const snapshot = this.pieces.map((p) => ({
      ...p,
      poly: p.poly.map((v) => ({ ...v })),
      centroid: { ...p.centroid },
    }));

    const nextPieces = [];
    let cutCount = 0;

    // Normal perpendicular to cut line in world space for subtle separation impulse
    const ldx = line.x2 - line.x1;
    const ldy = line.y2 - line.y1;
    const len = Math.hypot(ldx, ldy) || 1;
    const nx = -ldy / len;
    const ny = ldx / len;

    for (const p of this.pieces) {
      const a = worldToImage(line.x1, line.y1, p);
      const b = worldToImage(line.x2, line.y2, p);
      const split = splitPolygonBySegment(p.poly, a, b, MIN_PIECE_AREA);

      if (!split) {
        nextPieces.push(p);
        continue;
      }

      cutCount++;
      const hits = findCutIntersections(p.poly, a, b);
      if (hits) {
        for (const h of hits) {
          const wh = imageToWorld(h.x, h.y, p);
          this._spawnSparks(wh.x, wh.y, '#38bdf8', 7);
        }
      }

      split.forEach((poly, idx) => {
        const c = polygonCentroid(poly);
        const worldPos = imageToWorld(c.x, c.y, p);
        const dir = idx === 0 ? 1 : -1;
        nextPieces.push({
          id: this.nextPieceId++,
          groupId: this.nextGroupId++,
          poly,
          centroid: c,
          x: worldPos.x + nx * dir * 2.5,
          y: worldPos.y + ny * dir * 2.5,
          vx: nx * dir * 38,
          vy: ny * dir * 38,
          rotation: p.rotation,
        });
      });
    }

    if (cutCount > 0) {
      this.cutHistory.push(snapshot);
      this.pieces = nextPieces;
      sfx.slice();
      this._syncUI();
    }
  }

  undoCut() {
    if (this.phase !== 'CUT' || this.cutHistory.length === 0) return;
    this.pieces = this.cutHistory.pop();
    this._syncUI();
  }

  startRearrange() {
    if (this.phase !== 'CUT' || this.pieces.length < MIN_PIECES_TO_REARRANGE) return;

    this.phase = 'REARRANGE';
    this.elapsedMs = 0;
    this.moves = 0;
    sfx.scatter();

    // Scatter pieces around the perimeter of the workbench
    const margin = 75;
    const cx = this.viewW * 0.5;
    const cy = this.viewH * 0.5;
    const n = this.pieces.length;

    // Shuffle piece order so angles aren't ordered
    const indices = this.pieces.map((_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }

    indices.forEach((pieceIdx, slot) => {
      const p = this.pieces[pieceIdx];
      const angle = (slot / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const rx = Math.max(this.frameW * 0.62, this.viewW * 0.34);
      const ry = Math.max(this.frameH * 0.58, this.viewH * 0.32);

      let tx = cx + Math.cos(angle) * rx;
      let ty = cy + Math.sin(angle) * ry;
      tx = Math.max(margin, Math.min(this.viewW - margin, tx));
      ty = Math.max(margin, Math.min(this.viewH - margin, ty));

      p.vx = (tx - p.x) * 6;
      p.vy = (ty - p.y) * 6;
      p.x = tx;
      p.y = ty;
      p.vx = 0;
      p.vy = 0;

      if (this.rotationEnabled) {
        const turns = Math.floor(Math.random() * 4);
        p.rotation = turns * (Math.PI * 0.5);
      } else {
        p.rotation = 0;
      }

      this._spawnSparks(p.x, p.y, '#94a3b8', 4);
    });

    this._syncUI();
  }

  _bringGroupToFront(groupId) {
    const rest = [];
    const group = [];
    for (const p of this.pieces) {
      if (p.groupId === groupId) group.push(p);
      else rest.push(p);
    }
    this.pieces = [...rest, ...group];
  }

  _rotateGroup(groupId, pivotX, pivotY) {
    const delta = Math.PI * 0.5;
    const cos = Math.cos(delta);
    const sin = Math.sin(delta);

    for (const p of this.pieces) {
      if (p.groupId === groupId) {
        const dx = p.x - pivotX;
        const dy = p.y - pivotY;
        p.x = pivotX + dx * cos - dy * sin;
        p.y = pivotY + dx * sin + dy * cos;
        p.rotation = (p.rotation + delta) % (Math.PI * 2);
      }
    }
    sfx.rotate();
    if (!this.dragGroup) {
      this.moves++;
      this._trySnapGroup(groupId);
      this._syncUI();
      this._checkVictory();
    }
  }

  _clampGroupToBoard(groupId) {
    const margin = 24;
    const group = this.pieces.filter((p) => p.groupId === groupId);
    if (group.length === 0) return;

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of group) {
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);
    }

    let shiftX = 0;
    let shiftY = 0;
    if (maxX < margin) shiftX = margin - maxX;
    else if (minX > this.viewW - margin) shiftX = this.viewW - margin - minX;
    if (maxY < margin) shiftY = margin - maxY;
    else if (minY > this.viewH - margin) shiftY = this.viewH - margin - minY;

    if (shiftX !== 0 || shiftY !== 0) {
      for (const p of group) {
        p.x += shiftX;
        p.y += shiftY;
      }
    }
  }

  _normAngle(a) {
    const twoPi = Math.PI * 2;
    return ((a % twoPi) + twoPi) % twoPi;
  }

  _trySnapGroup(groupId) {
    const group = this.pieces.filter((p) => p.groupId === groupId);
    if (group.length === 0) return;

    // 1. Try snapping to neighbor pieces in other groups
    const others = this.pieces.filter((p) => p.groupId !== groupId);
    let snapped = false;

    for (const a of group) {
      for (const b of others) {
        const angDiff = Math.abs(this._normAngle(a.rotation) - this._normAngle(b.rotation));
        if (angDiff > 0.05 && Math.abs(angDiff - Math.PI * 2) > 0.05) continue;

        const dxImg = b.centroid.x - a.centroid.x;
        const dyImg = b.centroid.y - a.centroid.y;
        const cos = Math.cos(a.rotation);
        const sin = Math.sin(a.rotation);
        const expectedDx = dxImg * cos - dyImg * sin;
        const expectedDy = dxImg * sin + dyImg * cos;

        const errX = b.x - expectedDx - a.x;
        const errY = b.y - expectedDy - a.y;

        if (Math.hypot(errX, errY) <= SNAP_DISTANCE) {
          // Shift entire moving group to align with b
          for (const m of group) {
            m.x += errX;
            m.y += errY;
          }
          // Merge target group into groupId
          const targetGroupId = b.groupId;
          for (const p of this.pieces) {
            if (p.groupId === targetGroupId) p.groupId = groupId;
          }
          this._spawnSparks((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, '#f59e0b', 12);
          sfx.snap();
          snapped = true;
          break;
        }
      }
      if (snapped) break;
    }

    // 2. Try snapping upright group to center frame
    const updatedGroup = this.pieces.filter((p) => p.groupId === groupId);
    const ref = updatedGroup[0];
    if (ref && (this._normAngle(ref.rotation) < 0.05 || this._normAngle(ref.rotation) > Math.PI * 2 - 0.05)) {
      const targetX = this.frameLeft + ref.centroid.x;
      const targetY = this.frameTop + ref.centroid.y;
      const fx = targetX - ref.x;
      const fy = targetY - ref.y;
      if (Math.hypot(fx, fy) <= SNAP_DISTANCE) {
        for (const m of updatedGroup) {
          m.x += fx;
          m.y += fy;
        }
        if (!snapped) {
          this._spawnSparks(ref.x, ref.y, '#22c55e', 10);
          sfx.snap();
        }
      }
    }
  }

  _checkVictory() {
    if (this.phase !== 'REARRANGE' || this.pieces.length < 2) return;
    const firstGroup = this.pieces[0].groupId;
    const allSameGroup = this.pieces.every((p) => p.groupId === firstGroup);
    if (!allSameGroup) return;

    const upright = this.pieces.every((p) => {
      const a = this._normAngle(p.rotation);
      return a < 0.05 || a > Math.PI * 2 - 0.05;
    });
    if (!upright) return;

    // Align smoothly to center frame
    const ref = this.pieces[0];
    const dx = this.frameLeft + ref.centroid.x - ref.x;
    const dy = this.frameTop + ref.centroid.y - ref.y;
    for (const p of this.pieces) {
      p.x += dx;
      p.y += dy;
    }

    this.phase = 'SOLVED';
    sfx.victory();
    this._syncUI();

    for (let i = 0; i < 40; i++) {
      this._spawnSparks(
        this.frameLeft + Math.random() * this.frameW,
        this.frameTop + Math.random() * this.frameH,
        ['#38bdf8', '#22c55e', '#f59e0b', '#f472b6'][i % 4],
        2
      );
    }

    this.winPieces.textContent = String(this.pieces.length);
    this.winTime.textContent = this._formatTime(this.elapsedMs);
    this.winMoves.textContent = String(this.moves);
    setTimeout(() => {
      if (this.phase === 'SOLVED') {
        this.victoryModal.classList.remove('hidden');
      }
    }, 550);
  }

  _spawnSparks(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
        color,
        size: 2 + Math.random() * 2.5,
      });
    }
  }

  _formatTime(ms) {
    const totalSec = Math.floor(ms / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  _loop(now) {
    const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;

    if (this.phase === 'REARRANGE') {
      this.elapsedMs += dt * 1000;
      this.statTime.textContent = this._formatTime(this.elapsedMs);
    }

    // Update subtle piece cut-impulse damping
    for (const p of this.pieces) {
      if (Math.abs(p.vx) > 0.5 || Math.abs(p.vy) > 0.5) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.02, dt);
        p.vy *= Math.pow(0.02, dt);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    this._render();
    requestAnimationFrame((t) => this._loop(t));
  }

  _render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.viewW, this.viewH);

    // Draw target frame
    ctx.save();
    ctx.strokeStyle = this.phase === 'SOLVED' ? 'rgba(34, 197, 94, 0.75)' : 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = this.phase === 'SOLVED' ? 3 : 2;
    ctx.setLineDash(this.phase === 'CUT' || this.phase === 'SOLVED' ? [] : [8, 6]);
    ctx.strokeRect(this.frameLeft - 1, this.frameTop - 1, this.frameW + 2, this.frameH + 2);
    ctx.restore();

    // Ghost guide in REARRANGE phase
    if (this.phase === 'REARRANGE' && this.showGuide && this.displayCanvas) {
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.drawImage(this.displayCanvas, this.frameLeft, this.frameTop, this.frameW, this.frameH);
      ctx.restore();
    }

    // Draw pieces
    if (this.displayCanvas) {
      for (const p of this.pieces) {
        this._drawPiece(ctx, p);
      }
    }

    // Draw active laser cut line in CUT phase
    if (this.phase === 'CUT' && this.cutLine) {
      this._drawCutPreview(ctx, this.cutLine);
    }

    // Draw particles
    for (const pt of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawPiece(ctx, p) {
    const isDragged = this.dragGroup && this.dragGroup.groupId === p.groupId;
    const isHovered = this.phase === 'REARRANGE' && this.hoveredPieceId === p.id && !this.dragGroup;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);

    if (this.phase === 'REARRANGE') {
      ctx.shadowColor = isDragged ? 'rgba(56, 189, 248, 0.45)' : 'rgba(0, 0, 0, 0.5)';
      ctx.shadowBlur = isDragged ? 20 : 10;
      ctx.shadowOffsetY = isDragged ? 8 : 4;
    }

    // Polygon path in centroid-centered coordinates
    ctx.beginPath();
    p.poly.forEach((v, idx) => {
      const lx = v.x - p.centroid.x;
      const ly = v.y - p.centroid.y;
      if (idx === 0) ctx.moveTo(lx, ly);
      else ctx.lineTo(lx, ly);
    });
    ctx.closePath();

    ctx.save();
    ctx.clip();
    ctx.drawImage(this.displayCanvas, -p.centroid.x, -p.centroid.y);
    ctx.restore();

    // Crisp edge stroke
    ctx.shadowColor = 'transparent';
    if (this.phase !== 'SOLVED') {
      ctx.lineWidth = isDragged || isHovered ? 2.2 : 1.4;
      ctx.strokeStyle = isDragged
        ? '#38bdf8'
        : isHovered
          ? 'rgba(255, 255, 255, 0.75)'
          : 'rgba(255, 255, 255, 0.35)';
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawCutPreview(ctx, line) {
    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 5]);
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(line.x1, line.y1);
    ctx.lineTo(line.x2, line.y2);
    ctx.stroke();
    ctx.restore();

    // Highlight intersection points on pieces that would be split
    for (const p of this.pieces) {
      const a = worldToImage(line.x1, line.y1, p);
      const b = worldToImage(line.x2, line.y2, p);
      const split = splitPolygonBySegment(p.poly, a, b, MIN_PIECE_AREA);
      if (!split) continue;
      const hits = findCutIntersections(p.poly, a, b);
      if (!hits) continue;
      for (const h of hits) {
        const wh = imageToWorld(h.x, h.y, p);
        ctx.save();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(wh.x, wh.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new UndoMissionGame();
});
