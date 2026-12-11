const levels = [
  { buoys: [1, 14], drift: [0, 0] },
  { buoys: [1, 8, 11], drift: [0, 0] },
  { buoys: [0, 4, 7, 13], drift: [0, 0] },
  { buoys: [1, 4, 9, 12], drift: [1, 0] },
  { buoys: [4, 6, 9, 15], drift: [0, -1] },
  { buoys: [1, 2, 6, 8, 15], drift: [0, 0] },
  { buoys: [2, 5, 7, 8, 10], drift: [0, 1] },
  { buoys: [1, 2, 6, 9, 12, 14], drift: [1, 0] },
];

const side = 4;
const storageKey = 'edugamehq.tidal-trace.v1';
const saved = readProgress();
let { levelIndex, run, untimed } = saved;
let phase = levelIndex === levels.length ? 'won' : 'ready';
let focusIndex = 0;
let timer;
const selected = new Set();

const board = document.querySelector('#cells');
const round = document.querySelector('#round');
const current = document.querySelector('#current');
const status = document.querySelector('#status');
const action = document.querySelector('#action');
const review = document.querySelector('#review');
const paceLabel = document.querySelector('#pace-label');
const pace = document.querySelector('#untimed');
const chartPhase = document.querySelector('#chart-phase');
const count = document.querySelector('#selection');

const cells = Array.from({ length: side * side }, (_, index) => {
  const tile = document.createElement('button');
  tile.type = 'button';
  tile.className = 'cell';
  tile.dataset.index = String(index);
  tile.addEventListener('focus', () => {
    focusIndex = index;
    updateTabStops();
  });
  tile.addEventListener('click', () => toggle(index));
  board.append(tile);
  return tile;
});
pace.checked = untimed;
render();

function readProgress() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey));
    if (
      Number.isInteger(data?.levelIndex) && data.levelIndex >= 0 && data.levelIndex <= levels.length &&
      Number.isSafeInteger(data.run) && data.run >= 0
    ) {
      return { levelIndex: data.levelIndex, run: data.run, untimed: data.untimed === true };
    }
  } catch {
    // The game can continue without storage.
  }
  return { levelIndex: 0, run: 0, untimed: false };
}

function saveProgress(checkpoint = levelIndex) {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ levelIndex: checkpoint, run, untimed }));
  } catch {
    // Keep the current run playable when storage is unavailable.
  }
}

function coordinates(index) {
  return [index % side, Math.floor(index / side)];
}

function position(x, y) {
  return y * side + x;
}

// Mirror and rotate subsequent runs, including the drift direction.
function transform(x, y, max) {
  if (run % 8 >= 4) x = max - x;
  for (let turn = 0; turn < run % 4; turn += 1) {
    [x, y] = [max - y, x];
  }
  return [x, y];
}

function chart() {
  const index = phase === 'won' ? levels.length - 1 : levelIndex;
  const { buoys, drift } = levels[index];
  const [dx, dy] = transform(...drift, 0);
  const initial = buoys.map((buoy) => position(...transform(...coordinates(buoy), side - 1)));
  const answer = initial.map((buoy) => {
    const [x, y] = coordinates(buoy);
    return position(x + dx, y + dy);
  });
  const direction = dx === 0 && dy === 0 ? '' : dx < 0 ? 'west' : dx > 0 ? 'east' : dy < 0 ? 'north' : 'south';
  return { initial, answer, direction };
}

function updateTabStops() {
  cells.forEach((tile, index) => {
    tile.tabIndex = phase === 'recall' && index === focusIndex ? 0 : -1;
  });
}

