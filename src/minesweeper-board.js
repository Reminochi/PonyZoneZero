export const minefields = {
  5: { mines: 5, reward: 400 },
  8: { mines: 12, reward: 1000 },
}

export function createMinefield(size, random = Math.random) {
  const { mines } = minefields[size]
  const total = size * size
  const cells = Array.from({ length: total }, (_, index) => {
    const row = Math.floor(index / size)
    const column = index % size
    const neighbors = []
    for (let y = Math.max(0, row - 1); y <= Math.min(size - 1, row + 1); y++) {
      for (let x = Math.max(0, column - 1); x <= Math.min(size - 1, column + 1); x++) {
        const neighbor = y * size + x
        if (neighbor !== index) neighbors.push(neighbor)
      }
    }
    return { neighbors, mine: false, open: false, flagged: false, count: 0 }
  })

  let started = false
  let safeLeft = total - mines
  let flagsLeft = mines
  let outcome = null

  function placeMines(start) {
    const protectedCells = new Set([start, ...cells[start].neighbors])
    const candidates = []
    for (const index of cells.keys()) {
      if (!protectedCells.has(index)) candidates.push(index)
    }
    for (let index = 0; index < mines; index++) {
      const pick = index + Math.floor(random() * (candidates.length - index))
      const chosen = cells[candidates[pick]]
      candidates[pick] = candidates[index]
      chosen.mine = true
      for (const neighbor of chosen.neighbors) cells[neighbor].count++
    }
    started = true
  }

  function reveal(index) {
    const cell = cells[index]
    if (outcome || cell.open || cell.flagged) return false
    if (!started) placeMines(index)
    if (cell.mine) {
      cell.open = true
      outcome = 'lost'
      return true
    }

    const frontier = [index]
    while (frontier.length) {
      const current = cells[frontier.pop()]
      if (current.open || current.flagged) continue
      current.open = true
      safeLeft--
      if (current.count === 0) frontier.push(...current.neighbors)
    }
    if (safeLeft === 0) outcome = 'won'
    return true
  }

  function toggleFlag(index) {
    const cell = cells[index]
    if (outcome || cell.open || (!cell.flagged && flagsLeft === 0)) return false
    cell.flagged = !cell.flagged
    flagsLeft += cell.flagged ? -1 : 1
    return true
  }

  return {
    cells, reveal, toggleFlag,
    get safeLeft() { return safeLeft },
    get flagsLeft() { return flagsLeft },
    get outcome() { return outcome },
  }
}
