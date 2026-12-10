import { rewardBasketCatch } from './profile.js'

const roundDuration = 30
const basketHalfWidth = 10
const catchLine = 84
const basketSpeed = 75
const leftKeys = ['ArrowLeft', 'KeyA']
const rightKeys = ['ArrowRight', 'KeyD']
const itemTypes = [
  { kind: 'polychrome', threshold: .58, speed: 31, points: 10, style: 'currency-icon currency-chrome' },
  { kind: 'gem', threshold: .73, speed: 43, points: 50, style: 'basket-gem' },
  { kind: 'hazard', threshold: 1, speed: 37, points: 0, style: 'basket-hazard' },
]

export function setupBasketCatch(updateProfile, sounds) {
  const screen = document.querySelector('#basket-catch')
  const field = document.querySelector('#basket-field')
  const basket = document.querySelector('#basket-player')
  const itemLayer = document.querySelector('#basket-items')
  const overlay = document.querySelector('#basket-overlay')
  const status = document.querySelector('#basket-status')
  const action = document.querySelector('#basket-action')
  const scoreLabel = document.querySelector('#basket-score')
  const bestLabel = document.querySelector('#basket-best')
  const timeLabel = document.querySelector('#basket-time')
  const livesLabel = document.querySelector('#basket-lives')
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  const keys = new Set()
  const items = new Set()
  let phase = 'ready'
  let score = 0
  let lives = 3
  let remaining = roundDuration
  let basketX = 50
  let nextDrop = .35
  let lastFrame
  let frame

  function setPhase(next, message) {
    phase = next
    overlay.hidden = phase === 'playing'
    field.dataset.playing = String(phase === 'playing')
    action.disabled = phase === 'saving'
    action.textContent = {
      ready: 'Start', playing: 'Pause', paused: 'Resume', saving: 'Saving…', retry: 'Retry reward', done: 'Play again',
    }[phase]
    if (message) status.textContent = message
  }

  function moveBasket(x) {
    basketX = Math.min(100 - basketHalfWidth, Math.max(basketHalfWidth, x))
    basket.style.left = basketX + '%'
  }

  function spawn(progress) {
    const roll = Math.random()
    const type = itemTypes.find(type => roll < type.threshold)
    const x = 6 + Math.random() * 88
    const element = document.createElement('span')
    element.className = 'basket-item ' + type.style
    element.dataset.kind = type.kind
    element.style.left = x + '%'
    if (!type.points) element.textContent = '!'
    itemLayer.append(element)
    items.add({ ...type, element, x, y: -5, speed: type.speed * (1 + progress * .5) })
  }

  function clearItems() {
    items.clear()
    itemLayer.replaceChildren()
  }

  function catchItem(item) {
    if (item.points) {
      score += item.points
      scoreLabel.textContent = score
      sounds.play(item.kind === 'gem' ? 'exchange' : 'memoryMatch')
    } else {
      lives--
      livesLabel.textContent = lives
      sounds.play('memoryMiss')
    }
    if (!reducedMotion.matches) {
      for (const animation of basket.getAnimations()) animation.cancel()
      basket.animate([{ filter: item.points ? 'brightness(1.6)' : 'saturate(2) hue-rotate(-35deg)' }], 230)
    }
  }

  function stop() {
    cancelAnimationFrame(frame)
    keys.clear()
  }

  async function finish() {
    stop()
    clearItems()
    setPhase('saving', 'Saving your score…')
    const saved = await updateProfile(() => rewardBasketCatch(score))
    if (saved) {
      const payout = score.toLocaleString('en')
      const message = score ? `+${payout} Polychromes earned.` : 'Round over. No Polychromes earned.'
      setPhase('done', message)
      if (score && !screen.hidden) sounds.play('memoryReward')
    } else {
      setPhase('retry', 'Could not save your score. Retry to claim your reward.')
    }
    if (!screen.hidden && field.contains(document.activeElement)) action.focus({ preventScroll: true })
  }

  function tick(now) {
    if (phase !== 'playing') return
    const elapsed = Math.min((now - (lastFrame ?? now)) / 1000, .05)
    lastFrame = now
    remaining = Math.max(0, remaining - elapsed)
    const seconds = Math.ceil(remaining) + 's'
    if (timeLabel.textContent !== seconds) timeLabel.textContent = seconds
    if (remaining === 0) {
      finish()
      return
    }

    const direction = Number(rightKeys.some(key => keys.has(key))) - Number(leftKeys.some(key => keys.has(key)))
    if (direction) moveBasket(basketX + direction * basketSpeed * elapsed)

    const progress = 1 - remaining / roundDuration
    nextDrop -= elapsed
    if (nextDrop <= 0) {
      spawn(progress)
      nextDrop = 1 - progress * .47
    }

    for (const item of items) {
      const previousY = item.y
      item.y += item.speed * elapsed
      const caught = previousY < catchLine && item.y >= catchLine && Math.abs(item.x - basketX) <= basketHalfWidth + 2
      if (caught || item.y > 105) {
        item.element.remove()
        items.delete(item)
      } else {
        item.element.style.top = item.y + '%'
      }
      if (caught) {
        catchItem(item)
        if (lives === 0) {
          finish()
          return
        }
      }
    }
    frame = requestAnimationFrame(tick)
  }

  function pause() {
    if (phase !== 'playing') return
    stop()
    setPhase('paused', 'Paused')
  }

  function play() {
    if (phase !== 'paused') {
      score = 0
      lives = 3
      remaining = roundDuration
      nextDrop = .35
      scoreLabel.textContent = score
      livesLabel.textContent = lives
      timeLabel.textContent = roundDuration + 's'
      moveBasket(50)
    }
    setPhase('playing')
    field.focus({ preventScroll: true })
    lastFrame = undefined
    frame = requestAnimationFrame(tick)
  }

  action.addEventListener('click', () => {
    sounds.unlock()
    if (phase === 'playing') pause()
    else if (phase === 'retry') finish()
    else if (phase !== 'saving') play()
  })

  field.addEventListener('keydown', event => {
    if (phase !== 'playing') return
    if (event.code === 'Escape') {
      pause()
      action.focus({ preventScroll: true })
    } else if (leftKeys.includes(event.code) || rightKeys.includes(event.code)) {
      event.preventDefault()
      keys.add(event.code)
    }
  })
  field.addEventListener('keyup', event => keys.delete(event.code))
  field.addEventListener('blur', () => keys.clear())

  function moveToPointer(event) {
    const bounds = field.getBoundingClientRect()
    moveBasket((event.clientX - bounds.left) / bounds.width * 100)
  }

  field.addEventListener('pointerdown', event => {
    if (phase !== 'playing' || !event.isPrimary || event.button !== 0) return
    field.focus({ preventScroll: true })
    if (event.pointerType !== 'mouse') field.setPointerCapture(event.pointerId)
    moveToPointer(event)
  })
  field.addEventListener('pointermove', event => {
    if (phase === 'playing' && (event.pointerType === 'mouse' || field.hasPointerCapture(event.pointerId))) {
      moveToPointer(event)
    }
  })

  window.addEventListener('blur', pause)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })

  return {
    pause,
    render(profile) {
      bestLabel.textContent = (profile.basketBest ?? 0).toLocaleString('en')
      if (phase === 'ready') action.disabled = false
    },
  }
}
