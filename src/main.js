import { characterById, sssTargets } from './characters.js'
import { bannerStorageKey, loadBannerSelection, saveBannerSelection } from './banner-storage.js'
import { setupBasketCatch } from './basket-catch.js'
import { setupBoostSelection } from './boost-selection.js'
import { characterArt } from './character-art.js'
import { setupDemoTools } from './demo-tools.js'
import { setupDetails } from './details.js'
import { setupGameSounds } from './game-sounds.js'
import { setupMemoryMatch } from './memory-match.js'
import { setupMinesweeper } from './minesweeper.js'
import { setupPlayerArea } from './player-area.js'
import { createPonyPortrait } from './pony-card.js'
import { loadProfile } from './profile.js'
import { setupPullPanel } from './pull-panel.js'
import { setupRoulette } from './roulette.js'
import { setupSecretPull } from './secret-pull.js'
import { playSiteIntro } from './site-intro.js'
import { setupTicTacToe } from './tic-tac-toe.js'
import './design.css'
import './style.css'

const stage = document.querySelector('.game-stage')
const screens = [...document.querySelectorAll('.screen')]
const pullScreens = ['card-event', 'pull-reward', 'pull-results']
const arcadeGames = new Set(Array.from(document.querySelectorAll('.arcade-game'), link => link.hash.slice(1)))
const backLink = document.querySelector('.back-link')
const name = document.querySelector('#target-name')
const attribute = document.querySelector('#target-attribute')
const specialty = document.querySelector('#target-specialty')
const portraitStage = document.querySelector('.banner-portrait')
const nameplate = document.querySelector('.target-nameplate')
const previous = document.querySelector('#previous-target')
const next = document.querySelector('#next-target')
const saveStatus = document.querySelector('#save-status')
const boostTrigger = document.querySelector('.boost-trigger')
const boostPortraits = document.querySelectorAll('.boost-preview .portrait-closeup')
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

let targetIndex = 0
let requestedIndex = 0
let targetRequest = 0
let portrait = document.querySelector('#target-portrait')
let boostIds
let pullScreen

function showScreen() {
  const arcadeExchange = location.hash === '#arcade-exchange'
  const requested = arcadeExchange ? 'exchange' : location.hash.slice(1)
  if (pullScreens.includes(requested) && pullScreen === undefined) return
  const screen = pullScreens.includes(requested)
    ? pullScreen ?? 'signal-search'
    : screens.find(panel => panel.id === requested)?.id ?? 'signal-search'
  if (requested && requested !== screen) history.replaceState(null, '', `#${screen}`)
  const returnToArcade = arcadeExchange || arcadeGames.has(screen)
  const backHash = returnToArcade ? '#arcade' : '#signal-search'
  if (backLink.hash !== backHash) {
    backLink.href = backHash
    backLink.firstElementChild.textContent = returnToArcade ? 'Arcade' : 'Signal Search'
  }
  if (screen === stage.dataset.screen) return
  const previousScreen = document.getElementById(stage.dataset.screen)
  if (previousScreen.id === 'basket-catch') basketCatch.pause()
  for (const details of previousScreen.querySelectorAll('details[open]')) details.open = false
  for (const dialog of previousScreen.querySelectorAll('dialog[open]')) dialog.close()
  for (const panel of screens) panel.hidden = panel.id !== screen
  stage.dataset.screen = screen
  if (screen === 'pull-details') details.open()
  if (screen === 'boost-selection') openBoostSelection(boostIds)
  if (screen === 'signal-search' && previousScreen.id === 'boost-selection') {
    boostTrigger.focus()
    return
  }
  const heading = document.getElementById(document.getElementById(screen).getAttribute('aria-labelledby'))
  heading.focus({ preventScroll: true })
  window.scrollTo(0, 0)
}

function showPullScreen() {
  history.replaceState(null, '', `#${pullScreen ?? 'signal-search'}`)
  showScreen()
  if (pullScreen) {
    const panel = document.getElementById(pullScreen)
    document.getElementById(panel.getAttribute('aria-labelledby')).focus({ preventScroll: true })
  } else {
    previous.focus()
  }
}

function saveSelection() {
  saveStatus.hidden = saveBannerSelection(sssTargets[targetIndex].id, boostIds)
}

function createTargetPortrait(target) {
  const image = new Image()
  const art = characterArt(target.id, 'portrait')
  image.alt = ''
  image.dataset.character = target.id
  image.hidden = !art
  if (art) image.src = art
  return image
}

