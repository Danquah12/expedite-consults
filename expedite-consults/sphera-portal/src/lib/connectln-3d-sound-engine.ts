"use client"

/**
 * ConnectLn 3D Soundscape Synthesizer (Pure Web Audio API — Zero External Audio Bloat)
 * Every profession 3D model and 3D MEP blueprint gets its own distinct, musical,
 * real-time synthesized soundscape (heartbeat pulse for Cardiology, 800V inverter
 * hum for EV Mechanics, TIG arc shimmer for Welders, jet turbine spool for Pilots,
 * cyberpunk data arpeggio for Cybersecurity/Data Centers, wood marimba for Carpentry, etc.).
 */

export type SoundscapeProfileId =
  | "welder_arc"
  | "timber_joint"
  | "ev_motor"
  | "surgical_arm"
  | "cardiac_heart"
  | "icu_telemetry"
  | "dental_arch"
  | "switchgear_bus"
  | "hydronic_pipe"
  | "bridge_truss"
  | "parametric_dome"
  | "cnc_impeller"
  | "jet_turbine"
  | "cyber_topology"
  | "wind_vortex"
  | "culinary_thermal"
  | "mep_blueprint"

export interface SoundscapeMeta {
  id: SoundscapeProfileId
  label: string
  tagline: string
}

export const SOUNDSCAPE_LABELS: Record<SoundscapeProfileId, SoundscapeMeta> = {
  welder_arc: { id: "welder_arc", label: "TIG Arc Pulse", tagline: "Transformer hum & electric spark shimmer" },
  timber_joint: { id: "timber_joint", label: "Timber Marimba", tagline: "Warm acoustic cedar resonance" },
  ev_motor: { id: "ev_motor", label: "800V EV Inverter", tagline: "Futuristic stator harmonic sweep" },
  surgical_arm: { id: "surgical_arm", label: "Precision Servo", tagline: "Robotic harmonic & sterile crystal tone" },
  cardiac_heart: { id: "cardiac_heart", label: "Cardiac Lub-Dub", tagline: "Deep systolic heartbeat & Doppler chime" },
  icu_telemetry: { id: "icu_telemetry", label: "ICU Telemetry", tagline: "Calm 68-BPM clinical monitor & warm pad" },
  dental_arch: { id: "dental_arch", label: "3D Laser Scan", tagline: "Ultrasonic crystal scan & chime" },
  switchgear_bus: { id: "switchgear_bus", label: "3-Phase 480V", tagline: "Balanced 60Hz/120Hz/180Hz switchgear chord" },
  hydronic_pipe: { id: "hydronic_pipe", label: "Hydronic Flow", tagline: "Filtered pressurized water & copper tone" },
  bridge_truss: { id: "bridge_truss", label: "Cable Harmonics", tagline: "Deep suspension steel resonance" },
  parametric_dome: { id: "parametric_dome", label: "Spatial Cathedral", tagline: "Lush architectural BIM ambient chord" },
  cnc_impeller: { id: "cnc_impeller", label: "5-Axis Spindle", tagline: "Precision turbine harmonic whirl" },
  jet_turbine: { id: "jet_turbine", label: "Jet Spool Audio", tagline: "High-bypass turbine hum & airflow" },
  cyber_topology: { id: "cyber_topology", label: "Cyber SOC Pulse", tagline: "Sonar radar ping & quantum synth arpeggio" },
  wind_vortex: { id: "wind_vortex", label: "Aeolian Vortex", tagline: "Sweeping wind turbine & solar shimmer" },
  culinary_thermal: { id: "culinary_thermal", label: "Thermal Acoustic", tagline: "Warm hearth crackle & acoustic bell" },
  mep_blueprint: { id: "mep_blueprint", label: "7-Agent Swarm", tagline: "Live CAD coordination pings & spatial drone" },
}

