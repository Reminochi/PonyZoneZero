import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chooseComputerMove, inspectTicTacToe } from '../src/tic-tac-toe-board.js'

test('recognizes a winning line, a computer win, and a draw', () => {
  assert.deepEqual(inspectTicTacToe(['X', 'O', '', '', 'X', 'O', '', '', 'X']), {
    outcome: 'win', line: [0, 4, 8],
  })
  assert.deepEqual(inspectTicTacToe(['X', 'O', 'X', 'X', 'O', '', '', 'O', 'X']), {
    outcome: 'loss', line: [1, 4, 7],
  })
  assert.deepEqual(inspectTicTacToe(['X', 'O', 'X', 'O', 'O', 'X', 'X', 'X', 'O']), {
    outcome: 'draw', line: [],
  })
})

test('medium finishes its own line before blocking a threat', () => {
  assert.equal(chooseComputerMove(['X', 'X', '', 'O', 'O', '', '', '', 'X'], 'medium'), 5)
  assert.equal(chooseComputerMove(['X', 'X', '', '', 'O', '', '', '', ''], 'medium'), 2)
})

test('hard never loses against any legal sequence of player moves', () => {
  const outcomes = new Set()
  function explore(board) {
    const state = inspectTicTacToe(board)
    if (state) {
      outcomes.add(state.outcome)
      return
    }
    for (const index of board.keys()) {
      if (board[index]) continue
      const next = [...board]
      next[index] = 'X'
      if (!inspectTicTacToe(next)) {
        const move = chooseComputerMove(next, 'hard')
        assert.equal(next[move], '')
        next[move] = 'O'
      }
      explore(next)
    }
  }

  explore(Array(9).fill(''))
  assert.deepEqual(outcomes, new Set(['loss', 'draw']))
})
