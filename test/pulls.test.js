import assert from 'node:assert/strict'
import test from 'node:test'
import { eventChance, resolvePulls } from '../src/pulls.js'

const selection = { targetId: 'miyabi', boostIds: ['alice', 'anby-soldier-0'] }
const fresh = { misses: 0, guaranteedSSS: false }

function sequence(...rolls) {
  return () => {
    assert.ok(rolls.length, 'Unexpected random draw')
    return rolls.shift()
  }
}

test('the event chance starts rising on pull 75 and reaches one on pull 90', () => {
  for (const [attempt, chance] of [[1, 0.006], [74, 0.006], [75, 0.066], [89, 0.906], [90, 1]]) {
    assert.ok(Math.abs(eventChance(attempt - 1) - chance) < 1e-12)
  }
  const almostOne = 1 - Number.EPSILON
  const { results, progress } = resolvePulls(1, { ...fresh, misses: 89 }, selection,
    sequence(almostOne, 0.5 - Number.EPSILON))
  assert.deepEqual(results, [{ rewardId: 'miyabi', rank: 'SSS', cards: ['miyabi', 'miyabi'] }])
  assert.deepEqual(progress, fresh)
})

test('every mixed pair contains the target and awards its single S in either order', () => {
  const cases = [
    [[0.5, 0, 0.8, 0], ['miyabi', 'anby-soldier-0'], 'anby-soldier-0'],
    [[0.9, 0.74, 0.1, 0.5], ['alice', 'miyabi'], 'alice'],
    [[0.99, 0.99, 0.99, 0.99], ['zhao', 'miyabi'], 'zhao'],
  ]
  for (const [rolls, cards, rewardId] of cases) {
    const outcome = resolvePulls(1, fresh, selection, sequence(0, ...rolls))
    assert.deepEqual(outcome.results, [{ cards, rewardId, rank: 'S' }])
    assert.deepEqual(outcome.progress, { misses: 0, guaranteedSSS: true })
  }
})

test('ordinary pulls preserve the guarantee until an event awards the active target', () => {
  const start = { misses: 0, guaranteedSSS: true }
  const ordinary = resolvePulls(1, start, selection, sequence(0.9, 0))
  assert.deepEqual(ordinary.results, [{ rewardId: 'anby', rank: 'A', cards: null }])
  assert.deepEqual(ordinary.progress, { misses: 1, guaranteedSSS: true })
  const changed = { ...selection, targetId: 'yixuan' }
  const event = resolvePulls(1, ordinary.progress, changed, sequence(0))
  assert.deepEqual(event.results, [{ rewardId: 'yixuan', rank: 'SSS', cards: ['yixuan', 'yixuan'] }])
  assert.deepEqual(event.progress, fresh)
})

test('ten pulls resolve in order across hard pity and a subsequent guaranteed event', () => {
  const start = { misses: 88, guaranteedSSS: false }
  const rolls = [
    0.99, 0,                   // Pull 89 misses.
    0.99, 0.9, 0, 0.1, 0,     // Pull 90 gives Miyabi + Alice.
    0,                        // The next event uses the guarantee.
    ...Array(7).fill([0.99, 0]).flat(),
  ]
  const batch = resolvePulls(10, start, selection, sequence(...rolls))
  assert.deepEqual(start, { misses: 88, guaranteedSSS: false })
  assert.deepEqual(batch.results.map(result => result.rank), ['A', 'S', 'SSS', ...Array(7).fill('A')])
  assert.deepEqual(batch.progress, { misses: 7, guaranteedSSS: false })
  const random = sequence(...rolls)
  let progress = start
  for (const expected of batch.results) {
    const single = resolvePulls(1, progress, selection, random)
    assert.deepEqual(single.results, [expected])
    progress = single.progress
  }
  assert.deepEqual(progress, batch.progress)
})
