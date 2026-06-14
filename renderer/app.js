// 硅鱼时钟：任务状态与鱼缸交互
const Q = (selector) => document.querySelector(selector);
const ALL_SCREENS = ['boot','input','split','duration','allocate','timer','overtime','complete'];
const DOCKABLE_PHASES = new Set(['timer', 'overtime']);
let idleReminderTimer = null;
let petFish = null;
let mainFish = null;
let celebrateFish = null;
let swimFrame = null;
const swimState = {
  x: 28,
  y: 70,
  vx: 24,
  vy: 8,
  nextTurnAt: 0,
  lastTime: 0,
};

const S = {
  phase: '',
  taskName: '',
  splitSource: '',
  steps: [],
  totalMin: 0,
  curStep: 0,
  allocIdx: 0,
  timerSec: 0,
  timerTotal: 0,
  paused: false,
  iv: null,
  overtime: false,
  bootDone: false,
};

function setDockAllowed(allowed) {
  window.siliconFish?.setDockAllowed(Boolean(allowed));
}

function showScr(name) {
  ALL_SCREENS.forEach((screenName) => {
    const screen = Q(`#screen-${screenName}`);
    if (screen) screen.style.display = 'none';
  });
  const target = Q(`#screen-${name}`);
  if (!target) return;
  target.style.display = 'flex';
  S.phase = name;
  setDockAllowed(DOCKABLE_PHASES.has(name));
  document.body.classList.toggle('timer-active', name === 'timer' || name === 'overtime');
  if (Q('#panelBack')) Q('#panelBack').style.display = name === 'boot' ? 'none' : 'block';
}

