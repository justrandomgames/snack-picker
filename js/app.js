// Snack Picker: screens, input and animation. Rules live in game.js; this file only renders them.

import { ICONS, ICON_NAMES, RANDOM_GLYPH } from './icons.js';
import { MODES, ALL_SNACK_FILES, snackName, snackSrc, modeLabel } from './snacks.js';
import { ROUNDS, MIXED, RANDOM, other, newMatch, hide, pick, upgradeRound, spendClock, finishRound, startBonus } from './game.js';
import { currentSide, cellPosition, fitBoard } from './layout.js';
import { celebrate, stopEffects } from './effects.js';
import { load, save } from './storage.js';

const app = document.getElementById('app');
const toastEl = document.getElementById('toast');

const MSG_AGAIN = 'You already selected this snack, try another snack';
const ROUND_PAUSE_MS = 4000;

// ---------- State ----------
let setup = {
  players: [{ name: '', icon: 'cat' }, { name: '', icon: 'dog' }],
  mode: null,
};
let match = null;
let busy = false; // true while an animation plays; taps are ignored
let modalOpen = false;
let autoTimer = null;

const persist = () => save({ setup, match });

// ---------- Helpers ----------
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const nameOf = (p) => match.players[p].name;

function tile(icon, extraClass = '') {
  return `<span class="tile ${extraClass}"><svg viewBox="0 0 256 256" aria-hidden="true">${ICONS[icon] ?? ''}</svg></span>`;
}

function tileEl(icon, extraClass = '') {
  const t = document.createElement('template');
  t.innerHTML = tile(icon, extraClass);
  return t.content.firstElementChild;
}

let toastTimer = null;
function toast(text, ms = 1900) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
}

function setScreen(html) {
  clearTimeout(autoTimer);
  closeModal();
  toastEl.classList.remove('show');
  app.innerHTML = html;
  app.scrollTop = 0;
}

// ---------- Setup ----------
function showSetup() {
  stopEffects();
  const panel = (p) => {
    const player = setup.players[p];
    const icons = ICON_NAMES.map((name) => `
      <button class="icon-choice" data-action="icon" data-player="${p}" data-icon="${name}"
        aria-pressed="${player.icon === name}" aria-label="${name.replace(/-/g, ' ')}">${tile(name)}</button>`).join('');
    const random = `
      <button class="icon-choice icon-random" data-action="icon-random" data-player="${p}" aria-label="Random icon">
        <span class="tile"><svg viewBox="0 0 256 256" aria-hidden="true">${RANDOM_GLYPH}</svg></span></button>`;
    return `
      <section class="player-panel p${p}">
        <h2>Player ${p + 1}</h2>
        <input class="name-input" data-player="${p}" type="text" maxlength="12" autocomplete="off"
          autocapitalize="words" spellcheck="false" placeholder="Player ${p + 1}'s name"
          aria-label="Player ${p + 1} name" value="${esc(player.name)}">
        <div class="icon-grid" role="group" aria-label="Player ${p + 1} icon">${random}${icons}</div>
      </section>`;
  };
  setScreen(`
    <div class="screen setup">
      <h1 class="title"><span class="t-pink">Snack</span> <span class="t-blue">Picker</span></h1>
      <p class="subtitle">Hide your icon on a snack. Don't pick theirs.</p>
      <div class="players">${panel(0)}${panel(1)}</div>
      <div class="setup-footer"><button class="btn btn-green" data-action="to-modes">Choose snacks</button></div>
    </div>`);
  app.querySelectorAll('.icon-choice[aria-pressed="true"]').forEach((b) => b.scrollIntoView({ block: 'nearest', inline: 'center' }));
}

