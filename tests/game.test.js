import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BOARD_SIZE, BONUS_CLOCK_MS, makeBoard, newRound, hide, pick, upgradeRound, spendClock, MIXED, RANDOM, resolveMode, newMatch, finishRound, startBonus,
} from '../js/game.js';
import { SNACKS_BY_MODE } from '../js/snacks.js';

const players = [{ name: 'Arthur', icon: 'cat' }, { name: 'Robert', icon: 'dog' }];

/** Hide in order, asserting every hide succeeds. */
function hideAll(round, indices) {
  let r = round;
  for (const i of indices) {
    const res = hide(r, i);
    assert.notEqual(res.outcome, 'lose');
    r = res.round;
  }
  return r;
}

test('every board is 21 different snacks drawn from its mode, and boards vary', () => {
  for (const [mode, keys] of Object.entries(SNACKS_BY_MODE)) {
    const seen = new Set();
    for (let n = 0; n < 40; n++) {
      const board = makeBoard(mode);
      assert.equal(board.length, BOARD_SIZE, mode);
      assert.equal(new Set(board).size, BOARD_SIZE, mode);
      for (const k of board) { assert.ok(keys.includes(k), k); seen.add(k); }
    }
    assert.equal(seen.size, keys.length, `${mode}: every snack turns up eventually`);
  }
});

test('mixed board: 21 different snacks with every mode represented', () => {
  for (let n = 0; n < 50; n++) {
    const board = makeBoard('mixed');
    assert.equal(board.length, BOARD_SIZE);
    assert.equal(new Set(board).size, BOARD_SIZE);
    for (const mode of Object.keys(SNACKS_BY_MODE)) assert.ok(board.some((k) => k.startsWith(`${mode}/`)), mode);
  }
});

test('hiding: P1 then P2, then picking with P1 first', () => {
  let r = newRound({ mode: 'fruit' });
  let res = hide(r, 4);
  assert.equal(res.outcome, 'handoff');
  res = hide(res.round, 9);
  assert.equal(res.outcome, 'ready');
  assert.equal(res.round.phase, 'picking');
  assert.equal(res.round.turn, 0);
});

test('both players may hide on the same snack; whoever picks it first loses', () => {
  const r = hide(newRound({ mode: 'fruit' }), 4).round;
  let res = hide(r, 4); // P2 hides on P1's snack: allowed
  assert.equal(res.outcome, 'ready');
  assert.deepEqual(res.round.secrets, [[4], [4]]);

  res = pick(res.round, 4); // P1 picks their own snack, but it's P2's too
  assert.equal(res.outcome, 'lose');
  assert.equal(res.round.loser, 0);

  let r2 = hideAll(newRound({ mode: 'fruit' }), [4, 4]);
  r2 = pick(r2, 7).round; // P1 safe
  res = pick(r2, 4); // P2 picks it first this time
  assert.equal(res.outcome, 'lose');
  assert.equal(res.round.loser, 1);
});

test('picking: each player has their own list; own secret is a safe pick', () => {
  let r = hideAll(newRound({ mode: 'candy' }), [0, 1]); // P1 hid on 0, P2 on 1
  let res = pick(r, 5);
  assert.equal(res.outcome, 'safe');
  assert.equal(res.round.turn, 1);
  r = res.round;

  res = pick(r, 5); // P2 picks the snack P1 already picked: allowed
  assert.equal(res.outcome, 'safe');
  r = res.round;
  assert.deepEqual(r.picked, [[5], [5]]);

  assert.equal(pick(r, 5).outcome, 'again'); // P1 repeats their own pick
  assert.equal(pick(r, 5).round.turn, 0); // still P1's turn
  res = pick(r, 0); // P1 picks their own secret: an ordinary safe pick
  assert.equal(res.outcome, 'safe');
  r = res.round;
  assert.deepEqual(r.picked, [[5, 0], [5]]);

  res = pick(r, 0); // P2 copies it, but it's P1's secret
  assert.equal(res.outcome, 'lose');
  assert.equal(res.round.loser, 1);
  assert.equal(res.round.losingIndex, 0);
});

test('a round always ends: once every safe snack is picked, only the losing one is left', () => {
  let r = hideAll(newRound({ mode: 'cheese' }), [0, 1]);
  const safeFor = [[...Array(BOARD_SIZE).keys()].filter((i) => i !== 1), [...Array(BOARD_SIZE).keys()].filter((i) => i !== 0)];
  for (let k = 0; k < 40; k++) {
    const p = r.turn;
    const res = pick(r, safeFor[p][Math.floor(k / 2)]);
    assert.equal(res.outcome, 'safe');
    r = res.round;
  }
  assert.equal(r.turn, 0);
  for (const i of safeFor[0]) assert.equal(pick(r, i).outcome, 'again');
  assert.equal(pick(r, 1).outcome, 'lose');
});

test('bonus: two secrets each, duplicate hide rejected, then picking starts', () => {
  let r = newRound({ bonus: true });
  assert.equal(r.board.length, BOARD_SIZE);
  let res = hide(r, 3);
  assert.equal(res.outcome, 'hidden');
  assert.equal(hide(res.round, 3).outcome, 'duplicate');
  r = hideAll(res.round, [7, 10, 11]);
  assert.equal(r.phase, 'picking');
});

