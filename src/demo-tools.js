import { demoMode } from './game-mode.js'
import { addDemoCurrency, demoCurrency, guaranteeDemoSSS } from './profile.js'

export function setupDemoTools(updateProfile) {
  if (!demoMode) return

  const trigger = document.querySelector('#open-demo-tools')
  const dialog = document.querySelector('#demo-tools')
  const refill = document.querySelector('#demo-add-currency')
  const guarantee = document.querySelector('#demo-guarantee-sss')
  const status = document.querySelector('#demo-tools-status')
  const currency = `${demoCurrency.tickets.toLocaleString('en')} Tapes and ${demoCurrency.polychromes.toLocaleString('en')} Polychromes`
  const actions = [refill, guarantee]
  let busy = false

  async function apply(action, message) {
    if (busy) return
    busy = true
    for (const button of actions) button.disabled = true
    status.hidden = true
    try {
      const saved = await updateProfile(action)
      status.textContent = saved ? message : 'Could not update the demo save. Try again.'
      status.hidden = false
    } finally {
      busy = false
      for (const button of actions) button.disabled = false
    }
  }

  refill.textContent = `Add ${currency}`
  trigger.hidden = false
  trigger.addEventListener('click', () => {
    status.hidden = true
    dialog.showModal()
  })
  refill.addEventListener('click', () => apply(addDemoCurrency, `Added ${currency}.`))
  guarantee.addEventListener('click', () => apply(guaranteeDemoSSS, 'Your next pull will award the featured SSS pony.'))
}
