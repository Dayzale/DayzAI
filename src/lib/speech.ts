/**
 * DayzAI Speech & Acoustic Audio Engine
 * Features:
 * - Distinct, rich Russian Voice Presets (Svetlana, Dmitry, Milena, Yuri, Alena, Pavel, Aoede, Charon)
 * - Distinct acoustic profiles with guaranteed pitch & rate divergence so voices NEVER sound identical
 * - Dynamic system voice detection & browser voice binding
 * - Web Audio API DSP Filter (Warm low-pass, de-harsh parametric EQ, dynamic compressor)
 * - Fine-grained Sound Controls (Pitch, Speed, Volume, Clarity Filter, UI Chimes)
 * - Speech-to-Text (STT) with auto-silence detection
 */

import { VoiceAssistantConfig } from '../types';
import { cleanForSpokenAudio } from './clean-text';

let audioCtx: AudioContext | null = null;
let currentSourceNode: AudioBufferSourceNode | null = null;
let currentAudioElement: HTMLAudioElement | null = null;
let isAudioUnlocked = false;

// Voice Preset specification
export interface VoicePreset {
  id: string;
  name: string;
  gender: 'female' | 'male';
  tag: string;
  description: string;
  basePitch: number; // 0.55 - 1.40 distinct voice tone
  baseRate: number; // 0.85 - 1.15 natural cadence
  samplePhrase: string;
  preferredKeywords: string[];
}

// 8 Distinct, richly characterized voices
export const VOICE_PRESETS: VoicePreset[] = [
  {
    id: 'svetlana',
    name: 'Светлана',
    gender: 'female',
    tag: 'Мягкий сопрано',
    description: 'Нежный, тёплый и доброжелательный женский голос с мягкой интонацией',
    basePitch: 1.25,
    baseRate: 1.02,
    samplePhrase: 'Здравствуйте! Я Светлана. Мой голос звучит мягко, спокойно и приятно.',
    preferredKeywords: ['svetlana', 'female', 'женск', 'milena', 'alena', 'irina', 'google русский'],
  },
  {
    id: 'dmitry',
    name: 'Дмитрий',
    gender: 'male',
    tag: 'Уверенный баритон',
    description: 'Уверенный, чёткий и солидный мужской голос для точных ответов',
    basePitch: 0.76,
    baseRate: 0.95,
    samplePhrase: 'Приветствую. Я Дмитрий. Говорю уверенно, чётко и только по делу.',
    preferredKeywords: ['dmitry', 'male', 'мужск', 'yuri', 'pavel', 'alexander', 'google'],
  },
  {
    id: 'milena',
    name: 'Милена',
    gender: 'female',
    tag: 'Интеллигентный альт',
    description: 'Спокойный, благородный и уравновешенный голос для учёбы и размышлений',
    basePitch: 1.10,
    baseRate: 0.98,
    samplePhrase: 'Добрый день! Я Милена. Помогу детально разобраться в любых сложных темах.',
    preferredKeywords: ['milena', 'svetlana', 'female', 'женск'],
  },
  {
    id: 'yuri',
    name: 'Юрий',
    gender: 'male',
    tag: 'Глубокий бас',
    description: 'Низкий, глубокий и авторитетный мужской бас для комфортной концентрации',
    basePitch: 0.62,
    baseRate: 0.88,
    samplePhrase: 'Здравствуй. Я Юрий. Спокойный, глубокий и надёжный голос.',
    preferredKeywords: ['yuri', 'dmitry', 'male', 'мужск'],
  },
  {
    id: 'alena',
    name: 'Алёна',
    gender: 'female',
    tag: 'Яркий и звонкий',
    description: 'Звонкий, чистый и жизнерадостный женский тембр с лёгкой улыбкой',
    basePitch: 1.38,
    baseRate: 1.06,
    samplePhrase: 'Привет! Я Алёна. Рада помочь вам с любыми задачами легко и с удовольствием!',
    preferredKeywords: ['alena', 'katya', 'female', 'женск', 'svetlana'],
  },
  {
    id: 'pavel',
    name: 'Павел',
    gender: 'male',
    tag: 'Деловой тембр',
    description: 'Энергичный, структурированный мужской голос для работы и продуктивности',
    basePitch: 0.88,
    baseRate: 1.05,
    samplePhrase: 'Добрый день. Я Павел. Давайте быстро и продуктивно разберём вашу задачу.',
    preferredKeywords: ['pavel', 'dmitry', 'male', 'мужск'],
  },
  {
    id: 'aoede',
    name: 'Аэда',
    gender: 'female',
    tag: 'Тёплый вечерний',
    description: 'Очень мягкий, вкрадчивый и обволакивающий расслабляющий голос',
    basePitch: 1.16,
    baseRate: 0.92,
    samplePhrase: 'Привет. Я Аэда. Мой тембр звучит плавно и нежно, создавая уютную атмосферу.',
    preferredKeywords: ['female', 'женск', 'svetlana'],
  },
  {
    id: 'charon',
    name: 'Харон',
    gender: 'male',
    tag: 'Монументальный бас',
    description: 'Торжественный, монументальный и очень глубокий мужской бас',
    basePitch: 0.56,
    baseRate: 0.84,
    samplePhrase: 'Приветствую. Я Харон. Монументальный низкий бас для максимальной ясности.',
    preferredKeywords: ['male', 'мужск', 'yuri'],
  },
];

