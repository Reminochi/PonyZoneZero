import { demoMode } from './game-mode.js'
import { hardPity, resolvePulls } from './pulls.js'
import { drawRoulettePrize, rouletteCost, roulettePrizes } from './roulette-prizes.js'
import { minefields } from './minesweeper-board.js'
import { ticTacToeRewards } from './tic-tac-toe-board.js'

const storeName = 'profiles'
const historyStore = 'pullHistory'
export const ticketPrice = 160
export const memoryReward = 2400
export const demoCurrency = { tickets: 100, polychromes: memoryReward }
const startingCurrency = demoMode ? demoCurrency : { tickets: 10, polychromes: 0 }
const demoGuarantee = { misses: hardPity - 1, guaranteedSSS: true }
const databaseName = demoMode ? 'pony-zone-zero-demo' : 'pony-zone-zero'
let database

function openDatabase() {
  if (!database) {
    database = new Promise((resolve, reject) => {
      const request = indexedDB.open(databaseName, 2)
      let blocked = false
      request.onupgradeneeded = ({ oldVersion }) => {
        if (oldVersion < 1) request.result.createObjectStore(storeName)
        if (oldVersion < 2) request.result.createObjectStore(historyStore, { autoIncrement: true })
      }
      request.onsuccess = () => {
        const db = request.result
        if (blocked) {
          db.close()
          return
        }
        db.onversionchange = () => {
          db.close()
          database = undefined
        }
        resolve(db)
      }
      request.onblocked = () => {
        blocked = true
        const error = new Error('Close other Pony Zone Zero tabs, then reload.')
        error.name = 'UpgradeBlocked'
        reject(error)
      }
      request.onerror = () => reject(request.error)
    }).catch(error => {
      database = undefined
      throw error
    })
  }
  return database
}

// A single transaction keeps tickets, rewards and the reveal together across tabs.
async function accessProfile(change, stores = [storeName]) {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(stores, change ? 'readwrite' : 'readonly')
    const store = transaction.objectStore(storeName)
    const request = store.get('player')
    let profile
    transaction.oncomplete = () => resolve(profile)
    transaction.onabort = () => reject(transaction.error ?? new Error('Profile update aborted'))
    request.onsuccess = () => {
      profile = request.result ?? {
        ...startingCurrency,
        progress: demoMode ? { ...demoGuarantee } : { misses: 0, guaranteedSSS: false },
        copies: {}, batchNumber: 0, pending: null,
      }
      profile.polychromes ??= 0
      try {
        restoreReveal(profile)
        if (change && change(profile, transaction)) store.put(profile, 'player')
      } catch (error) {
        transaction.abort()
        reject(error)
      }
    }
  })
}

export function loadProfile() {
  return accessProfile()
}

export function addDemoCurrency() {
  if (!demoMode) throw new Error('Demo tools require demo mode.')
  return accessProfile(profile => {
    profile.tickets += demoCurrency.tickets
    profile.polychromes += demoCurrency.polychromes
    return true
  })
}

export function guaranteeDemoSSS() {
  if (!demoMode) throw new Error('Demo tools require demo mode.')
  return accessProfile(profile => {
    profile.progress = { ...demoGuarantee }
    return true
  })
}

export function pullCost(profile, count) {
  const tickets = Math.min(profile.tickets, count)
  return { tickets, polychromes: (count - tickets) * ticketPrice }
}

export async function spendTickets(count, selection, approvedPolychromes = 0) {
  let started = false
  const profile = await accessProfile(profile => {
    const cost = pullCost(profile, count)
    if (profile.pending || cost.polychromes !== approvedPolychromes || profile.polychromes < cost.polychromes) {
      return false
    }
    const { results, progress } = resolvePulls(count, profile.progress, selection)
    for (const result of results) {
      const copies = profile.copies[result.rewardId] ?? 0
      result.isNew = copies === 0
      profile.copies[result.rewardId] = copies + 1
    }
    profile.tickets -= cost.tickets
    profile.polychromes -= cost.polychromes
    profile.progress = progress
    profile.batchNumber++
    profile.pending = results
    profile.pendingDetails = { targetId: selection.targetId, playedAt: Date.now() }
    setReveal(profile, 0)
    started = true
    return true
  })
  return { profile, started }
}

function setReveal(profile, index) {
  const reward = profile.pending[index]
  const phase = reward?.cards ? 'cards' : reward ? 'splash' : 'summary'
  profile.reveal = { index, phase, openCards: 0 }
}

function nextCardEvent(pending, start) {
  const index = pending.findIndex((reward, index) => index >= start && reward.cards)
  return index < 0 ? pending.length : index
}

