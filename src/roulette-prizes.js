export const rouletteCost = 100

export const roulettePrizes = [
  { amount: 0, chance: 15, tier: 'common' },
  { amount: 150, chance: 5, tier: 'rare' },
  { amount: 50, chance: 15, tier: 'common' },
  { amount: 400, chance: 3, tier: 'epic' },
  { amount: 100, chance: 8, tier: 'rare' },
  { amount: 1500, chance: 1, tier: 'legendary' },
  { amount: 25, chance: 15, tier: 'common' },
  { amount: 250, chance: 4, tier: 'epic' },
  { amount: 50, chance: 15, tier: 'common' },
  { amount: 125, chance: 7, tier: 'rare' },
  { amount: 75, chance: 10, tier: 'common' },
  { amount: 500, chance: 2, tier: 'epic' },
]

export function drawRoulettePrize(random = Math.random) {
  let roll = random() * 100
  for (const [index, prize] of roulettePrizes.entries()) {
    roll -= prize.chance
    if (roll < 0) return index
  }
  return roulettePrizes.length - 1
}