function selectIcon(p, icon) {
  setup.players[p].icon = icon;
  const grid = app.querySelectorAll('.icon-grid')[p];
  grid.querySelectorAll('.icon-choice[data-icon]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.icon === icon)));
  readNames();
  persist();
  return grid.querySelector(`.icon-choice[data-icon="${icon}"]`);
}

/** Picks a random icon other than this player's current one and the other player's. */
function randomIcon(p, button) {
  const taken = [setup.players[p].icon, setup.players[1 - p].icon];
  const choices = ICON_NAMES.filter((n) => !taken.includes(n));
  const chosen = selectIcon(p, choices[Math.floor(Math.random() * choices.length)]);
  button.querySelector('.tile').animate(
    [{ transform: 'rotate(0) scale(1)' }, { transform: 'rotate(-20deg) scale(0.85)' }, { transform: 'rotate(360deg) scale(1)' }],
    { duration: 450, easing: 'ease-out' },
  );
  chosen.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  chosen.querySelector('.tile').animate(
    [{ transform: 'scale(0.6)' }, { transform: 'scale(1.15)', offset: 0.7 }, { transform: 'scale(1)' }],
    { duration: 380, delay: 200, easing: 'ease-out' },
  );
}

function readNames() {
  app.querySelectorAll('.name-input').forEach((input) => {
    setup.players[Number(input.dataset.player)].name = input.value.trim();
  });
}

function playersForMatch() {
  return setup.players.map((p, i) => ({ name: p.name || `Player ${i + 1}`, icon: p.icon }));
}

// ---------- Mode picker ----------
function showModes() {
  stopEffects();
  const sample = (m) => snackSrc(`${m.id}/${m.sample}`);
  const cards = MODES.map((m) => `
    <button class="mode-card" data-action="mode" data-mode="${m.id}">
      <img src="${sample(m)}" alt="" draggable="false">${m.label}
    </button>`).join('');
  const mixSamples = ['candy', 'fruit', 'cookies'].map((id) => MODES.find((m) => m.id === id));
  const extras = `
    <button class="mode-card" data-action="mode" data-mode="${MIXED}">
      <span class="mix-art">${mixSamples.map((m) => `<img src="${sample(m)}" alt="" draggable="false">`).join('')}</span>Sampler
    </button>
    <button class="mode-card" data-action="mode" data-mode="${RANDOM}">
      <span class="random-art"><svg viewBox="0 0 256 256" aria-hidden="true">${RANDOM_GLYPH}</svg></span>Random
    </button>`;
  setScreen(`
    <div class="screen modes-screen">
      <h1 class="title">Pick your snacks</h1>
      <p class="subtitle">Used for all ${ROUNDS} rounds. Sampler takes snacks from every kind; Random picks a kind for you.</p>
      <div class="modes">${cards}<span class="modes-break"></span>${extras}</div>
      <div class="btn-row"><button class="btn btn-ghost" data-action="to-setup">Back</button></div>
    </div>`);
}

/** `choice` is a mode id, MIXED or RANDOM. Play Again: same mode re-rolls Random. */
function startMatch(choice) {
  setup.mode = choice;
  match = newMatch(playersForMatch(), choice);
  persist();
  preloadArt(match.round.board); // loads while the "close your eyes" screen is up
  showHideCover();
  if (choice === RANDOM) toast(`Random picked ${modeLabel(match.mode)}!`, 2600);
}

// ---------- Snack art preloading ----------
// Snack images are downloaded and decoded before the board needs them, so all 21 appear
// together instead of popping in one by one. The Image objects stay referenced, which keeps
// them in the browser's memory cache.
const artLoads = new Map(); // src → Promise
const artReady = new Set(); // src of images that are decoded and ready to draw

function preloadArt(keys) {
  return Promise.all(keys.map((key) => {
    const src = snackSrc(key);
    if (!artLoads.has(src)) {
      const img = new Image();
      img.src = src;
      artLoads.set(src, img.decode().then(() => { artReady.add(src); }, () => {}).then(() => img));
    }
    return artLoads.get(src);
  }));
}

/** Hide the snacks until the whole board's art is ready (up to 10 s on a bad connection), then fade them in together. */
function revealBoardWhenReady(board, keys) {
  if (keys.every((k) => artReady.has(snackSrc(k)))) return;
  board.classList.add('loading');
  Promise.race([preloadArt(keys), wait(10_000)]).then(() => board.classList.remove('loading'));
}

// ---------- Cover screens ----------
function cover({ player = null, kicker = '', title, text = '', extra = '', button, action }) {
  const cls = player === null ? 'neutral' : `p${player}`;
  setScreen(`
    <div class="screen cover ${cls}">
      ${player === null ? '' : tile(match.players[player].icon)}
      ${kicker ? `<p class="kicker">${kicker}</p>` : ''}
      <h1>${title}</h1>
      ${text ? `<p>${text}</p>` : ''}
      ${extra}
      <button class="btn" data-action="${action}">${button}</button>
    </div>`);
}

function roundLabel() {
  return match.stage === 'bonus' ? 'Bonus game' : `Round ${match.roundNumber} of ${ROUNDS}`;
}

function showHideCover() {
  const r = match.round;
  const p = r.hider;
  const what = r.secretsEach > 1 ? `${r.secretsEach} snacks` : 'your snack';
  if (p === 0) {
    cover({
      player: 0,
      kicker: roundLabel(),
      title: `${esc(nameOf(0))}, hide ${what}!`,
      text: `${esc(nameOf(1))}, close your eyes!`,
      button: "I'm ready",
      action: 'board',
    });
  } else {
    cover({
      player: 1,
      kicker: 'Pass the phone',
      title: `${esc(nameOf(1))}, hide ${what}!`,
      text: `${esc(nameOf(0))}, no peeking!`,
      button: "I'm ready",
      action: 'board',
    });
  }
}

function showReadyCover() {
  const bonus = match.round.bonus;
  cover({
    kicker: 'All hidden',
    title: `${esc(nameOf(0))} picks first`,
    text: bonus
      ? "Don't pick their snacks! Your clock only runs on your turn."
      : "Take turns picking snacks. Don't pick the other player's snack!",
    button: 'Start picking',
    action: 'board',
  });
}

function showBonusIntro() {
  cover({
    kicker: `${match.score[0]}–${match.score[1]}!`,
    title: 'Bonus game',
    extra: `<ul class="rules">
      <li>Snacks of every kind</li>
      <li>Hide 2 snacks each</li>
      <li>1:30 each on the clock</li>
      <li>Run out of time and you lose</li></ul>`,
    button: "Let's go",
    action: 'hide-cover',
  });
}

function showResumeCover() {
  const p = match.round.turn;
  cover({
    player: p,
    kicker: `Welcome back · ${roundLabel()}`,
    title: `${esc(nameOf(p))}'s turn`,
    text: 'Pick up where you left off.',
    button: 'Keep playing',
    action: 'board',
  });
}

// ---------- Board ----------
function bannerText() {
  const r = match.round;
  if (r.phase === 'hiding') {
    const left = r.secretsEach - r.secrets[r.hider].length;
    const name = esc(nameOf(r.hider));
    if (r.secretsEach === 1) return `${name}: tap a snack to hide`;
    return left === r.secretsEach ? `${name}: hide ${left} snacks` : `${name}: hide ${left} more`;
  }
  if (r.phase === 'picking') return `${esc(nameOf(r.turn))}'s turn: pick a snack`;
  return 'Round over';
}

function activePlayer() {
  const r = match.round;
  if (r.phase === 'hiding') return r.hider;
  if (r.phase === 'picking') return r.turn;
  return null;
}

const formatClock = (ms) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

function chip(p) {
  const r = match.round;
  const stat = r.clocks
    ? `<span class="clock ${r.clocks[p] <= 10_000 ? 'low' : ''}" data-clock="${p}">${formatClock(r.clocks[p])}</span>`
    : `<span class="chip-score">${match.score[p]}</span>`;
  return `
    <div class="chip p${p} ${activePlayer() === p ? 'active' : ''}" data-chip="${p}">
      ${tile(match.players[p].icon)}
      <span class="chip-text"><span class="chip-name">${esc(nameOf(p))}</span>${stat}</span>
    </div>`;
}

function hudHtml() {
  const a = activePlayer();
  return `
    ${chip(0)}
    <div class="mid"><span class="round-label">${roundLabel()}</span>
      <button class="menu-btn" data-action="menu" aria-label="Menu">•••</button></div>
    ${chip(1)}
    <div class="banner ${a === null ? '' : `p${a}`}">${bannerText()}</div>`;
}

function updateHud() {
  const hud = app.querySelector('.hud');
  if (hud) hud.innerHTML = hudHtml();
}

function showBoard() {
  const r = match.round;
  const halo = (i) => [0, 1].filter((p) => r.picked[p].includes(i)).map((p) => ` by${p}`).join('');
  const cells = r.board.map((key, i) => `
    <button class="snack${halo(i)}" data-action="snack" data-index="${i}" aria-label="${esc(snackName(key))}">
      <img src="${snackSrc(key)}" alt="" draggable="false">
    </button>`).join('');
  setScreen(`
    <div class="screen game">
      <header class="hud">${hudHtml()}</header>
      <div class="board-area"><div class="board">${cells}</div></div>
    </div>`);
  layoutBoard();
  revealBoardWhenReady(app.querySelector('.board'), r.board);
  if (r.phase === 'over') {
    showRevealed();
    showRoundOver();
  }
  startClock();
}

function layoutBoard() {
  const board = app.querySelector('.board');
  if (!board) return;
  const side = currentSide();
  fitBoard(board, app.querySelector('.board-area'), side);
  board.querySelectorAll('.snack').forEach((cell) => {
    const { row, col } = cellPosition(Number(cell.dataset.index), side);
    cell.style.gridRow = row + 1;
    cell.style.gridColumn = col + 1;
  });
}

const cellAt = (i) => app.querySelector(`.snack[data-index="${i}"]`);

function lockBoard(locked) {
  busy = locked;
  app.querySelector('.board')?.classList.toggle('locked', locked);
}

async function dropIcon(index, player) {
  const cell = cellAt(index);
  const t = tileEl(match.players[player].icon, `p${player}`);
  t.style.zIndex = 5;
  cell.append(t);
  await t.animate(
    [
      { transform: 'translateY(-160%) scale(1.15)', opacity: 0 },
      { transform: 'translateY(-160%) scale(1.15)', opacity: 1, offset: 0.15 },
      { transform: 'translateY(0) scale(1)', opacity: 1, offset: 0.6, easing: 'ease-out' },
      { transform: 'translateY(0) scale(1.12, 0.86)', offset: 0.72 },
      { transform: 'translateY(-8%) scale(0.96, 1.04)', offset: 0.85 },
      { transform: 'translateY(0) scale(1)', opacity: 1 },
    ],
    { duration: 950, easing: 'ease-in' },
  ).finished;
  await wait(450);
  await t.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(0.5)' }], { duration: 380, fill: 'forwards' }).finished;
  t.remove();
}

/** The snack vanishes and the owner's icon appears in its place. */
async function revealSnack(index, owner) {
  const cell = cellAt(index);
  const img = cell.querySelector('img');
  await img.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.25)', opacity: 0 }], { duration: 380, fill: 'forwards' }).finished;
  cell.classList.add('gone');
  const t = tileEl(match.players[owner].icon, `p${owner}`);
  t.style.boxShadow = '0 0 0 4px var(--pc), 0 6px 14px rgba(0,0,0,.35)';
  cell.append(t);
  await t.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.2)', offset: 0.7 }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' }).finished;
}

