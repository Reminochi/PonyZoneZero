import { createMinefield, minefields } from './minesweeper-board.js'
import { rewardMinesweeper } from './profile.js'

const arrowMoves = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }

export function setupMinesweeper(updateProfile, sounds) {
  const screen = document.querySelector('#minesweeper')
  const grid = document.querySelector('#mines-grid')
  const modes = [...screen.querySelectorAll('[data-mine-size]')]
  const flagMode = document.querySelector('#mines-flag-mode')
  const flags = document.querySelector('#mines-flags')
  const safe = document.querySelector('#mines-safe')
  const reward = document.querySelector('#mines-reward')
  const status = document.querySelector('#mines-status')
  const reset = document.querySelector('#mines-reset')
  let size = 5
  let board
  let tiles
  let flaggedInput = false
  let payout = 'idle'

  function draw() {
    flags.textContent = board.outcome === 'won' ? 0 : board.flagsLeft
    safe.textContent = board.safeLeft
    flagMode.disabled = Boolean(board.outcome)
    flagMode.setAttribute('aria-pressed', String(flaggedInput))
    for (const mode of modes) mode.disabled = payout === 'saving' || payout === 'retry'
    reset.disabled = payout === 'saving'
    reset.textContent = payout === 'retry' ? 'Retry reward' : 'New game'

    for (const [index, cell] of board.cells.entries()) {
      const tile = tiles[index]
      let state = 'covered'
      let mark = ''
      let label = 'covered'
      if (board.outcome === 'lost' && cell.mine) {
        state = cell.open ? 'hit' : 'mine'
        mark = '✹'
        label = cell.open ? 'mine hit' : 'mine'
      } else if (board.outcome === 'lost' && cell.flagged) {
        state = 'wrong-flag'
        mark = '×'
        label = 'incorrect flag'
      } else if (cell.flagged || (board.outcome === 'won' && cell.mine)) {
        state = 'flagged'
        mark = '⚑'
        label = 'flagged'
      } else if (cell.open) {
        state = 'open'
        mark = cell.count || ''
        label = cell.count ? `${cell.count} adjacent ${cell.count === 1 ? 'mine' : 'mines'}` : 'no adjacent mines'
      }
      tile.dataset.state = state
      if (state === 'open') tile.dataset.count = cell.count
      tile.textContent = mark
      tile.setAttribute('aria-label', `Row ${Math.floor(index / size) + 1}, column ${index % size + 1}, ${label}`)
      tile.setAttribute('aria-disabled', String(Boolean(board.outcome || cell.open)))
    }
  }

  function newGame(nextSize) {
    size = nextSize
    board = createMinefield(size)
    flaggedInput = false
    payout = 'idle'
    status.textContent = 'First move is safe.'
    reward.textContent = minefields[size].reward.toLocaleString('en')
    grid.style.setProperty('--mine-size', size)
    grid.setAttribute('aria-label', `${size} by ${size} minefield`)
    tiles = board.cells.map((_, index) => {
      const tile = document.createElement('button')
      tile.type = 'button'
      tile.className = 'mine-tile'
      tile.dataset.index = index
      tile.tabIndex = index === 0 ? 0 : -1
      return tile
    })
    grid.replaceChildren(...tiles)
    for (const mode of modes) mode.setAttribute('aria-pressed', String(Number(mode.dataset.mineSize) === size))
    draw()
  }

  async function collectReward() {
    const restoreFocus = document.activeElement === reset
    payout = 'saving'
    status.textContent = 'Field cleared. Saving your reward…'
    draw()
    const saved = await updateProfile(() => rewardMinesweeper(size))
    payout = saved ? 'paid' : 'retry'
    status.textContent = saved
      ? `Field cleared. +${reward.textContent} Polychromes!`
      : 'Field cleared. Your reward could not be saved.'
    draw()
    if (saved && !screen.hidden) sounds.play('memoryReward')
    if (restoreFocus && !screen.hidden && document.activeElement === document.body) reset.focus()
  }

  function act(index, flag) {
    const changed = flag ? board.toggleFlag(index) : board.reveal(index)
    if (!changed) return
    sounds.unlock()
    if (board.outcome === 'won') {
      collectReward()
      return
    }
    if (board.outcome === 'lost') {
      status.textContent = 'Mine hit. Start a new game to try again.'
      sounds.play('memoryMiss')
    } else if (!flag) {
      status.textContent = ''
    }
    draw()
  }

  function tileIndex(event) {
    return event.target.closest('.mine-tile')?.dataset.index
  }

  grid.addEventListener('click', event => {
    const index = tileIndex(event)
    if (index !== undefined) act(Number(index), flaggedInput)
  })
  grid.addEventListener('contextmenu', event => {
    const index = tileIndex(event)
    if (index === undefined) return
    event.preventDefault()
    act(Number(index), true)
  })
  grid.addEventListener('focusin', event => {
    const index = tileIndex(event)
    if (index === undefined) return
    for (const tile of tiles) tile.tabIndex = tile === event.target ? 0 : -1
  })
  grid.addEventListener('keydown', event => {
    const target = tileIndex(event)
    if (target === undefined) return
    const index = Number(target)
    if (event.code === 'KeyF') {
      event.preventDefault()
      if (!event.repeat) act(index, true)
      return
    }
    const move = arrowMoves[event.key]
    if (!move) return
    event.preventDefault()
    const [dy, dx] = move
    const row = Math.floor(index / size) + dy
    const col = index % size + dx
    if (row >= 0 && row < size && col >= 0 && col < size) tiles[row * size + col].focus()
  })

  for (const mode of modes) mode.addEventListener('click', () => {
    const next = Number(mode.dataset.mineSize)
    if (next !== size) newGame(next)
  })
  flagMode.addEventListener('click', () => {
    flaggedInput = !flaggedInput
    flagMode.setAttribute('aria-pressed', String(flaggedInput))
  })
  reset.addEventListener('click', () => {
    if (payout === 'retry') {
      sounds.unlock()
      collectReward()
    } else newGame(size)
  })

  newGame(size)
}
