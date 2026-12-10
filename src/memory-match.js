import { memoryReward, rewardMemoryMatch } from './profile.js'

const bangbooArt = Object.values(import.meta.glob('../bangboo/*.png', {
  eager: true,
  import: 'default',
  query: '?url',
}))

const symbols = [
  { name: 'Star', glyph: '✦', color: '#ffd653' },
  { name: 'Moon', glyph: '☾', color: '#cfb9ff' },
  { name: 'Diamond', glyph: '◆', color: '#81dfff' },
  { name: 'Flower', glyph: '✿', color: '#ffafd9' },
  { name: 'Bolt', glyph: 'ϟ', color: '#aee676' },
  { name: 'Heart', glyph: '♥', color: '#ff856c' },
]

function shuffle(items) {
  for (let index = items.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1))
    const item = items[index]
    items[index] = items[other]
    items[other] = item
  }
  return items
}

function shuffleDeck() {
  const portraits = shuffle([...bangbooArt])
  const pairs = symbols.map((symbol, index) => ({ ...symbol, portrait: portraits[index] }))
  return shuffle([...pairs, ...pairs])
}

export function setupMemoryMatch(updateProfile, sounds) {
  const screen = document.querySelector('#memory-match')
  const grid = document.querySelector('#memory-grid')
  const status = document.querySelector('#memory-status')
  const earned = document.querySelector('#memory-earned')
  const restart = document.querySelector('#new-round')
  const retry = document.querySelector('#retry-payout')
  const payout = memoryReward.toLocaleString('en')
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let deck
  let cards
  let first
  let matched
  let mismatchTimer
  let paying = false
  let rewardDue = false

  function renderBoard() {
    cards = Array.from({ length: symbols.length * 2 }, (_, index) => {
      const button = document.createElement('button')
      const art = document.createElement('span')
      const back = document.createElement('span')
      const face = document.createElement('span')
      const emblem = document.createElement('span')
      const pair = deck?.[index]
      button.type = 'button'
      button.className = 'memory-card'
      button.disabled = !pair
      art.className = 'memory-card-art'
      art.setAttribute('aria-hidden', 'true')
      back.className = 'memory-card-back'
      face.className = 'memory-card-face'
      emblem.className = 'memory-emblem'
      if (pair) {
        if (pair.portrait) face.style.setProperty('--memory-card-image', `url("${pair.portrait}")`)
        emblem.textContent = pair.glyph
        emblem.style.setProperty('--emblem-color', pair.color)
      }
      face.append(emblem)
      art.append(back, face)
      button.append(art)
      button.addEventListener('click', () => flip(index))
      return button
    })
    cards.forEach((_, index) => setCard(index, 'hidden'))
    grid.replaceChildren(...cards)
  }

  function setCard(index, state) {
    const button = cards[index]
    const faceDown = state === 'hidden'
    button.dataset.state = state
    button.tabIndex = state === 'matched' ? -1 : 0
    const label = faceDown ? 'face down' : deck[index].name
    const result = { matched: ', matched', miss: ', no match' }
    button.setAttribute('aria-label', `Card ${index + 1}, ${label}${result[state] ?? ''}`)
    button.setAttribute('aria-disabled', String(!faceDown || button.disabled))
  }

  async function payReward() {
    if (paying || !rewardDue) return
    paying = true
    restart.disabled = retry.disabled = true
    status.textContent = 'Saving your reward…'
    const profile = await updateProfile(rewardMemoryMatch)
    rewardDue = !profile
    restart.hidden = rewardDue
    retry.hidden = !rewardDue
    restart.disabled = rewardDue
    retry.disabled = false
    restart.textContent = 'Play again'
    if (profile) {
      earned.textContent = payout
      earned.classList.add('is-paid')
      if (!screen.hidden) sounds.play('memoryReward')
    }
    status.textContent = profile ? `All pairs found. You earned ${payout} Polychromes.` : 'Reward could not be saved. Try again.'
    paying = false
    if (grid.contains(document.activeElement)) (profile ? restart : retry).focus()
  }

  function flip(index) {
    const button = cards[index]
    if (button.disabled || mismatchTimer || button.dataset.state !== 'hidden') return
    sounds.unlock()
    sounds.play('flip')
    setCard(index, 'open')
    if (first === null) {
      first = index
      return
    }

    const previous = first
    first = null
    const cueDelay = reducedMotion.matches ? 0 : .18
    if (deck[previous] === deck[index]) {
      setCard(previous, 'matched')
      setCard(index, 'matched')
      matched++
      status.textContent = `${matched} / ${symbols.length} pairs found`
      if (matched === symbols.length) {
        rewardDue = true
        payReward()
      } else sounds.play('memoryMatch', cueDelay)
      return
    }
    setCard(previous, 'miss')
    setCard(index, 'miss')
    sounds.play('memoryMiss', cueDelay)
    mismatchTimer = setTimeout(() => {
      setCard(previous, 'hidden')
      setCard(index, 'hidden')
      mismatchTimer = undefined
    }, 750)
  }

  function start() {
    if (rewardDue) return
    clearTimeout(mismatchTimer)
    mismatchTimer = undefined
    deck = shuffleDeck()
    first = null
    matched = 0
    earned.textContent = '0'
    earned.classList.remove('is-paid')
    status.textContent = `0 / ${symbols.length} pairs found`
    restart.textContent = 'Restart'
    renderBoard()
    cards[0].focus()
  }

  document.querySelector('#memory-prize').textContent = `×${payout}`
  renderBoard()
  restart.addEventListener('click', start)
  retry.addEventListener('click', () => {
    sounds.unlock()
    payReward()
  })
}