function fmt(seconds) {
  const absolute = Math.abs(seconds);
  const minutes = Math.floor(absolute / 60);
  const secs = absolute % 60;
  return `${seconds < 0 ? '-' : ''}${String(minutes).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;
}

function sa(){ try { sound.btnA(); } catch (_) {} }
function sb(){ try { sound.btnB(); } catch (_) {} }
function sc(){ try { sound.btnC(); } catch (_) {} }

function openTask() {
  document.body.classList.remove('pet-mode', 'timer-mode', 'idle-mode');
  document.body.classList.add('editor-mode');
  window.siliconFish?.setWindowMode('editor');
  Q('#petView').style.display = 'none';
  Q('#taskView').style.display = 'block';
  setDockAllowed(DOCKABLE_PHASES.has(S.phase));
  if (!S.bootDone) {
    bootSeq();
  } else if (S.phase === 'timer' || S.phase === 'overtime' || S.phase === 'complete') {
    showScr(S.phase);
    if (S.phase === 'timer') updateTimerUI();
  } else {
    goInput();
  }
}

function closeTask() {
  document.body.classList.remove('editor-mode', 'timer-mode', 'idle-mode');
  document.body.classList.add('pet-mode');
  window.siliconFish?.setWindowMode('compact');
  Q('#taskView').style.display = 'none';
  Q('#petView').style.display = 'flex';
  try { window.siliconFish?.stopFlash(); } catch (_) {}
  setDockAllowed(true);
  startPet();
  updatePetBubble();
}

function startPet() {
  try {
    if (!petFish) petFish = new PixelFish('petFishCanvas');
    if (!S.overtime) petFish.setMood(S.paused ? 'worried' : 'swim');
    if (!petFish.running) petFish.start();
  } catch (_) {}
}

function updatePetBubble() {
  const bubble = Q('#petBubble');
  if (!bubble) return;
  const step = S.steps[S.curStep];
  if (step && S.timerTotal > 0) {
    bubble.textContent = `${step.name} · ${fmt(S.timerSec)}`;
  } else if (S.taskName) {
    bubble.textContent = S.taskName;
  } else {
    bubble.textContent = '点我开始任务';
  }
}

function updateWindowScale() {
  const scale = Math.min(window.innerWidth / 440, window.innerHeight / 570);
  document.documentElement.style.setProperty('--ui-scale', String(scale));
}

function applyDockState(state) {
  document.body.classList.toggle('dock-collapsed', Boolean(state?.collapsed));
  document.body.classList.toggle('dock-left', state?.side === 'left');
  document.body.classList.toggle('dock-right', state?.side === 'right');
}

function setupWindowResizeHandles() {
  document.querySelectorAll('[data-resize]').forEach((handle) => {
    handle.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      handle.setPointerCapture(event.pointerId);
      window.siliconFish?.beginWindowResize(
        handle.dataset.resize,
        event.screenX,
        event.screenY
      );

      const move = (moveEvent) => {
        window.siliconFish?.updateWindowResize(moveEvent.screenX, moveEvent.screenY);
      };
      const stop = () => {
        handle.removeEventListener('pointermove', move);
        handle.removeEventListener('pointerup', stop);
        handle.removeEventListener('pointercancel', stop);
        if (handle.hasPointerCapture(event.pointerId)) {
          handle.releasePointerCapture(event.pointerId);
        }
        window.siliconFish?.endWindowResize();
      };
      handle.addEventListener('pointermove', move);
      handle.addEventListener('pointerup', stop);
      handle.addEventListener('pointercancel', stop);
    });
  });
}

function startTankSwim() {
  if (swimFrame) cancelAnimationFrame(swimFrame);
  swimState.lastTime = performance.now();
  swimState.nextTurnAt = swimState.lastTime + 1800;

  const swim = (now) => {
    const lane = Q('#fishSwimLane');
    const scene = Q('#tankScene');
    if (!lane || !scene) return;

    const dt = Math.min(40, now - swimState.lastTime) / 1000;
    swimState.lastTime = now;
    const maxX = Math.max(28, scene.clientWidth - lane.clientWidth - 20);
    const maxY = Math.max(34, scene.clientHeight - lane.clientHeight - 24);
    swimState.x += swimState.vx * dt;
    swimState.y += swimState.vy * dt;

    if (swimState.x >= maxX) {
      swimState.x = maxX;
      swimState.vx = -Math.abs(swimState.vx);
    } else if (swimState.x <= 28) {
      swimState.x = 28;
      swimState.vx = Math.abs(swimState.vx);
    }
    if (swimState.y >= maxY) {
      swimState.y = maxY;
      swimState.vy = -Math.abs(swimState.vy);
    } else if (swimState.y <= 34) {
      swimState.y = 34;
      swimState.vy = Math.abs(swimState.vy);
    }

    if (now >= swimState.nextTurnAt) {
      const horizontalSign = Math.random() < 0.28 ? -Math.sign(swimState.vx || 1) : Math.sign(swimState.vx || 1);
      swimState.vx = horizontalSign * (18 + Math.random() * 18);
      swimState.vy = (Math.random() * 2 - 1) * 13;
      swimState.nextTurnAt = now + 1600 + Math.random() * 2600;
    }

    lane.style.left = `${Math.round(swimState.x)}px`;
    lane.style.top = `${Math.round(swimState.y)}px`;
    // 原始像素鱼素材默认鱼头朝左，所以向右游时需要水平翻转。
    if (petFish) petFish.facingRight = swimState.vx < 0;
    swimFrame = requestAnimationFrame(swim);
  };

  swimFrame = requestAnimationFrame(swim);
}

function showIdleReminder() {
  const currentStep = S.steps[S.curStep];
  if (idleReminderTimer) clearTimeout(idleReminderTimer);
  window.siliconFish?.expandDock();
  document.body.classList.add('idle-mode');
  Q('#idleTask').textContent = S.taskName ? `当前任务：${S.taskName}` : '当前还没有任务';
  Q('#idleStep').textContent = currentStep ? `正在进行：${currentStep.name}` : '回来后，开始一个新的任务吧';
  Q('#idleReminder').style.display = 'flex';
  document.body.classList.add('idle-alert');
  Q('#tankScene').classList.add('is-alert');
  try { petFish?.setMood('angry'); sound.idleReminder(); } catch (_) {}
  idleReminderTimer = setTimeout(() => hideIdleReminder(false), 10000);
}

function hideIdleReminder(playClick = true) {
  if (idleReminderTimer) clearTimeout(idleReminderTimer);
  idleReminderTimer = null;
  Q('#idleReminder').style.display = 'none';
  document.body.classList.remove('idle-alert');
  document.body.classList.remove('idle-mode');
  Q('#tankScene').classList.remove('is-alert');
  try {
    sound.stopIdleReminder();
    petFish?.setMood(S.overtime ? 'angry' : S.paused ? 'worried' : 'swim');
    if (playClick) sound.click();
  } catch (_) {}
}

function bootSeq() {
  S.bootDone = true;
  showScr('boot');
  try { sound.bootCrack(); } catch (_) {}
  setTimeout(() => { try { sound.splash(); } catch (_) {} }, 450);
  let finished = false;
  const skip = () => {
    if (finished) return;
    finished = true;
    document.removeEventListener('click', skip);
    document.removeEventListener('keydown', skip);
    goInput();
  };
  document.addEventListener('click', skip);
  document.addEventListener('keydown', skip);
  setTimeout(skip, 2600);
}

function goInput() {
  showScr('input');
  const input = Q('#taskInput');
  input.value = S.taskName || '';
  Q('#charCount').textContent = input.value.length;
  input.oninput = () => { Q('#charCount').textContent = input.value.length; };
  input.onkeydown = (event) => { if (event.key === 'Enter') confirmInput(); };
  Q('#btnInputOk').onclick = confirmInput;
  input.focus();
}

function confirmInput() {
  const input = Q('#taskInput');
  const value = input.value.trim();
  if (!value) {
    input.classList.add('input-error');
    setTimeout(() => input.classList.remove('input-error'), 450);
    return;
  }
  S.taskName = value;
  updatePetBubble();
  sb();
  goSplit();
}

function goSplit() {
  showScr('split');
  if (!S.steps.length || S.splitSource !== S.taskName) {
    const result = splitTask(S.taskName);
    S.steps = result.steps.map((name) => ({ name, plannedMin: 0, actualSec: 0 }));
    S.splitSource = S.taskName;
  }
  renderSplit();
  Q('#btnSplitEdit').onclick = () => { sa(); goInput(); };
  Q('#btnSplitOk').onclick = confirmSplit;
  Q('#btnSplitAdd').onclick = insertStep;
}

function renderSplit() {
  const list = Q('#splitList');
  list.innerHTML = S.steps.map((step, index) => `
    <div class="split-it">
      <span class="sn">${index + 1}</span>
      <input class="se" value="${esc(step.name)}" data-i="${index}" maxlength="20">
      <span class="sd" data-i="${index}" role="button" aria-label="删除环节">×</span>
    </div>
  `).join('');
  list.querySelectorAll('.se').forEach((input) => {
    input.oninput = (event) => { S.steps[Number(event.target.dataset.i)].name = event.target.value; };
    input.onkeydown = (event) => { if (event.key === 'Enter') confirmSplit(); };
  });
  list.querySelectorAll('.sd').forEach((button) => {
    button.onclick = (event) => {
      event.stopPropagation();
      if (S.steps.length <= 1) return;
      S.steps.splice(Number(button.dataset.i), 1);
      renderSplit();
      sa();
    };
  });
}

function esc(value) {
  const element = document.createElement('div');
  element.textContent = value;
  return element.innerHTML;
}

function confirmSplit() {
  document.querySelectorAll('.se').forEach((input) => {
    S.steps[Number(input.dataset.i)].name = input.value.trim() || '未命名环节';
  });
  sb();
  goDuration();
}

function insertStep() {
  S.steps.push({ name: '新环节', plannedMin: 0, actualSec: 0 });
  renderSplit();
  sc();
}

function goDuration() {
  showScr('duration');
  document.querySelectorAll('.dur-btn').forEach((button) => {
    button.classList.toggle('sel', Number(button.dataset.min) === S.totalMin);
    button.onclick = () => {
      document.querySelectorAll('.dur-btn').forEach((item) => item.classList.remove('sel'));
      button.classList.add('sel');
      S.totalMin = Number(button.dataset.min);
      sb();
      setTimeout(startAlloc, 220);
    };
  });
  Q('#btnCustomOk').onclick = () => {
    S.totalMin = Math.min(600, Math.max(1, Number(Q('#customMin').value) || 60));
    sb();
    startAlloc();
  };
}

function startAlloc() {
  showScr('allocate');
  S.allocIdx = 0;
  const minutes = smartAllocate(S.steps.map((step) => step.name), S.totalMin || 60);
  S.steps.forEach((step, index) => { step.plannedMin = minutes[index]; });
  renderAlloc();
  Q('#btnAllocM').onclick = () => {
    const step = S.steps[S.allocIdx];
    if (step.plannedMin > 1) {
      step.plannedMin = Math.max(1, step.plannedMin - 5);
      sa();
      renderAlloc();
    }
  };
  Q('#btnAllocP').onclick = () => {
    S.steps[S.allocIdx].plannedMin += 5;
    sc();
    renderAlloc();
  };
  Q('#btnAllocOk').onclick = () => {
    sb();
    S.allocIdx += 1;
    renderAlloc();
  };
}

function renderAlloc() {
  const step = S.steps[S.allocIdx];
  if (!step) {
    startTimer();
    return;
  }
  Q('#allocName').textContent = `环节 ${S.allocIdx + 1}：${step.name}`;
  Q('#allocMin').textContent = step.plannedMin;
  const used = S.steps.slice(0, S.allocIdx + 1).reduce((total, item) => total + item.plannedMin, 0);
  Q('#allocLeft').textContent = Math.max(0, S.totalMin - used);
}

function startTimer() {
  document.body.classList.remove('editor-mode', 'pet-mode', 'idle-mode');
  document.body.classList.add('timer-mode');
  window.siliconFish?.setWindowMode('compact');
  showScr('timer');
  S.curStep = 0;
  mainFish = petFish;
  try {
    if (!celebrateFish) celebrateFish = new PixelFish('fishCelebrate');
  } catch (_) {}
  Q('#collapseBtn').onclick = closeTask;
  startStep();
}

function startStep() {
  const step = S.steps[S.curStep];
  if (!step) {
    allDone();
    return;
  }
  try { window.siliconFish?.stopFlash(); } catch (_) {}
  showScr('timer');
  S.overtime = false;
  S.timerSec = Math.max(1, step.plannedMin) * 60;
  S.timerTotal = S.timerSec;
  S.paused = false;
  Q('#btnTmPause').textContent = '暂停';
  Q('#btnTmPrev').style.visibility = S.curStep > 0 ? 'visible' : 'hidden';
  try { petFish?.setMood('swim'); petFish?.start(); sound.stepStart(); } catch (_) {}
  updateTimerUI();
  renderDots();
  if (S.iv) clearInterval(S.iv);
  S.iv = setInterval(() => {
    if (S.paused || S.overtime) return;
    S.timerSec -= 1;
    S.steps[S.curStep].actualSec = S.timerTotal - S.timerSec;
    updateTimerUI();
    updatePetBubble();
    if (S.timerSec <= 60 && S.timerSec > 0) {
      try { sound.tick(); } catch (_) {}
    }
    if (S.timerSec <= 0) handleOT();
  }, 1000);
  Q('#btnTmPause').onclick = togglePause;
  Q('#btnTmDone').onclick = markDone;
  Q('#btnTmPrev').onclick = prevStep;
  Q('#tmTime').onclick = togglePause;
}

function updateTimerUI() {
  const ratio = S.timerTotal > 0 ? Math.max(0, Math.min(1, S.timerSec / S.timerTotal)) : 1;
  const time = Q('#tmTime');
  const bar = Q('.tm-bar');
  time.textContent = fmt(S.timerSec);
  time.classList.remove('w','d');
  bar.classList.remove('w','d');
  if (S.timerSec <= 0 || ratio <= 0.1) {
    time.classList.add('d');
    bar.classList.add('d');
  } else if (ratio <= 0.33) {
    time.classList.add('w');
    bar.classList.add('w');
  }
  Q('#tmFill').style.width = `${ratio * 100}%`;
  Q('#waterFill').style.height = `${ratio * 100}%`;
  const step = S.steps[S.curStep];
  if (step) {
    Q('#tmNum').textContent = String.fromCharCode(0x2460 + Math.min(S.curStep, 19));
    Q('#tmName').textContent = step.name;
  }
  const status = Q('#tmStatus');
  if (S.paused) status.textContent = '已暂停，点击时间继续';
  else if (S.timerSec <= 0) status.textContent = '已超时';
  else if (S.timerSec <= 60) status.textContent = `还剩 ${S.timerSec} 秒`;
  else status.textContent = '水位代表当前环节剩余时间';
  Q('#tankScene').classList.toggle('is-worried', S.paused || ratio <= 0.1);
}

function togglePause() {
  S.paused = !S.paused;
  Q('#btnTmPause').textContent = S.paused ? '继续' : '暂停';
  try { petFish?.setMood(S.paused ? 'worried' : 'swim'); sound.click(); } catch (_) {}
  updateTimerUI();
  updatePetBubble();
}

function markDone() {
  sc();
  if (S.iv) clearInterval(S.iv);
  try { window.siliconFish?.stopFlash(); } catch (_) {}
  S.overtime = false;
  S.steps[S.curStep].actualSec = S.timerTotal - Math.max(0, S.timerSec);
  petFish?.pageFlip(() => {
    S.curStep += 1;
    startStep();
  });
}

function prevStep() {
  if (S.curStep <= 0) return;
  if (S.iv) clearInterval(S.iv);
  sa();
  S.curStep -= 1;
  startStep();
}

function renderDots() {
  const container = Q('#stepDots');
  container.innerHTML = S.steps.map((step, index) => {
    let className = 'wait';
    if (index < S.curStep) className = 'done';
    else if (index === S.curStep) className = 'active';
    return `<button class="step-dot ${className}" data-i="${index}" data-label="${index + 1}" title="${esc(step.name)}，${step.plannedMin}分钟"></button>`;
  }).join('');
  container.querySelectorAll('.step-dot').forEach((dot) => {
    dot.onclick = () => {
      const index = Number(dot.dataset.i);
      if (index === S.curStep) return;
      if (S.iv) clearInterval(S.iv);
      S.steps[S.curStep].actualSec = S.timerTotal - Math.max(0, S.timerSec);
      S.curStep = index;
      startStep();
    };
  });
}

function handleOT() {
  if (S.overtime) return;
  S.overtime = true;
  S.paused = false;
  showScr('overtime');
  try { window.siliconFish?.startFlash(); sound.alarm(); petFish?.setMood('angry'); } catch (_) {}
  Q('#otName').textContent = S.steps[S.curStep].name;
  Q('#btnOtDone').onclick = () => {
    try { window.siliconFish?.stopFlash(); } catch (_) {}
    sb();
    markDone();
  };
  document.querySelectorAll('#screen-overtime .pxl-btn[data-add]').forEach((button) => {
    button.onclick = () => addOvertime(Number(button.dataset.add));
  });
  Q('#btnOtCustom').onclick = () => addOvertime(Math.min(120, Math.max(1, Number(Q('#otCustom').value) || 5)));
}

function addOvertime(minutes) {
  S.timerSec = minutes * 60;
  S.timerTotal += minutes * 60;
  S.steps[S.curStep].plannedMin += minutes;
  S.overtime = false;
  try { window.siliconFish?.stopFlash(); petFish?.setMood('swim'); } catch (_) {}
  Q('#otCustom').value = '';
  sc();
  showScr('timer');
  updateTimerUI();
}

function allDone() {
  showScr('complete');
  if (S.iv) clearInterval(S.iv);
  S.iv = null;
  try { window.siliconFish?.stopFlash(); sound.victory(); celebrateFish?.setMood('celebrate'); celebrateFish?.start(); petFish?.setMood('celebrate'); } catch (_) {}
  Q('#waterFill').style.height = '100%';
  const planned = S.steps.reduce((total, step) => total + step.plannedMin, 0);
  const actual = Math.round(S.steps.reduce((total, step) => total + step.actualSec, 0) / 60);
  Q('#cpStats').innerHTML = S.steps.map((step, index) => {
    const actualMinutes = Math.round(step.actualSec / 60);
    const over = actualMinutes > step.plannedMin;
    return `<div class="sr ${over ? 'over' : 'ok'}"><span class="si">${over ? '×' : '✓'}</span><span class="sn">${index + 1}. ${esc(step.name)}</span><span class="st">${step.plannedMin}/${actualMinutes}分</span></div>`;
  }).join('');
  Q('#cpSum').textContent = `总用时 ${actual} / 计划 ${planned} 分`;
  Q('#btnCpOk').onclick = () => {
    try { sound.click(); } catch (_) {}
    resetAll();
    closeTask();
  };
}

function resetAll() {
  if (S.iv) clearInterval(S.iv);
  try { window.siliconFish?.stopFlash(); } catch (_) {}
  Object.assign(S, {
    phase: '',
    taskName: '',
    splitSource: '',
    steps: [],
    totalMin: 0,
    curStep: 0,
    allocIdx: 0,
    timerSec: 0,
    timerTotal: 0,
    paused: false,
    iv: null,
    overtime: false,
  });
  try { petFish?.setMood('swim'); celebrateFish?.stop(); } catch (_) {}
  Q('#waterFill').style.height = '100%';
  Q('#tankScene').classList.remove('is-worried');
  updatePetBubble();
}

function goBack() {
  sa();
  if (S.phase === 'input') closeTask();
  else if (S.phase === 'split') goInput();
  else if (S.phase === 'duration') goSplit();
  else if (S.phase === 'allocate') {
    if (S.allocIdx > 0) {
      S.allocIdx -= 1;
      renderAlloc();
    } else {
      goDuration();
    }
  } else if (S.phase === 'timer' || S.phase === 'overtime' || S.phase === 'complete') {
    closeTask();
  }
}

document.addEventListener('keydown', (event) => {
  if (Q('#idleReminder').style.display !== 'none') {
    if (event.key === 'Escape' || event.key === 'Enter') hideIdleReminder();
    return;
  }
  if (event.key === 'Escape') {
    if (Q('#taskView').style.display !== 'none') closeTask();
    else window.siliconFish?.hideWindow();
    return;
  }
  if (Q('#taskView').style.display === 'none') return;
  if (event.key === 'Enter') {
    if (S.phase === 'input') confirmInput();
    else if (S.phase === 'split') confirmSplit();
  }
  if (event.key === ' ' && S.phase === 'timer') {
    event.preventDefault();
    togglePause();
  }
});

function init() {
  document.body.classList.add('pet-mode');
  updateWindowScale();
  setupWindowResizeHandles();
  window.addEventListener('resize', updateWindowScale);
  Q('#petView').style.display = 'flex';
  Q('#taskView').style.display = 'none';
  Q('#petBtn').onclick = openTask;
  Q('#petBubble').onclick = openTask;
  Q('#btnIdleBack').onclick = hideIdleReminder;
  Q('#panelBack').onclick = goBack;
  Q('#dockHandle').onclick = () => window.siliconFish?.expandDock();
  document.body.addEventListener('mouseenter', () => window.siliconFish?.dockHover(true));
  document.body.addEventListener('mouseleave', () => window.siliconFish?.dockHover(false));
  window.siliconFish?.onIdleReminder(showIdleReminder);
  window.siliconFish?.onDockState(applyDockState);
  setDockAllowed(true);
  startPet();
  startTankSwim();
}

document.addEventListener('DOMContentLoaded', init);
