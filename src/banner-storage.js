import { sTargets, sssTargets } from './characters.js'
import { demoMode } from './game-mode.js'

export const bannerStorageKey = demoMode ? 'pony-zone-zero.demo.banner.v1' : 'pony-zone-zero.banner.v1'

export function loadBannerSelection() {
  let saved
  try {
    saved = JSON.parse(localStorage.getItem(bannerStorageKey))
  } catch {
    // Use the starting lineup if storage is unavailable or the entry is damaged.
  }

  const targetIndex = sssTargets.findIndex(target => target.id === saved?.targetId)
  const boosts = saved?.boostIds
  const validPair = Array.isArray(boosts) && boosts.length === 2 &&
    boosts[0] !== boosts[1] && boosts.every(id => sTargets.some(target => target.id === id))

  return {
    targetIndex: Math.max(0, targetIndex),
    boostIds: validPair ? boosts : sTargets.slice(0, 2).map(target => target.id),
  }
}

export function saveBannerSelection(targetId, boostIds) {
  try {
    localStorage.setItem(bannerStorageKey, JSON.stringify({ targetId, boostIds }))
    return true
  } catch {
    return false
  }
}