// Ensure AudioContext is unlocked by user interaction
export function unlockAudio(): AudioContext {
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }

  if (audioCtx) {
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    // Prime the audio context with an inaudible buffer
    if (!isAudioUnlocked) {
      try {
        const buffer = audioCtx.createBuffer(1, 1, 22050);
        const source = audioCtx.createBufferSource();
        source.buffer = buffer;
        source.connect(audioCtx.destination);
        source.start(0);
        isAudioUnlocked = true;
      } catch {
        // ignore
      }
    }
  }

  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.resume();
    } catch {
      // ignore
    }
  }

  return audioCtx!;
}

/**
 * DSP Filter Chain for pleasant, warm, studio-like sound:
 * 1. Master Volume
 * 2. Bass shelf (160Hz +2dB) for rich vocal body
 * 3. Mid de-harsh dip (3.8kHz -2.5dB) to eliminate metallic robotic resonance
 * 4. High smoothing lowpass (8.5kHz) to remove digital sizzle and sibilance
 * 5. Dynamics compressor for smooth, even broadcast speech volume
 */
function attachAudioEnhancer(
  ctx: AudioContext,
  source: AudioNode,
  volume: number = 1.0,
  enableFilter: boolean = true
): AudioNode {
  const masterGain = ctx.createGain();
  const safeVol = Math.max(0.01, Math.min(1.0, volume));
  masterGain.gain.setValueAtTime(safeVol, ctx.currentTime);

  source.connect(masterGain);

  if (!enableFilter) {
    masterGain.connect(ctx.destination);
    return masterGain;
  }

  try {
    const bassShelf = ctx.createBiquadFilter();
    bassShelf.type = 'lowshelf';
    bassShelf.frequency.setValueAtTime(160, ctx.currentTime);
    bassShelf.gain.setValueAtTime(2.0, ctx.currentTime);

    const deHarsh = ctx.createBiquadFilter();
    deHarsh.type = 'peaking';
    deHarsh.frequency.setValueAtTime(3600, ctx.currentTime);
    deHarsh.gain.setValueAtTime(-3.0, ctx.currentTime);
    deHarsh.Q.setValueAtTime(1.2, ctx.currentTime);

    const lowPass = ctx.createBiquadFilter();
    lowPass.type = 'lowpass';
    lowPass.frequency.setValueAtTime(8200, ctx.currentTime);
    lowPass.Q.setValueAtTime(0.7, ctx.currentTime);

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-20, ctx.currentTime);
    comp.knee.setValueAtTime(10, ctx.currentTime);
    comp.ratio.setValueAtTime(3.0, ctx.currentTime);
    comp.attack.setValueAtTime(0.005, ctx.currentTime);
    comp.release.setValueAtTime(0.12, ctx.currentTime);

    masterGain.connect(bassShelf);
    bassShelf.connect(deHarsh);
    deHarsh.connect(lowPass);
    lowPass.connect(comp);
    comp.connect(ctx.destination);

    return comp;
  } catch (err) {
    console.warn('Audio DSP enhancer connection warning:', err);
    masterGain.connect(ctx.destination);
    return masterGain;
  }
}

