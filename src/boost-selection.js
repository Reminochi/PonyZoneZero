import { characterById, sTargets } from './characters.js'
import { createCardFace } from './pony-card.js'

export function setupBoostSelection(confirm) {
  const roster = document.querySelector('#boost-roster')
  const slots = [...document.querySelectorAll('.boost-slot')]
  const count = document.querySelector('#boost-count')
  const hint = document.querySelector('#boost-hint')
  const confirmButton = document.querySelector('#confirm-boosts')
  const cards = new Map()
  let draft = slots.map(() => null)

  function render() {
    const selected = draft.filter(Boolean).length
    const full = selected === slots.length
    for (const [id, card] of cards) {
      const chosen = draft.includes(id)
      card.setAttribute('aria-pressed', String(chosen))
      card.disabled = full && !chosen
    }

    for (const [index, slot] of slots.entries()) {
      const pony = characterById.get(draft[index])
      const [label, icon] = slot.children
      slot.disabled = !pony
      slot.setAttribute('aria-label', pony ? `Remove ${pony.name}` : `Slot ${index + 1} is empty`)
      label.textContent = pony?.name ?? 'Empty slot'
      icon.textContent = pony ? '×' : '+'
    }

    count.textContent = `${selected} / ${slots.length}`
    hint.textContent = full ? 'Remove a character to free up a slot.' : 'Pick a character from the roster.'
    confirmButton.disabled = !full
  }

  for (const pony of sTargets) {
    const entry = document.createElement('li')
    const card = document.createElement('button')
    card.type = 'button'
    card.className = 'pony-card boost-card'
    card.setAttribute('aria-label', `${pony.name}, ${pony.attribute}, ${pony.specialty}`)
    card.append(createCardFace(pony, 0, `${pony.attribute} · ${pony.specialty}`))
    card.addEventListener('click', () => {
      const selectedSlot = draft.indexOf(pony.id)
      const emptySlot = draft.indexOf(null)
      if (selectedSlot !== -1) draft[selectedSlot] = null
      else if (emptySlot !== -1) draft[emptySlot] = pony.id
      render()
    })
    cards.set(pony.id, card)
    entry.append(card)
    roster.append(entry)
  }

  for (const [index, slot] of slots.entries()) {
    slot.addEventListener('click', () => {
      draft[index] = null
      render()
      roster.focus({ preventScroll: true })
    })
  }

  confirmButton.addEventListener('click', () => {
    if (!confirmButton.disabled) confirm([...draft])
  })

  return boostIds => {
    draft = [...boostIds]
    render()
    roster.scrollTop = 0
  }
}
