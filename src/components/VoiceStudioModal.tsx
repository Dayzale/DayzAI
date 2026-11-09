import React, { useState, useEffect, useRef } from 'react';
import {
  Volume2,
  Mic,
  Sliders,
  X,
  Play,
  VolumeX,
  Send,
  RotateCcw,
  Headphones,
  Check,
  Sparkles,
  Radio,
  SlidersHorizontal,
  Wand2,
} from 'lucide-react';
import { VoiceAssistantConfig, ThemeMode } from '../types';
import {
  speakText,
  speakWithBrowserSynthesis,
  stopAudioPlayback,
  SpeechRecognizer,
  unlockAudio,
  playChime,
  getAvailablePleasantVoices,
  PleasantVoiceOption,
  VOICE_PRESETS,
  VoicePreset,
} from '../lib/speech';
import { DayzIcon } from './DayzLogo';

interface VoiceStudioModalProps {
  config: VoiceAssistantConfig;
  onSaveConfig: (config: VoiceAssistantConfig) => void;
  isOpen: boolean;
  onClose: () => void;
  isVoiceOrbOpen: boolean;
  onCloseVoiceOrb: () => void;
  onSendVoiceMessage?: (text: string) => Promise<string>;
  theme?: ThemeMode;
}

export const VoiceStudioModal: React.FC<VoiceStudioModalProps> = ({
  config,
  onSaveConfig,
  isOpen,
  onClose,
  isVoiceOrbOpen,
  onCloseVoiceOrb,
  onSendVoiceMessage,
  theme = 'dark',
}) => {
  const [localConfig, setLocalConfig] = useState<VoiceAssistantConfig>(config);
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [isPlayingMasterTest, setIsPlayingMasterTest] = useState(false);
  const [detectedBrowserVoices, setDetectedBrowserVoices] = useState<PleasantVoiceOption[]>([]);
  const [activeTab, setActiveTab] = useState<'voices' | 'sound' | 'persona'>('voices');
  const [testCustomText, setTestCustomText] = useState('Привет! Я DayzAI. Мой голос звучит приятно и естественно.');

  // Voice Orb states
  const [orbListening, setOrbListening] = useState(false);
  const [orbSpeaking, setOrbSpeaking] = useState(false);
  const [orbTranscript, setOrbTranscript] = useState('');
  const [orbResponseText, setOrbResponseText] = useState('');
  const [manualText, setManualText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [orbStatus, setOrbStatus] = useState<string>('Нажмите, чтобы начать разговор');
  const [showSettingsInsideOrb, setShowSettingsInsideOrb] = useState(false);

  const recognizerRef = useRef<SpeechRecognizer | null>(null);
  const speechTimerRef = useRef<any>(null);
  const activeTranscriptRef = useRef<string>('');

  const isLight = theme === 'light';

  useEffect(() => {
    const rawPrompt = config.customSystemPrompt || '';
    const cleanPrompt =
      rawPrompt.includes('Далер Фахридинов') ||
      rawPrompt.includes('Dayzale') ||
      rawPrompt.includes('Google') ||
      rawPrompt.includes('Gemini')
        ? 'Отвечай дружелюбно, точно, емко и по делу приятным естественным голосом.'
        : rawPrompt;

    setLocalConfig({ ...config, customSystemPrompt: cleanPrompt });
  }, [config]);

  useEffect(() => {
    recognizerRef.current = new SpeechRecognizer();
    const loadVoices = () => {
      const v = getAvailablePleasantVoices();
      setDetectedBrowserVoices(v);
    };
    loadVoices();
    if ('speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, []);

  // Clean up on modal close
  useEffect(() => {
    if (!isVoiceOrbOpen && !isOpen) {
      stopAudioPlayback();
      recognizerRef.current?.stop();
      setOrbListening(false);
      setOrbSpeaking(false);
      setIsProcessing(false);
      setPlayingVoiceId(null);
      setIsPlayingMasterTest(false);
      if (speechTimerRef.current) clearTimeout(speechTimerRef.current);
    }
  }, [isVoiceOrbOpen, isOpen]);

  // Master Test Voice Sample
  const handleTestCurrentSound = async () => {
    unlockAudio();
    if (isPlayingMasterTest) {
      stopAudioPlayback();
      setIsPlayingMasterTest(false);
      return;
    }

    setIsPlayingMasterTest(true);
    playChime('speak', localConfig);

    const testPhrase = testCustomText.trim() || `Привет! Я DayzAI. Мой голос настроен, тембр звучит мягко и приятно. Как я могу помочь вам прямо сейчас?`;

    await speakText(
      testPhrase,
      localConfig,
      () => setIsPlayingMasterTest(true),
      () => setIsPlayingMasterTest(false)
    );
  };

  // Preview a specific voice preset
  const handlePreviewPreset = (preset: VoicePreset) => {
    unlockAudio();
    stopAudioPlayback();

    if (playingVoiceId === preset.id) {
      setPlayingVoiceId(null);
      return;
    }

    setPlayingVoiceId(preset.id);

    const previewConfig: VoiceAssistantConfig = {
      ...localConfig,
      presetVoiceId: preset.id,
      voiceEngine: 'natural',
      browserVoiceURI: undefined, // Let it pick best matching voice for this preset
    };

    speakWithBrowserSynthesis(
      preset.samplePhrase,
      previewConfig,
      () => setPlayingVoiceId(null)
    );
  };

  // Select a preset and optionally play it
  const handleSelectPreset = (preset: VoicePreset) => {
    setLocalConfig({
      ...localConfig,
      presetVoiceId: preset.id,
      voiceEngine: 'natural',
      browserVoiceURI: undefined,
    });
    handlePreviewPreset(preset);
  };

  // Preview a detected browser system voice
  const handlePreviewBrowserVoice = (voiceURI: string) => {
    unlockAudio();
    stopAudioPlayback();

    const sampleId = `browser-${voiceURI}`;
    if (playingVoiceId === sampleId) {
      setPlayingVoiceId(null);
      return;
    }

    setPlayingVoiceId(sampleId);

    const previewConfig: VoiceAssistantConfig = {
      ...localConfig,
      browserVoiceURI: voiceURI,
      voiceEngine: 'natural',
    };

    speakWithBrowserSynthesis(
      'Привет! Это встроенный системный голос вашего браузера.',
      previewConfig,
      () => setPlayingVoiceId(null)
    );
  };

  const handleSave = () => {
    onSaveConfig(localConfig);
    onClose();
    setShowSettingsInsideOrb(false);
  };

  // Reset to optimal warm, gentle sound
  const handleResetToIdealSound = () => {
    const idealConfig: VoiceAssistantConfig = {
      ...localConfig,
      name: 'DayzAI Спутник',
      voiceEngine: 'natural',
      presetVoiceId: 'svetlana',
      browserVoiceURI: undefined,
      speechRate: 1.0,
      pitch: 1.0,
      volume: 1.0,
      soundClarityFilter: true,
      enableChimes: true,
    };
    setLocalConfig(idealConfig);

    // Provide audible confirmation
    speakWithBrowserSynthesis(
      'Звук сброшен к идеальным мягким настройкам DayzAI.',
      idealConfig
    );
  };

  // Live Voice Orb Query Execution
  const executeVoiceQuery = async (queryText: string) => {
    if (!queryText.trim() || isProcessing) return;

    setIsProcessing(true);
    setOrbStatus('DayzAI думает...');
    setOrbSpeaking(false);
    stopAudioPlayback();

    try {
      let answer = '';
      if (onSendVoiceMessage) {
        answer = await onSendVoiceMessage(queryText);
      } else {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: queryText,
            systemInstruction: localConfig.customSystemPrompt,
          }),
        });
        const data = await res.json();
        answer = data.text || 'Извините, не удалось получить ответ.';
      }

      setOrbResponseText(answer);
      setOrbStatus('DayzAI отвечает...');
      setOrbSpeaking(true);
      playChime('speak', localConfig);

      await speakText(
        answer,
        localConfig,
        () => setOrbSpeaking(true),
        () => {
          setOrbSpeaking(false);
          setOrbStatus('Готов к диалогу. Нажмите, чтобы говорить.');
        }
      );
    } catch {
      setOrbResponseText('Произошла ошибка соединения с DayzAI.');
      setOrbStatus('Ошибка запроса');
    } finally {
      setIsProcessing(false);
    }
  };

  // Orb Mic handling
  const startOrbListening = () => {
    unlockAudio();
    stopAudioPlayback();
    setOrbSpeaking(false);
    setOrbTranscript('');
    activeTranscriptRef.current = '';

    if (!recognizerRef.current) {
      recognizerRef.current = new SpeechRecognizer();
    }

    setOrbStatus('Слушаю вас...');
    setOrbListening(true);

    recognizerRef.current.start(
      (text: string, isFinal: boolean) => {
        setOrbTranscript(text);
        activeTranscriptRef.current = text;

        if (speechTimerRef.current) clearTimeout(speechTimerRef.current);

        // When user pauses speaking for 1.4s, send automatically
        if (text.trim().length > 2) {
          speechTimerRef.current = setTimeout(() => {
            if (activeTranscriptRef.current.trim()) {
              const toSend = activeTranscriptRef.current;
              recognizerRef.current?.stop();
              setOrbListening(false);
              executeVoiceQuery(toSend);
            }
          }, 1400);
        }

        if (isFinal && text.trim().length > 2) {
          if (speechTimerRef.current) clearTimeout(speechTimerRef.current);
          recognizerRef.current?.stop();
          setOrbListening(false);
          executeVoiceQuery(text);
        }
      },
      (err: string) => {
        setOrbStatus(err);
        setOrbListening(false);
      },
      (finalText: string) => {
        setOrbListening(false);
        if (finalText.trim()) {
          executeVoiceQuery(finalText);
        } else {
          setOrbStatus('Речь не распознана. Попробуйте снова.');
        }
      }
    );
  };

  const stopOrbListening = () => {
    if (speechTimerRef.current) clearTimeout(speechTimerRef.current);
    const spoken = recognizerRef.current?.stop() || activeTranscriptRef.current;
    setOrbListening(false);
    if (spoken && spoken.trim()) {
      executeVoiceQuery(spoken);
    } else {
      setOrbStatus('Остановлено. Нажмите на сферу для разговора.');
    }
  };

  const currentPresetId = localConfig.presetVoiceId || 'svetlana';

  // 1. LIVE VOICE ORB MODAL
  if (isVoiceOrbOpen && !showSettingsInsideOrb) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md select-none transition-all">
        <div
          className={`w-full max-w-md flex flex-col items-center rounded-3xl border p-6 sm:p-8 shadow-2xl relative overflow-hidden transition-colors ${
            isLight
              ? 'bg-white border-blue-200 text-slate-900 shadow-blue-200/50'
              : 'bg-[#040814] border-blue-900/60 text-zinc-100 shadow-black'
          }`}
        >
          {/* Subtle Ambient Radial Glow */}
          <div
            className={`absolute -top-24 -left-24 w-72 h-72 rounded-full pointer-events-none blur-3xl transition-opacity duration-700 ${
              orbSpeaking
                ? 'bg-blue-500/25 opacity-100'
                : orbListening
                ? 'bg-cyan-500/25 opacity-100'
                : 'bg-blue-600/10 opacity-50'
            }`}
          />

          {/* Top Bar inside Orb */}
          <div className="w-full flex items-center justify-between pb-4 border-b border-blue-500/15 mb-4 z-10">
            <div className="flex items-center gap-2">
              <DayzIcon className="w-5 h-5 text-blue-500" />
              <div>
                <span className="font-bold text-sm tracking-tight">DayzAI Голос</span>
                <span className="text-[10px] block text-blue-500 font-medium">
                  {VOICE_PRESETS.find((p) => p.id === currentPresetId)?.name || 'Голосовой спутник'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setShowSettingsInsideOrb(true)}
                className={`p-2 rounded-xl border flex items-center gap-1.5 text-xs font-semibold transition active:scale-95 ${
                  isLight
                    ? 'border-blue-200 bg-blue-50/70 text-blue-700 hover:bg-blue-100'
                    : 'border-blue-900/70 bg-blue-950/40 text-blue-300 hover:bg-blue-900/50'
                }`}
                title="Настроить звук и приятные голоса"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Звук</span>
              </button>

              <button
                onClick={onCloseVoiceOrb}
                className={`p-2 rounded-xl border transition ${
                  isLight
                    ? 'border-slate-200 text-slate-500 hover:bg-slate-100'
                    : 'border-blue-950 text-zinc-400 hover:bg-zinc-800'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Status Label */}
          <div className="my-2 text-center z-10">
            <p className="text-xs font-semibold text-blue-500 tracking-wide uppercase">
              {orbStatus}
            </p>
          </div>

          {/* Glowing Animated Voice Orb */}
          <div className="relative my-6 flex items-center justify-center">
            {(orbListening || orbSpeaking) && (
              <>
                <div
                  className={`absolute w-44 h-44 rounded-full border animate-ping opacity-25 pointer-events-none ${
                    orbSpeaking ? 'border-blue-400' : 'border-cyan-400'
                  }`}
                  style={{ animationDuration: orbSpeaking ? '1.8s' : '1.2s' }}
                />
                <div
                  className={`absolute w-36 h-36 rounded-full border animate-pulse opacity-40 pointer-events-none ${
                    orbSpeaking ? 'border-blue-500' : 'border-cyan-500'
                  }`}
                />
              </>
            )}

            <button
              onClick={() => {
                if (orbListening) {
                  stopOrbListening();
                } else if (orbSpeaking) {
                  stopAudioPlayback();
                  setOrbSpeaking(false);
                  setOrbStatus('Остановлено');
                } else {
                  startOrbListening();
                }
              }}
              className={`relative z-10 w-28 h-28 rounded-full flex flex-col items-center justify-center transition-all duration-300 transform active:scale-95 shadow-2xl cursor-pointer ${
                orbSpeaking
                  ? 'bg-gradient-to-tr from-blue-600 via-indigo-600 to-sky-400 text-white shadow-blue-500/50 ring-4 ring-blue-400/40'
                  : orbListening
                  ? 'bg-gradient-to-tr from-cyan-600 via-blue-600 to-sky-400 text-white shadow-cyan-500/50 ring-4 ring-cyan-400/40 animate-pulse'
                  : isLight
                  ? 'bg-gradient-to-tr from-blue-600 to-blue-500 text-white shadow-blue-500/30 hover:scale-105 ring-4 ring-blue-100'
                  : 'bg-gradient-to-tr from-blue-700 via-blue-600 to-cyan-600 text-white shadow-blue-900/60 hover:scale-105 ring-4 ring-blue-900/50'
              }`}
              title={
                orbListening
                  ? 'Нажмите, чтобы отправить'
                  : orbSpeaking
                  ? 'Нажмите, чтобы остановить'
                  : 'Нажмите, чтобы говорить'
              }
            >
              {orbSpeaking ? (
                <div className="flex items-center gap-1">
                  <span className="w-1.5 h-6 bg-white rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1.5 h-9 bg-white rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-1.5 h-5 bg-white rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  <span className="w-1.5 h-7 bg-white rounded-full animate-bounce" style={{ animationDelay: '450ms' }} />
                </div>
              ) : orbListening ? (
                <Mic className="w-10 h-10 animate-bounce" />
              ) : (
                <Mic className="w-9 h-9" />
              )}
            </button>
          </div>

          {/* Quick Sound Control Ribbon in Orb */}
          <div className="flex items-center justify-center gap-3 my-2 text-[11px] z-10">
            <span className={`px-2.5 py-1 rounded-full border ${
              isLight ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-blue-950/40 text-blue-300 border-blue-900/50'
            }`}>
              🔊 {Math.round((localConfig.volume ?? 1.0) * 100)}%
            </span>
            <span className={`px-2.5 py-1 rounded-full border ${
              isLight ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-blue-950/40 text-blue-300 border-blue-900/50'
            }`}>
              ⚡ {localConfig.speechRate || 1.0}x
            </span>
            <span className={`px-2.5 py-1 rounded-full border ${
              isLight ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-blue-950/40 text-blue-300 border-blue-900/50'
            }`}>
              🎵 {localConfig.pitch || 1.0}x
            </span>
          </div>

          {/* Live Transcript / Response display */}
          <div
            className={`w-full min-h-[70px] max-h-36 overflow-y-auto p-3.5 rounded-2xl border text-xs leading-relaxed transition-all my-2 z-10 ${
              isLight
                ? 'bg-blue-50/50 border-blue-100 text-slate-800'
                : 'bg-[#080f24] border-blue-950 text-zinc-200'
            }`}
          >
            {orbTranscript ? (
              <p className="italic">
                <span className="text-blue-500 font-bold not-italic">Вы: </span>
                «{orbTranscript}»
              </p>
            ) : orbResponseText ? (
              <p>
                <span className="text-blue-500 font-bold">DayzAI: </span>
                {orbResponseText}
              </p>
            ) : (
              <p className={`text-center italic ${isLight ? 'text-slate-400' : 'text-zinc-500'}`}>
                Нажмите на сферу и задайте вопрос голосом на русском языке.
              </p>
            )}
          </div>

          {/* Quick prompt suggestions */}
          <div className="w-full flex flex-wrap justify-center gap-1.5 my-2 z-10">
            {[
              'Привет, кто ты?',
              'Объясни теорему Пифагора',
              'Как работает нейросеть?',
            ].map((chip) => (
              <button
                key={chip}
                onClick={() => executeVoiceQuery(chip)}
                disabled={isProcessing || orbListening}
                className={`text-[11px] px-2.5 py-1 rounded-full border transition active:scale-95 ${
                  isLight
                    ? 'border-blue-200 bg-white hover:bg-blue-50 text-slate-700'
                    : 'border-blue-900/60 bg-[#080f24] hover:bg-blue-950/80 text-zinc-300'
                }`}
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Manual input fallback */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (manualText.trim()) {
                executeVoiceQuery(manualText);
                setManualText('');
              }
            }}
            className="w-full flex items-center gap-2 mt-2 z-10"
          >
            <input
              type="text"
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder="Или напишите текст для озвучки..."
              className={`flex-1 px-3.5 py-2 rounded-xl border text-xs outline-none transition ${
                isLight
                  ? 'bg-blue-50/40 border-blue-200 text-slate-900 focus:border-blue-500'
                  : 'bg-[#080f24] border-blue-900/60 text-zinc-100 focus:border-blue-500'
              }`}
            />
            <button
              type="submit"
              disabled={!manualText.trim() || isProcessing}
              className="p-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white transition active:scale-95"
              title="Отправить и озвучить"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 2. SOUND & VOICE STUDIO CONFIGURATION MODAL
  if (!isOpen && !showSettingsInsideOrb) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md select-none">
      <div
        className={`w-full max-w-2xl max-h-[92vh] flex flex-col rounded-3xl border shadow-2xl overflow-hidden transition-colors ${
          isLight
            ? 'bg-white border-blue-200 text-slate-900 shadow-blue-200/50'
            : 'bg-[#040814] border-blue-900/70 text-zinc-100 shadow-black'
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between p-4 sm:p-5 border-b ${
            isLight ? 'border-blue-100 bg-blue-50/40' : 'border-blue-950 bg-[#070d1e]'
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-2xl bg-blue-500/15 text-blue-500 border border-blue-500/30">
              <Headphones className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-sm sm:text-base">Студия Звука & Голосов DayzAI</h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-500 border border-blue-500/30">
                  HD Audio
                </span>
              </div>
              <p className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
                8 уникальных голосов, точная настройка тональности, скорости и акустики
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              if (showSettingsInsideOrb) {
                setShowSettingsInsideOrb(false);
              } else {
                onClose();
              }
            }}
            className={`p-2 rounded-xl border transition ${
              isLight
                ? 'border-slate-200 text-slate-500 hover:bg-slate-100'
                : 'border-blue-950 text-zinc-400 hover:bg-zinc-800'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div
          className={`flex items-center border-b px-4 pt-2 gap-2 text-xs font-semibold ${
            isLight ? 'border-blue-100 bg-slate-50/50' : 'border-blue-950 bg-[#050a18]'
          }`}
        >
          <button
            onClick={() => setActiveTab('voices')}
            className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition ${
              activeTab === 'voices'
                ? 'border-blue-500 text-blue-500 font-bold'
                : isLight
                ? 'border-transparent text-slate-600 hover:text-slate-900'
                : 'border-transparent text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Приятные голоса ({VOICE_PRESETS.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('sound')}
            className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition ${
              activeTab === 'sound'
                ? 'border-blue-500 text-blue-500 font-bold'
                : isLight
                ? 'border-transparent text-slate-600 hover:text-slate-900'
                : 'border-transparent text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Настройка звука (DSP & Тон)</span>
          </button>

          <button
            onClick={() => setActiveTab('persona')}
            className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition ${
              activeTab === 'persona'
                ? 'border-blue-500 text-blue-500 font-bold'
                : isLight
                ? 'border-transparent text-slate-600 hover:text-slate-900'
                : 'border-transparent text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Персона</span>
          </button>

          <div className="ml-auto pb-2">
            <button
              onClick={handleResetToIdealSound}
              className={`flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-xl border transition ${
                isLight
                  ? 'border-blue-200 bg-white hover:bg-blue-50 text-blue-700'
                  : 'border-blue-900/60 bg-[#080f24] hover:bg-blue-950 text-blue-300'
              }`}
              title="Вернуть рекомендуемые мягкие настройки звука"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline">Сброс к идеалу</span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 text-xs sm:text-sm">
          {/* TAB 1: VOICES */}
          {activeTab === 'voices' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-xs sm:text-sm text-blue-500 flex items-center gap-1.5">
                    <span>Уникальные голоса DayzAI</span>
                  </h3>
                  <p className={`text-[11px] mt-0.5 ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
                    Каждый голос имеет свой собственный тембр, высоту тона и характер речи. Нажмите ▶ для прослушивания.
                  </p>
                </div>
              </div>

              {/* Grid of 8 Distinct Voice Presets */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {VOICE_PRESETS.map((preset) => {
                  const isSelected = currentPresetId === preset.id;
                  const isPlaying = playingVoiceId === preset.id;

                  return (
                    <div
                      key={preset.id}
                      onClick={() => handleSelectPreset(preset)}
                      className={`p-3.5 rounded-2xl border text-left cursor-pointer transition flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'border-blue-500 bg-blue-500/10 ring-2 ring-blue-500/40 shadow-xs'
                          : isLight
                          ? 'border-blue-100 bg-white hover:border-blue-300 hover:shadow-xs'
                          : 'border-blue-950 bg-[#080f24] hover:border-blue-800'
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span
                          className={`p-2 rounded-xl shrink-0 mt-0.5 text-base ${
                            isSelected
                              ? 'bg-blue-500 text-white shadow-xs'
                              : isLight
                              ? 'bg-blue-50 text-blue-600'
                              : 'bg-blue-950 text-blue-400'
                          }`}
                        >
                          {preset.gender === 'female' ? '🌸' : '👔'}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-xs sm:text-sm truncate">{preset.name}</span>
                            <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-blue-500/15 text-blue-500 whitespace-nowrap">
                              {preset.tag}
                            </span>
                          </div>
                          <p className={`text-[11px] mt-1 line-clamp-1 ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
                            {preset.description}
                          </p>
                          <div className="flex items-center gap-2 mt-1.5 text-[10px]">
                            <span className={`px-1.5 py-0.2 rounded font-mono ${
                              preset.basePitch > 1.0 ? 'text-emerald-500 bg-emerald-500/10' : 'text-indigo-400 bg-indigo-500/10'
                            }`}>
                              Тон: {preset.basePitch}x
                            </span>
                            <span className="text-zinc-500 font-mono">
                              Темп: {preset.baseRate}x
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Play Preview Button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePreviewPreset(preset);
                        }}
                        className={`p-2.5 rounded-xl border shrink-0 transition active:scale-95 ${
                          isPlaying
                            ? 'bg-blue-600 text-white border-blue-600 animate-pulse ring-2 ring-blue-400'
                            : isLight
                            ? 'bg-blue-50 hover:bg-blue-100 border-blue-200 text-blue-700'
                            : 'bg-[#0b142e] hover:bg-blue-900 border-blue-900/60 text-blue-300'
                        }`}
                        title="Послушать этот голос"
                      >
                        {isPlaying ? <VolumeX className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* SECTION: Direct System Installed Voices */}
              {detectedBrowserVoices.length > 0 && (
                <div className="mt-4 pt-4 border-t border-blue-500/15">
                  <div className="flex items-center justify-between mb-2">
                    <label className={`text-xs font-bold flex items-center gap-1.5 ${isLight ? 'text-slate-700' : 'text-zinc-300'}`}>
                      <span>Голоса вашей операционной системы / браузера:</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-500/15 text-blue-500">
                        {detectedBrowserVoices.length}
                      </span>
                    </label>
                  </div>

                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {detectedBrowserVoices.slice(0, 6).map((bv) => {
                      const isSelected = localConfig.browserVoiceURI === bv.uri;
                      const isPlaying = playingVoiceId === `browser-${bv.uri}`;

                      return (
                        <div
                          key={bv.uri}
                          onClick={() => {
                            setLocalConfig({
                              ...localConfig,
                              browserVoiceURI: bv.uri,
                            });
                          }}
                          className={`p-2 rounded-xl border text-xs flex items-center justify-between gap-2 transition cursor-pointer ${
                            isSelected
                              ? 'border-blue-500 bg-blue-500/10 text-blue-400'
                              : isLight
                              ? 'border-slate-200 bg-slate-50/60 hover:bg-slate-100 text-slate-700'
                              : 'border-blue-950/80 bg-[#060b1b] hover:bg-[#0a122e] text-zinc-300'
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <span className="font-semibold truncate">{bv.name}</span>
                            <span className="text-[10px] opacity-70">({bv.lang})</span>
                            {bv.isNatural && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-500 font-semibold">
                                Natural
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePreviewBrowserVoice(bv.uri);
                            }}
                            className={`p-1.5 rounded-lg border shrink-0 transition ${
                              isPlaying
                                ? 'bg-blue-600 text-white border-blue-600 animate-pulse'
                                : isLight
                                ? 'bg-white hover:bg-blue-50 border-blue-200 text-blue-700'
                                : 'bg-[#080f24] hover:bg-blue-950 border-blue-900/60 text-blue-300'
                            }`}
                            title="Послушать системный голос"
                          >
                            {isPlaying ? <VolumeX className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: SOUND (Acoustic DSP, Volume, Rate, Pitch) */}
          {activeTab === 'sound' && (
            <div className="space-y-5">
              {/* 1. Volume slider */}
              <div
                className={`p-4 rounded-2xl border ${
                  isLight ? 'bg-blue-50/30 border-blue-100' : 'bg-[#080f24] border-blue-900/60'
                }`}
              >
                <div className="flex justify-between items-center font-bold mb-2">
                  <span className="flex items-center gap-2 text-blue-500 text-xs sm:text-sm">
                    <Volume2 className="w-4 h-4" />
                    <span>Общая громкость речи</span>
                  </span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-500 font-bold">
                    {Math.round((localConfig.volume ?? 1.0) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="1.0"
                  step="0.05"
                  value={localConfig.volume ?? 1.0}
                  onChange={(e) =>
                    setLocalConfig({ ...localConfig, volume: parseFloat(e.target.value) })
                  }
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>

              {/* 2. Rate & Pitch Sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Rate Slider */}
                <div
                  className={`p-4 rounded-2xl border ${
                    isLight ? 'bg-blue-50/30 border-blue-100' : 'bg-[#080f24] border-blue-900/60'
                  }`}
                >
                  <div className="flex justify-between items-center font-bold mb-2">
                    <span className="text-blue-500 text-xs">Скорость произношения</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-500 font-bold">
                      {localConfig.speechRate || 1.0}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.7"
                    max="1.5"
                    step="0.05"
                    value={localConfig.speechRate || 1.0}
                    onChange={(e) =>
                      setLocalConfig({ ...localConfig, speechRate: parseFloat(e.target.value) })
                    }
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                  <div className="flex justify-between gap-1 mt-2 text-[10px]">
                    <button
                      type="button"
                      onClick={() => setLocalConfig({ ...localConfig, speechRate: 0.85 })}
                      className={`px-2 py-0.5 rounded border transition ${
                        localConfig.speechRate === 0.85
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'border-blue-500/20 hover:bg-blue-500/10 text-zinc-400'
                      }`}
                    >
                      Спокойно (0.85x)
                    </button>
                    <button
                      type="button"
                      onClick={() => setLocalConfig({ ...localConfig, speechRate: 1.0 })}
                      className={`px-2 py-0.5 rounded border transition ${
                        localConfig.speechRate === 1.0
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'border-blue-500/20 hover:bg-blue-500/10 text-zinc-400'
                      }`}
                    >
                      1.0x Норма
                    </button>
                    <button
                      type="button"
                      onClick={() => setLocalConfig({ ...localConfig, speechRate: 1.25 })}
                      className={`px-2 py-0.5 rounded border transition ${
                        localConfig.speechRate === 1.25
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'border-blue-500/20 hover:bg-blue-500/10 text-zinc-400'
                      }`}
                    >
                      Быстро (1.25x)
                    </button>
                  </div>
                </div>

                {/* Pitch Slider (Height of tone) */}
                <div
                  className={`p-4 rounded-2xl border ${
                    isLight ? 'bg-blue-50/30 border-blue-100' : 'bg-[#080f24] border-blue-900/60'
                  }`}
                >
                  <div className="flex justify-between items-center font-bold mb-2">
                    <span className="text-blue-500 text-xs">Высота тембра (Pitch)</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-500 font-bold">
                      {localConfig.pitch || 1.0}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.7"
                    max="1.3"
                    step="0.02"
                    value={localConfig.pitch || 1.0}
                    onChange={(e) =>
                      setLocalConfig({ ...localConfig, pitch: parseFloat(e.target.value) })
                    }
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                  <div className="flex justify-between gap-1 mt-2 text-[10px]">
                    <button
                      type="button"
                      onClick={() => {
                        const newCfg = { ...localConfig, pitch: 0.8 };
                        setLocalConfig(newCfg);
                        speakWithBrowserSynthesis('Низкий баритон настроен.', newCfg);
                      }}
                      className="px-2 py-0.5 rounded border border-blue-500/20 hover:bg-blue-500/10 text-zinc-400"
                    >
                      Бас (0.8x)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const newCfg = { ...localConfig, pitch: 1.0 };
                        setLocalConfig(newCfg);
                        speakWithBrowserSynthesis('Стандартная высота тона.', newCfg);
                      }}
                      className="px-2 py-0.5 rounded border border-blue-500/20 hover:bg-blue-500/10 text-blue-500 font-bold"
                    >
                      1.0x Норма
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const newCfg = { ...localConfig, pitch: 1.2 };
                        setLocalConfig(newCfg);
                        speakWithBrowserSynthesis('Высокий мягкий женский тон.', newCfg);
                      }}
                      className="px-2 py-0.5 rounded border border-blue-500/20 hover:bg-blue-500/10 text-zinc-400"
                    >
                      Высокий (1.2x)
                    </button>
                  </div>
                </div>
              </div>

              {/* 3. Acoustic DSP Enhancer Toggle */}
              <div
                className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                  isLight ? 'bg-blue-50/40 border-blue-200' : 'bg-[#080f24] border-blue-900/70'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="p-2 rounded-xl bg-blue-500/15 text-blue-500 shrink-0 mt-0.5">
                    <Wand2 className="w-4 h-4" />
                  </span>
                  <div>
                    <span className="font-bold text-xs sm:text-sm block">
                      Акустический фильтр «Тёплый бархатный звук» (DSP Enhancer)
                    </span>
                    <span className={`text-[11px] block mt-0.5 ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
                      Устраняет металлический роботизированный скрежет, сглаживает высокие частоты и выравнивает динамику речи.
                    </span>
                  </div>
                </div>

                <input
                  type="checkbox"
                  checked={localConfig.soundClarityFilter !== false}
                  onChange={(e) =>
                    setLocalConfig({ ...localConfig, soundClarityFilter: e.target.checked })
                  }
                  className="w-5 h-5 accent-blue-600 rounded cursor-pointer shrink-0"
                />
              </div>

              {/* 4. UI Chimes & Auto-Speech */}
              <div className="space-y-3 pt-1">
                <label className="flex items-center justify-between cursor-pointer p-3 rounded-xl hover:bg-blue-500/5 transition">
                  <div>
                    <span className="font-bold text-xs sm:text-sm block">Звуковые сигналы интерфейса (Chimes)</span>
                    <span className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
                      Мягкий звуковой сигнал при старте записи микрофона и ответе
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={localConfig.enableChimes !== false}
                    onChange={(e) =>
                      setLocalConfig({ ...localConfig, enableChimes: e.target.checked })
                    }
                    className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer p-3 rounded-xl hover:bg-blue-500/5 transition">
                  <div>
                    <span className="font-bold text-xs sm:text-sm block">Автоматически озвучивать ответы DayzAI</span>
                    <span className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
                      DayzAI будет сразу проговаривать ответы вслух после генерации в чате
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={localConfig.autoSpeakResponses}
                    onChange={(e) =>
                      setLocalConfig({ ...localConfig, autoSpeakResponses: e.target.checked })
                    }
                    className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                  />
                </label>
              </div>

              {/* 5. Custom Live Test Input */}
              <div
                className={`p-3.5 rounded-2xl border ${
                  isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#060b1b] border-blue-950'
                }`}
              >
                <label className="block text-xs font-semibold mb-1 text-blue-500">
                  Проверить звучание с произвольным текстом:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={testCustomText}
                    onChange={(e) => setTestCustomText(e.target.value)}
                    placeholder="Введите фразу для проверки звука..."
                    className={`flex-1 px-3 py-1.5 rounded-xl border text-xs outline-none ${
                      isLight
                        ? 'bg-white border-slate-200 text-slate-800'
                        : 'bg-[#080f24] border-blue-900/60 text-zinc-200'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={handleTestCurrentSound}
                    className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs flex items-center gap-1.5 shrink-0 transition"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Тест</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PERSONA & NAME */}
          {activeTab === 'persona' && (
            <div className="space-y-5">
              <div>
                <label className="block font-semibold mb-1.5 text-blue-500 text-xs">
                  Имя голосового помощника
                </label>
                <input
                  type="text"
                  value={localConfig.name}
                  onChange={(e) => setLocalConfig({ ...localConfig, name: e.target.value })}
                  placeholder="DayzAI, Дейзи, Спутник"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none transition ${
                    isLight
                      ? 'bg-blue-50/40 border-blue-200 text-slate-900 focus:border-blue-500'
                      : 'bg-[#080f24] border-blue-900/60 text-white focus:border-blue-500'
                  }`}
                />
              </div>

              <div>
                <label className="block font-semibold mb-1.5 text-blue-500 text-xs">
                  Инструкция характера речи
                </label>
                <textarea
                  rows={4}
                  value={localConfig.customSystemPrompt}
                  onChange={(e) =>
                    setLocalConfig({ ...localConfig, customSystemPrompt: e.target.value })
                  }
                  placeholder="Задайте стиль общения, например: Отвечай кратко, доброжелательно, четко и по делу чистым приятным голосом."
                  className={`w-full p-3 rounded-xl border text-xs leading-relaxed outline-none transition ${
                    isLight
                      ? 'bg-blue-50/40 border-blue-200 text-slate-900 focus:border-blue-500'
                      : 'bg-[#080f24] border-blue-900/60 text-white focus:border-blue-500'
                  }`}
                />
                <p className={`text-[11px] mt-1 ${isLight ? 'text-slate-500' : 'text-zinc-500'}`}>
                  Задает интонацию и манеру ведения диалога голосовым ассистентом.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div
          className={`flex items-center justify-between p-4 sm:p-5 border-t ${
            isLight ? 'border-blue-100 bg-blue-50/30' : 'border-blue-950 bg-[#070d1e]'
          }`}
        >
          {/* Master Test Button */}
          <button
            onClick={handleTestCurrentSound}
            className={`px-4 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 transition active:scale-95 ${
              isPlayingMasterTest
                ? 'bg-blue-600 text-white border-blue-600 animate-pulse'
                : isLight
                ? 'bg-white hover:bg-blue-50 border-blue-200 text-blue-700 shadow-xs'
                : 'bg-[#080f24] hover:bg-blue-950 border-blue-900/60 text-blue-300'
            }`}
          >
            {isPlayingMasterTest ? (
              <>
                <VolumeX className="w-4 h-4" />
                <span>Остановить тест</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>Прослушать голос DayzAI</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (showSettingsInsideOrb) {
                  setShowSettingsInsideOrb(false);
                } else {
                  onClose();
                }
              }}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition ${
                isLight
                  ? 'border-slate-200 text-slate-600 hover:bg-slate-100'
                  : 'border-blue-950 text-zinc-400 hover:bg-zinc-800'
              }`}
            >
              Отмена
            </button>
            <button
              onClick={handleSave}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md shadow-blue-600/30 transition active:scale-95 flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Сохранить настройки</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