export function resolveSoundscapeForShell(shellOrId: string): SoundscapeProfileId {
  if (shellOrId in SOUNDSCAPE_LABELS) return shellOrId as SoundscapeProfileId
  const s = shellOrId.toLowerCase()
  if (s.includes("cardiac") || s.includes("heart")) return "cardiac_heart"
  if (s.includes("icu") || s.includes("hospital") || s.includes("nurse")) return "icu_telemetry"
  if (s.includes("surg")) return "surgical_arm"
  if (s.includes("dental")) return "dental_arch"
  if (s.includes("weld")) return "welder_arc"
  if (s.includes("timber") || s.includes("carpenter") || s.includes("residence")) return "timber_joint"
  if (s.includes("ev") || s.includes("auto") || s.includes("mechanic")) return "ev_motor"
  if (s.includes("switch") || s.includes("electric") || s.includes("power")) return "switchgear_bus"
  if (s.includes("hydronic") || s.includes("plumb") || s.includes("hvac") || s.includes("resort")) return "hydronic_pipe"
  if (s.includes("bridge") || s.includes("supertall") || s.includes("metro") || s.includes("tunnel")) return "bridge_truss"
  if (s.includes("hangar") || s.includes("aviation") || s.includes("pilot") || s.includes("jet")) return "jet_turbine"
  if (s.includes("data") || s.includes("cyber") || s.includes("soc")) return "cyber_topology"
  if (s.includes("solar") || s.includes("wind") || s.includes("microgrid")) return "wind_vortex"
  if (s.includes("cnc") || s.includes("fab") || s.includes("cleanroom") || s.includes("biopharma")) return "cnc_impeller"
  if (s.includes("chef") || s.includes("culinary") || s.includes("restaurant")) return "culinary_thermal"
  if (s.includes("dome") || s.includes("architect") || s.includes("science")) return "parametric_dome"
  return "mep_blueprint"
}