/** Re-show a finished round's reveal without animation (used when resuming). */
function showRevealed() {
  const r = match.round;
  if (r.losingIndex === null) return;
  const cell = cellAt(r.losingIndex);
  cell.classList.add('gone');
  const owner = other(r.loser);
  const t = tileEl(match.players[owner].icon, `p${owner}`);
  t.style.boxShadow = '0 0 0 4px var(--pc), 0 6px 14px rgba(0,0,0,.35)';
  cell.append(t);
}

function bounce(index) {
  cellAt(index).querySelector('img').animate(
    [{ transform: 'scale(1)' }, { transform: 'scale(0.85)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }],
    { duration: 380, easing: 'ease-out' },
  );
}

function shake(index) {
  cellAt(index).querySelector('img').animate(
    [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' }],
    { duration: 320 },
  );
}

async function onSnack(index) {
  if (busy || modalOpen) return;
  const r = match.round;

  if (r.phase === 'hiding') {
    const hider = r.hider;
    const res = hide(r, index);
    if (res.outcome === 'duplicate') {
      shake(index);
      toast('You already hid here. Pick a different snack.');
      return;
    }
    match = { ...match, round: res.round };
    persist();
    lockBoard(true);
    await dropIcon(index, hider);
    lockBoard(false);
    if (res.outcome === 'hidden') updateHud();
    else if (res.outcome === 'handoff') showHideCover();
    else if (res.outcome === 'ready') showReadyCover();
    return;
  }

  if (r.phase === 'picking') {
    const res = pick(r, index);
    if (res.outcome === 'again') {
      shake(index);
      toast(MSG_AGAIN);
      return;
    }
    match = { ...match, round: res.round };
    persist();
    if (res.outcome === 'safe') {
      cellAt(index).classList.add(`by${r.turn}`); // a halo in the picker's colour
      bounce(index);
      updateHud();
      return;
    }
    stopClock();
    lockBoard(true);
    updateHud();
    await revealSnack(index, other(r.turn));
    lockBoard(false);
    showRoundOver();
  }
}

// ---------- Round over ----------
function showRoundOver() {
  const r = match.round;
  const loser = r.loser;
  const winner = other(loser);
  const last = match.stage === 'bonus' || match.roundNumber === ROUNDS;
  const title = r.loseReason === 'timeout'
    ? `Time's up, ${esc(nameOf(loser))}! You lose!`
    : `That's ${esc(nameOf(winner))}'s snack! You lose!`;
  const sub = match.stage === 'bonus'
    ? `${esc(nameOf(winner))} wins the bonus game!`
    : `Round ${match.roundNumber} goes to ${esc(nameOf(winner))}.`;
  const score = match.score.map((s, i) => (i === winner && match.stage !== 'bonus' ? s + 1 : s));

  openModal(`
    <div class="modal p${winner}">
      ${tile(match.players[winner].icon)}
      <h2>${title}</h2>
      <p>${sub}</p>
      ${match.stage === 'bonus' ? '' : `<div class="mini-score"><span class="s0">${esc(nameOf(0))} ${score[0]}</span> – <span class="s1">${score[1]} ${esc(nameOf(1))}</span></div>`}
      ${last ? '' : '<div class="progress"><div></div></div>'}
      <button class="btn btn-primary" data-action="next-round">${last ? 'See results' : 'Next round'}</button>
    </div>`);

  if (!last) {
    app.parentElement.querySelector('.progress > div')
      ?.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: ROUND_PAUSE_MS, fill: 'forwards' });
    autoTimer = setTimeout(nextRound, ROUND_PAUSE_MS);
  }
}

function nextRound() {
  clearTimeout(autoTimer);
  if (match.round.phase !== 'over') return;
  match = finishRound(match);
  persist();
  if (match.stage === 'rounds') showHideCover();
  else if (match.stage === 'finished') showResults(true);
  else if (match.stage === 'bonusFinished') showBonusResults(true);
}

// ---------- Results ----------
const playAgainButtons = `
  <div class="btn-row">
    <button class="btn btn-green" data-action="again-same">Play again</button>
    <button class="btn btn-green" data-action="again-new">New snacks</button>
  </div>
  <button class="btn btn-ghost" data-action="to-setup">Change players</button>`;

function showResults(party) {
  const w = match.winner;
  const bonus = match.bonusUnlocked ? `
    <div class="bonus-callout">
      <strong>${match.score[w]}–${match.score[other(w)]}! Bonus game unlocked</strong>
      <button class="btn btn-gold" data-action="bonus">Play the bonus game</button>
    </div>` : '';
  setScreen(`
    <div class="screen results p${w}">
      ${tile(match.players[w].icon)}
      <h1>${esc(nameOf(w))} wins!</h1>
      <div class="final-score"><span class="s0">${match.score[0]}</span> – <span class="s1">${match.score[1]}</span></div>
      ${bonus}
      ${playAgainButtons}
    </div>`);
  if (party) celebrate();
}

function showBonusResults(party) {
  const w = match.bonusWinner;
  setScreen(`
    <div class="screen results p${w}">
      ${tile(match.players[w].icon)}
      <h1>${esc(nameOf(w))} wins the bonus!</h1>
      <p>The game ended ${match.score[0]}–${match.score[1]}.</p>
      ${playAgainButtons}
    </div>`);
  if (party) celebrate();
}

// ---------- Menu & modal ----------
function openModal(html) {
  closeModal();
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';
  wrap.innerHTML = html;
  wrap.addEventListener('click', onClick);
  document.body.append(wrap);
  modalOpen = true;
  wrap.querySelector('button')?.focus({ preventScroll: true });
}

function closeModal() {
  document.querySelectorAll('.modal-backdrop').forEach((m) => m.remove());
  modalOpen = false;
}

function showMenu() {
  stopClock();
  openModal(`
    <div class="modal">
      <h2>Paused</h2>
      <p>${roundLabel()}</p>
      <button class="btn btn-primary" data-action="menu-close">Keep playing</button>
      <button class="btn btn-plain" data-action="menu-restart">Restart game</button>
      <button class="btn btn-plain" data-action="menu-quit">New players</button>
    </div>`);
}

// ---------- Bonus clock ----------
let clockTimer = null;
let lastTick = 0;
let lastSave = 0;

function clockShouldRun() {
  const r = match?.round;
  return Boolean(r?.clocks && r.phase === 'picking' && app.querySelector('.board') && !modalOpen && !document.hidden);
}

function startClock() {
  stopClock();
  if (!clockShouldRun()) return;
  lastTick = performance.now();
  clockTimer = setInterval(tickClock, 200);
}

function stopClock() {
  clearInterval(clockTimer);
  clockTimer = null;
}

function tickClock() {
  if (!clockShouldRun()) return stopClock();
  const now = performance.now();
  const res = spendClock(match.round, now - lastTick);
  lastTick = now;
  match = { ...match, round: res.round };
  const p = match.round.turn;
  const el = app.querySelector(`[data-clock="${p}"]`);
  if (el) {
    el.textContent = formatClock(match.round.clocks[p]);
    el.classList.toggle('low', match.round.clocks[p] <= 10_000);
  }
  if (now - lastSave > 2000) { persist(); lastSave = now; }
  if (res.outcome === 'timeout') {
    stopClock();
    persist();
    updateHud();
    showRoundOver();
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) { stopClock(); if (match) persist(); }
  else startClock();
});

