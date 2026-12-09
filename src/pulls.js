import { aTargets, sTargets, sssTargets } from './characters.js'

export const hardPity = 90
export const softPity = 75
export const basePercent = 0.6
export const increasePerPull = 6
export const boostedShare = 0.75
export const sssPairChance = 0.5

export function eventChance(misses) {
  if (!Number.isInteger(misses) || misses < 0 || misses >= hardPity) {
    throw new RangeError('Invalid event counter')
  }
  const attempt = misses + 1
  if (attempt === hardPity) return 1
  const increases = Math.max(0, attempt - softPity + 1)
  return (basePercent + increases * increasePerPull) / 100
}

function choose(items, random) {
  return items[Math.floor(random() * items.length)]
}

function drawEventCards(targetId, boostIds, otherIds, guaranteedSSS, random) {
  if (guaranteedSSS || random() < sssPairChance) return [targetId, targetId]

  const pool = otherIds.length === 0 || random() < boostedShare ? boostIds : otherIds
  const sCard = choose(pool, random)
  return random() < 0.5 ? [targetId, sCard] : [sCard, targetId]
}

// Each returned result is one reward. The caller can reveal its cards in either order.
export function resolvePulls(count, progress, selection, random = Math.random) {
  if (count !== 1 && count !== 10) throw new RangeError('Choose one or ten pulls')
  let { misses, guaranteedSSS } = progress
  if (typeof guaranteedSSS !== 'boolean') throw new TypeError('Invalid SSS guarantee')

  const { targetId, boostIds } = selection
  const validBoosts = Array.isArray(boostIds) && boostIds.length === 2 &&
    boostIds[0] !== boostIds[1] && boostIds.every(id => sTargets.some(target => target.id === id))
  if (!sssTargets.some(target => target.id === targetId) || !validBoosts) {
    throw new RangeError('Invalid banner selection')
  }
  const otherIds = sTargets.map(target => target.id).filter(id => !boostIds.includes(id))
  const results = []

  for (let i = 0; i < count; i++) {
    const chance = eventChance(misses)
    if (random() >= chance) {
      results.push({ rewardId: choose(aTargets, random).id, rank: 'A', cards: null })
      misses++
      continue
    }

    const cards = drawEventCards(targetId, boostIds, otherIds, guaranteedSSS, random)
    const rewardId = cards.find(id => id !== targetId) ?? targetId
    const rank = rewardId === targetId ? 'SSS' : 'S'
    results.push({ rewardId, rank, cards })
    misses = 0
    guaranteedSSS = rank === 'S'
  }
  return { results, progress: { misses, guaranteedSSS } }
}
