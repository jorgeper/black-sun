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

test('koi rise and sink through the depth colors, and the prompt sits on the second-to-last row', () => {
  const pond = createKoi(), palette = colors('#101214');
  assert.ok(palette.every((c) => /^#[0-9a-f]{6}$/.test(c)));
  const FISH_COLORS = 7 * 5 * 10; // depth bands x materials x levels
  const count = (rows, band) => rows.flat().filter((run) => Math.floor(run.color / 50) === band).length;
  let rows = pond.frame(240, 90, .5, 0);
  assert.ok(rows.flat().some((run) => run.color < FISH_COLORS));
  assert.ok(count(rows, 0) > 0, 'one starts at the surface');
  assert.ok(count(rows, 6) > 0, 'one starts at the bottom');
  for (let t = .04; t <= 10; t += .04) rows = pond.frame(240, 90, .5, t);
  assert.equal(count(rows, 0), 0, 'ten seconds later the first has sunk');
  assert.ok(count(rows, 4) > 0, 'and the last has risen halfway');
  const prompt = rows[88].map((run) => ' '.repeat(run.skip) + run.text).join('');
  assert.ok(prompt.startsWith('  ~/pond $ ./koi'));
});

test('ponds share only immutable surface data, not simulation state', () => {
  const first = createKoi(), second = createKoi();
  const before = second.frame(100, 60, .5, 0);
  first.frame(180, 90, .5, 20);
  assert.deepEqual(second.frame(100, 60, .5, 0), before);
});