// ---------- Events ----------
function onClick(e) {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  switch (action) {
    case 'icon': selectIcon(Number(btn.dataset.player), btn.dataset.icon); break;
    case 'icon-random': randomIcon(Number(btn.dataset.player), btn); break;
    case 'to-modes': readNames(); persist(); showModes(); break;
    case 'to-setup': match = null; persist(); showSetup(); break;
    case 'mode': startMatch(btn.dataset.mode); break;
    case 'board': showBoard(); break;
    case 'hide-cover': showHideCover(); break;
    case 'snack': onSnack(Number(btn.dataset.index)); break;
    case 'next-round': nextRound(); break;
    case 'bonus': match = startBonus(match); persist(); preloadArt(match.round.board); stopEffects(); showBonusIntro(); break;
    case 'again-same': startMatch(setup.mode ?? match.mode); break;
    case 'again-new': showModes(); break;
    case 'menu': showMenu(); break;
    case 'menu-close': closeModal(); startClock(); break;
    case 'menu-restart': startMatch(match.mode); break;
    case 'menu-quit': match = null; persist(); showSetup(); break;
    default: break;
  }
}

app.addEventListener('click', onClick);
document.addEventListener('touchstart', () => {}, { passive: true }); // lets :active press styles work on iOS
app.addEventListener('input', (e) => {
  if (e.target.matches('.name-input')) setup.players[Number(e.target.dataset.player)].name = e.target.value.trim();
});
app.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.matches('.name-input')) e.target.blur();
});

