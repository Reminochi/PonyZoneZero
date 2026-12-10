import { characterById } from './characters.js'
import { characterArt } from './character-art.js'
import { hardPity } from './pulls.js'
import { createCardFace } from './pony-card.js'
import { finishReveal, pullCost, spendTickets, unrevealedPulls, updateReveal } from './profile.js'

function createRewardCard({ rewardId, rank, isNew }, index) {
  const pony = characterById.get(rewardId)
  const card = document.createElement('li')
  const badge = document.createElement('span')
  const traits = [pony.attribute, pony.specialty].filter(Boolean).join(' · ')
  card.className = 'pony-card result-card'
  card.dataset.rank = rank
  card.style.setProperty('--result-index', index)
  badge.className = 'result-rank'
  badge.setAttribute('role', 'img')
  badge.setAttribute('aria-label', `${rank}-Rank`)
  badge.textContent = rank

  const face = createCardFace(pony, { subtitle: traits, closeUp: true })
  face.querySelector('.card-caption').prepend(badge)
  if (isNew) {
    const label = document.createElement('span')
    label.className = 'result-new'
    label.textContent = 'New'
    face.append(label)
  }
  card.append(face)
  return card
}

function createCardTurn(pony) {
  const turn = document.createElement('span')
  turn.className = 'reveal-card-turn'
  turn.setAttribute('aria-hidden', 'true')

  const back = document.createElement('span')
  back.className = 'reveal-card-side reveal-card-back'

  const front = document.createElement('span')
  front.className = 'pony-card reveal-card-side reveal-card-front'
  front.dataset.rank = pony.rank
  front.append(createCardFace(pony))
  turn.append(back, front)
  return turn
}

