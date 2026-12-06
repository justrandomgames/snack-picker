// Snack Picker rules. Pure functions over plain objects: no DOM, no timers, no storage.
// Every function returns a new object rather than mutating, so state can be saved and tested easily.

import { SNACKS_BY_MODE } from './snacks.js';

export const BOARD_SIZE = 21;
export const ROUNDS = 3;
export const BONUS_CLOCK_MS = 90_000;
export const MIXED = 'mixed'; // Sampler: every round's board draws from all the modes
export const RANDOM = 'random'; // Random: one mode picked at random for the whole game

export const other = (player) => 1 - player;

export function shuffle(items, rng = Math.random) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * 21 different snacks, drawn at random from the mode's lineup (30 each), so every round's board is
 * a different selection. A mixed board has at least one snack from every mode.
 */
export function makeBoard(mode, rng = Math.random) {
  if (mode !== MIXED) return shuffle(SNACKS_BY_MODE[mode], rng).slice(0, BOARD_SIZE);
  const modes = Object.keys(SNACKS_BY_MODE);
  const oneEach = modes.map((m) => shuffle(SNACKS_BY_MODE[m], rng)[0]);
  const rest = shuffle(modes.flatMap((m) => SNACKS_BY_MODE[m]).filter((k) => !oneEach.includes(k)), rng);
  return shuffle([...oneEach, ...rest.slice(0, BOARD_SIZE - oneEach.length)], rng);
}

export function newRound({ bonus = false, mode, rng = Math.random }) {
  return {
    bonus,
    board: makeBoard(bonus ? MIXED : mode, rng),
    secretsEach: bonus ? 2 : 1,
    secrets: [[], []],
    phase: 'hiding', // hiding → picking → over
    hider: 0,
    turn: 0, // Player 1 always picks first
    picked: [[], []], // each player's own picks; one player's picks don't block the other's
    loser: null,
    losingIndex: null,
    loseReason: null, // 'picked-snack' | 'timeout' ('hid-on-snack' only in games saved before v0.5)
    clocks: bonus ? [BONUS_CLOCK_MS, BONUS_CLOCK_MS] : null,
  };
}

/**
 * The current hider hides on a snack.
 * Outcomes: 'hidden' (same player hides another), 'handoff' (next player hides),
 * 'ready' (picking starts), 'duplicate' (this player already hid there).
 * Both players may hide on the same snack; it is then each player's secret, so whoever picks it first loses.
 */
export function hide(round, index) {
  if (round.phase !== 'hiding') throw new Error('Not hiding');
  const p = round.hider;
  if (round.secrets[p].includes(index)) return { round, outcome: 'duplicate' };

  const secrets = round.secrets.map((s, i) => (i === p ? [...s, index] : s));
  if (secrets[p].length < round.secretsEach) return { round: { ...round, secrets }, outcome: 'hidden' };
  if (p === 0) return { round: { ...round, secrets, hider: 1 }, outcome: 'handoff' };
  return { round: { ...round, secrets, phase: 'picking' }, outcome: 'ready' };
}

/**
 * The current player picks a snack. Each player has their own pick list, and picking your own
 * secret is a normal safe pick (unless the other player hid there too), so the other player's picks
 * never prove a snack is safe.
 * Outcomes: 'safe' (turn passes), 'again' (you already picked it; pick again),
 * 'lose' (it was the other player's secret).
 */
export function pick(round, index) {
  if (round.phase !== 'picking') throw new Error('Not picking');
  const p = round.turn;
  if (round.picked[p].includes(index)) return { round, outcome: 'again' };
  if (round.secrets[other(p)].includes(index)) {
    return {
      round: { ...round, phase: 'over', loser: p, losingIndex: index, loseReason: 'picked-snack' },
      outcome: 'lose',
    };
  }
  const picked = round.picked.map((list, i) => (i === p ? [...list, index] : list));
  return { round: { ...round, picked, turn: other(p) }, outcome: 'safe' };
}

/**
 * Saved games from before per-player pick lists kept one shared list. Picks alternated starting
 * with Player 1, so split it by position.
 */
export function upgradeRound(round) {
  if (!Array.isArray(round.picked) || Array.isArray(round.picked[0]) || Array.isArray(round.picked[1])) return round;
  const picked = [[], []];
  round.picked.forEach((index, k) => picked[k % 2].push(index));
  return { ...round, picked };
}

/** Bonus chess clock: take time off the current player. Running out loses. */
export function spendClock(round, ms) {
  if (round.phase !== 'picking' || !round.clocks) return { round, outcome: 'none' };
  const p = round.turn;
  const left = Math.max(0, round.clocks[p] - ms);
  const clocks = round.clocks.map((c, i) => (i === p ? left : c));
  if (left > 0) return { round: { ...round, clocks }, outcome: 'ticking' };
  return { round: { ...round, clocks, phase: 'over', loser: p, loseReason: 'timeout' }, outcome: 'timeout' };
}

// ---- Match: 3 rounds plus an optional bonus ----

/** The mode a game is played with: Random picks one of the single-category modes. */
export function resolveMode(choice, rng = Math.random) {
  if (choice !== RANDOM) return choice;
  const modes = Object.keys(SNACKS_BY_MODE);
  return modes[Math.floor(rng() * modes.length)];
}

/** `choice` is a mode id, MIXED or RANDOM. */
export function newMatch(players, choice, rng = Math.random) {
  const mode = resolveMode(choice, rng);
  return {
    players, // [{ name, icon }, { name, icon }]
    mode, // never RANDOM: Random is resolved here
    score: [0, 0],
    roundNumber: 1,
    round: newRound({ mode, rng }),
    stage: 'rounds', // rounds → finished → bonus → bonusFinished
    winner: null,
    bonusUnlocked: false,
    bonusWinner: null,
  };
}

/** Call once a round is over: scores it and moves on to the next round or the end of the game. */
export function finishRound(match, rng = Math.random) {
  const { round } = match;
  if (round.phase !== 'over') throw new Error('Round not over');
  const winner = other(round.loser);

  if (match.stage === 'bonus') return { ...match, stage: 'bonusFinished', bonusWinner: winner };

  const score = match.score.map((s, i) => (i === winner ? s + 1 : s));
  if (match.roundNumber < ROUNDS) {
    return { ...match, score, roundNumber: match.roundNumber + 1, round: newRound({ mode: match.mode, rng }) };
  }
  const gameWinner = score[0] > score[1] ? 0 : 1;
  return { ...match, score, stage: 'finished', winner: gameWinner, bonusUnlocked: score.includes(ROUNDS) };
}

export function startBonus(match, rng = Math.random) {
  if (!match.bonusUnlocked) throw new Error('Bonus not unlocked');
  return { ...match, stage: 'bonus', round: newRound({ bonus: true, rng }) };
}