let resizeFrame = null;
const relayout = () => {
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(layoutBoard);
};
window.addEventListener('resize', relayout);
window.screen?.orientation?.addEventListener?.('change', relayout);
window.addEventListener('orientationchange', () => setTimeout(relayout, 150));

// ---------- Start ----------
function resume() {
  const r = match.round;
  if (match.stage === 'finished') return showResults(false);
  if (match.stage === 'bonusFinished') return showBonusResults(false);
  if (r.phase === 'hiding') return showHideCover();
  if (r.phase === 'picking') return showResumeCover();
  return showBoard(); // round over: re-show the result
}

function start() {
  const saved = load();
  if (saved?.setup?.players?.length === 2) setup = saved.setup;
  try {
    if (saved?.match?.round) {
      match = { ...saved.match, round: upgradeRound(saved.match.round) };
      preloadArt(match.round.board);
      resume();
    } else {
      showSetup();
    }
  } catch (err) {
    // A saved game we can't resume (for example from an older version): start fresh, keep the players.
    console.error('Could not resume saved game', err);
    match = null;
    persist();
    showSetup();
  }
  document.documentElement.dataset.ready = '1';
}

start();

if ('serviceWorker' in navigator && !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) {
  const precache = (worker) => worker?.postMessage({ type: 'precache', urls: ALL_SNACK_FILES });
  navigator.serviceWorker.register('sw.js')
    .then(() => navigator.serviceWorker.ready)
    .then((reg) => precache(reg.active))
    .catch(() => {});
  // After an update the new worker takes over (and deletes the old cache), so ask it to cache the art too.
  navigator.serviceWorker.addEventListener('controllerchange', () => precache(navigator.serviceWorker.controller));
}
