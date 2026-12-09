import { memoryReward, rewardMemoryMatch } from './profile.js'

const symbols = [
  { name: 'Star', glyph: '✦' },
  { name: 'Moon', glyph: '☾' },
  { name: 'Diamond', glyph: '◆' },
  { name: 'Flower', glyph: '✿' },
  { name: 'Bolt', glyph: 'ϟ' },
  { name: 'Heart', glyph: '♥' },
]

function shuffleDeck() {
  const deck = [...symbols, ...symbols]
  for (let index = deck.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1))
    const card = deck[index]
    deck[index] = deck[other]
    deck[other] = card
  }
  return deck
}

export function setupMemoryMatch(updateProfile) {
  const grid = document.querySelector('#memory-grid')
  const status = document.querySelector('#memory-status')
  const restart = document.querySelector('#new-round')
  const retry = document.querySelector('#retry-payout')
  const payout = memoryReward.toLocaleString('en')
  let deck
  let buttons
  let first
  let matched
  let mismatchTimer
  let paying = false
  let rewardDue = false

  function setCard(index, state) {
    const card = buttons[index]
    const faceDown = state === 'hidden'
    card.textContent = faceDown ? '?' : deck[index].glyph
    card.dataset.state = state
    const label = faceDown ? 'face down' : deck[index].name
    card.setAttribute('aria-label', `Card ${index + 1}, ${label}${state === 'matched' ? ', matched' : ''}`)
    card.setAttribute('aria-disabled', String(!faceDown))
  }

  async function payReward() {
    if (paying || !rewardDue) return
    paying = true
    restart.disabled = retry.disabled = true
    status.textContent = 'Saving your reward…'
    const profile = await updateProfile(rewardMemoryMatch)
    rewardDue = !profile
    retry.hidden = !rewardDue
    restart.disabled = rewardDue
    retry.disabled = false
    restart.textContent = 'Play again'
    status.textContent = profile ? `All pairs found. You earned ${payout} Polychromes.` : 'Reward could not be saved. Try again.'
    paying = false
  }

  function flip(index) {
    if (mismatchTimer || buttons[index].dataset.state !== 'hidden') return
    setCard(index, 'open')
    if (first === null) {
      first = index
      return
    }

    const previous = first
    first = null
    if (deck[previous] === deck[index]) {
      setCard(previous, 'matched')
      setCard(index, 'matched')
      matched++
      status.textContent = `${matched} / ${symbols.length} pairs found`
      if (matched === symbols.length) {
        rewardDue = true
        payReward()
      }
      return
    }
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
    status.textContent = `0 / ${symbols.length} pairs found`
    restart.textContent = 'Shuffle cards'
    buttons = deck.map((_, index) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.addEventListener('click', () => flip(index))
      return button
    })
    buttons.forEach((_, index) => setCard(index, 'hidden'))
    grid.replaceChildren(...buttons)
  }

  document.querySelector('#memory-instructions').textContent =
    `Find all ${symbols.length} pairs to earn ${payout} Polychromes.`
  restart.addEventListener('click', start)
  retry.addEventListener('click', payReward)
  start()
}
