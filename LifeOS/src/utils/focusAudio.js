/**
 * Web Audio API synthesized soundscapes & timer chime for LifeOS Focus.
 * Clearly labeled as synthesized soundscapes (no external audio files required).
 */

class FocusAudioEngine {
  constructor() {
    this.ctx = null
    this.masterGain = null
    this.activeNodes = []
    this.currentSound = null
    this.isPlaying = false
    this.volume = 0.5
  }

  isSupported() {
    return typeof window !== 'undefined' && Boolean(window.AudioContext || window.webkitAudioContext)
  }

  _ensureContext() {
    if (!this.isSupported()) return null
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      this.ctx = new AudioCtx()
      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.value = this.volume
      this.masterGain.connect(this.ctx.destination)
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  setVolume(val) {
    const clamped = Math.max(0, Math.min(1, Number(val) || 0))
    this.volume = clamped
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.05)
    }
  }

  _createNoiseBuffer(ctx, seconds = 3) {
    const bufferSize = ctx.sampleRate * seconds
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const output = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i += 1) {
      output[i] = Math.random() * 2 - 1
    }
    return buffer
  }

  stop() {
    this.activeNodes.forEach((node) => {
      try {
        if (typeof node.stop === 'function') node.stop()
        if (typeof node.disconnect === 'function') node.disconnect()
      } catch {
        // ignore already-stopped nodes
      }
    })
    this.activeNodes = []
    this.isPlaying = false
  }

  playSound(soundId) {
    const ctx = this._ensureContext()
    if (!ctx) return { ok: false, reason: 'Web Audio API is not supported in this browser.' }

    this.stop()
    this.currentSound = soundId

    try {
      if (soundId === 'river') {
        // Synthesized river flow (smoothly modulated mid-low water stream)
        const source = ctx.createBufferSource()
        source.buffer = this._createNoiseBuffer(ctx, 4)
        source.loop = true

        const filter = ctx.createBiquadFilter()
        filter.type = 'bandpass'
        filter.frequency.value = 620
        filter.Q.value = 0.9

        const lfo = ctx.createOscillator()
        lfo.type = 'sine'
        lfo.frequency.value = 0.25

        const lfoGain = ctx.createGain()
        lfoGain.gain.value = 180

        lfo.connect(lfoGain)
        lfoGain.connect(filter.frequency)

        const gain = ctx.createGain()
        gain.gain.value = 0.35

        source.connect(filter)
        filter.connect(gain)
        gain.connect(this.masterGain)
        source.start()
        lfo.start()
        this.activeNodes.push(source, filter, lfo, lfoGain, gain)
      } else if (soundId === 'rain') {
        const source = ctx.createBufferSource()
        source.buffer = this._createNoiseBuffer(ctx, 4)
        source.loop = true

        const bandpass = ctx.createBiquadFilter()
        bandpass.type = 'bandpass'
        bandpass.frequency.value = 1100
        bandpass.Q.value = 0.7

        const highpass = ctx.createBiquadFilter()
        highpass.type = 'highpass'
        highpass.frequency.value = 350

        const gain = ctx.createGain()
        gain.gain.value = 0.45

        source.connect(highpass)
        highpass.connect(bandpass)
        bandpass.connect(gain)
        gain.connect(this.masterGain)
        source.start()
        this.activeNodes.push(source, highpass, bandpass, gain)
      } else if (soundId === 'forest' || soundId === 'nature') {
        // Gentle forest breeze using modulated low-pass filtered noise
        const source = ctx.createBufferSource()
        source.buffer = this._createNoiseBuffer(ctx, 4)
        source.loop = true

        const filter = ctx.createBiquadFilter()
        filter.type = 'lowpass'
        filter.frequency.value = 420

        const lfo = ctx.createOscillator()
        lfo.type = 'sine'
        lfo.frequency.value = 0.12

        const lfoGain = ctx.createGain()
        lfoGain.gain.value = 240

        lfo.connect(lfoGain)
        lfoGain.connect(filter.frequency)

        const gain = ctx.createGain()
        gain.gain.value = 0.4

        source.connect(filter)
        filter.connect(gain)
        gain.connect(this.masterGain)

        source.start()
        lfo.start()
        this.activeNodes.push(source, filter, lfo, lfoGain, gain)
      } else if (soundId === 'wind' || soundId === 'ambient') {
        // Synthesized air & wind flow (soft sweeping airy filter)
        const source = ctx.createBufferSource()
        source.buffer = this._createNoiseBuffer(ctx, 4)
        source.loop = true

        const filter = ctx.createBiquadFilter()
        filter.type = 'lowpass'
        filter.frequency.value = 780

        const lfo = ctx.createOscillator()
        lfo.type = 'sine'
        lfo.frequency.value = 0.08

        const lfoGain = ctx.createGain()
        lfoGain.gain.value = 360

        lfo.connect(lfoGain)
        lfoGain.connect(filter.frequency)

        const gain = ctx.createGain()
        gain.gain.value = 0.32

        source.connect(filter)
        filter.connect(gain)
        gain.connect(this.masterGain)
        source.start()
        lfo.start()
        this.activeNodes.push(source, filter, lfo, lfoGain, gain)
      } else {
        return { ok: false, reason: 'Unknown soundscape.' }
      }

      this.isPlaying = true
      return { ok: true }
    } catch (err) {
      this.stop()
      return { ok: false, reason: err?.message || 'Unable to start audio playback.' }
    }
  }

  playCompletionChime() {
    const ctx = this._ensureContext()
    if (!ctx) return false
    try {
      const now = ctx.currentTime
      const notes = [523.25, 659.25, 783.99] // C5, E5, G5
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, now + i * 0.14)
        gain.gain.setValueAtTime(0.001, now + i * 0.14)
        gain.gain.exponentialRampToValueAtTime(0.22, now + i * 0.14 + 0.03)
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.55)
        osc.connect(gain)
        gain.connect(this.masterGain)
        osc.start(now + i * 0.14)
        osc.stop(now + i * 0.14 + 0.6)
      })
      return true
    } catch {
      return false
    }
  }

  dispose() {
    this.stop()
    if (this.ctx) {
      this.ctx.close().catch(() => {})
      this.ctx = null
      this.masterGain = null
    }
  }
}

export const focusAudio = new FocusAudioEngine()
