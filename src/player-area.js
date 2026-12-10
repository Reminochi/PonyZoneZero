import { setupCollection } from './collection.js'
import { exchangeTickets, ticketPrice } from './profile.js'

export function setupPlayerArea(updateProfile, sounds) {
  const renderCollection = setupCollection()
  const currency = document.querySelector('#header-polychromes')
  const tapeBalance = document.querySelector('#tickets').closest('.wallet-pill')
  const quantity = document.querySelector('#purchase-quantity')
  const amountLabel = document.querySelector('#purchase-amount')
  const limitLabel = document.querySelector('#purchase-limit')
  const costLabel = document.querySelector('#purchase-cost')
  const buyButton = document.querySelector('#buy-tickets')
  const status = document.querySelector('#exchange-status')
  const exchange = document.querySelector('#exchange')
  const glint = exchange.querySelector('.purchase-glint')
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let profile
  let buying = false

  function syncPurchase() {
    const max = Math.floor((profile?.polychromes ?? 0) / ticketPrice)
    const min = Math.min(1, max)
    const amount = Math.min(max, Math.max(min, quantity.valueAsNumber))
    const cost = (amount * ticketPrice).toLocaleString('en')
    quantity.min = min
    quantity.max = max
    quantity.valueAsNumber = amount
    quantity.disabled = buying || max === min

    const count = amount.toLocaleString('en')
    const description = `${count} ${amount === 1 ? 'tape' : 'tapes'} for ${cost} Polychromes`
    quantity.setAttribute('aria-valuetext', description)
    const progress = max > min ? (amount - min) / (max - min) : max
    quantity.style.setProperty('--quantity-progress', `${progress * 100}%`)
    amountLabel.value = `×${count}`
    limitLabel.textContent = `Max ${max.toLocaleString('en')}`
    costLabel.textContent = cost
    buyButton.disabled = buying || amount === 0
    buyButton.setAttribute('aria-label', `Buy ${description}`)
  }

  function render(savedProfile) {
    profile = savedProfile
    currency.textContent = profile.polychromes.toLocaleString('en')
    syncPurchase()
    renderCollection(profile)
  }

  function animatePurchase() {
    if (reducedMotion.matches) return

    for (const element of [glint, tapeBalance, currency]) {
      for (const animation of element.getAnimations()) animation.cancel()
    }

    glint.animate([
      { opacity: 0, backgroundPosition: '100% 0' },
      { opacity: 1, offset: .45 },
      { opacity: 0, backgroundPosition: '0% 0' },
    ], { duration: 540, easing: 'ease-out' })
    tapeBalance.animate([{ boxShadow: '0 0 0 2px #ffe45c9e, 0 0 16px #ffe45c65', offset: .35 }], {
      duration: 480, easing: 'ease-out',
    })
    currency.animate([{ opacity: .62 }, { opacity: 1 }], { duration: 250, easing: 'ease-out' })
  }

  async function buy() {
    if (buyButton.disabled) return
    sounds.unlock()
    const amount = quantity.valueAsNumber
    buying = true
    syncPurchase()
    status.hidden = true
    try {
      let purchased
      const saved = await updateProfile(async () => {
        const result = await exchangeTickets(amount)
        purchased = result.purchased
        return result.profile
      })
      if (!saved) return
      const count = amount.toLocaleString('en')
      status.textContent = purchased
        ? `Bought ${count} ${amount === 1 ? 'tape' : 'tapes'}.`
        : 'Your Polychrome balance changed. Choose an available amount.'
      status.classList.toggle('exchange-success', purchased)
      status.hidden = false
      if (purchased && !exchange.hidden) {
        sounds.play('exchange')
        animatePurchase()
      }
    } finally {
      buying = false
      syncPurchase()
    }
  }

  document.querySelector('#unit-price').textContent = `×${ticketPrice}`
  document.querySelector('#ticket-rate').setAttribute('aria-label', `1 tape costs ${ticketPrice} Polychromes`)
  quantity.addEventListener('input', syncPurchase)
  buyButton.addEventListener('click', buy)
  syncPurchase()
  return render
}
