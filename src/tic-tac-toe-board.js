export const ticTacToeRewards = {
  easy: { win: 20, draw: 5, loss: 0 },
  medium: { win: 50, draw: 10, loss: 0 },
  hard: { win: 0, draw: 20, loss: 0 },
}

const lines = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
]

export function inspectTicTacToe(board) {
  for (const line of lines) {
    const [first, second, third] = line
    const mark = board[first]
    if (mark && mark === board[second] && mark === board[third]) {
      return { outcome: mark === 'X' ? 'win' : 'loss', line }
    }
  }
  if (!board.includes('')) return { outcome: 'draw', line: [] }
  return null
}

function emptyTiles(board) {
  return [...board.keys()].filter(index => !board[index])
}

function finishingMove(board, mark) {
  for (const line of lines) {
    const filled = line.filter(index => board[index] === mark)
    const empty = line.find(index => !board[index])
    if (filled.length === 2 && empty !== undefined) return empty
  }
}

function minimax(board, mark, depth) {
  const state = inspectTicTacToe(board)
  if (state?.outcome === 'win') return depth - 10
  if (state?.outcome === 'loss') return 10 - depth
  if (state?.outcome === 'draw') return 0

  const next = mark === 'O' ? 'X' : 'O'
  const scores = emptyTiles(board).map(index => {
    board[index] = mark
    const score = minimax(board, next, depth + 1)
    board[index] = ''
    return score
  })
  return mark === 'O' ? Math.max(...scores) : Math.min(...scores)
}

export function chooseComputerMove(board, mode, random = Math.random) {
  const empty = emptyTiles(board)
  if (mode === 'hard') {
    const trial = [...board]
    let bestScore = -Infinity
    let bestIndex
    for (const index of empty) {
      trial[index] = 'O'
      const score = minimax(trial, 'X', 1)
      trial[index] = ''
      if (score > bestScore) {
        bestScore = score
        bestIndex = index
      }
    }
    return bestIndex
  }
  if (mode === 'medium') {
    const move = finishingMove(board, 'O') ?? finishingMove(board, 'X')
    if (move !== undefined) return move
    if (!board[4]) return 4
  }
  return empty[Math.floor(random() * empty.length)]
}
