/* ==========================================================================
   VISUAL ARITHMETIC LAB — MASTER ENGINE & CURRICULUM IMPLEMENTATION (v5 Definitive)
   Constructivist Mathematics Laboratory for 10-14 Year Olds
   ========================================================================== */

// --- Global Application State ---
const AppState = {
  activeModule: 'mod5', // Default starting to mod5 or mod1 (let's default to mod1)
  soundEnabled: true,
  abstractMode: false,
  numberingEnabled: true,
  modules: {},
  progress: {
    visited: {},
    mod7Step: 1
  }
};

// --- Web Audio API Tactile Sound Engine ---
class SoundEngine {
  constructor() {
    this.ctx = null;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
  }

  playPop(freq = 440, type = 'sine', duration = 0.08) {
    if (!AppState.soundEnabled) return;
    this.init();
    if (!this.ctx) return;

    try {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      gain.gain.setValueAtTime(0.18, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {
      // Ignore audio errors if blocked
    }
  }

  playSeal() {
    if (!AppState.soundEnabled) return;
    setTimeout(() => this.playPop(523.25, 'triangle', 0.1), 0);
    setTimeout(() => this.playPop(659.25, 'triangle', 0.1), 80);
    setTimeout(() => this.playPop(783.99, 'triangle', 0.15), 160);
  }

  playSuccess() {
    if (!AppState.soundEnabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.50];
    notes.forEach((freq, idx) => {
      setTimeout(() => this.playPop(freq, 'sine', 0.18), idx * 85);
    });
  }

  playRegroup() {
    if (!AppState.soundEnabled) return;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, idx) => {
      setTimeout(() => this.playPop(freq, 'triangle', 0.12), idx * 75);
    });
  }
}

const sfx = new SoundEngine();

// ============================================================================
// GLOBAL "ROUGH WORK" WHITEBOARD DRAWER
// Single shared slide-in drawer used by Addition, Subtraction, Multiplication,
// Division, and the ÷9 Divisibility lab to show the handwritten symbolic
// proof next to (not on top of) the interactive visual.
// ============================================================================
function openRoughDrawer(title, htmlContent) {
  const drawer = document.getElementById('rough-drawer');
  const backdrop = document.getElementById('rough-drawer-backdrop');
  const titleEl = document.getElementById('rough-drawer-title');
  const bodyEl = document.getElementById('rough-drawer-body');
  if (!drawer || !backdrop || !titleEl || !bodyEl) return;

  titleEl.innerHTML = `🧮 ${title}`;
  bodyEl.innerHTML = htmlContent;
  drawer.classList.remove('hidden');
  backdrop.classList.remove('hidden');
  sfx.playPop(600);
}

function closeRoughDrawer() {
  const drawer = document.getElementById('rough-drawer');
  const backdrop = document.getElementById('rough-drawer-backdrop');
  if (drawer) drawer.classList.add('hidden');
  if (backdrop) backdrop.classList.add('hidden');
}

// --- LocalStorage Persistence ---
function loadProgress() {
  try {
    const saved = localStorage.getItem('val_progress_v5');
    if (saved) {
      const parsed = JSON.parse(saved);
      AppState.progress = { ...AppState.progress, ...parsed };
      if (parsed.lastModule && AppState.modules[parsed.lastModule]) {
        AppState.activeModule = parsed.lastModule;
      }
    }
  } catch (e) {}
}

function saveProgress() {
  try {
    AppState.progress.lastModule = AppState.activeModule;
    AppState.progress.visited[AppState.activeModule] = true;
    localStorage.setItem('val_progress_v5', JSON.stringify(AppState.progress));
  } catch (e) {}
}

function resetProgress() {
  if (confirm("Reset all saved progress and return to Module 1?")) {
    localStorage.removeItem('val_progress_v5');
    AppState.progress = { visited: {}, mod7Step: 1 };
    switchModule('mod1');
  }
}

// --- Module Registry Pattern ---
function registerModule(config) {
  AppState.modules[config.id] = config;
}

function switchModule(modId) {
  if (!AppState.modules[modId] || AppState.modules[modId].locked) return;
  AppState.activeModule = modId;
  saveProgress();
  renderSidebar();
  renderActiveModule();
}

function renderSidebar() {
  const sidebar = document.getElementById('sidebar-nav');
  if (!sidebar) return;
  sidebar.innerHTML = '';

  const sectionTitle = document.createElement('div');
  sectionTitle.className = 'nav-section-title';
  sectionTitle.textContent = 'Curriculum Modules';
  sidebar.appendChild(sectionTitle);

  Object.values(AppState.modules).forEach(mod => {
    const btn = document.createElement('button');
    btn.className = `nav-item ${AppState.activeModule === mod.id ? 'active' : ''} ${mod.flagship ? 'flagship' : ''} ${mod.locked ? 'locked' : ''}`;
    btn.onclick = () => switchModule(mod.id);

    const titleSpan = document.createElement('span');
    titleSpan.textContent = mod.navLabel;
    btn.appendChild(titleSpan);

    if (mod.badge) {
      const badge = document.createElement('span');
      badge.className = `nav-badge ${mod.badgeClass || ''}`;
      badge.textContent = mod.badge;
      btn.appendChild(badge);
    }

    sidebar.appendChild(btn);
  });
}

function renderActiveModule() {
  const container = document.getElementById('module-container');
  if (!container) return;

  const mod = AppState.modules[AppState.activeModule];
  if (!mod) return;

  container.innerHTML = mod.getHTML();
  if (mod.onShow) {
    mod.onShow(container);
  }
}

// ============================================================================
// CORE REUSABLE PRIMITIVE 1: PLACE VALUE RENDERER (Accurate Composed Bundles)
// ============================================================================
function renderPlaceValueAccurate(container, n, abstractMode = AppState.abstractMode, showNumbering = AppState.numberingEnabled) {
  container.innerHTML = '';
  container.className = 'place-value-stage';

  const thousands = Math.floor(n / 1000);
  const hundreds = Math.floor((n % 1000) / 100);
  const tens = Math.floor((n % 100) / 10);
  const ones = n % 10;

  let cellIndexCounter = 1;

  // Render Thousands (Schematic block - the one exception)
  if (thousands > 0) {
    const grp = document.createElement('div');
    grp.className = 'bundle-group animate-pop';
    grp.innerHTML = `<div class="bundle-group-title">${thousands} Thousand${thousands > 1 ? 's' : ''}</div>`;
    const boxContainer = document.createElement('div');
    boxContainer.className = 'bundle-container';

    for (let i = 0; i < thousands; i++) {
      const bThous = document.createElement('div');
      bThous.className = 'bundle-thousand';
      bThous.innerHTML = `
        <div class="bundle-label">${abstractMode ? '1' : '1000'}</div>
        <div class="bundle-thousand-icon">📦</div>
        <div class="bundle-thousand-label">1000</div>
      `;
      boxContainer.appendChild(bThous);
      cellIndexCounter += 1000;
    }
    grp.appendChild(boxContainer);
    container.appendChild(grp);
  }

  // Render Hundreds (Real 10x10 grids of 100 real cells made of 10 Ten-columns)
  if (hundreds > 0) {
    const grp = document.createElement('div');
    grp.className = 'bundle-group animate-pop';
    grp.innerHTML = `<div class="bundle-group-title">${hundreds} Hundred${hundreds > 1 ? 's' : ''}</div>`;
    const boxContainer = document.createElement('div');
    boxContainer.className = 'bundle-container';

    for (let h = 0; h < hundreds; h++) {
      const bHund = document.createElement('div');
      bHund.className = 'bundle-hundred';
      bHund.innerHTML = `<div class="bundle-label">${abstractMode ? '1' : '100'}</div>`;

      for (let col = 0; col < 10; col++) {
        const bTen = document.createElement('div');
        bTen.className = 'bundle-ten';
        for (let row = 0; row < 10; row++) {
          const cell = document.createElement('div');
          cell.className = 'cell';
          if (showNumbering && n <= 150) cell.textContent = cellIndexCounter;
          cellIndexCounter++;
          bTen.appendChild(cell);
        }
        bHund.appendChild(bTen);
      }
      boxContainer.appendChild(bHund);
    }
    grp.appendChild(boxContainer);
    container.appendChild(grp);
  }

  // Render Tens (Real stacked columns of 10 cells)
  if (tens > 0) {
    const grp = document.createElement('div');
    grp.className = 'bundle-group animate-pop';
    grp.innerHTML = `<div class="bundle-group-title">${tens} Ten${tens > 1 ? 's' : ''}</div>`;
    const boxContainer = document.createElement('div');
    boxContainer.className = 'bundle-container';

    for (let t = 0; t < tens; t++) {
      const bTen = document.createElement('div');
      bTen.className = 'bundle-ten';
      bTen.innerHTML = `<div class="bundle-label">${abstractMode ? '1' : '10'}</div>`;
      for (let row = 0; row < 10; row++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        if (showNumbering && n <= 150) cell.textContent = cellIndexCounter;
        cellIndexCounter++;
        bTen.appendChild(cell);
      }
      boxContainer.appendChild(bTen);
    }
    grp.appendChild(boxContainer);
    container.appendChild(grp);
  }

  // Render Ones (Atomic single cells)
  if (ones > 0 || n === 0) {
    const grp = document.createElement('div');
    grp.className = 'bundle-group animate-pop';
    grp.innerHTML = `<div class="bundle-group-title">${ones} One${ones !== 1 ? 's' : ''}</div>`;
    const boxContainer = document.createElement('div');
    boxContainer.className = 'bundle-container';

    const countToRender = n === 0 ? 0 : ones;
    for (let o = 0; o < countToRender; o++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      if (showNumbering && n <= 150) cell.textContent = cellIndexCounter;
      cellIndexCounter++;
      boxContainer.appendChild(cell);
    }
    grp.appendChild(boxContainer);
    container.appendChild(grp);
  }
}

