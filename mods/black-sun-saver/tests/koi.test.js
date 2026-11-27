import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createKoi, colors } from '../koi.js';

test('four koi render bounded runs and animate at different aspect ratios', () => {
  for (const [width, height] of [[100, 60], [180, 70], [45, 80]]) {
    const pond = createKoi();
    const first = pond.frame(width, height, .5, 0);
    let later;
    for (let i = 1; i <= 40; i++) later = pond.frame(width, height, .5, i / 12);
    assert.equal(later.length, height);
    assert.notDeepEqual(first, later);
    let count = 0;
    for (const row of later) {
      let x = 0;
      for (const run of row) {
        x += run.skip + run.text.length;
        assert.ok(x <= width);
        assert.ok(colors()[run.color]);
        count += run.text.length;
      }
    }
    assert.ok(count > 30);
  }
});