// Play pleasant chime with configurable sound
export function playChime(type: 'start' | 'success' | 'speak' = 'speak', config?: VoiceAssistantConfig) {
  if (config && config.enableChimes === false) return;
  try {
    const ctx = unlockAudio();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const vol = (config?.volume ?? 1.0) * 0.08;

    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (type === 'start') {
      osc.frequency.setValueAtTime(392, now); // G4
      osc.frequency.exponentialRampToValueAtTime(587.33, now + 0.12); // D5
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.22);
    } else {
      osc.frequency.setValueAtTime(523.25, now); // C5
      gain.gain.setValueAtTime(vol * 0.8, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.18);
    }
  } catch {
    // ignore
  }
}

// Voice helper: query and classify all available voices in browser
export interface PleasantVoiceOption {
  uri: string;
  name: string;
  lang: string;
  isNatural: boolean;
  isRussian: boolean;
  gender: 'female' | 'male' | 'neutral';
  rating: number; // Higher is better
}

export function getAvailablePleasantVoices(): PleasantVoiceOption[] {
  if (!('speechSynthesis' in window)) return [];

  const rawVoices = window.speechSynthesis.getVoices();
  if (!rawVoices || rawVoices.length === 0) return [];

  const results: PleasantVoiceOption[] = [];

  for (const v of rawVoices) {
    const isRu = v.lang.startsWith('ru') || /russian|русск/i.test(v.name);
    const isNatural = /natural|neural|online|google|yandex|milena|premium/i.test(v.name);
    
    let gender: 'female' | 'male' | 'neutral' = 'neutral';
    if (/svetlana|milena|katya|alena|tatiana|irina|female|женск/i.test(v.name)) {
      gender = 'female';
    } else if (/dmitry|yuri|pavel|alexander|maxim|male|мужск/i.test(v.name)) {
      gender = 'male';
    }

    let rating = 10;
    if (isRu) rating += 50;
    if (isNatural) rating += 40;
    if (/google русский/i.test(v.name)) rating += 45;
    if (/microsoft svetlana online/i.test(v.name)) rating += 50;
    if (/microsoft dmitry online/i.test(v.name)) rating += 48;
    if (/milena/i.test(v.name)) rating += 45;

    results.push({
      uri: v.voiceURI,
      name: v.name,
      lang: v.lang,
      isNatural,
      isRussian: isRu,
      gender,
      rating,
    });
  }

  // Sort best Russian voices first
  return results.sort((a, b) => b.rating - a.rating);
}

// Speech-to-Text (STT) for Russian and multilingual speech input
export class SpeechRecognizer {
  private recognition: any = null;
  public isListening = false;
  private currentTranscript = '';
  private onResultCallback: ((text: string, isFinal: boolean) => void) | null = null;
  private onErrorCallback: ((error: string) => void) | null = null;
  private onEndCallback: ((finalText: string) => void) | null = null;

  constructor() {
    this.initRecognition();
  }

