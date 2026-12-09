import { characterById } from './characters.js'
import { characterArt } from './character-art.js'
import { hardPity } from './pulls.js'
import { createCardFace } from './pony-card.js'
import { finishReveal, pendingEventIndex, spendTickets, updateReveal } from './profile.js'

export function setupPullPanel(getSelection, updateProfile, showPullScreen) {
  const one = document.querySelector('#pull-one')
  const ten = document.querySelector('#pull-ten')
  const cards = [document.querySelector('#left-card'), document.querySelector('#right-card')]
  const instruction = document.querySelector('#card-instruction')
  const advance = document.querySelector('#advance-cards')
  const skip = document.querySelector('#skip-cards')
  const list = document.querySelector('#reward-list')
  const done = document.querySelector('#continue')
  const resumeLink = document.querySelector('#resume-pull')
  const featured = document.querySelector('#featured-reward')
  const rewardArt = document.querySelector('#reward-art')
  const batchRewards = document.querySelector('#batch-rewards')
  const batchLabel = document.querySelector('#batch-label')
  let profile
  let busy = false

  function render(savedProfile) {
    profile = savedProfile
    const eventIndex = pendingEventIndex(profile)
    document.querySelector('#tickets').textContent = profile.tickets
    const remaining = hardPity - profile.progress.misses
    document.querySelector('#event-counter').textContent = remaining
    document.querySelector('#guarantee').hidden = eventIndex >= 0 || !profile.progress.guaranteedSSS
    one.disabled = Boolean(profile.pending) || profile.tickets < 1
    ten.disabled = Boolean(profile.pending) || profile.tickets < 10
    resumeLink.hidden = !profile.pending
    resumeLink.href = eventIndex < 0 ? '#pull-results' : '#card-event'

    if (eventIndex >= 0) {
      const openCards = profile.openCards ?? 0
      const pair = profile.pending[eventIndex].cards
      cards.forEach((button, index) => {
        const open = Boolean(openCards & (1 << index))
        const pony = characterById.get(pair[index])
        const label = open ? `${pony.name} (${pony.rank})` : `Open ${index === 0 ? 'left' : 'right'} card`
        if (button.getAttribute('aria-label') !== label) {
          if (open) {
            button.replaceChildren(createCardFace(pony))
          } else {
            const back = document.createElement('span')
            const brand = document.createElement('span')
            back.className = 'card-back'
            back.setAttribute('aria-hidden', 'true')
            brand.className = 'back-brand'
            brand.textContent = 'PZ'
            back.append(brand)
            button.replaceChildren(back)
          }
          button.setAttribute('aria-label', label)
        }
        button.dataset.rank = open ? pony.rank : ''
        button.setAttribute('aria-disabled', String(open))
      })
      const nextEvent = profile.pending.slice(eventIndex + 1).some(result => result.cards)
      advance.hidden = openCards !== 3
      advance.textContent = nextEvent ? 'Next card event' : 'See results'
      instruction.textContent = `Pull ${eventIndex + 1} of ${profile.pending.length}`
      return 'card-event'
    }

    list.replaceChildren()
    if (!profile.pending) return null
    const highlight = profile.pending.find(result => result.rank === 'SSS') ??
      profile.pending.find(result => result.rank === 'S') ?? profile.pending[0]
    const pony = characterById.get(highlight.rewardId)
    featured.dataset.rank = pony.rank
    document.querySelector('#featured-rank').textContent = `${pony.rank}-Rank`
    document.querySelector('#featured-name').textContent = pony.name
    const art = characterArt(pony.id, 'splash') ?? characterArt(pony.id, 'portrait')
    rewardArt.hidden = !art
    if (art && rewardArt.src !== art) rewardArt.src = art
    batchRewards.hidden = profile.pending.length < 2
    batchLabel.textContent = `All ${profile.pending.length} rewards`

    for (const { rewardId, rank, isNew, cards: pair } of profile.pending) {
      const row = document.createElement('li')
      row.dataset.rank = rank
      row.textContent = `${characterById.get(rewardId).name} (${rank})${isNew ? ' · New' : ''}`
      if (pair) {
        const detail = document.createElement('small')
        detail.textContent = pair.map(id => {
          const pony = characterById.get(id)
          return `${pony.name} (${pony.rank})`
        }).join(' + ')
        row.append(detail)
      }
      list.append(row)
    }
    return 'pull-results'
  }

  async function act(action, moveFocus = true) {
    if (busy) return
    busy = true
    try {
      if (await updateProfile(action) && moveFocus) showPullScreen()
    } finally {
      busy = false
    }
  }

  cards.forEach((button, index) => button.addEventListener('click', () => {
    if (button.getAttribute('aria-disabled') === 'true') return
    act(() => updateReveal(profile.batchNumber, pendingEventIndex(profile), index), false)
  }))
  advance.addEventListener('click', () => act(() => updateReveal(profile.batchNumber, pendingEventIndex(profile), 'next')))
  skip.addEventListener('click', () => act(() => updateReveal(profile.batchNumber, pendingEventIndex(profile), 'skip')))
  one.addEventListener('click', () => act(() => spendTickets(1, getSelection())))
  ten.addEventListener('click', () => act(() => spendTickets(10, getSelection())))
  done.addEventListener('click', () => act(() => finishReveal(profile.batchNumber)))
  return render
}
