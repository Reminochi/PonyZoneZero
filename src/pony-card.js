import { characterArt } from './character-art.js'

export function createCardFace(pony, copies = 0, subtitle) {
  const face = document.createElement('span')
  face.className = 'pony-face'
  const portrait = characterArt(pony.id, 'portrait') ?? characterArt(pony.id, 'splash')
  if (portrait) {
    const image = document.createElement('img')
    image.src = portrait
    image.alt = ''
    face.append(image)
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
