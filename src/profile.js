import { resolvePulls } from './pulls.js'

const storeName = 'profiles'
const historyStore = 'pullHistory'
export const ticketPrice = 160
export const memoryReward = 2400
let database

function openDatabase() {
  if (!database) {
    database = new Promise((resolve, reject) => {
      const request = indexedDB.open('pony-zone-zero', 2)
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
        tickets: 10, polychromes: 0, progress: { misses: 0, guaranteedSSS: false },
        copies: {}, batchNumber: 0, pending: null,
      }
      profile.polychromes ??= 0
      try {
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

export function spendTickets(count, selection) {
  return accessProfile(profile => {
    if (profile.pending || profile.tickets < count) return false
    const { results, progress } = resolvePulls(count, profile.progress, selection)
    for (const result of results) {
      const copies = profile.copies[result.rewardId] ?? 0
      result.isNew = copies === 0
      profile.copies[result.rewardId] = copies + 1
    }
    profile.tickets -= count
    profile.progress = progress
    profile.batchNumber++
    profile.pending = results
    profile.pendingDetails = { targetId: selection.targetId, playedAt: Date.now() }
    profile.revealIndex = 0
    profile.openCards = 0
    return true
  })
}

export function pendingEventIndex(profile) {
  return profile.pending?.findIndex((result, index) =>
    result.cards && index >= (profile.revealIndex ?? 0)
  ) ?? -1
}

export function updateReveal(batchNumber, eventIndex, action) {
  return accessProfile(profile => {
    if (profile.batchNumber !== batchNumber || pendingEventIndex(profile) !== eventIndex) return false
    if (eventIndex < 0) return false
    if (action === 'skip') {
      profile.revealIndex = profile.pending.length
    } else if (action === 'next') {
      if (profile.openCards !== 3) return false
      profile.revealIndex = eventIndex + 1
    } else {
      profile.openCards = (profile.openCards ?? 0) | (1 << action)
      return true
    }
    profile.openCards = 0
    return true
  })
}

export function finishReveal(batchNumber) {
  return accessProfile((profile, transaction) => {
    if (!profile.pending || profile.batchNumber !== batchNumber || pendingEventIndex(profile) >= 0) return false
    const log = transaction.objectStore(historyStore)
    for (const { rewardId, rank } of profile.pending) {
      log.add({ rewardId, rank, ...profile.pendingDetails })
    }
    profile.pending = null
    delete profile.pendingDetails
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