// ============================================================================
// CORE REUSABLE PRIMITIVE 2: DIVISION & GROUPING GRID ENGINE
// (With Hollow Empty Leftovers Rule & Speed UI Controls)
// ============================================================================
const GROUP_PALETTE = [
  '#00f2fe', '#ff7e5f', '#c471ed', '#38ef7d', 
  '#ec4899', '#facc15', '#60a5fa', '#f97316', 
  '#a855f7', '#14b8a6', '#f43f5e', '#8b5cf6'
];

class DivisionGridEngine {
  constructor(N, divisor = 9, onUpdate = null) {
    this.N = N;
    this.divisor = divisor;
    this.order = []; // Running list of placed cell indices
    this.onUpdate = onUpdate;
  }

  toggleCell(cellIdx) {
    const pos = this.order.indexOf(cellIdx);
    if (pos === -1) {
      this.order.push(cellIdx);
      sfx.playPop(400 + (this.order.length % this.divisor) * 45);
      if (this.order.length % this.divisor === 0) {
        sfx.playSeal();
      }
    } else {
      this.order.splice(pos, 1);
      sfx.playPop(300);
    }
    if (this.onUpdate) this.onUpdate();
  }

  formNextGroup() {
    const currentGroups = Math.floor(this.order.length / this.divisor);
    const maxGroups = Math.floor(this.N / this.divisor);
    if (currentGroups < maxGroups) {
      const targetCount = (currentGroups + 1) * this.divisor;
      this.order = [];
      for (let i = 0; i < targetCount; i++) {
        this.order.push(i);
      }
      sfx.playSeal();
    } else {
      sfx.playPop(250);
    }
    if (this.onUpdate) this.onUpdate();
  }

  groupAllPossible() {
    const maxGroups = Math.floor(this.N / this.divisor);
    const targetCount = maxGroups * this.divisor;
    this.order = [];
    for (let i = 0; i < targetCount; i++) {
      this.order.push(i);
    }
    sfx.playSuccess();
    if (this.onUpdate) this.onUpdate();
  }

  clearAll() {
    this.order = [];
    sfx.playPop(250);
    if (this.onUpdate) this.onUpdate();
  }

  render(container) {
    container.innerHTML = '';
    const wrapper = document.createElement('div');
    wrapper.className = 'grouping-grid-wrapper';

    const grid = document.createElement('div');
    grid.className = 'grouping-grid';

    const maxGroupedCount = Math.floor(this.N / this.divisor) * this.divisor;

    // Layout: 10 rows, columns filling left to right
    for (let i = 0; i < this.N; i++) {
      const btn = document.createElement('button');
      btn.className = 'grid-cell';
      btn.setAttribute('aria-label', `Box ${i + 1}`);

      const orderPos = this.order.indexOf(i);

      if (orderPos !== -1) {
        btn.classList.add('filled');
        const groupNum = Math.floor(orderPos / this.divisor);
        const colorIdx = groupNum % GROUP_PALETTE.length;
        btn.style.backgroundColor = GROUP_PALETTE[colorIdx];
        
        const cellsInThisGroup = this.order.filter((_, idx) => Math.floor(idx / this.divisor) === groupNum).length;
        if (cellsInThisGroup === this.divisor) {
          btn.classList.add('sealed');
        }
        btn.textContent = (orderPos % this.divisor) + 1;
      } else {
        // If this box is beyond maxGroupedCount when all possible groups are formed, or if unplaced,
        // it stays uncolored. If it is in the remainder zone when all complete groups are made,
        // style it clearly as an empty leftover!
        if (this.order.length === maxGroupedCount && i >= maxGroupedCount) {
          btn.classList.add('leftover-empty');
          btn.textContent = '∅';
          btn.title = 'Uncolored / Empty Remainder Box!';
        }
      }

      btn.onclick = () => {
        this.toggleCell(i);
        this.render(container);
      };

      grid.appendChild(btn);
    }

    wrapper.appendChild(grid);
    container.appendChild(wrapper);
  }
}

// ============================================================================
// CURRICULUM MODULES (1 to 8)
// ============================================================================

// --- Module 1: What is a Number? ---
registerModule({
  id: 'mod1',
  navLabel: '1. What is a Number?',
  badge: 'Base 10',
  badgeClass: 'live',
  getHTML: () => `
    <div class="module-header">
      <h2 class="module-title"><span>📦</span> What is a Number?</h2>
      <p class="module-prompt">Explore how numbers are built out of real sub-units: Boxes, Columns of Ten, and Grids of Hundred.</p>
    </div>

    <div class="control-bar">
      <div class="input-group">
        <span class="input-label">Number N:</span>
        <input type="number" id="mod1-input" class="number-input" value="235" min="1" max="999">
      </div>
      <button id="mod1-btn-random" class="btn-action">🎲 Random Number</button>
      <button id="mod1-btn-preset1" class="btn-action btn-secondary">15</button>
      <button id="mod1-btn-preset2" class="btn-action btn-secondary">142</button>
      <button id="mod1-btn-preset3" class="btn-action btn-secondary">324</button>
    </div>

    <div class="chips-bar" id="mod1-chips"></div>
    <div id="mod1-stage"></div>
  `,
  onShow: (container) => {
    const input = container.querySelector('#mod1-input');
    const stage = container.querySelector('#mod1-stage');
    const chips = container.querySelector('#mod1-chips');

    const update = () => {
      let val = parseInt(input.value) || 0;
      val = Math.max(0, Math.min(999, val));
      
      const hu = Math.floor((val % 1000) / 100);
      const te = Math.floor((val % 100) / 10);
      const on = val % 10;

      chips.innerHTML = `
        ${hu > 0 ? `<span class="chip hundred">🟥 ${hu} Hundred${hu > 1 ? 's' : ''} (${hu*100} boxes)</span>` : ''}
        ${te > 0 ? `<span class="chip ten">🟨 ${te} Ten${te > 1 ? 's' : ''} (${te*10} boxes)</span>` : ''}
        <span class="chip one">🟦 ${on} One${on !== 1 ? 's' : ''}</span>
        <span class="chip" style="border-color: #64748b; color: #fff;">Total: ${val} boxes</span>
      `;

      renderPlaceValueAccurate(stage, val);
    };

    input.oninput = update;
    container.querySelector('#mod1-btn-random').onclick = () => {
      input.value = Math.floor(Math.random() * 450) + 12;
      sfx.playPop(450);
      update();
    };
    container.querySelector('#mod1-btn-preset1').onclick = () => { input.value = 15; update(); };
    container.querySelector('#mod1-btn-preset2').onclick = () => { input.value = 142; update(); };
    container.querySelector('#mod1-btn-preset3').onclick = () => { input.value = 324; update(); };

    update();
  }
});