  private initRecognition() {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      try {
        this.recognition = new SpeechRecognition();
        this.recognition.continuous = false;
        this.recognition.interimResults = true;
        this.recognition.lang = 'ru-RU';

        this.recognition.onresult = (event: any) => {
          let interimText = '';
          let isFinal = false;

          for (let i = event.resultIndex; i < event.results.length; ++i) {
            const piece = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              this.currentTranscript = piece;
              isFinal = true;
            } else {
              interimText += piece;
            }
          }

          const current = isFinal ? this.currentTranscript : (interimText || this.currentTranscript);
          if (this.onResultCallback) {
            this.onResultCallback(current, isFinal);
          }
        };

        this.recognition.onerror = (event: any) => {
          this.isListening = false;
          let userMsg = 'Ошибка микрофона';
          if (event.error === 'not-allowed') {
            userMsg = 'Доступ к микрофону заблокирован. Разрешите доступ в настройках браузера.';
          } else if (event.error === 'no-speech') {
            userMsg = 'Речь не обнаружена. Попробуйте сказать снова.';
          } else if (event.error === 'network') {
            userMsg = 'Проверьте подключение к интернету для распознавания речи.';
          }
          if (this.onErrorCallback) {
            this.onErrorCallback(userMsg);
          }
        };

        this.recognition.onend = () => {
          this.isListening = false;
          if (this.onEndCallback) {
            this.onEndCallback(this.currentTranscript);
          }
        };
      } catch (e) {
        console.warn('SpeechRecognition init error:', e);
      }
    }
  }

  public isSupported(): boolean {
    return Boolean(
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    );
  }

  public async start(
    onResult: (text: string, isFinal: boolean) => void,
    onError?: (err: string) => void,
    onEnd?: (finalText: string) => void
  ) {
    unlockAudio();
    this.currentTranscript = '';

    if (!this.isSupported()) {
      if (onError) onError('Ваш браузер не поддерживает распознавание речи.');
      return;
    }

    if (this.isListening) {
      this.stop();
      return;
    }

    this.onResultCallback = onResult;
    this.onErrorCallback = onError || null;
    this.onEndCallback = onEnd || null;

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
      } catch {
        if (onError) onError('Пожалуйста, разрешите доступ к микрофону в браузере.');
        return;
      }
    }

    if (!this.recognition) {
      this.initRecognition();
    }

    try {
      this.recognition.start();
      this.isListening = true;
      playChime('start');
    } catch {
      this.isListening = false;
    }
  }

  public stop(): string {
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {
        // ignore
      }
      this.isListening = false;
    }
    return this.currentTranscript;
  }
}

// Stop any active speech/audio playback immediately
export function stopAudioPlayback() {
  if (currentSourceNode) {
    try {
      currentSourceNode.stop();
      currentSourceNode.disconnect();
    } catch {
      // ignore
    }
    currentSourceNode = null;
  }
  if (currentAudioElement) {
    try {
      currentAudioElement.pause();
      currentAudioElement.currentTime = 0;
    } catch {
      // ignore
    }
    currentAudioElement = null;
  }
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

/**
 * Clean text for natural speech synthesis
 */
export function cleanTextForSpeech(raw: string): string {
  return cleanForSpokenAudio(raw);
}

/**
 * Speak text using either Natural Voice Engine or Cloud Neural Voice
 * with fine sound settings (Volume, Speed, Pitch, DSP Clarity Filter)
 */
export async function speakText(
  text: string,
  config: VoiceAssistantConfig,
  onStart?: () => void,
  onEnd?: () => void
): Promise<void> {
  stopAudioPlayback();
  if (!text || !text.trim()) {
    if (onEnd) onEnd();
    return;
  }

  unlockAudio();
  const cleanSpeech = cleanTextForSpeech(text);

  if (onStart) onStart();

  // Try Cloud Neural TTS if explicitly requested and online
  if (config.voiceEngine === 'cloud' && navigator.onLine) {
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: cleanSpeech,
          voiceName: config.geminiVoice || 'Aoede',
          stylePrompt: config.customSystemPrompt || 'Speak softly, warmly, naturally and clearly in pleasant Russian cadence.',
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.audioBase64) {
          const binary = atob(data.audioBase64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
          }

          const ctx = unlockAudio();
          if (ctx) {
            try {
              const audioBuffer = await ctx.decodeAudioData(bytes.buffer.slice(0));
              const source = ctx.createBufferSource();
              source.buffer = audioBuffer;
              source.playbackRate.value = config.speechRate || 1.0;

              attachAudioEnhancer(
                ctx,
                source,
                config.volume ?? 1.0,
                config.soundClarityFilter !== false
              );

              currentSourceNode = source;

              source.onended = () => {
                currentSourceNode = null;
                if (onEnd) onEnd();
              };

              source.start(0);
              return;
            } catch (audioDecodeErr) {
              console.warn('AudioContext decode failed:', audioDecodeErr);
            }
          }
        }
      }
    } catch (err) {
      console.warn('Cloud TTS unavailable, switching to natural voice engine:', err);
    }
  }

  // Natural Browser Voice Engine with preset acoustic profile and pitch/rate modulation
  speakWithBrowserSynthesis(cleanSpeech, config, onEnd);
}

