import { characterById } from './characters.js'
import { characterArt } from './character-art.js'
import { hardPity } from './pulls.js'
import { createCardFace } from './pony-card.js'
import { finishReveal, spendTickets, unrevealedPulls, updateReveal } from './profile.js'

function createRewardCard({ rewardId, rank, isNew }) {
  const pony = characterById.get(rewardId)
  const card = document.createElement('li')
  const badge = document.createElement('span')
  const traits = [pony.attribute, pony.specialty].filter(Boolean).join(' · ')
  card.className = 'pony-card result-card'
  card.dataset.rank = rank
  badge.className = 'result-rank'
  badge.textContent = `${rank}-Rank`
  card.append(createCardFace(pony, 0, traits), badge)
  if (isNew) {
    const label = document.createElement('span')
    label.className = 'result-new'
    label.textContent = 'New'
    card.append(label)
  }
  return card
}

export function setupPullPanel(getSelection, updateProfile, showPullScreen) {
  const one = document.querySelector('#pull-one')
  const ten = document.querySelector('#pull-ten')
  const cards = [document.querySelector('#left-card'), document.querySelector('#right-card')]
  const instruction = document.querySelector('#card-instruction')
  const advance = document.querySelector('#advance-cards')
  const skipCards = document.querySelector('#skip-cards')
  const skipRewards = document.querySelector('#skip-rewards')
  const list = document.querySelector('#reward-list')
  const next = document.querySelector('#continue')
  const confirm = document.querySelector('#confirm-rewards')
  const resumeLink = document.querySelector('#resume-pull')
  const featured = document.querySelector('#featured-reward')
  const featuredRank = document.querySelector('#featured-rank')
  const featuredName = document.querySelector('#featured-name')
  const featuredCaption = document.querySelector('.featured-caption')
  const rewardArt = document.querySelector('#reward-art')
  const progress = document.querySelector('#splash-progress')
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let profile
  let busy = false
  let renderedSplash
  let renderedSummary = null

  function renderCardEvent(pair, openCards, pullLabel) {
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
    advance.hidden = openCards !== 3
    instruction.textContent = pullLabel
  }

  function renderSplash(reward, index, count, pullLabel) {
    const key = `${profile.batchNumber}:${index}`
    if (renderedSplash === key) return
    renderedSplash = key
    const pony = characterById.get(reward.rewardId)
    const art = characterArt(pony.id, 'splash') ?? characterArt(pony.id, 'portrait')
    featured.dataset.rank = reward.rank
    featuredRank.textContent = `${reward.rank}-Rank`
    featuredName.textContent = pony.name
    progress.hidden = count === 1
    progress.textContent = progress.hidden ? '' : pullLabel
    skipRewards.hidden = count === 1
    rewardArt.hidden = !art
    if (art && rewardArt.src !== art) rewardArt.src = art
    if (!reducedMotion.matches) {
      featuredCaption.animate([{ opacity: .4, translate: '0 8px' }, { opacity: 1, translate: '0 0' }], 200)
      if (art) rewardArt.animate([{ opacity: 0 }, { opacity: 1 }], 240)
    }
  }

  function render(savedProfile) {
    profile = savedProfile
    const { pending, reveal, batchNumber } = profile
    const hiddenEvent = unrevealedPulls(profile).some(result => result.cards)
    document.querySelector('#tickets').textContent = profile.tickets
    document.querySelector('#event-counter').textContent = hiddenEvent ? '…' : hardPity - profile.progress.misses
    document.querySelector('#guarantee').hidden = hiddenEvent || !profile.progress.guaranteedSSS
    one.disabled = Boolean(pending) || profile.tickets < 1
    ten.disabled = Boolean(pending) || profile.tickets < 10
    resumeLink.hidden = !pending
    if (!pending) {
      renderedSplash = undefined
      renderedSummary = null
      list.replaceChildren()
      return null
    }

    const { index, phase, openCards } = reveal
    const pullLabel = `Pull ${index + 1} / ${pending.length}`
    if (phase === 'cards') {
      renderCardEvent(pending[index].cards, openCards, pullLabel)
      skipCards.setAttribute('aria-label', pending.length > 1 ? 'Skip to results' : 'Skip card reveal')
      resumeLink.href = '#card-event'
      return 'card-event'
    }
    if (phase === 'splash') {
      renderSplash(pending[index], index, pending.length, pullLabel)
      resumeLink.href = '#pull-reward'
      return 'pull-reward'
    }

    if (renderedSummary !== batchNumber) {
      list.replaceChildren(...pending.map(createRewardCard))
      renderedSummary = batchNumber
    }
    resumeLink.href = '#pull-results'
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

  function advanceReveal(action, moveFocus) {
    if (!profile?.pending) return
    const { batchNumber, reveal } = profile
    act(() => updateReveal(batchNumber, reveal, action), moveFocus)
  }

  cards.forEach((button, index) => button.addEventListener('click', () => {
    if (button.getAttribute('aria-disabled') === 'true') return
    advanceReveal(index, false)
  }))
  advance.addEventListener('click', () => advanceReveal('next'))
  next.addEventListener('click', () => advanceReveal('next'))
  skipCards.addEventListener('click', () => advanceReveal('skip'))
  skipRewards.addEventListener('click', () => advanceReveal('skip'))
  one.addEventListener('click', () => act(() => spendTickets(1, getSelection())))
  ten.addEventListener('click', () => act(() => spendTickets(10, getSelection())))
  confirm.addEventListener('click', () => act(() => finishReveal(profile.batchNumber)))
  return render
}