function render() {
  const { initial, direction } = chart();
  const canSelect = phase === 'recall';
  const studying = phase === 'study';
  const won = phase === 'won';
  const cleared = phase === 'cleared';
  round.textContent = won ? 'Chart complete' : `Chart ${levelIndex + 1} of ${levels.length}`;
  current.textContent = direction
    ? `Current flows ${direction}. Re-mark each buoy one square ${direction} of where you saw it.`
    : 'Calm water. Re-mark the same squares.';
  if (won) current.textContent = 'Start a new survey to play the charts from a different heading.';
  chartPhase.textContent = {
    ready: 'Chart at rest', study: 'Study the chart', recall: 'Mark the buoys', missed: 'Try again', cleared: 'Chart verified', won: 'Survey complete',
  }[phase];
  if (studying) {
    count.textContent = `${initial.length} buoys visible`;
  } else if (won) {
    count.textContent = `${levels.length} / ${levels.length} charts verified`;
  } else {
    count.textContent = `${selected.size} / ${initial.length} marked`;
  }
  cells.forEach((tile, index) => {
    const [x, y] = coordinates(index);
    const hasBuoy = studying && initial.includes(index);
    const marked = selected.has(index);
    const coordinate = `${'ABCD'[x]}${y + 1}`;
    tile.setAttribute('aria-label', hasBuoy ? `${coordinate}, buoy` : coordinate);
    tile.setAttribute('aria-pressed', String(marked));
    tile.disabled = !canSelect;
    if (hasBuoy || marked) {
      tile.dataset.mark = hasBuoy ? 'buoy' : cleared || won ? 'correct' : 'selected';
    } else {
      delete tile.dataset.mark;
    }
  });
  updateTabStops();

  action.textContent = {
    ready: levelIndex > 0 ? 'Continue survey' : 'Study chart',
    study: 'Hide chart',
    recall: 'Check chart',
    missed: 'Review chart',
    cleared: 'Next chart',
    won: 'New survey',
  }[phase];
  review.hidden = !canSelect;
  paceLabel.hidden = studying || canSelect || won;
  action.disabled = canSelect && selected.size !== initial.length;
  if (action.disabled && document.activeElement === action) cells[focusIndex].focus();
}

function goTo(nextPhase, message) {
  phase = nextPhase;
  status.textContent = message;
  render();
}

function startStudy() {
  selected.clear();
  focusIndex = 0;
  window.reportEduGameProgress?.('level_start', levelIndex + 1);
  goTo('study', 'Remember the marked squares.');
  action.focus({ preventScroll: true });
  board.scrollIntoView({ block: 'nearest' });
  if (!untimed) timer = window.setTimeout(startRecall, 2400 + chart().initial.length * 670);
}

function startRecall() {
  window.clearTimeout(timer);
  goTo('recall', `Mark ${chart().initial.length} squares, then check the chart.`);
  cells[focusIndex].focus();
}

function toggle(index) {
  if (phase !== 'recall') return;
  if (selected.has(index)) {
    selected.delete(index);
  } else if (selected.size < chart().initial.length) {
    selected.add(index);
  } else {
    status.textContent = 'Unmark a square before choosing another.';
  }
  render();
}

function checkChart() {
  if (!chart().answer.every((index) => selected.has(index))) {
    selected.clear();
    goTo('missed', 'Some buoys are out of place. Review the same chart and try again.');
    action.focus();
    return;
  }

  window.reportEduGameProgress?.('level_complete', levelIndex + 1);
  // Keep the completed map visible until the player advances.
  const completedFinalChart = levelIndex + 1 === levels.length;
  if (completedFinalChart) {
    levelIndex = levels.length;
    saveProgress();
    goTo('won', 'All eight charts verified.');
  } else {
    // Save the next chart now, even if the browser closes before the next click.
    saveProgress(levelIndex + 1);
    goTo('cleared', 'Buoys confirmed. Ready for the next chart?');
  }
  action.focus();
}

action.addEventListener('click', () => {
  switch (phase) {
    case 'study': startRecall(); break;
    case 'recall': checkChart(); break;
    case 'cleared': levelIndex += 1; startStudy(); break;
    case 'won':
      levelIndex = 0;
      run = (run + 1) % 8;
      saveProgress();
      startStudy();
      break;
    default: startStudy(); break;
  }
});

review.addEventListener('click', startStudy);
pace.addEventListener('change', () => {
  untimed = pace.checked;
  saveProgress(phase === 'cleared' ? levelIndex + 1 : levelIndex);
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && phase === 'study' && !untimed) {
    window.clearTimeout(timer);
    goTo('ready', 'The chart paused. Study it again when you’re ready.');
  }
});

board.addEventListener('keydown', (event) => {
  const offsets = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const offset = offsets[event.key];
  if (phase !== 'recall' || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'Enter') {
    event.preventDefault();
    if (!event.repeat && !action.disabled) checkChart();
    return;
  }
  if (!offset) return;
  event.preventDefault();
  const [x, y] = coordinates(focusIndex);
  const nextX = Math.min(side - 1, Math.max(0, x + offset[0]));
  const nextY = Math.min(side - 1, Math.max(0, y + offset[1]));
  cells[position(nextX, nextY)].focus();
});

status.textContent = phase === 'won'
  ? 'All eight charts verified.'
  : levelIndex > 0 ? 'Pick up where you left off.' : 'Find the marked buoys on all eight charts.';