/**
 * Speak using browser SpeechSynthesis with optimal Russian voice and distinct sound settings
 * Guarantees distinct tone, pitch, and cadence for each selected preset
 */
export function speakWithBrowserSynthesis(
  text: string,
  config: VoiceAssistantConfig,
  onEnd?: () => void
) {
  if (!('speechSynthesis' in window)) {
    if (onEnd) onEnd();
    return;
  }

  try {
    window.speechSynthesis.cancel();
    window.speechSynthesis.resume();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ru-RU';

    // Find voice preset
    const presetId = config.presetVoiceId || 'svetlana';
    const preset = VOICE_PRESETS.find((p) => p.id === presetId) || VOICE_PRESETS[0];

    // Calculate effective pitch: preset.basePitch * user modifier (config.pitch)
    const userPitch = typeof config.pitch === 'number' ? config.pitch : 1.0;
    const effectivePitch = Math.max(0.5, Math.min(1.8, preset.basePitch * userPitch));

    // Calculate effective rate: preset.baseRate * user modifier (config.speechRate)
    const userRate = typeof config.speechRate === 'number' ? config.speechRate : 1.0;
    const effectiveRate = Math.max(0.6, Math.min(1.8, preset.baseRate * userRate));

    // Calculate effective volume
    const effectiveVolume = Math.max(0.05, Math.min(1.0, config.volume ?? 1.0));

    utterance.pitch = effectivePitch;
    utterance.rate = effectiveRate;
    utterance.volume = effectiveVolume;

    // Prevent GC in Chrome
    (window as any)._activeDayzUtterance = utterance;

    const applyBestVoice = () => {
      const voices = window.speechSynthesis.getVoices();
      if (!voices || voices.length === 0) return;

      // 1. If user explicitly selected a voice by URI
      if (config.browserVoiceURI) {
        const selected = voices.find((v) => v.voiceURI === config.browserVoiceURI);
        if (selected) {
          utterance.voice = selected;
          utterance.lang = selected.lang;
          return;
        }
      }

      // 2. Filter Russian voices
      const ruVoices = voices.filter(
        (v) => v.lang.startsWith('ru') || /russian|русск/i.test(v.name)
      );

      if (ruVoices.length > 0) {
        // Try matching specific keyword in preset's preferredKeywords
        for (const kw of preset.preferredKeywords) {
          const matched = ruVoices.find((v) => new RegExp(kw, 'i').test(v.name));
          if (matched) {
            utterance.voice = matched;
            return;
          }
        }

        // Try gender matching among Russian voices
        const genderMatched = ruVoices.find((v) => {
          if (preset.gender === 'female') {
            return /female|женск|svetlana|milena|alena|irina|tatiana|katya/i.test(v.name);
          } else {
            return /male|мужск|dmitry|yuri|pavel|alexander|maxim/i.test(v.name);
          }
        });
        if (genderMatched) {
          utterance.voice = genderMatched;
          return;
        }

        // Fallback to first available Russian voice
        utterance.voice = ruVoices[0];
        return;
      }

      // 3. Fallback to default system voice
      const defaultVoice = voices.find((v) => v.default) || voices[0];
      if (defaultVoice) {
        utterance.voice = defaultVoice;
      }
    };

    const runSpeak = () => {
      applyBestVoice();

      utterance.onend = () => {
        (window as any)._activeDayzUtterance = null;
        if (onEnd) onEnd();
      };

      utterance.onerror = (e) => {
        console.warn('Speech synthesis utterance error:', e);
        (window as any)._activeDayzUtterance = null;
        if (onEnd) onEnd();
      };

      try {
        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.warn('Speech synthesis speak exception:', err);
        if (onEnd) onEnd();
      }
    };

    if (window.speechSynthesis.getVoices().length > 0) {
      runSpeak();
    } else {
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.onvoiceschanged = null;
        runSpeak();
      };
      // Fallback timer if onvoiceschanged doesn't trigger
      setTimeout(() => {
        if ((window as any)._activeDayzUtterance === utterance) {
          runSpeak();
        }
      }, 100);
    }
  } catch (err) {
    console.warn('Speech synthesis initialization failed:', err);
    if (onEnd) onEnd();
  }
}
