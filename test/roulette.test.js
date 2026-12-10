import assert from 'node:assert/strict'
import { test } from 'node:test'
import { drawRoulettePrize, roulettePrizes } from '../src/roulette-prizes.js'

test('the 12 roulette tiles are drawn at their displayed percentages', () => {
  assert.equal(roulettePrizes.length, 12)

  let start = 0
  for (const [index, { chance }] of roulettePrizes.entries()) {
    assert(chance > 0)
    for (let percent = start; percent < start + chance; percent++) {
      assert.equal(drawRoulettePrize(() => (percent + .5) / 100), index)
    }
    start += chance
  }

  assert.equal(start, 100)
  assert.equal(drawRoulettePrize(() => 0), 0)
  assert.equal(drawRoulettePrize(() => .15), 1)
  assert.equal(drawRoulettePrize(() => .9999), 11)
})