export function setupPullPanel(getSelection, updateProfile, showPullScreen) {
  const pullButtons = [[document.querySelector('#pull-one'), 1], [document.querySelector('#pull-ten'), 10]]
  const banner = document.querySelector('#signal-search')
  const paymentDialog = document.querySelector('#pull-payment')
  const paymentHeading = document.querySelector('#pull-payment-heading')
  const paymentDescription = document.querySelector('#pull-payment-description')
  const paymentTapes = document.querySelector('#pull-payment-tapes')
  const paymentPolychromes = document.querySelector('#pull-payment-polychromes')
  const paymentStatus = document.querySelector('#pull-payment-status')
  const cancelPayment = document.querySelector('#cancel-pull-payment')
  const confirmPayment = document.querySelector('#confirm-pull-payment')
  const intro = document.querySelector('#pull-intro')
  const introScene = intro.querySelector('.pull-intro-scene')
  const skipIntro = document.querySelector('#skip-pull-intro')
  const splash = document.querySelector('#pull-reward')
  const cards = [document.querySelector('#left-card'), document.querySelector('#right-card')]
  const instruction = document.querySelector('#card-instruction')
  const advance = document.querySelector('#advance-cards')
  const skipRewards = document.querySelector('#skip-rewards')
  const list = document.querySelector('#reward-list')
  const next = document.querySelector('#continue')
  const confirm = document.querySelector('#confirm-rewards')
  const resumeLink = document.querySelector('#resume-pull')
  const featured = document.querySelector('#featured-reward')
  const featuredRank = document.querySelector('#featured-rank')
  const featuredName = document.querySelector('#featured-name')
  const featuredCaption = document.querySelector('.featured-caption')
  const splashShine = document.querySelector('.splash-shine')
  const progress = document.querySelector('#splash-progress')
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let rewardArt = document.querySelector('#reward-art')
  let profile
  let payment
  let busy = false
  let renderedCardEvent
  let renderedSplash
  let renderedSummary = null

  function prepareRewardArt(pony) {
    const art = characterArt(pony.id, 'splash') ?? characterArt(pony.id, 'portrait')
    if ((art ?? null) === rewardArt.getAttribute('src')) return

    const image = new Image()
    image.id = 'reward-art'
    image.alt = ''
    image.hidden = true
    rewardArt.replaceWith(image)
    rewardArt = image
    if (!art) return

    image.src = art
    image.decode().then(
      () => { image.hidden = false },
      () => { image.removeAttribute('src') },
    )
  }

  function renderCardEvent(reward, index, openCards, pullLabel) {
    const key = `${profile.batchNumber}:${index}`
    const newPair = renderedCardEvent !== key
    renderedCardEvent = key

    cards.forEach((button, index) => {
      const open = Boolean(openCards & (1 << index))
      const pony = characterById.get(reward.cards[index])
      const label = open ? `${pony.name} (${pony.rank})` : `Open ${index === 0 ? 'left' : 'right'} card`
      if (newPair) button.replaceChildren(createCardTurn(pony))
      button.setAttribute('aria-label', label)
      button.dataset.rank = open ? pony.rank : ''
      button.setAttribute('aria-disabled', String(open))
    })
    advance.disabled = openCards !== 3
    instruction.textContent = pullLabel
    if (newPair) prepareRewardArt(characterById.get(reward.rewardId))
  }

  function animateSplash(rank) {
    for (const element of [featuredRank, featuredCaption, splashShine]) {
      for (const animation of element.getAnimations()) animation.cancel()
    }
    if (reducedMotion.matches) return

    featuredRank.animate([
      { opacity: .25, translate: '-12px 0' },
      { opacity: 1, translate: '0 0' },
    ], { duration: 240, easing: 'ease-out' })
    featuredCaption.animate([
      { opacity: .25, translate: '0 12px' },
      { opacity: 1, translate: '0 0' },
    ], { duration: 300, easing: 'ease-out' })
    if (rank === 'SSS') {
      splashShine.animate([
        { opacity: 0, translate: '-100% 0' },
        { opacity: 1, offset: .3 },
        { opacity: 0, translate: '100% 0' },
      ], { duration: 520, easing: 'ease-out' })
    }
  }

  function renderSplash(reward, index, count, pullLabel) {
    const key = `${profile.batchNumber}:${index}`
    if (renderedSplash === key) return
    renderedSplash = key
    const pony = characterById.get(reward.rewardId)
    prepareRewardArt(pony)
    featured.dataset.rank = reward.rank
    featuredRank.textContent = `${reward.rank}-Rank`
    featuredName.textContent = pony.name
    progress.hidden = count === 1
    progress.textContent = progress.hidden ? '' : pullLabel
    skipRewards.hidden = count === 1
    animateSplash(reward.rank)
  }

  function render(savedProfile) {
    profile = savedProfile
    const { pending, reveal, batchNumber } = profile
    const hiddenEvent = unrevealedPulls(profile).some(result => result.cards)
    document.querySelector('#tickets').textContent = profile.tickets
    document.querySelector('#event-counter').textContent = hiddenEvent ? '…' : hardPity - profile.progress.misses
    document.querySelector('#guarantee').hidden = hiddenEvent || !profile.progress.guaranteedSSS
    for (const [button, count] of pullButtons) {
      const { polychromes } = pullCost(profile, count)
      button.disabled = Boolean(pending) || polychromes > profile.polychromes
      button.setAttribute('aria-haspopup', !button.disabled && polychromes > 0 ? 'dialog' : 'false')
    }
    resumeLink.hidden = !pending
    if (!pending) {
      renderedCardEvent = undefined
      renderedSplash = undefined
      renderedSummary = null
      list.replaceChildren()
      return null
    }

    const { index, phase, openCards } = reveal
    const pullLabel = `Pull ${index + 1} / ${pending.length}`
    if (phase === 'cards') {
      renderCardEvent(pending[index], index, openCards, pullLabel)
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
      const saved = await updateProfile(action)
      if (saved && moveFocus) showPullScreen()
      return saved
    } finally {
      busy = false
    }
  }

  function setPaymentStatus(message) {
    paymentStatus.textContent = message
    paymentStatus.hidden = !message
  }

  function showPayment(request, cost, balanceChanged = false) {
    payment = { request, cost }
    const { count } = request
    const searches = count === 1 ? '1 Signal Search' : `${count} Signal Searches`
    const missing = count - cost.tickets
    const affordable = cost.polychromes <= profile.polychromes
    paymentHeading.textContent = missing ? 'Use Polychromes?' : 'Confirm Signal Search'
    paymentDescription.textContent = missing
      ? `${searches} ${count === 1 ? 'requires' : 'require'} ${missing} more ${missing === 1 ? 'Tape' : 'Tapes'}.`
      : `Confirm ${searches}.`
    paymentTapes.textContent = `×${cost.tickets}`
    paymentPolychromes.textContent = `×${cost.polychromes.toLocaleString('en')}`
    confirmPayment.disabled = !affordable
    const notice = affordable ? 'Your balance changed. Review the updated cost.' : 'Your balance can no longer cover this search.'
    setPaymentStatus(balanceChanged ? notice : '')
    if (paymentDialog.open) cancelPayment.focus()
    else paymentDialog.showModal()
  }

  function finishIntro() {
    if (!intro.open) return
    intro.close()
    showPullScreen()
    if (!splash.hidden) animateSplash(featured.dataset.rank)
  }

  function playIntro() {
    if (reducedMotion.matches || banner.hidden) {
      showPullScreen()
      return
    }

    intro.showModal()
    const [animation] = introScene.getAnimations()
    if (!animation) {
      finishIntro()
      return
    }

    animation.finished.then(finishIntro, () => {
      if (reducedMotion.matches) finishIntro()
    })
  }

  async function startPull(request, approvedPolychromes = 0) {
    if (busy) return
    const { count, selection } = request
    const prompted = paymentDialog.open
    if (prompted) {
      cancelPayment.disabled = confirmPayment.disabled = true
      setPaymentStatus('')
    }

    let saved
    let started = false
    try {
      saved = await act(async () => {
        const result = await spendTickets(count, selection, approvedPolychromes)
        started = result.started
        return result.profile
      }, false)
    } finally {
      if (prompted) {
        cancelPayment.disabled = false
        confirmPayment.disabled = payment.cost.polychromes > profile.polychromes
      }
    }

    if (started) {
      paymentDialog.close()
      playIntro()
      return
    }
    if (!saved) {
      if (paymentDialog.open) setPaymentStatus('Could not start the search. Try again.')
      return
    }
    if (saved.pending) {
      paymentDialog.close()
      return
    }
    const cost = pullCost(saved, count)
    if (paymentDialog.open) showPayment(request, cost, true)
    else if (!prompted && !banner.hidden && cost.polychromes > 0 && cost.polychromes <= saved.polychromes) {
      showPayment(request, cost)
    }
  }

  function requestPull(count) {
    if (!profile || profile.pending || busy || paymentDialog.open) return
    const cost = pullCost(profile, count)
    if (cost.polychromes > profile.polychromes) return
    const request = { count, selection: getSelection() }
    if (cost.polychromes) showPayment(request, cost)
    else startPull(request)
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
  skipRewards.addEventListener('click', () => advanceReveal('skip'))
  skipIntro.addEventListener('click', finishIntro)
  intro.addEventListener('cancel', event => {
    event.preventDefault()
    finishIntro()
  })
  for (const [button, count] of pullButtons) button.addEventListener('click', () => requestPull(count))
  cancelPayment.addEventListener('click', () => paymentDialog.close())
  confirmPayment.addEventListener('click', () => {
    if (paymentDialog.open && !confirmPayment.disabled) startPull(payment.request, payment.cost.polychromes)
  })
  paymentDialog.addEventListener('cancel', event => {
    if (busy) event.preventDefault()
  })
  confirm.addEventListener('click', () => act(() => finishReveal(profile.batchNumber)))
  return render
}