// --- Module 2: Addition (Multi-Stage Combining & Regrouping) ---
registerModule({
  id: 'mod2',
  navLabel: '2. Addition (Regrouping)',
  badge: 'Multi-Stage',
  badgeClass: 'live',
  getHTML: () => `
    <div class="module-header">
      <h2 class="module-title"><span>➕</span> Addition: Combining & Regrouping</h2>
      <p class="module-prompt">Two collections start as numbered loose boxes. Predict their sum, then combine them to watch automatic regrouping into full Ten columns!</p>
    </div>

    <div class="control-bar">
      <div class="input-group">
        <span class="input-label">Collection A:</span>
        <input type="number" id="mod2-a" class="number-input" value="27" min="1" max="99">
      </div>
      <div class="input-group">
        <span class="input-label">+ Collection B:</span>
        <input type="number" id="mod2-b" class="number-input" value="16" min="1" max="99">
      </div>
      <div class="input-group">
        <span class="input-label">Prediction:</span>
        <input type="number" id="mod2-pred" class="number-input" placeholder="?">
      </div>
      <button id="mod2-combine" class="btn-action">✨ Combine & Regroup</button>
      <button id="mod2-new" class="btn-action btn-secondary">🎲 New Problem</button>
      <button id="mod2-rough" class="btn-action btn-secondary">🧮 Math Rough Sheet</button>
    </div>

    <div id="mod2-feedback" class="chips-bar" style="min-height: 42px;"></div>
    <div id="mod2-stage"></div>
  `,
  onShow: (container) => {
    const inputA = container.querySelector('#mod2-a');
    const inputB = container.querySelector('#mod2-b');
    const inputPred = container.querySelector('#mod2-pred');
    const feedback = container.querySelector('#mod2-feedback');
    const stage = container.querySelector('#mod2-stage');

    const renderPreCombined = () => {
      feedback.innerHTML = `<span class="chip" style="border-color: #64748b;">Notice how loose boxes are numbered. Watch how bridging 10 ones stacks into a new Ten!</span>`;
      stage.innerHTML = '';
      stage.className = 'place-value-stage';

      const a = parseInt(inputA.value) || 0;
      const b = parseInt(inputB.value) || 0;

      // Collection A
      const grpA = document.createElement('div');
      grpA.className = 'bundle-group animate-pop';
      grpA.innerHTML = `<div class="bundle-group-title" style="color: var(--color-one);">Collection A (${a})</div>`;
      const contA = document.createElement('div');
      contA.className = 'bundle-container';
      for (let i = 1; i <= a; i++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.style.backgroundColor = 'var(--color-one)';
        cell.textContent = i;
        contA.appendChild(cell);
      }
      grpA.appendChild(contA);

      // Plus Symbol
      const plus = document.createElement('div');
      plus.className = 'animate-pop';
      plus.innerHTML = `<span style="font-size: 3rem; font-weight: 900; color: #64748b; align-self: center;">+</span>`;
      
      // Collection B
      const grpB = document.createElement('div');
      grpB.className = 'bundle-group animate-pop';
      grpB.innerHTML = `<div class="bundle-group-title" style="color: #f97316;">Collection B (${b})</div>`;
      const contB = document.createElement('div');
      contB.className = 'bundle-container';
      for (let i = 1; i <= b; i++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.style.backgroundColor = '#f97316';
        cell.textContent = a + i;
        contB.appendChild(cell);
      }
      grpB.appendChild(contB);

      stage.appendChild(grpA);
      stage.appendChild(plus);
      stage.appendChild(grpB);
    };

    inputA.oninput = renderPreCombined;
    inputB.oninput = renderPreCombined;

    container.querySelector('#mod2-combine').onclick = () => {
      const a = parseInt(inputA.value) || 0;
      const b = parseInt(inputB.value) || 0;
      const sum = a + b;
      const pred = parseInt(inputPred.value);

      sfx.playRegroup();

      feedback.innerHTML = `<span class="chip ten">⚡ Phase 1: All ${sum} numbered boxes combined! Watch 10 loose boxes regroup into a full Ten column...</span>`;
      stage.innerHTML = '';
      const poolGrp = document.createElement('div');
      poolGrp.className = 'bundle-group animate-pop';
      poolGrp.innerHTML = `<div class="bundle-group-title">Combined Loose Boxes (${sum})</div>`;
      const poolCont = document.createElement('div');
      poolCont.className = 'bundle-container';

      for (let i = 1; i <= sum; i++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.textContent = i;
        if (i <= a) cell.style.backgroundColor = 'var(--color-one)';
        else cell.style.backgroundColor = '#f97316';

        if (sum >= 10 && i <= 10) {
          cell.classList.add('regroup-glow');
        }
        poolCont.appendChild(cell);
      }
      poolGrp.appendChild(poolCont);
      stage.appendChild(poolGrp);

      setTimeout(() => {
        sfx.playSuccess();
        renderPlaceValueAccurate(stage, sum);

        if (!isNaN(pred)) {
          if (pred === sum) {
            feedback.innerHTML = `<span class="chip leftover">🎯 Prediction ${pred} is EXACTLY RIGHT! ${a} + ${b} = ${sum}</span>`;
          } else {
            feedback.innerHTML = `<span class="chip" style="border-color: #f59e0b; color: #f59e0b;">You predicted ${pred}, but the real total is ${sum}. Notice how the 10 loose boxes stacked into a full Ten!</span>`;
          }
        } else {
          feedback.innerHTML = `<span class="chip leftover">✨ Combined & Regrouped Total: ${a} + ${b} = ${sum}</span>`;
        }
      }, 1250);
    };

    container.querySelector('#mod2-new').onclick = () => {
      inputA.value = Math.floor(Math.random() * 40) + 14;
      inputB.value = Math.floor(Math.random() * 35) + 8;
      inputPred.value = '';
      renderPreCombined();
    };

    container.querySelector('#mod2-rough').onclick = () => {
      const a = parseInt(inputA.value) || 0;
      const b = parseInt(inputB.value) || 0;
      const sum = a + b;
      const aOnes = a % 10, aTens = Math.floor(a / 10);
      const bOnes = b % 10, bTens = Math.floor(b / 10);
      const onesSum = aOnes + bOnes;
      const carry = onesSum >= 10 ? 1 : 0;
      const onesDigit = onesSum % 10;
      const tensDigit = aTens + bTens + carry;
      const aStr = String(a).padStart(3, ' ');
      const bStr = String(b).padStart(3, ' ');
      const sumStr = String(sum).padStart(3, ' ');
      openRoughDrawer('Addition Rough Work', `
        <h4>Column Addition: ${a} + ${b}</h4>
        <p class="work-line">${carry ? `  <span class="ink-highlight">${carry}</span>` : '   '}</p>
        <p class="work-line">  ${aStr}</p>
        <p class="work-line">+ ${bStr}</p>
        <p class="work-line">------</p>
        <p class="work-line">  ${sumStr}</p>
        <p style="margin-top: 1rem;">Ones column: <span class="ink-blue">${aOnes} + ${bOnes} = ${onesSum}</span>${carry ? `, so we write <strong>${onesDigit}</strong> and carry <span class="ink-highlight">1</span> Ten.` : `, so we write <strong>${onesDigit}</strong>, no carry.`}</p>
        <p>Tens column: <span class="ink-blue">${aTens} + ${bTens}${carry ? ' + 1 (carried)' : ''} = ${tensDigit}</span></p>
        <p style="margin-top: 0.8rem;">✨ <strong>${a} + ${b} = ${sum}</strong></p>
      `);
    };

    renderPreCombined();
  }
});

