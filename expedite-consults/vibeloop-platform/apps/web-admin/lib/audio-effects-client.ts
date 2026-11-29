'use client';

function encodeAudioBufferToWav(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, buffer.numberOfChannels || 1);
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(buffer.getChannelData(c));
  }

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i] || 0));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([ab], { type: 'audio/wav' });
}

export async function processVoiceoverBlob(
  sourceBlob: Blob,
  opts: { voiceEffectId?: string | null; noiseCleanup?: boolean }
): Promise<Blob> {
  if (!opts.voiceEffectId && !opts.noiseCleanup) {
    return sourceBlob;
  }
  const AudioCtx =
    typeof window !== 'undefined'
      ? window.AudioContext || (window as any).webkitAudioContext
      : null;
  if (!AudioCtx) return sourceBlob;

  const tempCtx = new AudioCtx();
  try {
    const arr = await sourceBlob.arrayBuffer();
    const decoded = await tempCtx.decodeAudioData(arr.slice(0));
    const rate =
      opts.voiceEffectId === 'audio.voice_deep'
        ? 0.8
        : opts.voiceEffectId === 'audio.voice_chipmunk'
        ? 1.32
        : 1;
    const extraTailSec = opts.voiceEffectId === 'audio.voice_echo' ? 0.65 : 0.05;
    const outLength = Math.max(
      1,
      Math.ceil((decoded.length / rate) + extraTailSec * decoded.sampleRate)
    );

    const offline = new OfflineAudioContext(
      Math.min(2, decoded.numberOfChannels || 1),
      outLength,
      decoded.sampleRate
    );

    const src = offline.createBufferSource();
    src.buffer = decoded;
    src.playbackRate.value = rate;

    let lastNode: AudioNode = src;

    if (opts.noiseCleanup) {
      const hp = offline.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 115;

      const presence = offline.createBiquadFilter();
      presence.type = 'peaking';
      presence.frequency.value = 3200;
      presence.gain.value = 3.2;

      const comp = offline.createDynamicsCompressor();
      comp.threshold.value = -24;
      comp.knee.value = 18;
      comp.ratio.value = 4;

      lastNode.connect(hp);
      hp.connect(presence);
      presence.connect(comp);
      lastNode = comp;
    }

    if (opts.voiceEffectId === 'audio.voice_deep') {
      const low = offline.createBiquadFilter();
      low.type = 'lowshelf';
      low.frequency.value = 220;
      low.gain.value = 4.5;
      lastNode.connect(low);
      lastNode = low;
    } else if (opts.voiceEffectId === 'audio.voice_robot') {
      const ringGain = offline.createGain();
      ringGain.gain.value = 0;
      const osc = offline.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 52;
      osc.connect(ringGain.gain);
      osc.start(0);

      const bp = offline.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1100;
      bp.Q.value = 0.9;

      lastNode.connect(ringGain);
      ringGain.connect(bp);
      lastNode = bp;
    } else if (opts.voiceEffectId === 'audio.voice_echo') {
      const dry = offline.createGain();
      dry.gain.value = 0.88;
      const delay = offline.createDelay(1.0);
      delay.delayTime.value = 0.185;
      const fb = offline.createGain();
      fb.gain.value = 0.36;
      const wet = offline.createGain();
      wet.gain.value = 0.48;
      const mix = offline.createGain();

      lastNode.connect(dry);
      dry.connect(mix);

      lastNode.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(wet);
      wet.connect(mix);

      lastNode = mix;
    }

    lastNode.connect(offline.destination);
    src.start(0);

    const rendered = await offline.startRendering();
    return encodeAudioBufferToWav(rendered);
  } catch {
    return sourceBlob;
  } finally {
    tempCtx.close().catch(() => {});
  }
}

export function playStudioSoundEffect(kind: 'swoosh' | 'pop' | 'chime' | 'applause') {
  const AudioCtx =
    typeof window !== 'undefined'
      ? window.AudioContext || (window as any).webkitAudioContext
      : null;
  if (!AudioCtx) return;
  const ctx = new AudioCtx();
  const now = ctx.currentTime;

  if (kind === 'pop') {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.08);
    g.gain.setValueAtTime(0.35, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  } else if (kind === 'chime') {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const t0 = now + idx * 0.06;
      g.gain.setValueAtTime(0.2, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.32);
      osc.connect(g).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.34);
    });
  } else {
    // Filtered white noise for swoosh / applause burst
    const dur = kind === 'applause' ? 0.55 : 0.28;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * (kind === 'applause' ? 0.6 : 1);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(kind === 'applause' ? 1200 : 320, now);
    if (kind === 'swoosh') {
      filter.frequency.exponentialRampToValueAtTime(2400, now + dur * 0.7);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.3, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(filter).connect(g).connect(ctx.destination);
    noise.start(now);
  }

  setTimeout(() => ctx.close().catch(() => {}), 900);
}

export function speakTranslatedDub(text: string, speechLang = 'es-ES') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = speechLang;
    utter.rate = 1.02;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}
