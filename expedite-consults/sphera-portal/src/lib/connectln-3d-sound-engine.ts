"use client"

/**
 * ConnectLn Natural 3D Soundscape Engine (Pure Web Audio Organic Foley & Acoustic Synthesis)
 *
 * Replaces harsh electronic/beepy oscillators with warm, natural, real-world foley
 * and organic ambient acoustics tailored to each profession's 3D model:
 *  - Doctors / Cardiology: realistic warm stethoscope lub-dub heartbeat & calm breath
 *  - Nurses / ICU: soft natural room air & gentle warm wooden acoustic pulse
 *  - Carpenters / Timber: natural woodshop hand-plane swish & warm cedar knock
 *  - Auto / EV Mechanics: smooth pneumatic air-wrench whisper & quiet electric drivetrain purr
 *  - Structural Welders: realistic soft electric arc crackle & warm shop ambiance
 *  - Plumbers / HVAC: natural flowing water stream & gentle pressurized pipe rush
 *  - Pilots / Aviation: natural smooth cabin airflow & distant jet breeze
 *  - Renewable Energy / Wind: natural outdoor wind gusting gently across turbine blades
 *  - Executive Chefs: natural warm pan sizzle & rhythmic wooden cutting-board tap
 *  - Electricians / Architects / Civil / Cyber / CNC: warm natural acoustic ambience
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
  welder_arc: { id: "welder_arc", label: "Weld Shop Crackle", tagline: "Natural TIG arc crackle & warm steel shop air" },
  timber_joint: { id: "timber_joint", label: "Woodshop Saw & Cedar", tagline: "Natural hand-plane swish & warm cedar wood knock" },
  ev_motor: { id: "ev_motor", label: "EV Bay & Smooth Purr", tagline: "Quiet electric drivetrain breeze & pneumatic air" },
  surgical_arm: { id: "surgical_arm", label: "Cleanroom Air & Calm", tagline: "Soft laminar airflow & gentle organic acoustic pulse" },
  cardiac_heart: { id: "cardiac_heart", label: "Stethoscope Heartbeat", tagline: "Natural warm lub-dub heartbeat & soft clinical room" },
  icu_telemetry: { id: "icu_telemetry", label: "Calm Ward Breeze", tagline: "Gentle bedside airflow & soft acoustic heartbeat" },
  dental_arch: { id: "dental_arch", label: "Gentle Air Flow", tagline: "Soft natural mist & calm clinic ambiance" },
  switchgear_bus: { id: "switchgear_bus", label: "Substation Warm Hum", tagline: "Natural low transformer room warmth & soft breeze" },
  hydronic_pipe: { id: "hydronic_pipe", label: "Flowing Water Stream", tagline: "Natural rushing water & soft copper pipe resonance" },
  bridge_truss: { id: "bridge_truss", label: "Open Air Bridge Wind", tagline: "Natural canyon wind & gentle suspension air rush" },
  parametric_dome: { id: "parametric_dome", label: "Natural Atrium Air", tagline: "Warm open architectural hall breeze & soft acoustic tone" },
  cnc_impeller: { id: "cnc_impeller", label: "Coolant & Smooth Spin", tagline: "Soft machining airflow & gentle coolant mist" },
  jet_turbine: { id: "jet_turbine", label: "Sky Airflow & Cabin", tagline: "Natural high-altitude jet stream & cabin breeze" },
  cyber_topology: { id: "cyber_topology", label: "Quiet Server Breeze", tagline: "Soft cooling airflow & gentle natural raindrop taps" },
  wind_vortex: { id: "wind_vortex", label: "Natural Wind Breeze", tagline: "Sweeping outdoor meadow wind & soft blade whoosh" },
  culinary_thermal: { id: "culinary_thermal", label: "Kitchen Sizzle & Wood", tagline: "Natural pan sear sizzle & wooden board rhythm" },
  mep_blueprint: { id: "mep_blueprint", label: "Studio Natural Air", tagline: "Soft architectural room breeze & gentle warm wooden taps" },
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
  private pinkNoiseBuffer: AudioBuffer | null = null
  private brownNoiseBuffer: AudioBuffer | null = null
  private crackleBuffer: AudioBuffer | null = null

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return null
    if (!this.ctx) {
      this.ctx = new AudioCtx()
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {})
    }
    const sr = this.ctx.sampleRate

    // 1. Natural Pink Noise (organic rain, water, airflow, foliage wind)
    if (!this.pinkNoiseBuffer) {
      const len = sr * 4
      const buf = this.ctx.createBuffer(2, len, sr)
      for (let ch = 0; ch < 2; ch++) {
        const out = buf.getChannelData(ch)
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1
          b0 = 0.99886 * b0 + white * 0.0555179
          b1 = 0.99332 * b1 + white * 0.0750759
          b2 = 0.96900 * b2 + white * 0.1538520
          b3 = 0.86650 * b3 + white * 0.3104856
          b4 = 0.55000 * b4 + white * 0.5329522
          b5 = -0.7616 * b5 - white * 0.0168980
          out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045
          b6 = white * 0.115926
        }
      }
      this.pinkNoiseBuffer = buf
    }

    // 2. Natural Brown Noise (warm deep wind, cabin air, rushing water body)
    if (!this.brownNoiseBuffer) {
      const len = sr * 4
      const buf = this.ctx.createBuffer(2, len, sr)
      for (let ch = 0; ch < 2; ch++) {
        const out = buf.getChannelData(ch)
        let last = 0
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1
          last = (last + 0.02 * white) / 1.02
          out[i] = last * 1.8
        }
      }
      this.brownNoiseBuffer = buf
    }

    // 3. Organic Micro-Crackle Buffer (natural hearth fire, pan sizzle, soft weld sparks)
    if (!this.crackleBuffer) {
      const len = sr * 3
      const buf = this.ctx.createBuffer(2, len, sr)
      for (let ch = 0; ch < 2; ch++) {
        const out = buf.getChannelData(ch)
        for (let i = 0; i < len; i++) {
          const r = Math.random()
          out[i] = r > 0.9965 ? (Math.random() * 2 - 1) * 0.85 : (Math.random() * 2 - 1) * 0.025
        }
      }
      this.crackleBuffer = buf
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
        this.masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12)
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
    }, 240)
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
    master.gain.exponentialRampToValueAtTime(0.32, ctx.currentTime + 0.65)
    master.connect(ctx.destination)
    this.masterGain = master
    this.activeNodes.push(master)

    const addNaturalBed = (
      kind: "pink" | "brown" | "crackle",
      filterType: BiquadFilterType,
      freqHz: number,
      q: number,
      vol: number,
      breathRateHz = 0.14,
      breathDepthHz = 120
    ) => {
      const buffer =
        kind === "brown"
          ? this.brownNoiseBuffer
          : kind === "crackle"
            ? this.crackleBuffer
            : this.pinkNoiseBuffer
      if (!buffer) return
      const src = ctx.createBufferSource()
      src.buffer = buffer
      src.loop = true
      const filt = ctx.createBiquadFilter()
      filt.type = filterType
      filt.frequency.value = freqHz
      filt.Q.value = q
      const g = ctx.createGain()
      g.gain.value = vol

      if (breathRateHz > 0 && breathDepthHz > 0) {
        const lfo = ctx.createOscillator()
        const lfoG = ctx.createGain()
        lfo.type = "sine"
        lfo.frequency.value = breathRateHz
        lfoG.gain.value = breathDepthHz
        lfo.connect(lfoG)
        lfoG.connect(filt.frequency)
        lfo.start()
        this.activeNodes.push(lfo, lfoG)
      }

      src.connect(filt)
      filt.connect(g)
      g.connect(master)
      src.start()
      this.activeNodes.push(src, filt, g)
    }

    // Soft organic warm body thump (e.g. real stethoscope heartbeat or wooden knock)
    const playWarmThump = (startHz: number, endHz: number, durSec: number, vol: number, delay = 0) => {
      if (!this.ctx || !this.masterGain) return
      const now = this.ctx.currentTime + delay
      const osc = this.ctx.createOscillator()
      const filt = this.ctx.createBiquadFilter()
      const g = this.ctx.createGain()
      osc.type = "sine"
      osc.frequency.setValueAtTime(startHz, now)
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, endHz), now + durSec)
      filt.type = "lowpass"
      filt.frequency.value = Math.max(160, startHz * 2.2)
      g.gain.setValueAtTime(0.0001, now)
      g.gain.linearRampToValueAtTime(vol, now + 0.018)
      g.gain.exponentialRampToValueAtTime(0.0001, now + durSec)
      osc.connect(filt)
      filt.connect(g)
      g.connect(this.masterGain)
      osc.start(now)
      osc.stop(now + durSec + 0.05)
    }

    // Natural filtered noise burst (e.g. wood hand-plane swish, pneumatic hiss, knife tap, water splash)
    const playFoleyBurst = (centerHz: number, q: number, durSec: number, vol: number, delay = 0) => {
      if (!this.ctx || !this.masterGain || !this.pinkNoiseBuffer) return
      const now = this.ctx.currentTime + delay
      const src = this.ctx.createBufferSource()
      src.buffer = this.pinkNoiseBuffer
      const filt = this.ctx.createBiquadFilter()
      filt.type = "bandpass"
      filt.frequency.setValueAtTime(centerHz, now)
      filt.frequency.exponentialRampToValueAtTime(centerHz * 0.72, now + durSec)
      filt.Q.value = q
      const g = this.ctx.createGain()
      g.gain.setValueAtTime(0.0001, now)
      g.gain.linearRampToValueAtTime(vol, now + Math.min(0.04, durSec * 0.25))
      g.gain.exponentialRampToValueAtTime(0.0001, now + durSec)
      src.connect(filt)
      filt.connect(g)
      g.connect(this.masterGain)
      src.start(now, Math.random() * 1.5, durSec + 0.05)
    }

    // Natural warm wooden/acoustic plucked resonance (no harsh synth edge)
    const playAcousticPluck = (freqHz: number, durSec: number, vol: number, delay = 0) => {
      if (!this.ctx || !this.masterGain) return
      const now = this.ctx.currentTime + delay
      const osc = this.ctx.createOscillator()
      const filt = this.ctx.createBiquadFilter()
      const g = this.ctx.createGain()
      osc.type = "triangle"
      osc.frequency.setValueAtTime(freqHz, now)
      filt.type = "lowpass"
      filt.frequency.setValueAtTime(freqHz * 3.2, now)
      filt.frequency.exponentialRampToValueAtTime(freqHz * 1.1, now + durSec)
      g.gain.setValueAtTime(0.0001, now)
      g.gain.linearRampToValueAtTime(vol, now + 0.012)
      g.gain.exponentialRampToValueAtTime(0.0001, now + durSec)
      osc.connect(filt)
      filt.connect(g)
      g.connect(this.masterGain)
      osc.start(now)
      osc.stop(now + durSec + 0.05)
    }

    let step = 0

    switch (profileId) {
      case "cardiac_heart": {
        // Warm quiet room air + authentic stethoscope lub-dub heartbeat (65 BPM)
        addNaturalBed("brown", "lowpass", 180, 0.7, 0.22, 0.18, 45)
        const beat = () => {
          playWarmThump(72, 36, 0.17, 0.65, 0)
          playWarmThump(58, 32, 0.21, 0.48, 0.24)
          step++
        }
        beat()
        this.stopTimer = window.setInterval(beat, 940)
        break
      }
      case "icu_telemetry": {
        // Gentle clinical airflow + calm muffled breathing & soft distant wooden chime
        addNaturalBed("pink", "lowpass", 360, 0.8, 0.24, 0.16, 110)
        const breath = () => {
          playWarmThump(64, 38, 0.18, 0.34, 0)
          if (step % 2 === 0) playAcousticPluck(392.0, 0.85, 0.1, 0.15)
          step++
        }
        breath()
        this.stopTimer = window.setInterval(breath, 1100)
        break
      }
      case "timber_joint": {
        // Warm woodshop ambiance + natural hand-plane swish & rhythmic cedar wood knock
        addNaturalBed("brown", "lowpass", 280, 0.7, 0.18, 0.12, 60)
        const woodCycle = () => {
          if (step % 2 === 0) {
            // Hand-plane / saw stroke across timber grain
            playFoleyBurst(1150, 2.2, 0.42, 0.32, 0)
          } else {
            // Warm hollow cedar chisel/mallet tap
            playWarmThump(210, 115, 0.14, 0.36, 0)
            playAcousticPluck(293.66, 0.45, 0.14, 0.04)
          }
          step++
        }
        woodCycle()
        this.stopTimer = window.setInterval(woodCycle, 820)
        break
      }
      case "welder_arc": {
        // Natural steel shop ambiance + realistic soft TIG crackle & warm low hum
        addNaturalBed("brown", "lowpass", 190, 0.8, 0.28, 0.25, 45)
        addNaturalBed("crackle", "bandpass", 2800, 1.4, 0.38, 0.8, 700)
        const spark = () => {
          playFoleyBurst(3100 + (step % 4) * 350, 3.0, 0.16, 0.22, 0)
          step++
        }
        this.stopTimer = window.setInterval(spark, 640)
        break
      }
      case "ev_motor": {
        // Clean modern garage bay airflow + smooth quiet electric motor purr & soft pneumatic release
        addNaturalBed("brown", "bandpass", 240, 1.2, 0.34, 0.28, 85)
        addNaturalBed("pink", "bandpass", 680, 2.4, 0.14, 0.35, 160)
        const bay = () => {
          if (step % 3 === 0) playFoleyBurst(1850, 2.6, 0.24, 0.22, 0)
          step++
        }
        this.stopTimer = window.setInterval(bay, 950)
        break
      }
      case "hydronic_pipe": {
        // Natural rushing water stream through copper manifold + soft organic droplet resonance
        addNaturalBed("pink", "bandpass", 620, 1.1, 0.44, 0.22, 210)
        addNaturalBed("brown", "lowpass", 260, 0.7, 0.3, 0.15, 70)
        const droplet = () => {
          playWarmThump(520 + (step % 3) * 110, 740, 0.09, 0.12, 0)
          step++
        }
        this.stopTimer = window.setInterval(droplet, 1250)
        break
      }
      case "jet_turbine": {
        // Natural widebody cabin air & smooth high-altitude aerodynamic rush
        addNaturalBed("brown", "lowpass", 320, 0.7, 0.44, 0.14, 95)
        addNaturalBed("pink", "bandpass", 920, 1.5, 0.24, 0.18, 220)
        break
      }
      case "wind_vortex": {
        // Sweeping natural meadow wind & slow rhythmic turbine blade whoosh
        addNaturalBed("pink", "bandpass", 420, 1.2, 0.42, 0.26, 230)
        addNaturalBed("brown", "lowpass", 210, 0.7, 0.32, 0.18, 65)
        const bladeWhoosh = () => {
          playFoleyBurst(310, 1.4, 0.65, 0.28, 0)
          step++
        }
        bladeWhoosh()
        this.stopTimer = window.setInterval(bladeWhoosh, 1450)
        break
      }
      case "bridge_truss": {
        // Natural open river/canyon breeze passing softly over suspension cables
        addNaturalBed("brown", "lowpass", 220, 0.7, 0.38, 0.11, 75)
        addNaturalBed("pink", "bandpass", 520, 1.8, 0.2, 0.16, 170)
        break
      }
      case "culinary_thermal": {
        // Natural warm cast-iron pan sizzle + rhythmic wooden cutting board tap
        addNaturalBed("crackle", "highpass", 1800, 0.9, 0.36, 0.4, 500)
        addNaturalBed("pink", "bandpass", 3400, 1.2, 0.18, 0.3, 600)
        const chop = () => {
          if (step % 2 === 0) playWarmThump(240, 120, 0.08, 0.26, 0)
          step++
        }
        this.stopTimer = window.setInterval(chop, 560)
        break
      }
      case "switchgear_bus": {
        // Natural warm low mechanical room ambiance (gentle 60Hz acoustic warmth, zero buzz)
        addNaturalBed("brown", "lowpass", 160, 0.8, 0.34, 0.14, 30)
        addNaturalBed("pink", "lowpass", 380, 0.9, 0.14, 0.1, 60)
        break
      }
      case "cyber_topology": {
        // Quiet liquid-cooled data hall air + soft natural raindrop acoustic taps
        addNaturalBed("pink", "lowpass", 440, 0.8, 0.26, 0.15, 110)
        const raindrop = () => {
          const notes = [329.63, 392.0, 440.0, 523.25]
          playAcousticPluck(notes[step % notes.length], 0.65, 0.12, 0)
          step++
        }
        raindrop()
        this.stopTimer = window.setInterval(raindrop, 900)
        break
      }
      case "cnc_impeller": {
        // Smooth filtered shop airflow + gentle coolant mist spray
        addNaturalBed("brown", "bandpass", 280, 1.0, 0.3, 0.22, 70)
        addNaturalBed("pink", "bandpass", 1400, 1.6, 0.2, 0.3, 300)
        break
      }
      case "surgical_arm":
      case "dental_arch": {
        // Calm sterile laminar-flow room air + gentle organic acoustic shimmer
        addNaturalBed("pink", "lowpass", 480, 0.8, 0.24, 0.14, 120)
        const calm = () => {
          playAcousticPluck(440, 0.9, 0.09, 0)
          step++
        }
        this.stopTimer = window.setInterval(calm, 1600)
        break
      }
      case "parametric_dome":
      case "mep_blueprint":
      default: {
        // Natural sunlit atrium air + soft warm wooden acoustic notes
        addNaturalBed("pink", "lowpass", 420, 0.8, 0.25, 0.14, 115)
        addNaturalBed("brown", "lowpass", 190, 0.7, 0.22, 0.1, 45)
        const studioNotes = [293.66, 369.99, 440.0, 587.33]
        const tap = () => {
          playAcousticPluck(studioNotes[step % studioNotes.length], 0.9, 0.11, 0)
          step++
        }
        tap()
        this.stopTimer = window.setInterval(tap, 1350)
        break
      }
    }
  }
}