// --- Module 3: Subtraction (Click-to-Uncolor Take-Away) ---
registerModule({
  id: 'mod3',
  navLabel: '3. Subtraction (Take-Away)',
  badge: 'Interactive',
  badgeClass: 'live',
  getHTML: () => `
    <div class="module-header">
      <h2 class="module-title"><span>➖</span> Subtraction: Click-to-Uncolor Take-Away</h2>
      <p class="module-prompt">Start with ${''}<strong>Start</strong> numbered colored boxes. Click boxes to take them away (uncolor them) one at a time until you've taken away exactly the amount you need!</p>
    </div>

    <div class="control-bar">
      <div class="input-group">
        <span class="input-label">Start Number:</span>
        <input type="number" id="mod3-start" class="number-input" value="50" min="1" max="100">
      </div>
      <div class="input-group">
        <span class="input-label">Take Away:</span>
        <input type="number" id="mod3-sub" class="number-input" value="26" min="0" max="100">
      </div>
      <button id="mod3-btn-instant" class="btn-action btn-gold">⚡ Take Away Instantly</button>
      <button id="mod3-btn-reset" class="btn-action btn-secondary">🔄 Reset Boxes</button>
      <button id="mod3-rough" class="btn-action btn-secondary">🧮 Math Rough Sheet</button>
    </div>

    <div id="mod3-chips" class="chips-bar"></div>
    <div id="mod3-stage" class="grouping-stage"></div>
  `,
  onShow: (container) => {
    const inputStart = container.querySelector('#mod3-start');
    const inputSub = container.querySelector('#mod3-sub');
    const chips = container.querySelector('#mod3-chips');
    const stage = container.querySelector('#mod3-stage');

    // uncolored holds the set of box-indices (0-based) the student has clicked away
    let uncolored = new Set();

    const getVals = () => {
      const start = Math.max(1, Math.min(100, parseInt(inputStart.value) || 50));
      const target = Math.max(0, Math.min(start, parseInt(inputSub.value) || 0));
      return { start, target };
    };

    const renderStage = () => {
      const { start, target } = getVals();
      const takenSoFar = uncolored.size;
      const remaining = start - takenSoFar;

      let chipsHTML = `
        <span class="chip" style="border-color: #f43f5e; color: #f43f5e;">Taken Away: ${takenSoFar} / ${target}</span>
        <span class="chip leftover">Remaining Colored Boxes: ${remaining}</span>
      `;
      if (takenSoFar === target) {
        chipsHTML += `<span class="chip" style="background: var(--color-one-bg); border-color: var(--color-one); font-weight: 800; color: #fff;">🎯 ${start} - ${target} = ${start - target}</span>`;
      } else if (takenSoFar > target) {
        chipsHTML += `<span class="chip" style="border-color: #f59e0b; color: #f59e0b;">You've uncolored too many! Click an uncolored box to recolor it.</span>`;
      }
      chips.innerHTML = chipsHTML;

      stage.innerHTML = '';
      const wrapper = document.createElement('div');
      wrapper.className = 'grouping-grid-wrapper';
      const grid = document.createElement('div');
      grid.className = 'grouping-grid';

      for (let i = 0; i < start; i++) {
        const btn = document.createElement('button');
        btn.className = 'grid-cell';
        btn.setAttribute('aria-label', `Box ${i + 1}`);

        if (uncolored.has(i)) {
          btn.classList.add('leftover-empty');
          btn.textContent = '∅';
          btn.title = 'Taken away — click to put back';
        } else {
          btn.classList.add('filled');
          btn.style.backgroundColor = 'var(--color-one)';
          btn.textContent = i + 1;
          btn.title = 'Click to take this box away';
        }

        btn.onclick = () => {
          if (uncolored.has(i)) {
            uncolored.delete(i);
            sfx.playPop(300);
          } else {
            uncolored.add(i);
            sfx.playPop(400 + (uncolored.size % 10) * 30);
            if (uncolored.size === target) sfx.playSuccess();
          }
          renderStage();
        };

        grid.appendChild(btn);
      }
      wrapper.appendChild(grid);
      stage.appendChild(wrapper);
    };

    inputStart.oninput = () => { uncolored.clear(); renderStage(); };
    inputSub.oninput = () => { renderStage(); };

    container.querySelector('#mod3-btn-instant').onclick = () => {
      const { start, target } = getVals();
      uncolored = new Set(Array.from({ length: target }, (_, i) => i));
      sfx.playSuccess();
      renderStage();
    };

    container.querySelector('#mod3-btn-reset').onclick = () => {
      uncolored.clear();
      sfx.playPop(250);
      renderStage();
    };

    container.querySelector('#mod3-rough').onclick = () => {
      const { start, target } = getVals();
      const result = start - target;
      const sOnes = start % 10, sTens = Math.floor(start / 10);
      const tOnes = target % 10, tTens = Math.floor(target / 10);
      const needsBorrow = sOnes < tOnes;
      let onesResult, tensResult, borrowLine;
      if (needsBorrow) {
        onesResult = (sOnes + 10) - tOnes;
        tensResult = (sTens - 1) - tTens;
        borrowLine = `<p>Ones column: ${sOnes} is smaller than ${tOnes}, so we <span class="ink-highlight">borrow 1 Ten</span> from the Tens column. That turns ${sOnes} into <span class="ink-highlight">${sOnes + 10}</span>, and leaves ${sTens - 1} Tens.</p>
        <p>Now: <span class="ink-blue">${sOnes + 10} − ${tOnes} = ${onesResult}</span></p>
        <p>Tens column: <span class="ink-blue">${sTens - 1} − ${tTens} = ${tensResult}</span></p>`;
      } else {
        onesResult = sOnes - tOnes;
        tensResult = sTens - tTens;
        borrowLine = `<p>Ones column: <span class="ink-blue">${sOnes} − ${tOnes} = ${onesResult}</span> (no borrowing needed).</p>
        <p>Tens column: <span class="ink-blue">${sTens} − ${tTens} = ${tensResult}</span></p>`;
      }
      openRoughDrawer('Subtraction Rough Work', `
        <h4>Column Subtraction: ${start} − ${target}</h4>
        <p class="work-line">${needsBorrow ? `  <span class="ink-highlight">${sTens - 1}</span><span class="ink-highlight">${sOnes + 10}</span>` : `  ${String(start).padStart(2, ' ')}`}</p>
        <p class="work-line">  ${needsBorrow ? `<s>${sTens}</s><s>${sOnes}</s>` : String(start).padStart(2, ' ')}</p>
        <p class="work-line">− ${String(target).padStart(2, ' ')}</p>
        <p class="work-line">------</p>
        <p class="work-line">  ${String(result).padStart(2, ' ')}</p>
        ${borrowLine}
        <p style="margin-top: 0.8rem;">✨ <strong>${start} − ${target} = ${result}</strong></p>
        <p style="margin-top: 0.6rem; color: #475569;">This matches the boxes: you uncolored ${target} boxes and ${result} colored boxes remain!</p>
      `);
    };

    renderStage();
  }
});

// --- Module 4: Multiplication (Fixed Group × Repeated Copies) ---
registerModule({
  id: 'mod4',
  navLabel: '4. Multiplication (Copies)',
  badge: 'Repeated Groups',
  badgeClass: 'live',
  getHTML: () => `
    <div class="module-header">
      <h2 class="module-title"><span>✖️</span> Multiplication: Repeated Copies of a Fixed Group</h2>
      <p class="module-prompt">For example 3 × 8: first show 1 fixed group of the <strong>bigger</strong> number (8 boxes), then reveal <strong>copies</strong> of it — one copy per count of the <strong>smaller</strong> number (3 copies) — until they're all colored and counted!</p>
    </div>

    <div class="control-bar">
      <div class="input-group">
        <span class="input-label">Number 1:</span>
        <input type="number" id="mod4-a" class="number-input" value="3" min="1" max="12">
      </div>
      <div class="input-group">
        <span class="input-label">× Number 2:</span>
        <input type="number" id="mod4-b" class="number-input" value="8" min="1" max="12">
      </div>
      <button id="mod4-next" class="btn-action btn-gold">⚡ Show Next Copy</button>
      <button id="mod4-all" class="btn-action">⚡ Show All Copies</button>
      <button id="mod4-reset" class="btn-action btn-secondary">🔄 Reset</button>
      <button id="mod4-rough" class="btn-action btn-secondary">🧮 Math Rough Sheet</button>
    </div>

    <div id="mod4-chips" class="chips-bar"></div>
    <div id="mod4-stage" style="display: flex; flex-direction: column; gap: 0.9rem;"></div>
  `,
  onShow: (container) => {
    const inputA = container.querySelector('#mod4-a');
    const inputB = container.querySelector('#mod4-b');
    const chips = container.querySelector('#mod4-chips');
    const stage = container.querySelector('#mod4-stage');

    let copiesShown = 0;

    const getVals = () => {
      const n1 = Math.max(1, Math.min(12, parseInt(inputA.value) || 3));
      const n2 = Math.max(1, Math.min(12, parseInt(inputB.value) || 8));
      const bigger = Math.max(n1, n2);
      const smaller = Math.min(n1, n2);
      return { n1, n2, bigger, smaller };
    };

    const renderCopy = (bigger, colorIdx) => {
      const grp = document.createElement('div');
      grp.className = 'bundle-group animate-pop';
      const cont = document.createElement('div');
      cont.className = 'bundle-container';
      const color = GROUP_PALETTE[colorIdx % GROUP_PALETTE.length];
      for (let i = 1; i <= bigger; i++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.style.backgroundColor = color;
        cell.textContent = i;
        cont.appendChild(cell);
      }
      grp.appendChild(cont);
      return grp;
    };

    const render = () => {
      const { n1, n2, bigger, smaller } = getVals();
      copiesShown = Math.min(copiesShown, smaller);
      const runningTotal = copiesShown * bigger;

      chips.innerHTML = `
        <span class="chip ten">Fixed Group Size: ${bigger} boxes</span>
        <span class="chip one">Copies Shown: ${copiesShown} / ${smaller}</span>
        <span class="chip leftover">Running Total: ${copiesShown} × ${bigger} = ${runningTotal}</span>
        ${copiesShown === smaller ? `<span class="chip" style="background: var(--color-one-bg); border-color: var(--color-one); font-weight: 800; color: #fff;">🎯 ${n1} × ${n2} = ${bigger * smaller}</span>` : ''}
      `;

      stage.innerHTML = '';
      const label = document.createElement('div');
      label.style.cssText = 'color: var(--text-muted); font-size: 0.95rem;';
      label.textContent = `1 fixed group of ${bigger} — copied ${smaller} time${smaller === 1 ? '' : 's'} (${n1} × ${n2}):`;
      stage.appendChild(label);

      for (let c = 0; c < copiesShown; c++) {
        const row = document.createElement('div');
        row.style.cssText = 'display: flex; align-items: center; gap: 0.75rem;';
        const copyLabel = document.createElement('div');
        copyLabel.style.cssText = 'font-family: var(--font-mono); font-weight: 800; color: var(--text-muted); min-width: 70px;';
        copyLabel.textContent = `Copy ${c + 1}:`;
        row.appendChild(copyLabel);
        row.appendChild(renderCopy(bigger, c));
        stage.appendChild(row);
      }
    };

    inputA.oninput = () => { copiesShown = 0; render(); };
    inputB.oninput = () => { copiesShown = 0; render(); };

    container.querySelector('#mod4-next').onclick = () => {
      const { smaller } = getVals();
      if (copiesShown < smaller) {
        copiesShown++;
        sfx.playPop(400 + copiesShown * 40);
        if (copiesShown === smaller) sfx.playSuccess();
        render();
      } else {
        sfx.playPop(250);
      }
    };

    container.querySelector('#mod4-all').onclick = () => {
      const { smaller } = getVals();
      copiesShown = smaller;
      sfx.playSuccess();
      render();
    };

    container.querySelector('#mod4-reset').onclick = () => {
      copiesShown = 0;
      sfx.playPop(250);
      render();
    };

    container.querySelector('#mod4-rough').onclick = () => {
      const { n1, n2, bigger, smaller } = getVals();
      const total = bigger * smaller;
      const repeatedAddition = Array(smaller).fill(bigger).join(' + ');
      openRoughDrawer('Multiplication Rough Work', `
        <h4>Multiplication as Repeated Addition: ${n1} × ${n2}</h4>
        <p>${n1} × ${n2} means <span class="ink-blue">${smaller} copies</span> of <span class="ink-highlight">${bigger}</span>:</p>
        <p class="work-line">${repeatedAddition} = ${total}</p>
        <p style="margin-top: 1rem;">Standard fact:</p>
        <p class="work-line">  ${String(bigger).padStart(2, ' ')}</p>
        <p class="work-line">× ${String(smaller).padStart(2, ' ')}</p>
        <p class="work-line">------</p>
        <p class="work-line">  ${String(total).padStart(2, ' ')}</p>
        <p style="margin-top: 0.8rem;">✨ <strong>${n1} × ${n2} = ${total}</strong></p>
      `);
    };

    render();
  }
});

