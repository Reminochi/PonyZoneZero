import videoUrl from '../secret/AHAHAHAHA.mp4?url'

export function setupSecretPull(sounds) {
  const trigger = document.querySelector('#open-secret-pull')
  const dialog = document.querySelector('#secret-pull')
  const stage = document.querySelector('#secret-stage')
  const scene = document.querySelector('#secret-card-scene')
  const card = document.querySelector('#secret-card')
  const video = document.querySelector('#secret-video')
  const error = document.querySelector('#secret-video-error')
  const close = document.querySelector('#close-secret-pull')
  let wasFullscreen = false
  let revealNumber = 0

  function isFullscreen() {
    return Boolean(document.fullscreenElement && stage.contains(document.fullscreenElement))
  }

  function reset() {
    if (video.hidden) return
    revealNumber++
    wasFullscreen = false
    video.pause()
    video.removeAttribute('src')
    video.load()
    video.hidden = true
    scene.hidden = false
    error.hidden = true
    if (isFullscreen()) document.exitFullscreen().catch(() => {})
    sounds.setMusicPaused(false)
  }

  trigger.addEventListener('click', () => {
    if (dialog.open) return
    reset()
    dialog.showModal()
    card.focus()
  })

  card.addEventListener('click', () => {
    if (!dialog.open || !video.hidden) return
    const currentReveal = ++revealNumber
    scene.hidden = true
    video.hidden = false
    sounds.setMusicPaused(true)
    video.muted = !sounds.enabled
    video.src = videoUrl
    close.focus({ preventScroll: true })
    video.play().catch(() => {
      if (dialog.open && currentReveal === revealNumber) error.hidden = false
    })
    stage.requestFullscreen?.()?.then(() => {
      if (!dialog.open && isFullscreen()) document.exitFullscreen().catch(() => {})
    }).catch(() => {})
  })

  video.addEventListener('playing', () => { error.hidden = true })
  video.addEventListener('ended', () => dialog.close())
  video.addEventListener('error', () => {
    if (dialog.open && !video.hidden) error.hidden = false
  })
  document.addEventListener('fullscreenchange', () => {
    const fullscreen = isFullscreen()
    if (wasFullscreen && !fullscreen && dialog.open) dialog.close()
    wasFullscreen = fullscreen
  })
  dialog.addEventListener('close', () => {
    if (!dialog.open) reset()
  })
}