export class ConnectLn3DSoundController {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private stopTimer: number | null = null
  private activeNodes: AudioNode[] = []
  private currentProfile: SoundscapeProfileId | null = null
  private noiseBuffer: AudioBuffer | null = null

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return null
    if (!this.ctx) {
      this.ctx = new AudioCtx()
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {})
    }
    if (!this.noiseBuffer && this.ctx) {
      const len = this.ctx.sampleRate * 2
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate)
      const data = buf.getChannelData(0)
      let lastOut = 0
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1
        data[i] = (lastOut + 0.04 * white) / 1.04
        lastOut = data[i]
      }
      this.noiseBuffer = buf
    }
    return this.ctx
  }

  public stop(): void {
    if (this.stopTimer !== null) {
      window.clearInterval(this.stopTimer)
      this.stopTimer = null
    }
    const ctx = this.ctx
    if (this.masterGain && ctx) {
      try {
        this.masterGain.gain.cancelScheduledValues(ctx.currentTime)
        this.masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08)
      } catch {}
    }
    const nodesToClean = this.activeNodes
    this.activeNodes = []
    this.currentProfile = null
    setTimeout(() => {
      for (const n of nodesToClean) {
        try {
          if ("stop" in n && typeof (n as OscillatorNode).stop === "function") {
            ;(n as OscillatorNode).stop()
          }
          n.disconnect()
        } catch {}
      }
    }, 180)
  }

  public isPlaying(): boolean {
    return this.currentProfile !== null
  }

  public start(profileId: SoundscapeProfileId): void {
    if (this.currentProfile === profileId) return
    this.stop()
    const ctx = this.ensureContext()
    if (!ctx) return

    this.currentProfile = profileId
    const master = ctx.createGain()
    master.gain.setValueAtTime(0.001, ctx.currentTime)
    master.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + 0.45)
    master.connect(ctx.destination)
    this.masterGain = master
    this.activeNodes.push(master)

    const addDrone = (freqs: number[], type: OscillatorType, vol: number, lfoRate = 0.25) => {
      const filter = ctx.createBiquadFilter()
      filter.type = "lowpass"
      filter.frequency.value = 1100
      filter.connect(master)
      this.activeNodes.push(filter)

      const lfo = ctx.createOscillator()
      const lfoGain = ctx.createGain()
      lfo.frequency.value = lfoRate
      lfoGain.gain.value = 260
      lfo.connect(lfoGain)
      lfoGain.connect(filter.frequency)
      lfo.start()
      this.activeNodes.push(lfo, lfoGain)

      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator()
        const g = ctx.createGain()
        osc.type = type
        osc.frequency.value = f
        g.gain.value = vol / Math.max(1, freqs.length) * (idx === 0 ? 1.2 : 0.85)
        osc.connect(g)
        g.connect(filter)
        osc.start()
        this.activeNodes.push(osc, g)
      })
    }

    const addFilteredNoise = (centerHz: number, q: number, vol: number, sweepRate = 0.3) => {
      if (!this.noiseBuffer) return
      const src = ctx.createBufferSource()
      src.buffer = this.noiseBuffer
      src.loop = true
      const bp = ctx.createBiquadFilter()
      bp.type = "bandpass"
      bp.frequency.value = centerHz
      bp.Q.value = q
      const g = ctx.createGain()
      g.gain.value = vol

      const lfo = ctx.createOscillator()
      const lfoG = ctx.createGain()
      lfo.frequency.value = sweepRate
      lfoG.gain.value = centerHz * 0.32
      lfo.connect(lfoG)
      lfoG.connect(bp.frequency)
      lfo.start()

      src.connect(bp)
      bp.connect(g)
      g.connect(master)
      src.start()
      this.activeNodes.push(src, bp, g, lfo, lfoG)
    }

    const ping = (freq: number, durSec: number, vol: number, type: OscillatorType = "sine", delay = 0) => {
      if (!this.ctx || !this.masterGain) return
      const now = this.ctx.currentTime + delay
      const osc = this.ctx.createOscillator()
      const g = this.ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(freq, now)
      g.gain.setValueAtTime(0.0001, now)
      g.gain.exponentialRampToValueAtTime(vol, now + 0.015)
      g.gain.exponentialRampToValueAtTime(0.0001, now + durSec)
      osc.connect(g)
      g.connect(this.masterGain)
      osc.start(now)
      osc.stop(now + durSec + 0.04)
    }

    let step = 0

    switch (profileId) {
      case "cardiac_heart": {
        addDrone([110, 164.81, 220], "sine", 0.22, 0.2)
        const beat = () => {
          // Realistic systolic double beat "lub-dub"
          ping(62, 0.16, 0.55, "sine", 0)
          ping(54, 0.2, 0.42, "sine", 0.22)
          if (step % 2 === 0) ping(659.25, 0.35, 0.12, "triangle", 0.04)
          step++
        }
        beat()
        this.stopTimer = window.setInterval(beat, 920)
        break
      }
      case "icu_telemetry": {
        addDrone([174.61, 261.63, 349.23], "sine", 0.26, 0.15)
        const beep = () => {
          ping(880, 0.14, 0.22, "sine", 0)
          if (step % 4 === 0) ping(523.25, 0.65, 0.16, "triangle", 0.18)
          step++
        }
        beep()
        this.stopTimer = window.setInterval(beep, 880)
        break
      }
      case "ev_motor": {
        addDrone([98, 196, 293.66, 440], "sawtooth", 0.18, 0.8)
        const sweep = () => {
          const notes = [293.66, 369.99, 440, 587.33, 659.25]
          ping(notes[step % notes.length], 0.38, 0.2, "triangle")
          step++
        }
        sweep()
        this.stopTimer = window.setInterval(sweep, 420)
        break
      }
      case "welder_arc": {
        addDrone([60, 120, 180], "sawtooth", 0.22, 1.4)
        addFilteredNoise(2200, 3.2, 0.28, 3.5)
        const spark = () => {
          ping(1400 + (step % 5) * 320, 0.08, 0.16, "square")
          step++
        }
        this.stopTimer = window.setInterval(spark, 340)
        break
      }
      case "timber_joint": {
        addDrone([146.83, 220], "sine", 0.2, 0.2)
        const notes = [293.66, 329.63, 440, 587.33, 440, 369.99]
        const knock = () => {
          ping(notes[step % notes.length], 0.28, 0.32, "triangle")
          step++
        }
        knock()
        this.stopTimer = window.setInterval(knock, 480)
        break
      }
      case "switchgear_bus": {
        addDrone([60, 120, 240, 360], "triangle", 0.28, 0.4)
        const relay = () => {
          ping(480, 0.09, 0.2, "square")
          ping(720, 0.14, 0.14, "sine", 0.12)
          step++
        }
        relay()
        this.stopTimer = window.setInterval(relay, 760)
        break
      }
      case "hydronic_pipe": {
        addFilteredNoise(540, 2.0, 0.36, 0.45)
        addDrone([130.81, 196, 261.63], "sine", 0.22, 0.25)
        const drop = () => {
          ping(523.25 + (step % 3) * 130, 0.3, 0.18, "sine")
          step++
        }
        this.stopTimer = window.setInterval(drop, 680)
        break
      }
      case "jet_turbine": {
        addFilteredNoise(920, 1.6, 0.35, 0.35)
        addDrone([110, 220, 330, 660], "triangle", 0.22, 0.55)
        break
      }
      case "cyber_topology": {
        addDrone([73.42, 146.83, 220], "triangle", 0.22, 0.4)
        const arp = [440, 523.25, 659.25, 880, 659.25, 587.33]
        const pulse = () => {
          ping(arp[step % arp.length], 0.24, 0.22, "sine")
          if (step % 4 === 0) ping(1318.5, 0.4, 0.12, "triangle", 0.08)
          step++
        }
        pulse()
        this.stopTimer = window.setInterval(pulse, 320)
        break
      }
      case "wind_vortex": {
        addFilteredNoise(380, 1.4, 0.4, 0.22)
        addDrone([146.83, 293.66, 440], "sine", 0.24, 0.18)
        break
      }
      case "bridge_truss": {
        addDrone([82.41, 123.47, 164.81, 246.94], "triangle", 0.3, 0.16)
        const chime = () => {
          ping(329.63, 0.9, 0.16, "sine")
          step++
        }
        chime()
        this.stopTimer = window.setInterval(chime, 1400)
        break
      }
      case "cnc_impeller": {
        addDrone([164.81, 329.63, 493.88], "sawtooth", 0.16, 1.2)
        const tick = () => {
          ping(660 + (step % 6) * 80, 0.12, 0.18, "triangle")
          step++
        }
        tick()
        this.stopTimer = window.setInterval(tick, 280)
        break
      }
      case "dental_arch":
      case "surgical_arm": {
        addDrone([220, 329.63, 440], "sine", 0.24, 0.22)
        const scan = () => {
          ping(987.77, 0.25, 0.16, "sine")
          ping(1318.51, 0.35, 0.12, "sine", 0.16)
          step++
        }
        scan()
        this.stopTimer = window.setInterval(scan, 950)
        break
      }
      case "culinary_thermal": {
        addFilteredNoise(1800, 1.8, 0.22, 1.8)
        addDrone([130.81, 164.81, 196, 246.94], "sine", 0.22, 0.25)
        const bell = () => {
          const notes = [392, 493.88, 587.33, 659.25]
          ping(notes[step % notes.length], 0.45, 0.2, "triangle")
          step++
        }
        bell()
        this.stopTimer = window.setInterval(bell, 620)
        break
      }
      case "parametric_dome":
      case "mep_blueprint":
      default: {
        addDrone([146.83, 220, 293.66, 369.99], "sine", 0.28, 0.2)
        const notes = [587.33, 440, 659.25, 739.99, 587.33]
        const pingAgent = () => {
          ping(notes[step % notes.length], 0.35, 0.18, "sine")
          step++
        }
        pingAgent()
        this.stopTimer = window.setInterval(pingAgent, 540)
        break
      }
    }
  }
}