// --- Module 5: Division (Free-Play Lab With Uncolored Empty Boxes & Slidable Long Division) ---
registerModule({
  id: 'mod5',
  navLabel: '5. Division (Free-Play Lab)',
  badge: 'Definitive Lab',
  badgeClass: 'live',
  getHTML: () => `
    <div class="module-header">
      <h2 class="module-title"><span>➗</span> Division: Visual Groups & Empty Leftovers</h2>
      <p class="module-prompt">Divide N by d. Notice that whenever division is not clean, we are left with uncolored hollow empty boxes that cannot make a group!</p>
    </div>

    <div class="control-bar">
      <div class="input-group">
        <span class="input-label">Total N (Dividend):</span>
        <input type="number" id="mod5-n" class="number-input" value="38" min="1" max="150">
      </div>
      <div class="input-group">
        <span class="input-label">Divisor d:</span>
        <input type="number" id="mod5-d" class="number-input" value="9" min="2" max="15">
      </div>
      <div class="input-group" style="margin-left: 0.5rem;">
        <span class="input-label">Scrub d:</span>
        <input type="range" id="mod5-slider" class="slider-input" min="2" max="15" value="9">
      </div>
      <button id="mod5-next" class="btn-action btn-gold">⚡ Form Next Group of d</button>
      <button id="mod5-all" class="btn-action">⚡ Group All Possible</button>
      <button id="mod5-clear" class="btn-action btn-secondary">🧹 Clear Grid</button>
      <button id="mod5-rough" class="btn-action btn-secondary">🧮 Math Rough Sheet</button>
      <button id="mod5-toggle-drawer" class="btn-action btn-secondary" style="margin-left: auto;">📝 Long Division Panel</button>
    </div>

    <div id="mod5-chips" class="chips-bar"></div>
    <div id="mod5-stage" class="grouping-stage"></div>
    
    <!-- Slidable Long Division Drawer -->
    <div id="mod5-drawer" class="drawer-panel hidden"></div>
  `,
  onShow: (container) => {
    const inputN = container.querySelector('#mod5-n');
    const inputD = container.querySelector('#mod5-d');
    const sliderD = container.querySelector('#mod5-slider');
    const chips = container.querySelector('#mod5-chips');
    const stage = container.querySelector('#mod5-stage');
    const drawer = container.querySelector('#mod5-drawer');
    const toggleBtn = container.querySelector('#mod5-toggle-drawer');

    let engine = null;

    const updateDisplay = () => {
      if (!engine) return;
      const placed = engine.order.length;
      const total = engine.N;
      const d = engine.divisor;
      const fullGroups = Math.floor(placed / d);
      const maxGroups = Math.floor(total / d);
      const isComplete = (fullGroups === maxGroups);
      const leftover = total % d;

      let chipsHTML = `
        <span class="chip one">Complete Groups Formed: ${fullGroups} / ${maxGroups}</span>
      `;

      if (isComplete) {
        chipsHTML += `
          <span class="chip leftover" style="background: transparent; border: 2px dashed #94a3b8; color: #fff;">
            ∅ Hollow Uncolored Boxes Leftover: ${leftover}
          </span>
          <span class="chip" style="background: var(--color-one-bg); border-color: var(--color-one); font-weight: 800; color: #fff;">
            Fact: ${total} ÷ ${d} = ${maxGroups} remainder ${leftover}
          </span>
        `;
      }

      chips.innerHTML = chipsHTML;

      // Update slidable long division drawer
      drawer.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="color: var(--color-one); font-size: 1.3rem;">📝 Standard School Long Division Synchronizer</h3>
          <span style="font-size: 0.9rem; color: var(--text-muted);">Matches physical colored groups exactly</span>
        </div>
        <div style="display: flex; flex-wrap: wrap; gap: 2rem; align-items: center;">
          <div class="long-div-table">
            <div style="text-align: right; padding-bottom: 4px; border-bottom: 2px solid #fff; color: var(--color-one); font-weight: 900;">
              &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;${fullGroups} &nbsp;&nbsp;&nbsp;&nbsp;← Quotient (${fullGroups} complete colored groups)
            </div>
            <div style="padding-top: 4px;">
              ${d} <span style="border-left: 2px solid #fff; border-top: 2px solid #fff; padding-left: 8px;">${total}</span> &nbsp;&nbsp;&nbsp;&nbsp;← Dividend (${total} starting boxes)
            </div>
            <div style="color: #fb7185;">
              &nbsp;&nbsp;&nbsp;-${fullGroups * d} &nbsp;&nbsp;&nbsp;&nbsp;← Subtracted (${fullGroups * d} boxes placed into groups)
            </div>
            <div style="border-top: 2px solid #64748b; text-align: right; font-weight: 900; color: var(--color-leftover); padding-top: 4px;">
              &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;${placed === maxGroups * d ? leftover : '?'} &nbsp;&nbsp;&nbsp;&nbsp;← Remainder (${leftover} uncolored empty boxes!)
            </div>
          </div>
          <div style="max-width: 450px; color: var(--text-main); font-size: 1.05rem;">
            <p style="margin-bottom: 0.5rem;">💡 <strong>Why does school division work like this?</strong></p>
            <p style="color: var(--text-muted);">When you divide ${total} by ${d}, you take away equal chunks of ${d}. Once you form ${maxGroups} complete chunks (${maxGroups * d} boxes), you are left with exactly <strong>${leftover} uncolored hollow boxes</strong> that cannot form another group!</p>
          </div>
        </div>
      `;
    };

    const initEngine = () => {
      const N = Math.max(1, Math.min(150, parseInt(inputN.value) || 38));
      const d = Math.max(2, Math.min(15, parseInt(inputD.value) || 9));
      sliderD.value = d;
      engine = new DivisionGridEngine(N, d, updateDisplay);
      engine.groupAllPossible();
      engine.render(stage);
      updateDisplay();
    };

    inputN.oninput = initEngine;
    inputD.oninput = initEngine;
    sliderD.oninput = () => { inputD.value = sliderD.value; initEngine(); };

    container.querySelector('#mod5-next').onclick = () => { if (engine) { engine.formNextGroup(); engine.render(stage); } };
    container.querySelector('#mod5-all').onclick = () => { if (engine) { engine.groupAllPossible(); engine.render(stage); } };
    container.querySelector('#mod5-clear').onclick = () => { if (engine) { engine.clearAll(); engine.render(stage); } };

    container.querySelector('#mod5-rough').onclick = () => {
      if (!engine) return;
      const total = engine.N, d = engine.divisor;
      const quotient = Math.floor(total / d);
      const remainder = total % d;
      openRoughDrawer('Division Rough Work', `
        <h4>Long Division: ${total} ÷ ${d}</h4>
        <p class="work-line">      ${String(quotient).padStart(3, ' ')}</p>
        <p class="work-line">   ┌─────</p>
        <p class="work-line">${d} │ ${String(total).padStart(3, ' ')}</p>
        <p class="work-line">  −${String(quotient * d).padStart(4, ' ')}</p>
        <p class="work-line">  ------</p>
        <p class="work-line">    ${String(remainder).padStart(3, ' ')}</p>
        <p style="margin-top: 1rem;">We take away groups of <span class="ink-blue">${d}</span> from ${total}, one group at a time. We can form <span class="ink-highlight">${quotient}</span> complete groups (using ${quotient * d} boxes), and <span class="ink-highlight">${remainder}</span> hollow boxes are left over — not enough to form one more group of ${d}.</p>
        <p style="margin-top: 0.6rem;">✨ <strong>${total} ÷ ${d} = ${quotient} remainder ${remainder}</strong></p>
      `);
    };

    toggleBtn.onclick = () => {
      drawer.classList.toggle('hidden');
      toggleBtn.textContent = drawer.classList.contains('hidden') ? '📝 Long Division Panel' : '❌ Close Long Division';
    };

    initEngine();
  }
});

// --- Module 6: Divisibility Bridge ---
registerModule({
  id: 'mod6',
  navLabel: '6. What is Divisibility?',
  badge: 'Bridge',
  badgeClass: 'live',
  getHTML: () => `
    <div class="module-header">
      <h2 class="module-title"><span>🌉</span> What is Divisibility?</h2>
      <p class="module-prompt">A number is divisible by d if every box fits into equal groups of d — leaving 0 uncolored empty boxes.</p>
    </div>

    <div class="roadmap-grid">
      <div class="roadmap-card live">
        <h3 style="color: var(--color-one); font-size: 1.4rem;">Exact Fit (Divisible!)</h3>
        <p style="font-size: 1.05rem; color: var(--text-main);">Example: <strong>36 ÷ 9</strong></p>
        <p style="color: var(--text-muted); line-height: 1.6;">When you group 36 boxes into 9s, you get exactly 4 full colored groups and <strong>0 empty leftover boxes</strong>. Therefore, 36 is divisible by 9!</p>
        <button class="btn-action" onclick="switchModule('mod5'); document.getElementById('mod5-n').value=36; document.getElementById('mod5-d').value=9; document.getElementById('mod5-all').click();">Try 36 ÷ 9 in Mod 5</button>
      </div>

      <div class="roadmap-card" style="border-color: var(--color-ten);">
        <h3 style="color: var(--color-ten); font-size: 1.4rem;">Empty Leftovers (Not Divisible)</h3>
        <p style="font-size: 1.05rem; color: var(--text-main);">Example: <strong>38 ÷ 9</strong></p>
        <p style="color: var(--text-muted); line-height: 1.6;">When you group 38 boxes into 9s, you form 4 full groups but are left with <strong>2 uncolored hollow empty boxes</strong>. Therefore, 38 is NOT divisible by 9!</p>
        <button class="btn-action btn-secondary" onclick="switchModule('mod5'); document.getElementById('mod5-n').value=38; document.getElementById('mod5-d').value=9; document.getElementById('mod5-all').click();">Try 38 ÷ 9 in Mod 5</button>
      </div>
    </div>

    <div style="background: var(--bg-card); padding: 1.8rem; border-radius: 14px; border: 1px solid var(--border-color); text-align: center; margin-top: 0.5rem;">
      <h3 style="font-size: 1.4rem; margin-bottom: 0.5rem;">Ready for the Discovery Lab?</h3>
      <p style="color: var(--text-muted); margin-bottom: 1.2rem;">Let's discover what happens when we divide different 3-digit powers of ten by <strong>9</strong>!</p>
      <button class="btn-action" style="margin: 0 auto; padding: 0.75rem 2.2rem; font-size: 1.1rem;" onclick="switchModule('mod7');">🚀 Launch Module 7: Discovering ÷9</button>
    </div>
  `
});

// --- Module 7: Discovering ÷9 (Definitive 3-Digit Limit Lab With Math Rough Sheet & Pooling) ---
registerModule({
  id: 'mod7',
  navLabel: '7. Discovering ÷9',
  badge: 'FLAGSHIP LAB',
  badgeClass: 'star',
  flagship: true,
  getHTML: () => `
    <div class="module-header">
      <h2 class="module-title"><span>🌟</span> Discovering ÷9: 3-Digit Laboratory</h2>
      <p class="module-prompt">Restricted to 3-digit numbers (N ≤ 999) so every unit is real physical cells. Discover why 1 empty box always remains in Tens and Hundreds!</p>
    </div>

    <div class="step-nav" id="mod7-steps">
      <button class="step-btn" data-step="1">Step 1: Units (1-9)</button>
      <button class="step-btn" data-step="2">Step 2: N = 10</button>
      <button class="step-btn" data-step="3">Step 3: Multiples of 10</button>
      <button class="step-btn" data-step="4">Step 4: N = 100</button>
      <button class="step-btn" data-step="5">Step 5: Multiples of 100</button>
      <button class="step-btn" data-step="6">Step 6: Random 3-Digit Explorer</button>
    </div>

    <div id="mod7-content" style="display: flex; flex-direction: column; gap: 1.35rem;"></div>
  `,
  onShow: (container) => {
    const stepNav = container.querySelector('#mod7-steps');
    const content = container.querySelector('#mod7-content');

    // Uses the shared global whiteboard drawer (see openRoughDrawer) instead of
    // the old in-page modal, so it slides in beside the visual rather than over it.
    const openRoughSheet = (htmlContent) => openRoughDrawer('Divisibility by 9 — Rough Work', htmlContent);

    const renderStep = (stepNum) => {
      AppState.progress.mod7Step = stepNum;
      saveProgress();

      stepNav.querySelectorAll('.step-btn').forEach(b => {
        if (parseInt(b.dataset.step) === stepNum) b.classList.add('active');
        else b.classList.remove('active');
      });

      content.innerHTML = '';

      if (stepNum === 1) {
        content.innerHTML = `
          <div class="control-bar" style="justify-content: space-between;">
            <div><strong>Step 1: Single Unit Boxes (1 to 9).</strong> Notice that any number smaller than 9 cannot even form 1 group!</div>
            <div>
              <button id="mod7-s1-rough" class="btn-action btn-secondary">🧮 Math Rough Sheet</button>
            </div>
          </div>
          <div class="roadmap-grid">
            <div class="roadmap-card">
              <h4 style="color: var(--color-one);">N = 5 Boxes</h4>
              <p>Can 5 boxes form a group of 9?</p>
              <div class="reveal-box" style="background: transparent; border: 2px dashed #94a3b8; color: #fff;">
                0 groups formed → <strong>5 empty leftover boxes!</strong>
              </div>
            </div>
            <div class="roadmap-card live">
              <h4 style="color: var(--color-leftover);">N = 9 Boxes</h4>
              <p>Can 9 boxes form a group of 9?</p>
              <div class="reveal-box">
                Exact fit! 1 group → <strong>0 empty leftover boxes!</strong>
              </div>
            </div>
          </div>
        `;
        content.querySelector('#mod7-s1-rough').onclick = () => openRoughSheet(`
          <p>For any single-digit number $N < 9$:</p>
          <p style="font-family: var(--font-mono); font-size: 1.3rem; color: var(--color-one); margin: 1rem 0;">N ÷ 9 = 0 remainder N</p>
          <p>Therefore, ones-place digits contribute directly to the total leftover count without changing value!</p>
        `);
      }
      else if (stepNum === 2) {
        content.innerHTML = `
          <div class="control-bar" style="justify-content: space-between;">
            <div><strong>Step 2: N = 10 (One Ten Column).</strong> Group 1 Ten into 9s to see what remains!</div>
            <div style="display: flex; gap: 0.5rem;">
              <button id="mod7-s2-cmp" class="btn-action btn-gold">⚖️ Compare ÷9 vs ÷10</button>
              <button id="mod7-s2-rough" class="btn-action btn-secondary">🧮 Math Rough Sheet</button>
            </div>
          </div>
          <div id="mod7-s2-stage" class="grouping-stage"></div>
        `;
        const eng = new DivisionGridEngine(10, 9, () => {});
        eng.groupAllPossible();
        eng.render(content.querySelector('#mod7-s2-stage'));

        content.querySelector('#mod7-s2-rough').onclick = () => openRoughSheet(`
          <p>Why does 1 Ten leave exactly 1 empty box?</p>
          <p style="font-family: var(--font-mono); font-size: 1.3rem; color: var(--color-ten); margin: 1rem 0;">10 = 9 + 1</p>
          <p>When divided by 9:</p>
          <p style="font-family: var(--font-mono); font-size: 1.2rem; color: #fff;">10 ÷ 9 = (9 ÷ 9) + (1 ÷ 9) = 1 group + <strong>1 empty leftover box</strong>.</p>
        `);

        content.querySelector('#mod7-s2-cmp').onclick = () => openRoughSheet(`
          <h4 style="color: var(--color-ten); margin-bottom: 0.5rem;">Why is ÷9 different from ÷10?</h4>
          <p>• Under <strong>÷10</strong>: 1 Ten fits 1 group of 10 exactly ($\to$ <strong>0 leftovers</strong>).</p>
          <p>• Under <strong>÷9</strong>: 1 Ten forms 1 group of 9 and leaves <strong>1 empty box</strong>!</p>
          <p>• Under <strong>÷8</strong>: 1 Ten forms 1 group of 8 and leaves <strong>2 empty boxes</strong>!</p>
        `);
      }
      else if (stepNum === 3) {
        content.innerHTML = `
          <div class="control-bar" style="justify-content: space-between;">
            <div><strong>Step 3: Multiples of Ten (20, 50, 80).</strong> If 1 Ten leaves 1 empty box, what do 5 Tens leave?</div>
            <button id="mod7-s3-rough" class="btn-action btn-secondary">🧮 Math Rough Sheet</button>
          </div>
          <div class="roadmap-grid">
            <div class="roadmap-card">
              <h4 style="color: var(--color-ten);">20 Boxes (2 Tens)</h4>
              <p>2 columns of ten grouped into 9s:</p>
              <div class="reveal-box">2 full groups of 9 → <strong>2 empty leftover boxes!</strong></div>
            </div>
            <div class="roadmap-card">
              <h4 style="color: var(--color-ten);">50 Boxes (5 Tens)</h4>
              <p>5 columns of ten grouped into 9s:</p>
              <div class="reveal-box">5 full groups of 9 → <strong>5 empty leftover boxes!</strong></div>
            </div>
            <div class="roadmap-card">
              <h4 style="color: var(--color-ten);">80 Boxes (8 Tens)</h4>
              <p>8 columns of ten grouped into 9s:</p>
              <div class="reveal-box">8 full groups of 9 → <strong>8 empty leftover boxes!</strong></div>
            </div>
          </div>
        `;
        content.querySelector('#mod7-s3-rough').onclick = () => openRoughSheet(`
          <p>For any tens-place digit $T$ ($T \times 10$):</p>
          <p style="font-family: var(--font-mono); font-size: 1.3rem; color: var(--color-ten); margin: 1rem 0;">T × 10 = T × (9 + 1) = (T × 9) + T</p>
          <p>Since $(T \times 9)$ divides cleanly by 9, the remainder is always simply $T$ empty leftover boxes!</p>
        `);
      }
      else if (stepNum === 4) {
        content.innerHTML = `
          <div class="control-bar" style="justify-content: space-between;">
            <div><strong>Step 4: N = 100 (A Real 10×10 Hundred Grid).</strong> Grouping 100 cells into 9s leaves exactly 1 empty box!</div>
            <button id="mod7-s4-rough" class="btn-action btn-secondary">🧮 Math Rough Sheet</button>
          </div>
          <div id="mod7-s4-stage" class="grouping-stage"></div>
        `;
        const eng = new DivisionGridEngine(100, 9, () => {});
        eng.groupAllPossible();
        eng.render(content.querySelector('#mod7-s4-stage'));

        content.querySelector('#mod7-s4-rough').onclick = () => openRoughSheet(`
          <p>Why does 1 Hundred leave exactly 1 empty box?</p>
          <p style="font-family: var(--font-mono); font-size: 1.3rem; color: var(--color-hundred); margin: 1rem 0;">100 = 99 + 1 = (11 × 9) + 1</p>
          <p>When divided by 9, 100 forms exactly 11 complete groups of 9 ($99$ boxes) and leaves exactly <strong>1 empty leftover box</strong>!</p>
        `);
      }
      else if (stepNum === 5) {
        content.innerHTML = `
          <div class="control-bar" style="justify-content: space-between;">
            <div><strong>Step 5: Multiples of Hundred (200, 400).</strong> If 1 Hundred leaves 1 empty box, what do H Hundreds leave?</div>
            <button id="mod7-s5-rough" class="btn-action btn-secondary">🧮 Math Rough Sheet</button>
          </div>
          <div class="roadmap-grid">
            <div class="roadmap-card">
              <h4 style="color: var(--color-hundred);">200 Boxes (2 Hundreds)</h4>
              <p>Since $100 \to 1$ leftover:</p>
              <div class="reveal-box">22 groups of 9 → <strong>2 empty leftover boxes!</strong></div>
            </div>
            <div class="roadmap-card">
              <h4 style="color: var(--color-hundred);">400 Boxes (4 Hundreds)</h4>
              <p>Since $100 \to 1$ leftover:</p>
              <div class="reveal-box">44 groups of 9 → <strong>4 empty leftover boxes!</strong></div>
            </div>
            <div class="roadmap-card">
              <h4 style="color: var(--color-hundred);">700 Boxes (7 Hundreds)</h4>
              <p>Since $100 \to 1$ leftover:</p>
              <div class="reveal-box">77 groups of 9 → <strong>7 empty leftover boxes!</strong></div>
            </div>
          </div>
        `;
        content.querySelector('#mod7-s5-rough').onclick = () => openRoughSheet(`
          <p>For any hundreds-place digit $H$ ($H \times 100$):</p>
          <p style="font-family: var(--font-mono); font-size: 1.3rem; color: var(--color-hundred); margin: 1rem 0;">H × 100 = H × (99 + 1) = (H × 99) + H</p>
          <p>Since $99$ divides cleanly by 9, each Hundred contributes exactly 1 empty box, leaving a total remainder of $H$ boxes!</p>
        `);
      }
      else if (stepNum === 6) {
        content.innerHTML = `
          <div class="control-bar" style="justify-content: space-between;">
            <div><strong>Step 6: Random 3-Digit Explorer (N ≤ 999).</strong> Enter or generate any 3-digit number to prove the Digit-Sum Rule!</div>
            <div style="display: flex; gap: 0.5rem;">
              <input type="number" id="mod7-s6-input" class="number-input" value="345" min="10" max="999">
              <button id="mod7-s6-rand" class="btn-action">🎲 Random 3-Digit</button>
              <button id="mod7-s6-rough" class="btn-action btn-secondary">🧮 Math Rough Sheet</button>
              <button id="mod7-s6-print" class="btn-action btn-green">📑 Print / Save Lab Report</button>
            </div>
          </div>
          <div id="mod7-s6-grid" class="roadmap-grid" style="grid-template-columns: repeat(3, 1fr);"></div>
          
          <div id="pooling-container" style="background: var(--bg-card); padding: 1.5rem; border-radius: 14px; border: 2px solid var(--color-one); text-align: center;"></div>
        `;

        const inputS6 = content.querySelector('#mod7-s6-input');
        const gridS6 = content.querySelector('#mod7-s6-grid');
        const poolCont = content.querySelector('#pooling-container');

        const updateS6 = () => {
          let num = Math.max(10, Math.min(999, parseInt(inputS6.value) || 345));
          const H = Math.floor(num / 100);
          const T = Math.floor((num % 100) / 10);
          const O = num % 10;
          const sum = H + T + O;
          const finalRem = num % 9;

          gridS6.innerHTML = `
            <div class="roadmap-card">
              <h4 style="color: var(--color-hundred); font-size: 1.3rem;">${H} Hundreds (${H*100})</h4>
              <p>Each Hundred contributes 1 empty leftover box:</p>
              <div class="reveal-box">${H} × 1 → <strong>${H} empty boxes</strong></div>
            </div>
            <div class="roadmap-card">
              <h4 style="color: var(--color-ten); font-size: 1.3rem;">${T} Tens (${T*10})</h4>
              <p>Each Ten contributes 1 empty leftover box:</p>
              <div class="reveal-box">${T} × 1 → <strong>${T} empty boxes</strong></div>
            </div>
            <div class="roadmap-card">
              <h4 style="color: var(--color-one); font-size: 1.3rem;">${O} Ones (${O})</h4>
              <p>Loose units contribute directly:</p>
              <div class="reveal-box"><strong>${O} empty boxes</strong></div>
            </div>
          `;

          poolCont.innerHTML = `
            <h3 style="color: var(--color-one); font-size: 1.5rem; margin-bottom: 0.5rem;">✨ Secondary Leftover Pooling Tray</h3>
            <p style="font-size: 1.15rem; color: var(--text-main);">
              Total combined leftover empty boxes from digits: <strong style="color: var(--color-ten); font-family: var(--font-mono); font-size: 1.4rem;">${H} + ${T} + ${O} = ${sum} boxes</strong>
            </p>
            <div style="margin-top: 1rem;">
              ${sum >= 9 ? `
                <button id="btn-pool-action" class="btn-action btn-gold" style="margin: 0 auto; font-size: 1.1rem; padding: 0.75rem 2rem;">
                  ⚡ Pool & Regroup ${sum} Leftover Boxes into 9s!
                </button>
              ` : `
                <div class="chip leftover" style="display: inline-flex; font-size: 1.2rem; padding: 0.8rem 2rem;">
                  🎉 Since ${sum} < 9, ${sum} is our exact final remainder! (${num} ÷ 9 = ${Math.floor(num/9)} R ${sum})
                </div>
              `}
            </div>
            <div id="pooled-result" style="margin-top: 1.2rem;"></div>
          `;

          const poolBtn = poolCont.querySelector('#btn-pool-action');
          if (poolBtn) {
            poolBtn.onclick = () => {
              sfx.playSuccess();
              poolCont.querySelector('#pooled-result').innerHTML = `
                <div class="reveal-box" style="font-size: 1.2rem; padding: 1.2rem;">
                  ✨ Regrouping ${sum} boxes into 9s forms ${Math.floor(sum/9)} more group of 9, leaving exactly <strong style="font-size: 1.5rem; text-decoration: underline;">${finalRem} final empty boxes!</strong><br>
                  <span style="font-size: 1rem; font-weight: 500; display: block; margin-top: 0.5rem;">Therefore, ${num} ÷ 9 leaves remainder ${finalRem}—identical to the remainder of its digit sum (${sum} ÷ 9 = R ${finalRem})!</span>
                </div>
              `;
            };
          }
        };

        inputS6.oninput = updateS6;
        content.querySelector('#mod7-s6-rand').onclick = () => {
          inputS6.value = Math.floor(Math.random() * 880) + 115;
          sfx.playPop(550);
          updateS6();
        };

        content.querySelector('#mod7-s6-rough').onclick = () => {
          const num = parseInt(inputS6.value) || 345;
          const H = Math.floor(num / 100), T = Math.floor((num % 100) / 10), O = num % 10;
          openRoughSheet(`
            <h4 style="color: var(--color-one); margin-bottom: 0.5rem;">Full Algebraic Decomposition for ${num}:</h4>
            <p style="font-family: var(--font-mono); font-size: 1.2rem; margin: 0.8rem 0;">
              ${num} = ${H}00 + ${T}0 + ${O}<br>
              &nbsp;&nbsp;&nbsp;&nbsp;= ${H}(99 + 1) + ${T}(9 + 1) + ${O}<br>
              &nbsp;&nbsp;&nbsp;&nbsp;= (${H} × 99 + ${T} × 9) + (${H} + ${T} + ${O})
            </p>
            <p>Since $( ${H} \times 99 + ${T} \times 9 )$ is perfectly divisible by 9, the remainder of ${num} when divided by 9 is guaranteed to be equal to $( ${H} + ${T} + ${O} ) \pmod 9$!</p>
          `);
        };

        content.querySelector('#mod7-s6-print').onclick = () => {
          const num = parseInt(inputS6.value) || 345;
          const H = Math.floor(num / 100), T = Math.floor((num % 100) / 10), O = num % 10;
          openRoughSheet(`
            <div style="border: 3px solid var(--color-one); padding: 1.5rem; border-radius: 12px; background: #0b0f19;">
              <h2 style="color: var(--color-one); text-align: center; margin-bottom: 1rem;">📑 Student Lab Discovery Certificate</h2>
              <p><strong>Tested Number:</strong> ${num}</p>
              <p><strong>Place Value Breakdown:</strong> ${H} Hundreds, ${T} Tens, ${O} Ones</p>
              <p><strong>Leftover Contributions Under ÷9:</strong> ${H} + ${T} + ${O} = ${H+T+O}</p>
              <p><strong>Final Remainder Proved:</strong> ${num % 9}</p>
              <hr style="border-color: #334155; margin: 1rem 0;">
              <p style="text-align: center; font-weight: 800; color: var(--color-leftover);">🌟 Certified Constructivist Mathematics Proof Completed!</p>
            </div>
            <button class="btn-action" style="margin: 1.5rem auto 0;" onclick="window.print();">🖨️ Print Certificate</button>
          `);
        };

        updateS6();
      }
    };

    stepNav.querySelectorAll('.step-btn').forEach(btn => {
      btn.onclick = () => renderStep(parseInt(btn.dataset.step));
    });

    renderStep(AppState.progress.mod7Step || 1);
  }
});

// --- Module 8: More Rules Roadmap ---
registerModule({
  id: 'mod8',
  navLabel: '8. More Divisibility Rules',
  badge: 'Roadmap',
  badgeClass: 'locked',
  getHTML: () => `
    <div class="module-header">
      <h2 class="module-title"><span>🗺️</span> Roadmap: More Divisibility Rules</h2>
      <p class="module-prompt">Our click-to-color engine is parameterized for any divisor d. Here is the upcoming expansion roadmap!</p>
    </div>

    <div class="roadmap-grid">
      <div class="roadmap-card live">
        <span class="nav-badge live" style="position: absolute; top: 1.2rem; right: 1.2rem;">LIVE NOW</span>
        <div class="roadmap-rule">÷ 9</div>
        <h4>The Digit-Sum Rule</h4>
        <p style="color: var(--text-muted); font-size: 0.95rem;">Powers of ten leave leftover 1 under ÷9. Fully active in Module 7!</p>
      </div>

      <div class="roadmap-card">
        <span class="nav-badge locked" style="position: absolute; top: 1.2rem; right: 1.2rem;">UPCOMING</span>
        <div class="roadmap-rule" style="color: var(--color-one);">÷ 2</div>
        <h4>Even Endings</h4>
        <p style="color: var(--text-muted); font-size: 0.95rem;">Notice how Tens and Hundreds divide cleanly by 2 with 0 empty boxes!</p>
      </div>

      <div class="roadmap-card">
        <span class="nav-badge locked" style="position: absolute; top: 1.2rem; right: 1.2rem;">UPCOMING</span>
        <div class="roadmap-rule" style="color: var(--color-ten);">÷ 3</div>
        <h4>The Cousin of ÷9</h4>
        <p style="color: var(--text-muted); font-size: 0.95rem;">Since powers of ten leave leftover 1 under ÷9, notice what they leave under ÷3!</p>
      </div>

      <div class="roadmap-card">
        <span class="nav-badge locked" style="position: absolute; top: 1.2rem; right: 1.2rem;">UPCOMING</span>
        <div class="roadmap-rule" style="color: var(--color-hundred);">÷ 4</div>
        <h4>Last Two Digits</h4>
        <p style="color: var(--text-muted); font-size: 0.95rem;">Notice how 100 is divisible by 4, so hundreds contribute 0 empty boxes!</p>
      </div>

      <div class="roadmap-card">
        <span class="nav-badge locked" style="position: absolute; top: 1.2rem; right: 1.2rem;">UPCOMING</span>
        <div class="roadmap-rule" style="color: #34d399;">÷ 5 & ÷ 10</div>
        <h4>Zero or Five Endings</h4>
        <p style="color: var(--text-muted); font-size: 0.95rem;">Tens columns fit groups of 5 and 10 perfectly.</p>
      </div>

      <div class="roadmap-card">
        <span class="nav-badge locked" style="position: absolute; top: 1.2rem; right: 1.2rem;">UPCOMING</span>
        <div class="roadmap-rule" style="color: #a78bfa;">÷ 6 & ÷ 8</div>
        <h4>Composite & Cubes</h4>
        <p style="color: var(--text-muted); font-size: 0.95rem;">Combine ÷2 and ÷3 rules, or explore 1000 ÷ 8.</p>
      </div>

      <div class="roadmap-card">
        <span class="nav-badge locked" style="position: absolute; top: 1.2rem; right: 1.2rem;">UPCOMING</span>
        <div class="roadmap-rule" style="color: #ec4899;">÷ 11</div>
        <h4>Alternating Sums</h4>
        <p style="color: var(--text-muted); font-size: 0.95rem;">Notice how 10 leaves leftover 10 (or -1), and 100 leaves leftover +1!</p>
      </div>
    </div>
  `
});

// --- Initialization & Keyboard Event Listeners ---
document.addEventListener('DOMContentLoaded', () => {
  loadProgress();

  const btnSound = document.getElementById('btn-toggle-sound');
  if (btnSound) {
    btnSound.onclick = () => {
      AppState.soundEnabled = !AppState.soundEnabled;
      btnSound.innerHTML = `<span>🔊 Sound: ${AppState.soundEnabled ? 'ON' : 'OFF'}</span>`;
      btnSound.classList.toggle('active', AppState.soundEnabled);
      if (AppState.soundEnabled) sfx.playPop(523.25);
    };
  }

  const btnAbstract = document.getElementById('btn-toggle-abstract');
  if (btnAbstract) {
    btnAbstract.onclick = () => {
      AppState.abstractMode = !AppState.abstractMode;
      btnAbstract.innerHTML = `<span>📦 Abstraction: ${AppState.abstractMode ? 'Show as 1' : 'Real Counts'}</span>`;
      btnAbstract.classList.toggle('active', AppState.abstractMode);
      sfx.playPop(600);
      renderActiveModule();
    };
  }

  const btnReset = document.getElementById('btn-reset-progress');
  if (btnReset) {
    btnReset.onclick = resetProgress;
  }

  // Global Rough Work Drawer wiring (tab, close button, backdrop, Escape key)
  const roughTab = document.getElementById('rough-drawer-tab');
  const roughClose = document.getElementById('rough-drawer-close');
  const roughBackdrop = document.getElementById('rough-drawer-backdrop');
  if (roughTab) {
    roughTab.onclick = () => {
      const drawer = document.getElementById('rough-drawer');
      if (drawer && !drawer.classList.contains('hidden')) {
        closeRoughDrawer();
      } else {
        openRoughDrawer('Mathematics Rough Work', '<p>Open a module and click any <strong>🧮 Math Rough Sheet</strong> button to see the handwritten working here.</p>');
      }
    };
  }
  if (roughClose) roughClose.onclick = closeRoughDrawer;
  if (roughBackdrop) roughBackdrop.onclick = closeRoughDrawer;

  // Keyboard Arcade Spacebar listener for forming next group
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      closeRoughDrawer();
    }
    if (e.code === 'Space' && AppState.activeModule === 'mod5') {
      const nextBtn = document.getElementById('mod5-next');
      if (nextBtn && document.activeElement.tagName !== 'INPUT') {
        e.preventDefault();
        nextBtn.click();
      }
    }
  });

  renderSidebar();
  renderActiveModule();
});
