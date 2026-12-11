function createFogTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 320
  canvas.height = 192
  const fog = canvas.getContext('2d')
  const grid = document.createElement('canvas')
  const noise = grid.getContext('2d')
  if (!fog || !noise) return

  fog.fillRect(0, 0, canvas.width, canvas.height)
  fog.imageSmoothingQuality = 'high'
  fog.globalCompositeOperation = 'lighter'
  const gridAspect = Math.max(.65, Math.min(2.4, innerHeight / innerWidth))

  // Layer coarse and fine noise so each bank has soft, uneven wisps.
  for (const [size, weight] of [[5, .48], [10, .27], [23, .16], [43, .09]]) {
    grid.width = size
    grid.height = Math.ceil(size * gridAspect)
    const tile = noise.createImageData(grid.width, grid.height)
    for (let i = 0; i < tile.data.length; i += 4) {
      tile.data[i] = tile.data[i + 1] = tile.data[i + 2] = Math.random() * 255
      tile.data[i + 3] = 255
    }
    noise.putImageData(tile, 0, 0)
    fog.globalAlpha = weight
    fog.drawImage(grid, 0, 0, canvas.width, canvas.height)
  }

  const texture = fog.getImageData(0, 0, canvas.width, canvas.height)
  for (let i = 0; i < texture.data.length; i += 4) {
    const density = Math.max(0, Math.min(1, (texture.data[i] - 42) / 121))
    const light = 76 + density * 104
    texture.data[i] = light
    texture.data[i + 1] = light + 10
    texture.data[i + 2] = light + 25
    texture.data[i + 3] = 255 * density ** 2
  }
  fog.putImageData(texture, 0, 0)
  return canvas.toDataURL()
}

export function playSiteIntro(portrait) {
  const root = document.documentElement
  if (!root.hasAttribute('data-site-opening')) return
  root.removeAttribute('data-site-opening')
  if ((location.hash && location.hash !== '#signal-search') ||
    !matchMedia('(prefers-reduced-motion: no-preference)').matches) return

  const intro = document.querySelector('#site-intro')
  const fog = intro.querySelector('.site-intro-fog')
  const texture = createFogTexture()
  if (texture) fog.style.setProperty('--fog-texture', `url("${texture}")`)
  intro.showModal()

  function finish() {
    if (intro.open) intro.close()
  }

  function disperse() {
    clearTimeout(wait)
    if (!intro.open || intro.hasAttribute('data-dispersing')) return
    intro.setAttribute('data-dispersing', '')
    const [animation] = fog.getAnimations()
    if (animation) animation.finished.then(finish, finish)
    else finish()
  }

  const wait = setTimeout(disperse, 320)
  portrait.decode().then(disperse, disperse)
  window.addEventListener('hashchange', finish)
  intro.addEventListener('click', event => {
    if (event.target === intro) finish()
  })
  intro.addEventListener('close', () => {
    clearTimeout(wait)
    window.removeEventListener('hashchange', finish)
    fog.style.removeProperty('--fog-texture')
  }, { once: true })
}