function restoreReveal(profile) {
  if (!profile.pending || profile.reveal) return
  // Earlier saves only tracked the next card event and its open cards.
  const eventIndex = nextCardEvent(profile.pending, profile.revealIndex ?? 0)
  setReveal(profile, eventIndex)
  if (eventIndex < profile.pending.length) profile.reveal.openCards = profile.openCards ?? 0
  delete profile.revealIndex
  delete profile.openCards
}

export function unrevealedPulls({ pending, reveal }) {
  if (!pending) return []
  const firstHidden = reveal.index + (reveal.phase === 'splash' ? 1 : 0)
  return pending.slice(firstHidden)
}

export function updateReveal(batchNumber, expected, action) {
  return accessProfile(profile => {
    if (!profile.pending || profile.batchNumber !== batchNumber) return false
    const reveal = profile.reveal
    if (reveal.index !== expected.index || reveal.phase !== expected.phase || reveal.phase === 'summary') return false

    if (reveal.phase === 'cards') {
      if (action === 'next') {
        if (reveal.openCards !== 3) return false
        reveal.phase = 'splash'
      } else {
        if (action !== 0 && action !== 1) return false
        reveal.openCards |= 1 << action
      }
    } else if (action === 'next') {
      setReveal(profile, reveal.index + 1)
    } else if (action === 'skip' && profile.pending.length > 1) {
      setReveal(profile, nextCardEvent(profile.pending, reveal.index + 1))
    } else {
      return false
    }
    return true
  })
}

export function finishReveal(batchNumber) {
  return accessProfile((profile, transaction) => {
    if (!profile.pending || profile.batchNumber !== batchNumber || profile.reveal.phase !== 'summary') return false
    const log = transaction.objectStore(historyStore)
    for (const { rewardId, rank } of profile.pending) {
      log.add({ rewardId, rank, ...profile.pendingDetails })
    }
    profile.pending = null
    delete profile.pendingDetails
    delete profile.reveal
    return true
  }, [storeName, historyStore])
}

export async function loadPullHistory(page, pageSize) {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(historyStore, 'readonly')
    const history = transaction.objectStore(historyStore)
    const count = history.count()
    const entries = []
    let pages = 0
    let currentPage = 0
    transaction.oncomplete = () => resolve({ entries, page: currentPage, pages })
    transaction.onabort = () => reject(transaction.error ?? new Error('Could not load pull history'))
    count.onsuccess = () => {
      pages = Math.ceil(count.result / pageSize)
      if (!pages) return
      currentPage = Math.min(page, pages - 1)
      let offset = currentPage * pageSize
      const request = history.openCursor(null, 'prev')
      request.onsuccess = () => {
        const cursor = request.result
        if (!cursor) return
        if (offset) {
          cursor.advance(offset)
          offset = 0
          return
        }
        entries.push(cursor.value)
        if (entries.length < pageSize) cursor.continue()
      }
    }
  })
}

export async function exchangeTickets(count) {
  const cost = count * ticketPrice
  if (!Number.isSafeInteger(count) || count < 1 || !Number.isSafeInteger(cost)) {
    throw new RangeError('Invalid tape quantity')
  }

  let purchased = false
  const profile = await accessProfile(profile => {
    if (profile.polychromes < cost) return false
    profile.polychromes -= cost
    profile.tickets += count
    purchased = true
    return true
  })
  return { profile, purchased }
}

export function rewardMemoryMatch() {
  return accessProfile(profile => {
    profile.polychromes += memoryReward
    return true
  })
}

export function rewardBasketCatch(score) {
  return accessProfile(profile => {
    profile.polychromes += score
    profile.basketBest = Math.max(profile.basketBest ?? 0, score)
    return true
  })
}

export function rewardMinesweeper(size) {
  return accessProfile(profile => {
    profile.polychromes += minefields[size].reward
    return true
  })
}

export function recordTicTacToeRound(mode, outcome) {
  return accessProfile(profile => {
    const stats = profile.ticTacToe ??= { win: 0, draw: 0, loss: 0 }
    stats[outcome]++
    profile.polychromes += ticTacToeRewards[mode][outcome]
    return true
  })
}

export async function spinRoulette() {
  let prizeIndex
  const profile = await accessProfile(profile => {
    if (profile.polychromes < rouletteCost) return false
    prizeIndex = drawRoulettePrize()
    profile.polychromes += roulettePrizes[prizeIndex].amount - rouletteCost
    profile.lastRoulettePrize = prizeIndex
    return true
  })
  return { profile, prizeIndex }
}
