import { spinRoulette } from './profile.js'
import { rouletteCost, roulettePrizes } from './roulette-prizes.js'

// The light travels between neighboring tiles, including the return to the start.
const spinPath = [0, 1, 2, 3, 7, 11, 10, 6, 5, 9, 8, 4]

export function setupRoulette(updateProfile, sounds) {
  const screen = document.querySelector('#roulette')
  const grid = document.querySelector('#roulette-grid')
  const spinButton = document.querySelector('#roulette-spin')
  const result = document.querySelector('#roulette-result')
  const availability = document.querySelector('#roulette-availability')
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let balance
  let spinning = false
  let cursor = 0
  let highlighted
  let restored = false

  const cells = roulettePrizes.map(({ amount, chance, tier }) => {
    const cell = document.createElement('li')
    const reward = document.createElement('span')
    const icon = document.createElement('span')
    const odds = document.createElement('span')
    cell.className = 'roulette-prize'
    cell.dataset.tier = tier
    reward.className = 'roulette-reward-amount'
    reward.textContent = amount.toLocaleString('en')
    reward.setAttribute('role', 'img')
    reward.setAttribute('aria-label', `${amount} Polychromes`)
    icon.className = 'currency-icon currency-chrome'
    icon.setAttribute('aria-hidden', 'true')
    reward.prepend(icon)
    odds.className = 'roulette-odds'
    odds.textContent = `${chance}%`
    cell.append(reward, odds)
    return cell
  })
  grid.replaceChildren(...cells)
  document.querySelector('#roulette-cost').textContent = rouletteCost.toLocaleString('en')

  function syncControls() {
    spinButton.disabled = spinning || balance === undefined || balance < rouletteCost
    availability.hidden = spinning || balance === undefined || balance >= rouletteCost
    const missing = rouletteCost - balance
    availability.textContent = availability.hidden ? ''
      : `You need ${missing} more ${missing === 1 ? 'Polychrome' : 'Polychromes'} to spin.`
  }

  function highlight(index, state) {
    highlighted?.removeAttribute('data-highlight')
    highlighted = cells[index]
    highlighted.dataset.highlight = state
  }

  function showPrize(index) {
    cursor = spinPath.indexOf(index)
    highlight(index, 'winner')
    const { amount } = roulettePrizes[index]
    result.textContent = amount ? `+${amount.toLocaleString('en')} Polychromes` : 'No prize this spin.'
    return amount
  }

  async function animateSpin(prizeIndex) {
    const slots = spinPath.length
    const stop = spinPath.indexOf(prizeIndex)
    const steps = slots + (stop - cursor + slots) % slots
    for (let step = 1; step < steps && !screen.hidden && !reducedMotion.matches; step++) {
      highlight(spinPath[(cursor + step) % slots], 'active')
      await new Promise(resolve => setTimeout(resolve, 35 + 140 * (step / steps) ** 3))
    }
  }

  async function spin() {
    if (spinButton.disabled) return
    sounds.unlock()
    spinning = true
    screen.setAttribute('data-spinning', '')
    syncControls()
    highlighted?.removeAttribute('data-highlight')
    result.textContent = 'Spinning…'

    try {
      let prizeIndex
      const profile = await updateProfile(async () => {
        const spin = await spinRoulette()
        prizeIndex = spin.prizeIndex
        return spin.profile
      })
      if (!profile) {
        result.textContent = 'Spin could not be saved. Try again.'
        return
      }
      if (prizeIndex === undefined) {
        result.textContent = 'Your balance changed. The spin was not started.'
        if (!screen.hidden) sounds.play('insufficient')
        return
      }

      if (!screen.hidden) sounds.play('flip')
      await animateSpin(prizeIndex)
      if (showPrize(prizeIndex) && !screen.hidden) sounds.play('exchange')
    } finally {
      spinning = false
      screen.removeAttribute('data-spinning')
      syncControls()
    }
  }

  spinButton.addEventListener('click', spin)
  return profile => {
    balance = profile.polychromes
    if (!restored) {
      restored = true
      if (roulettePrizes[profile.lastRoulettePrize]) showPrize(profile.lastRoulettePrize)
    }
    syncControls()
  }
}
