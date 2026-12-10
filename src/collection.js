import { legacyRoster, roster } from './characters.js'
import { characterArt } from './character-art.js'
import { unrevealedPulls } from './profile.js'
import { createCardFace } from './pony-card.js'

const pageSize = 2
const hiddenLegacyIds = new Set(['morning-dew', 'clover-step'])

export function setupCollection() {
  const rankButtons = document.querySelectorAll('[data-collection-rank]')
  const statusButtons = document.querySelectorAll('[data-collection-status]')
  const list = document.querySelector('#collection-list')
  const count = document.querySelector('#collection-count')
  const pageLabel = document.querySelector('#collection-page')
  const empty = document.querySelector('#collection-empty')
  const previous = document.querySelector('#collection-previous')
  const next = document.querySelector('#collection-next')
  const splashViewer = document.querySelector('#collection-splash')
  const splashName = document.querySelector('#collection-splash-name')
  const splashArt = document.querySelector('#collection-splash-art')
  const splashStatus = document.querySelector('#collection-splash-status')
  let profile
  let rankFilter = null
  let statusFilter = null
  let page = 0

  async function showSplash(pony, splash) {
    const image = new Image()
    image.alt = `${pony.name} splash art`
    splashArt.hidden = true
    splashArt.replaceChildren(image)
    splashName.textContent = pony.name
    splashStatus.textContent = 'Loading artwork…'
    splashStatus.hidden = false
    splashViewer.showModal()
    image.src = splash

    try {
      await image.decode()
    } catch {
      if (splashViewer.open && image.isConnected) splashStatus.textContent = 'Artwork could not be loaded.'
      return
    }
    if (!splashViewer.open || !image.isConnected) return

    splashStatus.hidden = true
    splashArt.hidden = false
  }

  function render(savedProfile) {
    if (!savedProfile) return
    profile = savedProfile
    const copies = { ...profile.copies }
    for (const { rewardId } of unrevealedPulls(profile)) copies[rewardId]--
    const ownedLegacy = legacyRoster.filter(pony => copies[pony.id] > 0 && !hiddenLegacyIds.has(pony.id))
    const ranked = [...roster, ...ownedLegacy].filter(pony => !rankFilter || pony.rank === rankFilter)
    const obtained = ranked.filter(pony => copies[pony.id] > 0).length
    const visible = ranked.filter(pony => {
      if (!statusFilter) return true
      return (copies[pony.id] > 0) === (statusFilter === 'obtained')
    })
    const pages = Math.ceil(visible.length / pageSize)
    page = Math.max(0, Math.min(page, pages - 1))
    previous.disabled = page === 0
    next.disabled = page + 1 >= pages
    empty.hidden = visible.length > 0
    count.textContent = `${obtained} / ${ranked.length} obtained`
    pageLabel.textContent = pages ? `Page ${page + 1} / ${pages}` : ''

    list.replaceChildren(...visible.slice(page * pageSize, (page + 1) * pageSize).map(pony => {
      const entry = document.createElement('li')
      const owned = copies[pony.id] ?? 0
      entry.className = 'pony-card'
      entry.dataset.character = pony.id
      entry.dataset.rank = pony.rank
      entry.dataset.owned = Boolean(owned)
      const status = document.createElement('span')
      status.className = 'status-pill card-status'
      status.textContent = owned ? 'Obtained' : 'Not obtained'
      entry.append(createCardFace(pony, { copies: owned }), status)
      const splash = owned > 0 && characterArt(pony.id, 'splash')
      if (splash) {
        const open = document.createElement('button')
        open.type = 'button'
        open.className = 'collection-card-open'
        open.setAttribute('aria-haspopup', 'dialog')
        open.setAttribute('aria-label', `View splash art for ${pony.name}`)
        open.addEventListener('click', () => showSplash(pony, splash))
        entry.append(open)
      }
      return entry
    }))
  }

  for (const button of rankButtons) {
    button.addEventListener('click', () => {
      const rank = button.dataset.collectionRank
      rankFilter = rankFilter === rank ? null : rank
      for (const option of rankButtons) {
        option.setAttribute('aria-pressed', String(option.dataset.collectionRank === rankFilter))
      }
      page = 0
      render(profile)
    })
  }

  for (const button of statusButtons) {
    button.addEventListener('click', () => {
      const status = button.dataset.collectionStatus
      statusFilter = statusFilter === status ? null : status
      for (const option of statusButtons) {
        option.setAttribute('aria-pressed', String(option.dataset.collectionStatus === statusFilter))
      }
      page = 0
      render(profile)
    })
  }

  previous.addEventListener('click', () => {
    page--
    render(profile)
  })
  next.addEventListener('click', () => {
    page++
    render(profile)
  })

  return render
}
