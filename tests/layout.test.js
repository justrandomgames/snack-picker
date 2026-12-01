import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cellPosition } from '../js/layout.js';

const key = ({ row, col }) => `${row},${col}`;

test('each side places all 21 snacks in distinct cells of the right grid', () => {
  for (const [side, rows, cols] of [['portrait', 7, 3], ['ccw', 3, 7], ['cw', 3, 7]]) {
    const cells = Array.from({ length: 21 }, (_, i) => cellPosition(i, side));
    assert.equal(new Set(cells.map(key)).size, 21, side);
    for (const { row, col } of cells) {
      assert.ok(row >= 0 && row < rows && col >= 0 && col < cols, `${side} ${row},${col}`);
    }
  }
});

test('turning the phone keeps snacks at the same physical corner', () => {
  // Portrait top-left (index 0) is the phone's top-left corner.
  // Phone turned left (ccw): the phone's top edge is on the left, so its top-left corner is bottom-left.
  assert.deepEqual(cellPosition(0, 'ccw'), { row: 2, col: 0 });
  // The phone's top-right corner (index 2) ends up top-left.
  assert.deepEqual(cellPosition(2, 'ccw'), { row: 0, col: 0 });
  // Phone turned right (cw): the phone's top-left corner is top-right.
  assert.deepEqual(cellPosition(0, 'cw'), { row: 0, col: 6 });
  // The phone's bottom-left corner (index 18) ends up top-left.
  assert.deepEqual(cellPosition(18, 'cw'), { row: 0, col: 0 });
});