test('bonus: picking either opponent secret loses', () => {
  const r = hideAll(newRound({ bonus: true }), [3, 7, 10, 11]); // P1: 3,7  P2: 10,11
  assert.equal(pick(r, 7).outcome, 'safe'); // own
  assert.equal(pick(r, 11).outcome, 'lose');
  assert.equal(pick(r, 10).outcome, 'lose');
});

test('bonus: P2 may hide on P1 secrets, but not twice on the same snack', () => {
  const r = hideAll(newRound({ bonus: true }), [3, 7]);
  let res = hide(r, 7);
  assert.equal(res.outcome, 'hidden');
  assert.equal(hide(res.round, 7).outcome, 'duplicate');
  res = hide(res.round, 3);
  assert.equal(res.outcome, 'ready');
  assert.deepEqual(res.round.secrets, [[3, 7], [7, 3]]);
  assert.equal(pick(res.round, 3).outcome, 'lose'); // P1's own snack, shared with P2
});

test('bonus chess clock: only the current player loses time; running out loses', () => {
  let r = hideAll(newRound({ bonus: true }), [3, 7, 10, 11]);
  r = spendClock(r, 30_000).round;
  assert.deepEqual(r.clocks, [BONUS_CLOCK_MS - 30_000, BONUS_CLOCK_MS]);
  r = pick(r, 0).round; // P2's turn now
  r = spendClock(r, 10_000).round;
  assert.deepEqual(r.clocks, [BONUS_CLOCK_MS - 30_000, BONUS_CLOCK_MS - 10_000]);
  const res = spendClock(r, BONUS_CLOCK_MS);
  assert.equal(res.outcome, 'timeout');
  assert.equal(res.round.loser, 1);
});

test('main rounds have no clock', () => {
  const r = hideAll(newRound({ mode: 'fruit' }), [0, 1]);
  assert.equal(spendClock(r, 1000).outcome, 'none');
});

/** Plays a round where `loser` loses. */
function playRound(match, loser) {
  let r = hideAll(match.round, [0, 1]);
  if (loser === 1) r = pick(r, 2).round; // P1 safe, so P2 is on turn
  r = pick(r, loser === 0 ? 1 : 0).round;
  return finishRound({ ...match, round: r });
}

test('match: three rounds always played, 2-1 does not unlock bonus', () => {
  let m = newMatch(players, 'fruit');
  m = playRound(m, 1);
  assert.equal(m.roundNumber, 2);
  m = playRound(m, 0);
  m = playRound(m, 1);
  assert.equal(m.stage, 'finished');
  assert.deepEqual(m.score, [2, 1]);
  assert.equal(m.winner, 0);
  assert.equal(m.bonusUnlocked, false);
  assert.throws(() => startBonus(m));
});

test('match: 3-0 unlocks bonus; bonus result does not change score', () => {
  let m = newMatch(players, 'cheese');
  for (let i = 0; i < 3; i++) m = playRound(m, 0);
  assert.deepEqual(m.score, [0, 3]);
  assert.equal(m.winner, 1);
  assert.equal(m.bonusUnlocked, true);
  m = startBonus(m);
  assert.equal(m.round.bonus, true);
  let r = hideAll(m.round, [3, 7, 10, 11]);
  r = pick(r, 10).round; // P1 loses the bonus
  m = finishRound({ ...m, round: r });
  assert.equal(m.stage, 'bonusFinished');
  assert.equal(m.bonusWinner, 1);
  assert.deepEqual(m.score, [0, 3]);
});

test('upgradeRound: an old shared pick list splits by turn order', () => {
  const r = upgradeRound({ picked: [5, 9, 12] });
  assert.deepEqual(r.picked, [[5, 12], [9]]);
  const fresh = newRound({ mode: 'fruit' });
  assert.equal(upgradeRound(fresh), fresh);
});

test('eight modes of 30 different snacks each', () => {
  assert.deepEqual(Object.keys(SNACKS_BY_MODE), ['candy', 'crackers', 'fruit', 'cheese', 'nuts', 'cookies', 'breads', 'charcuterie']);
  for (const list of Object.values(SNACKS_BY_MODE)) assert.equal(new Set(list).size, 30);
});

test('Sampler: every round is a mixed board with at least one of every kind', () => {
  let m = newMatch(players, MIXED);
  assert.equal(m.mode, MIXED);
  for (let i = 0; i < 3; i++) {
    const kinds = new Set(m.round.board.map((k) => k.split('/')[0]));
    assert.equal(kinds.size, 8);
    assert.equal(new Set(m.round.board).size, BOARD_SIZE);
    m = playRound(m, 0);
  }
});

test('Random: picks one real mode for the whole game', () => {
  assert.equal(resolveMode('fruit'), 'fruit');
  assert.equal(resolveMode(MIXED), MIXED);
  assert.equal(resolveMode(RANDOM, () => 0), 'candy');
  assert.equal(resolveMode(RANDOM, () => 0.99), 'charcuterie');
  const m = newMatch(players, RANDOM, () => 0.7); // 0.7 * 8 = 5.6 -> cookies
  assert.equal(m.mode, 'cookies');
  assert.ok(m.round.board.every((k) => k.startsWith('cookies/')));
});
