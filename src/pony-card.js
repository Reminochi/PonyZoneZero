import { characterArt } from './character-art.js'

// Face center and visible height as percentages of the source portrait.
const headFraming = {
  'alice': [37, 24, 46],
  'anby': [36, 23, 53],
  'anby-soldier-0': [24, 24, 45],
  'aria': [62, 22, 45],
  'astra-yao': [62, 20, 43],
  'burnice': [61, 22, 47],
  'caesar': [27, 23, 51],
  'cissia': [37, 29, 55],
  'claret': [59, 28, 55],
  'corin': [71, 25, 53],
  'dialyn': [63, 33, 57],
  'ellen': [26, 24, 43],
  'evelyn': [67, 21, 40],
  'grace': [65, 25, 45],
  'jane-doe': [42, 24, 41],
  'ju-fufu': [30, 39, 63],
  'kafka': [70, 24, 44],
  'koleda': [65, 30, 55],
  'lucia': [43, 24, 52],
  'lucy': [76, 23, 47],
  'miyabi': [73, 27, 48],
  'nangong-yu': [50, 29, 44],
  'nekomata': [65, 24, 49],
  'nicole': [65, 28, 52],
  'norma': [71, 39, 56],
  'orphie-magus': [40, 30, 64],
  'phoenix': [29, 30, 61],
  'piper': [68, 30, 52],
  'promeia': [34, 32, 57],
  'pulchra': [80, 25, 52],
  'qingyi': [67, 33, 59],
  'remielle': [67, 22, 43],
  'rina': [64, 31, 47],
  'robin': [59, 26, 45],
  'roxy': [61, 28, 60],
  'seed': [46, 24, 60],
  'sigrid': [32, 26, 50],
  'soldier-11': [36, 31, 53],
  'soukaku': [65, 30, 48],
  'sunbringer': [65, 25, 41],
  'sunna': [37, 24, 49],
  'trigger': [30, 24, 56],
  'velina': [55, 24, 50],
  'vivian': [31, 43, 39],
  'yanagi': [28, 24, 45],
  'ye-shunguang': [33, 20, 42],
  'yidhari': [55, 24, 54],
  'yixuan': [68, 24, 43],
  'yuzuha': [53, 30, 55],
  'zhao': [29, 48, 65],
  'zhu-yuan': [75, 23, 49],
}

export function createPonyPortrait(pony, closeUp = false) {
  const portrait = characterArt(pony.id, 'portrait') ?? characterArt(pony.id, 'splash')
  if (!portrait) return

  const image = document.createElement('img')
  image.src = portrait
  image.alt = ''
  const framing = closeUp && headFraming[pony.id]
  if (framing) {
    const [x, y, height] = framing
    image.style.setProperty('--face-x', `-${x}%`)
    image.style.setProperty('--face-y', `-${y}%`)
    image.style.setProperty('--face-scale', `${Math.round(10000 / height)}%`)
  }
  return image
}

export function createCardFace(pony, { copies = 0, subtitle, closeUp = false } = {}) {
  const face = document.createElement('span')
  face.className = 'pony-face'
  const portrait = createPonyPortrait(pony, closeUp)
  if (portrait) {
    const art = document.createElement('span')
    art.className = closeUp ? 'card-art portrait-closeup' : 'card-art'
    art.append(portrait)
    face.append(art)
  }
  const caption = document.createElement('span')
  caption.className = 'card-caption'
  const name = document.createElement('strong')
  const description = document.createElement('span')
  name.textContent = pony.name
  description.textContent = subtitle ?? (copies ? `${pony.rank}-Rank · ×${copies}` : `${pony.rank}-Rank`)
  caption.append(name, description)
  face.append(caption)
  return face
}
