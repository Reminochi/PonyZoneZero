import clickFile from './assets/sounds/click.wav'
import musicFile from './assets/sounds/music.mp3'
import insufficientFile from './assets/sounds/not_enough_pulls.wav'
import searchFile from './assets/sounds/vinil_sound.wav'

const soundKey = 'pony-zone-zero.sound.v1'
const samples = { search: searchFile, flip: clickFile, insufficient: insufficientFile }

// Each note defines its offset, length, and starting and ending frequency.
const cues = {
  search: [[0, .18, 235, 415], [.1, .22, 420, 660]],
  flip: [[0, .11, 440, 210]],
  insufficient: [[0, .18, 210, 125]],
  S: [[0, .12, 523, 523], [.1, .18, 659, 659]],
  SSS: [[0, .13, 523, 523], [.09, .16, 659, 659], [.18, .26, 784, 1047]],
  memoryMatch: [[0, .1, 494, 494], [.075, .15, 740, 740]],
  memoryMiss: [[0, .16, 330, 190]],
  memoryReward: [[0, .13, 587, 587], [.095, .16, 740, 740], [.19, .24, 988, 988]],
  exchange: [[0, .1, 415, 415], [.085, .18, 622, 622]],
}

export function setupGameSounds(button) {
  const AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext
  const label = button.querySelector('span')
  const music = new Audio()
  const loadedSamples = new Map()
  const playingSamples = new Map()
  let enabled = false
  let context
  let output
  let ready
  let preferenceVersion = 0
  let musicPaused = false

  music.loop = true
  music.preload = 'none'
  music.volume = .16

  try {
    enabled = localStorage.getItem(soundKey) === 'on'
  } catch {
    // Sound can still be enabled for the current page.
  }

  function showPreference() {
    button.setAttribute('aria-pressed', String(enabled))
    label.textContent = enabled ? 'On' : 'Off'
    if (output) output.gain.value = enabled ? .22 : 0
  }

  function loadSample(cue) {
    if (!loadedSamples.has(cue)) {
      const load = fetch(samples[cue]).then(response => {
        if (!response.ok) throw new Error('Sound asset unavailable')
        return response.arrayBuffer()
      }).then(data => context.decodeAudioData(data)).catch(() => {
        loadedSamples.delete(cue)
        return null
      })
      loadedSamples.set(cue, load)
    }
    return loadedSamples.get(cue)
  }

  function unlock() {
    if (!AudioContext || !enabled) return
    try {
      if (!context) {
        context = new AudioContext()
        output = context.createGain()
        output.gain.value = .22
        output.connect(context.destination)
        for (const cue of Object.keys(samples)) loadSample(cue)
      }
      if (context.state !== 'running') ready = context.resume().catch(() => {})
    } catch {
      // The search and reveal can still run when audio is unavailable.
    }
  }

  async function play(cue, delay = 0) {
    if (!enabled || !context) return
    const version = preferenceVersion
    const [buffer] = await Promise.all([samples[cue] && loadSample(cue), ready])
    if (version !== preferenceVersion || !enabled || !output || context.state !== 'running') return

    const start = context.currentTime + delay
    if (buffer) {
      playingSamples.get(cue)?.stop()
      const source = context.createBufferSource()
      source.buffer = buffer
      source.connect(output)
      playingSamples.set(cue, source)
      source.addEventListener('ended', () => {
        if (playingSamples.get(cue) === source) playingSamples.delete(cue)
      })
      source.start(start)
      return
    }

    for (const [offset, duration, from, to] of cues[cue]) {
      const onset = start + offset
      const end = onset + duration
      const oscillator = context.createOscillator()
      const envelope = context.createGain()
      oscillator.type = 'triangle'
      oscillator.frequency.setValueAtTime(from, onset)
      oscillator.frequency.exponentialRampToValueAtTime(to, end)
      envelope.gain.setValueAtTime(0, onset)
      envelope.gain.linearRampToValueAtTime(.35, onset + .018)
      envelope.gain.exponentialRampToValueAtTime(.001, end)
      oscillator.connect(envelope).connect(output)
      oscillator.start(onset)
      oscillator.stop(end)
    }
  }

  function playMusic() {
    if (!AudioContext || !enabled || musicPaused || !music.paused) return
    if (!music.getAttribute('src')) music.src = musicFile
    music.play().catch(() => {})
  }

  function setMusicPaused(paused) {
    musicPaused = paused
    if (paused) music.pause()
    else if (music.getAttribute('src')) playMusic()
  }

  button.hidden = !AudioContext
  showPreference()
  document.addEventListener('click', playMusic)
  button.addEventListener('click', () => {
    enabled = !enabled
    preferenceVersion++
    showPreference()
    try {
      localStorage.setItem(soundKey, enabled ? 'on' : 'off')
    } catch {
      // Keep the setting active for the current page.
    }
    if (enabled) {
      unlock()
      play('flip')
    } else {
      music.pause()
      for (const source of playingSamples.values()) source.stop()
      playingSamples.clear()
    }
  })

  return { unlock, play, setMusicPaused, get enabled() { return enabled } }
}