function renderTarget(index, image, direction = 0) {
  const target = sssTargets[index]
  targetIndex = index
  name.textContent = target.name
  attribute.textContent = target.attribute
  attribute.dataset.attribute = target.attribute
  specialty.textContent = target.specialty

  const outgoing = portrait
  outgoing.removeAttribute('id')
  image.id = 'target-portrait'
  portrait = image
  for (const animation of nameplate.getAnimations()) animation.cancel()

  if (!direction || reducedMotion.matches || stage.dataset.screen !== 'signal-search') {
    portraitStage.replaceChildren(image)
    return
  }

  const shift = 24 * direction
  const { opacity, translate } = getComputedStyle(outgoing)
  for (const animation of outgoing.getAnimations()) animation.cancel()
  const exit = outgoing.animate([
    { opacity, translate },
    { opacity: 0, translate: `${-shift}px 0` },
  ], { duration: 260, easing: 'ease-in-out', fill: 'forwards' })
  exit.onfinish = () => outgoing.remove()

  portraitStage.append(image)
  image.animate([
    { opacity: 0, translate: `${shift}px 0` },
    { opacity: 1, translate: '0 0' },
  ], { duration: 320, easing: 'ease-out' })
  nameplate.animate([
    { opacity: .65, translate: `${shift / 3}px 0` },
    { opacity: 1, translate: '0 0' },
  ], { duration: 240, easing: 'ease-out' })
}

async function moveTarget(offset) {
  requestedIndex = (requestedIndex + offset + sssTargets.length) % sssTargets.length
  const request = ++targetRequest
  const index = requestedIndex
  if (index === targetIndex) return

  const image = createTargetPortrait(sssTargets[index])
  if (!image.hidden) {
    try {
      await image.decode()
    } catch {
      image.hidden = true
      image.removeAttribute('src')
    }
  }
  if (request !== targetRequest) return

  renderTarget(index, image, offset)
  saveSelection()
}

function renderBoostPortraits() {
  for (const [index, id] of boostIds.entries()) {
    const slot = boostPortraits[index]
    const pony = characterById.get(id)
    if (slot.dataset.character === id) continue
    const image = createPonyPortrait(pony, true)
    if (image) image.alt = pony.name
    slot.replaceChildren(image ?? pony.name)
    slot.title = pony.name
    slot.dataset.character = id
  }
}

function restoreSelection() {
  const saved = loadBannerSelection()
  ++targetRequest
  requestedIndex = saved.targetIndex
  boostIds = saved.boostIds
  renderBoostPortraits()
  if (portrait.dataset.character !== sssTargets[requestedIndex].id) {
    renderTarget(requestedIndex, createTargetPortrait(sssTargets[requestedIndex]))
  }
}

const openBoostSelection = setupBoostSelection(selectedIds => {
  boostIds = selectedIds
  renderBoostPortraits()
  saveSelection()
  location.replace('#signal-search')
})

window.addEventListener('storage', event => {
  if (event.key === bannerStorageKey || event.key === null) restoreSelection()
})

previous.addEventListener('click', () => moveTarget(-1))
next.addEventListener('click', () => moveTarget(1))
restoreSelection()
const profileError = document.querySelector('#profile-error')

function getSelection() {
  return { targetId: sssTargets[targetIndex].id, boostIds }
}

const details = setupDetails(getSelection)
setupDemoTools(updateProfile)
const sounds = setupGameSounds(document.querySelector('#pull-sound'))
setupSecretPull(sounds)
const renderPulls = setupPullPanel(getSelection, updateProfile, showPullScreen, sounds)
const renderPlayerArea = setupPlayerArea(updateProfile, sounds)
setupMemoryMatch(updateProfile, sounds)
const renderRoulette = setupRoulette(updateProfile, sounds)
const basketCatch = setupBasketCatch(updateProfile, sounds)
setupMinesweeper(updateProfile, sounds)
const renderTicTacToe = setupTicTacToe(updateProfile, sounds)

async function updateProfile(action) {
  let profile
  try {
    profile = await action()
  } catch (error) {
    profileError.textContent = error.name === 'UpgradeBlocked'
      ? error.message
      : 'Could not access your saved game. Try again or reload the page.'
    profileError.hidden = false
    return
  }
  profileError.hidden = true
  pullScreen = renderPulls(profile)
  renderPlayerArea(profile)
  renderRoulette(profile)
  basketCatch.render(profile)
  renderTicTacToe(profile)
  details.render(profile)
  showScreen()
  return profile
}

window.addEventListener('focus', () => updateProfile(loadProfile))
window.addEventListener('hashchange', showScreen)
showScreen()
playSiteIntro(portrait)
updateProfile(loadProfile)
