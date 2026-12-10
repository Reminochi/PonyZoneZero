import { recordTicTacToeRound } from './profile.js'
import { chooseComputerMove, inspectTicTacToe, ticTacToeRewards } from './tic-tac-toe-board.js'

export function setupTicTacToe(updateProfile, sounds) {
  const screen = document.querySelector('#tic-tac-toe')
  const grid = document.querySelector('#ttt-grid')
  const modes = [...screen.querySelectorAll('[data-ttt-mode]')]
  const status = document.querySelector('#ttt-status')
  const reset = document.querySelector('#ttt-reset')
  const counters = [...screen.querySelectorAll('[data-ttt-stat]')]
  let mode = 'easy'
  let board
  let result
  let phase
  let computerTimer

  const cells = Array.from({ length: 9 }, (_, index) => {
    const cell = document.createElement('button')
    cell.type = 'button'
    cell.className = 'ttt-cell'
    cell.addEventListener('click', () => play(index))
    return cell
  })
  grid.replaceChildren(...cells)

  function render() {
    for (const [index, cell] of cells.entries()) {
      const mark = board[index]
      cell.dataset.mark = mark
      cell.dataset.line = result?.line.includes(index) ? result.outcome : ''
      cell.setAttribute('aria-label', `Row ${Math.floor(index / 3) + 1}, column ${index % 3 + 1}, ${mark || 'empty'}`)
      cell.setAttribute('aria-disabled', String(phase !== 'player' || Boolean(mark)))
    }
    for (const button of modes) {
      button.disabled = phase === 'saving' || phase === 'retry'
      button.setAttribute('aria-pressed', String(button.dataset.tttMode === mode))
    }
    reset.disabled = phase === 'saving'
    reset.textContent = phase === 'retry' ? 'Retry save' : 'New round'
  }

  function startRound(nextMode = mode) {
    clearTimeout(computerTimer)
    mode = nextMode
    board = Array(9).fill('')
    result = null
    phase = 'player'
    status.textContent = 'Your turn.'
    render()
  }

  async function saveRound() {
    const restoreFocus = document.activeElement === reset
    phase = 'saving'
    status.textContent = 'Saving the round…'
    render()
    const { outcome } = result
    const saved = await updateProfile(() => recordTicTacToeRound(mode, outcome))
    phase = saved ? 'done' : 'retry'
    const points = ticTacToeRewards[mode][outcome]
    const message = { win: 'You win!', draw: 'Draw.', loss: 'Computer wins.' }[outcome]
    status.textContent = saved
      ? (points ? `${message} +${points} Polychromes.` : message)
      : `${message} The round could not be saved.`
    render()
    if (saved && !screen.hidden) sounds.play(points ? 'memoryReward' : 'memoryMiss')
    if (restoreFocus && !screen.hidden && document.activeElement === document.body) reset.focus()
  }

  function play(index) {
    if (phase !== 'player' || board[index]) return
    sounds.unlock()
    board[index] = 'X'
    result = inspectTicTacToe(board)
    if (result) {
      saveRound()
      return
    }

    phase = 'computer'
    status.textContent = 'Computer is thinking…'
    render()
    computerTimer = setTimeout(() => {
      board[chooseComputerMove(board, mode)] = 'O'
      result = inspectTicTacToe(board)
      if (result) {
        saveRound()
      } else {
        phase = 'player'
        status.textContent = 'Your turn.'
        render()
      }
    }, 250)
  }

  for (const button of modes) {
    const nextMode = button.dataset.tttMode
    const { win, draw } = ticTacToeRewards[nextMode]
    const payout = button.querySelector('.ttt-mode-payout')
    const drawLabel = document.createElement('span')
    drawLabel.textContent = `Draw +${draw}`
    payout.append(drawLabel)
    if (win) {
      const winLabel = document.createElement('span')
      winLabel.textContent = `Win +${win}`
      payout.prepend(winLabel)
    }
    button.addEventListener('click', () => {
      if (nextMode !== mode) startRound(nextMode)
    })
  }
  reset.addEventListener('click', () => {
    if (phase === 'retry') {
      sounds.unlock()
      saveRound()
    } else startRound()
  })
  startRound()

  return profile => {
    for (const counter of counters) {
      counter.textContent = (profile.ticTacToe?.[counter.dataset.tttStat] ?? 0).toLocaleString('en')
    }
  }
}
