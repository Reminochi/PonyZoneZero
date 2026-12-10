import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createMinefield, minefields } from '../src/minesweeper-board.js'

test('both board sizes protect the opening tile and its neighbors', () => {
  for (const size of [5, 8]) {
    for (const start of [0, size - 1, 2 * size + 2, size * size - 1]) {
      const board = createMinefield(size, () => 0)
      assert(board.reveal(start))
      assert.equal(board.cells[start].count, 0)
      assert(board.cells[start].neighbors.every(index => board.cells[index].open && !board.cells[index].mine))
      assert.equal(board.cells.filter(cell => cell.mine).length, minefields[size].mines)
      for (const cell of board.cells) {
        assert.equal(cell.count, cell.neighbors.filter(index => board.cells[index].mine).length)
      }
    }
  }
})

test('flags prevent opening a square, including during automatic expansion', () => {
  const board = createMinefield(5, () => 0)
  for (const index of [6, 7, 8, 9, 10]) assert(board.toggleFlag(index))
  assert.equal(board.flagsLeft, 0)
  assert.equal(board.toggleFlag(11), false)
  assert.equal(board.reveal(6), false)
  assert(board.reveal(12))
  assert.equal(board.cells[6].open, false)
  assert(board.toggleFlag(6))
  assert(board.reveal(6))
  assert.equal(board.cells[6].open, true)
})

test('only clearing the safe tiles wins, and a mine ends play', () => {
  const winner = createMinefield(8, () => 0)
  winner.reveal(27)
  for (const [index, cell] of winner.cells.entries()) {
    if (!cell.mine && !cell.open) winner.reveal(index)
  }
  assert.equal(winner.safeLeft, 0)
  assert.equal(winner.outcome, 'won')
  assert.equal(winner.flagsLeft, minefields[8].mines)
  assert.equal(winner.toggleFlag(0), false)

  const loser = createMinefield(5, () => 0)
  loser.toggleFlag(6)
  loser.reveal(12)
  assert(loser.reveal(loser.cells.findIndex(cell => cell.mine)))
  assert.equal(loser.outcome, 'lost')
  assert.equal(loser.reveal(12), false)
})
