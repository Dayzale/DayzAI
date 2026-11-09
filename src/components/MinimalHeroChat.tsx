import React, { useState, useRef, useEffect } from 'react';
import {
  Plus,
  Mic,
  MicOff,
  ChevronDown,
  Send,
  Upload,
  Archive,
  GraduationCap,
  Copy,
  Check,
  Volume2,
  Trash2,
  ExternalLink,
  Globe,
  FileText,
  Image as ImageIcon,
  VolumeX,
  Radio,
  Headphones,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { ChatMessage, Attachment, VoiceAssistantConfig, ThemeMode } from '../types';
import { SpeechRecognizer, speakText, stopAudioPlayback, unlockAudio } from '../lib/speech';
import { DayzIcon, DayzWordmark } from './DayzLogo';
import { FormattedText } from './FormattedText';

interface MinimalHeroChatProps {
  messages: ChatMessage[];
  onSendMessage: (
    text: string,
    attachments: Attachment[],
    options: { enableSearch: boolean; thinkingLevel?: string }
  ) => Promise<void>;
  isLoading: boolean;
  isOnline: boolean;
  voiceConfig: VoiceAssistantConfig;
  onUpdateVoiceConfig?: (cfg: VoiceAssistantConfig) => void;
  theme: ThemeMode;
  onOpenTools: () => void;
  onOpenVault: () => void;
  onOpenVoiceOrb: () => void;
  onOpenVoiceStudio?: () => void;
}

export const MinimalHeroChat: React.FC<MinimalHeroChatProps> = ({
  messages,
  onSendMessage,
  isLoading,
  voiceConfig,
  onUpdateVoiceConfig,
  theme,
  onOpenTools,
  onOpenVault,
  onOpenVoiceOrb,
  onOpenVoiceStudio,
}) => {
  const [inputText, setInputText] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingError, setRecordingError] = useState<string | null>(null);
  const [isPlusMenuOpen, setIsPlusMenuOpen] = useState(false);
  const [isModelMenuOpen, setIsModelMenuOpen] = useState(false);
  const [selectedModel, setSelectedModel] = useState('DayzAI Auto');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognizerRef = useRef<SpeechRecognizer | null>(null);
  const plusMenuRef = useRef<HTMLDivElement>(null);
  const modelMenuRef = useRef<HTMLDivElement>(null);

  const isLight = theme === 'light';

  useEffect(() => {
    recognizerRef.current = new SpeechRecognizer();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (plusMenuRef.current && !plusMenuRef.current.contains(e.target as Node)) {
        setIsPlusMenuOpen(false);
      }
      if (modelMenuRef.current && !modelMenuRef.current.contains(e.target as Node)) {
        setIsModelMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        const b64 = result.split(',')[1] || '';
        setAttachments((prev) => [
          ...prev,
          {
            name: file.name,
            mimeType: file.type || 'application/octet-stream',
            data: b64,
            size: file.size,
          },
        ]);
      };
      reader.readAsDataURL(file);
    });

    setIsPlusMenuOpen(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const toggleRecording = async () => {
    unlockAudio();
    setRecordingError(null);
    if (isRecording) {
      recognizerRef.current?.stop();
      setIsRecording(false);
    } else {
      setIsRecording(true);
      await recognizerRef.current?.start(
        (transcript, isFinal) => {
          setInputText((prev) => {
            const clean = prev.trim();
            return clean ? `${clean} ${transcript}` : transcript;
          });
          if (isFinal) {
            setIsRecording(false);
          }
        },
        (errorMsg) => {
          setRecordingError(errorMsg);
          setIsRecording(false);
        },
        () => {
          setIsRecording(false);
        }
      );
    }
  };

  const toggleAutoVoiceSpeech = () => {
    unlockAudio();
    if (onUpdateVoiceConfig) {
      onUpdateVoiceConfig({
        ...voiceConfig,
        autoSpeakResponses: !voiceConfig.autoSpeakResponses,
      });
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if ((!inputText.trim() && attachments.length === 0) || isLoading) return;

    unlockAudio();
    const text = inputText;
    const atts = [...attachments];
    setInputText('');
    setAttachments([]);

    const needsSearch = /(найди|поищи|погугли|поиск|интернет|новости|курс|акци|стоимост|цена|погода|сколько|когда|где|кто такой|что такое|202[4-6]|сегодня|сейчас|сайт|url|http|www|биткоин|доллар|рубл|тесла|tesla|apple|google|в сети)/i.test(text);

    await onSendMessage(text, atts, {
      enableSearch: needsSearch,
      thinkingLevel: 'LOW',
    });
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSpeak = (msg: ChatMessage) => {
    unlockAudio();
    if (speakingMsgId === msg.id) {
      stopAudioPlayback();
      setSpeakingMsgId(null);
      return;
    }
    setSpeakingMsgId(msg.id);
    speakText(
      msg.text,
      voiceConfig,
      () => setSpeakingMsgId(msg.id),
      () => setSpeakingMsgId(null)
    );
  };

  const hasMessages = messages.length > 0;

  return (
    <div
      className={`relative flex-1 flex flex-col h-full w-full overflow-hidden transition-colors ${
        isLight ? 'bg-[#ffffff] text-slate-900' : 'bg-[#030712] text-zinc-100'
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={handleFileUpload}
        className="hidden"
        accept="image/*,.pdf,.txt,.md,.json,.js,.ts,.py"
      />

      {/* Signature Blue Radial Glow Backdrop - GPU optimized for low-end devices */}
      <div
        className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] sm:w-[560px] h-[200px] sm:h-[320px] rounded-full pointer-events-none blur-2xl transform-gpu will-change-transform transition-opacity duration-500 ${
          hasMessages ? 'opacity-15' : 'opacity-80'
        } ${
          isLight
            ? 'bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-300/35 via-sky-200/15 to-transparent'
            : 'bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-600/30 via-blue-900/10 to-transparent'
        }`}
      />

      {/* Main View Area */}
      {!hasMessages ? (
        /* HERO INITIAL STATE */
        <div className="flex-1 flex flex-col items-center justify-center px-3 sm:px-4 pb-20 sm:pb-0 z-10 select-none overflow-y-auto">
          {/* Logo Brand Header - Official Uploaded Asset */}
          <div className="flex flex-col items-center justify-center mb-4">
            <img
              src="/assets/aistudio/_________________________DayzAI_28275bfe.png"
              alt="DayzAI"
              className={`h-14 sm:h-20 w-auto object-contain transition-all drop-shadow-md ${
                !isLight ? 'brightness-110 filter' : ''
              }`}
            />
          </div>

          {/* Subheading */}
          <h1
            className={`text-2xl sm:text-3xl md:text-4xl font-light tracking-tight text-center mb-4 transition-colors ${
              isLight ? 'text-slate-800' : 'text-zinc-200'
            }`}
          >
            Look what you can do with DayzAI
          </h1>

          {/* Small pill button "Let's go" */}
          <button
            onClick={() => {
              setInputText('Привет! Расскажи подробно, чем ты можешь мне помочь?');
            }}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold border mb-8 transition active:scale-95 shadow-xs ${
              isLight
                ? 'bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200'
                : 'bg-[#080f24] hover:bg-blue-950/70 text-blue-400 border-blue-900/60'
            }`}
          >
            Let's go
          </button>

          {/* Central Search & Action Capsule Bar */}
          <div className="w-full max-w-2xl relative">
            {recordingError && (
              <div className="absolute -top-10 left-0 right-0 mx-auto text-center text-xs text-blue-400 bg-blue-950/90 py-1 px-3 rounded-full border border-blue-500/30">
                {recordingError}
              </div>
            )}

            {/* Capsule Body */}
            <form
              onSubmit={handleSubmit}
              className={`relative flex items-center gap-2 px-3 sm:px-4 py-2.5 rounded-full border shadow-2xl transition-all duration-200 ${
                isLight
                  ? 'bg-white border-blue-200/90 shadow-xl shadow-blue-200/30 focus-within:border-blue-500'
                  : 'bg-[#080f24] border-blue-900/60 shadow-2xl shadow-black focus-within:border-blue-500'
              }`}
            >
              {/* + Attachment Button */}
              <div className="relative" ref={plusMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsPlusMenuOpen(!isPlusMenuOpen)}
                  className={`p-2 rounded-full transition-colors flex items-center justify-center ${
                    isLight
                      ? 'text-slate-500 hover:text-blue-600 hover:bg-blue-50'
                      : 'text-zinc-400 hover:text-blue-400 hover:bg-blue-950/50'
                  }`}
                  title="Прикрепить файл или фото"
                >
                  <Plus className="w-5 h-5" />
                </button>

                {/* Plus Popover Menu */}
                {isPlusMenuOpen && (
                  <div
                    className={`absolute bottom-full left-0 mb-3 w-56 rounded-2xl border p-2 shadow-xl z-50 text-xs flex flex-col gap-1 ${
                      isLight
                        ? 'bg-white border-blue-200 text-slate-800 shadow-blue-100'
                        : 'bg-[#0b132b] border-blue-900/80 text-zinc-200 shadow-black'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className={`flex items-center gap-2.5 p-2 rounded-xl text-left transition ${
                        isLight ? 'hover:bg-blue-50 text-slate-700' : 'hover:bg-blue-950/40 text-zinc-300'
                      }`}
                    >
                      <Upload className="w-4 h-4 text-blue-500" />
                      <span>Загрузить файл / фото</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlusMenuOpen(false);
                        onOpenVault();
                      }}
                      className={`flex items-center gap-2.5 p-2 rounded-xl text-left transition ${
                        isLight ? 'hover:bg-blue-50 text-slate-700' : 'hover:bg-blue-950/40 text-zinc-300'
                      }`}
                    >
                      <Archive className="w-4 h-4 text-blue-400" />
                      <span>Выбрать из Vault</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlusMenuOpen(false);
                        onOpenTools();
                      }}
                      className={`flex items-center gap-2.5 p-2 rounded-xl text-left transition ${
                        isLight ? 'hover:bg-blue-50 text-slate-700' : 'hover:bg-blue-950/40 text-zinc-300'
                      }`}
                    >
                      <GraduationCap className="w-4 h-4 text-cyan-500" />
                      <span>Решить домашку</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Main Input Field */}
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={isRecording ? 'Слушаю вас... говорите...' : 'Спросите DayzAI о чем угодно...'}
                className={`flex-1 bg-transparent border-none text-sm sm:text-base outline-none px-2 ${
                  isLight
                    ? 'text-slate-900 placeholder-slate-400'
                    : 'text-zinc-100 placeholder-zinc-500'
                }`}
              />

              {/* Fixed Model Pill: DayzAI 3.8 Flash Only */}
              <div
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-xs font-semibold shrink-0 select-none border transition ${
                  isLight
                    ? 'text-blue-700 bg-blue-50 border-blue-200'
                    : 'text-blue-400 bg-blue-950/60 border-blue-900/60'
                }`}
                title="Нейросеть: DayzAI 3.8 Flash (Новейшая модель для учёбы)"
              >
                <Sparkles className="w-3 h-3 text-blue-500" />
                <span>3.8 Flash</span>
              </div>

              {/* Direct Voice Assistant Mode Launcher (Live Voice Orb) */}
              <button
                type="button"
                onClick={() => {
                  unlockAudio();
                  onOpenVoiceOrb();
                }}
                className={`p-2 rounded-full transition-all shrink-0 flex items-center justify-center ${
                  isLight
                    ? 'text-blue-600 hover:bg-blue-100 bg-blue-50'
                    : 'text-blue-400 hover:bg-blue-900/50 bg-blue-950/40'
                }`}
                title="Запустить голосового помощника DayzAI (Live Voice)"
              >
                <Radio className="w-4 h-4 text-blue-500 animate-pulse" />
              </button>

              {/* Auto Voice Output Toggle Button */}
              <button
                type="button"
                onClick={toggleAutoVoiceSpeech}
                className={`hidden sm:flex p-2 rounded-full transition-all shrink-0 items-center justify-center ${
                  voiceConfig.autoSpeakResponses
                    ? 'bg-blue-600 text-white shadow-xs shadow-blue-500'
                    : isLight
                    ? 'text-slate-500 hover:bg-blue-50 hover:text-blue-600'
                    : 'text-zinc-400 hover:bg-blue-950/50 hover:text-blue-400'
                }`}
                title={
                  voiceConfig.autoSpeakResponses
                    ? 'Озвучивание ответов: ВКЛ'
                    : 'Включить автоматическую озвучку ответов'
                }
              >
                {voiceConfig.autoSpeakResponses ? (
                  <Volume2 className="w-4 h-4 text-white" />
                ) : (
                  <VolumeX className="w-4 h-4 opacity-70" />
                )}
              </button>

              {/* Sound & Voice Settings Button */}
              <button
                type="button"
                onClick={() => {
                  unlockAudio();
                  if (onOpenVoiceStudio) onOpenVoiceStudio();
                }}
                className={`hidden sm:flex p-2 rounded-full transition-all shrink-0 items-center justify-center ${
                  isLight
                    ? 'text-slate-500 hover:bg-blue-50 hover:text-blue-600'
                    : 'text-zinc-400 hover:bg-blue-950/50 hover:text-blue-400'
                }`}
                title="Настройка звука и приятных голосов"
              >
                <Sliders className="w-4 h-4" />
              </button>

              {/* Speech-to-Text Microphone Button */}
              <button
                type="button"
                onClick={toggleRecording}
                className={`p-2 rounded-full transition-all shrink-0 flex items-center justify-center ${
                  isRecording
                    ? 'bg-red-500 text-white animate-pulse'
                    : isLight
                    ? 'text-slate-600 hover:text-blue-600 hover:bg-blue-50'
                    : 'text-zinc-400 hover:text-blue-400 hover:bg-blue-950/50'
                }`}
                title={isRecording ? 'Остановить запись' : 'Голосовой набор'}
              >
                {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              {/* Submit Button */}
              {inputText.trim() && (
                <button
                  type="submit"
                  className="p-2 rounded-full bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/30 transition active:scale-95 shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              )}
            </form>
          </div>

          {/* Quick Action Chips */}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-6 max-w-xl">
            {[
              { label: '🎙️ Голосовой помощник (Live Voice)', action: onOpenVoiceOrb },
              { label: '📐 Решить домашку с репетитором', action: onOpenTools },
              { label: '✍️ Проверить текст на ошибки', prompt: 'Проверь пожалуйста этот текст на орфографию и пунктуацию: ' },
              { label: '🗄️ Хранилище Vault', action: onOpenVault },
            ].map((chip, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  unlockAudio();
                  if (chip.action) {
                    chip.action();
                  } else if (chip.prompt) {
                    setInputText(chip.prompt);
                  }
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition active:scale-95 ${
                  isLight
                    ? 'bg-white hover:bg-blue-50 border-blue-200 text-blue-700 shadow-xs'
                    : 'bg-[#080f24] hover:bg-blue-950/70 border-blue-900/60 text-blue-300'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        /* CONVERSATION ACTIVE VIEW */
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto px-4 md:px-6 py-6 space-y-6 max-w-3xl w-full mx-auto">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const isSpeakingThis = speakingMsgId === msg.id;

              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 md:gap-4 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="shrink-0 pt-0.5">
                      <DayzIcon className="w-7 h-7 shadow-xs" />
                    </div>
                  )}

                  <div className={`flex flex-col space-y-1.5 max-w-[85%] sm:max-w-[80%]`}>
                    {/* Attachments */}
                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-1">
                        {msg.attachments.map((att, i) => (
                          <div
                            key={i}
                            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs ${
                              isLight
                                ? 'bg-blue-50 text-blue-900 border border-blue-200'
                                : 'bg-[#080f24] text-blue-300 border border-blue-900/50'
                            }`}
                          >
                            {att.mimeType.startsWith('image/') ? (
                              <ImageIcon className="w-3.5 h-3.5 text-blue-500" />
                            ) : (
                              <FileText className="w-3.5 h-3.5 text-blue-500" />
                            )}
                            <span className="max-w-[120px] truncate">{att.name}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Bubble */}
                    <div
                      className={`text-sm md:text-[15px] leading-relaxed font-sans ${
                        isUser
                          ? 'bg-blue-600 text-white px-4 py-2.5 rounded-2xl rounded-tr-xs shadow-md shadow-blue-600/20 whitespace-pre-wrap'
                          : isLight
                          ? 'bg-white border border-blue-200 text-slate-900 px-4 py-3 rounded-2xl rounded-tl-xs shadow-xs'
                          : 'bg-[#080f24] border border-blue-900/60 text-zinc-100 px-4 py-3 rounded-2xl rounded-tl-xs shadow-sm'
                      }`}
                    >
                      {isUser ? (
                        msg.text
                      ) : (
                        <FormattedText text={msg.text} isLight={isLight} isUser={false} />
                      )}
                    </div>

                    {/* Sources */}
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] text-zinc-500">
                        <Globe className="w-3 h-3 text-blue-500" />
                        <span>Источники:</span>
                        {msg.sources.map((src, i) => (
                          <a
                            key={i}
                            href={src.uri}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 hover:underline"
                          >
                            <span className="max-w-[120px] truncate">{src.title}</span>
                            <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                          </a>
                        ))}
                      </div>
                    )}

                    {/* Actions for AI responses */}
                    {!isUser && (
                      <div className="flex items-center gap-2 pt-1 text-xs">
                        <button
                          onClick={() => handleCopy(msg.id, msg.text)}
                          className={`p-1 rounded transition ${
                            isLight ? 'text-slate-500 hover:text-blue-600' : 'text-zinc-400 hover:text-blue-400'
                          }`}
                          title="Скопировать ответ"
                        >
                          {copiedId === msg.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>

                        {/* Speaker Voice Button with dynamic visualizer */}
                        <button
                          onClick={() => handleSpeak(msg)}
                          className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${
                            isSpeakingThis
                              ? 'bg-blue-600 text-white animate-pulse'
                              : isLight
                              ? 'bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200'
                              : 'bg-[#080f24] hover:bg-blue-950 text-blue-300 border border-blue-900/60'
                          }`}
                          title={isSpeakingThis ? 'Остановить озвучку' : 'Слушать голос DayzAI'}
                        >
                          {isSpeakingThis ? (
                            <>
                              <VolumeX className="w-3.5 h-3.5" />
                              <span>Говорит...</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3.5 h-3.5 text-blue-500" />
                              <span>Озвучить ответ</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isLoading && (
              <div className="flex items-center gap-3">
                <DayzIcon className="w-6 h-6 animate-pulse" />
                <span className="text-xs text-blue-500 animate-pulse font-bold">
                  DayzAI формулирует ответ...
                </span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* DOCKED BOTTOM CAPSULE INPUT */}
          <div className="p-2 sm:p-4 pb-20 sm:pb-4 w-full max-w-3xl mx-auto">
            {attachments.length > 0 && (
              <div
                className={`flex flex-wrap gap-2 mb-2 p-2 rounded-xl border ${
                  isLight ? 'bg-blue-50 border-blue-200' : 'bg-[#080f24] border-blue-900/60'
                }`}
              >
                {attachments.map((att, i) => (
                  <div
                    key={i}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs ${
                      isLight ? 'bg-white text-blue-900 border border-blue-200' : 'bg-blue-950 text-blue-200'
                    }`}
                  >
                    <span className="max-w-[120px] truncate">{att.name}</span>
                    <button
                      onClick={() => setAttachments((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-blue-400 hover:text-red-400"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className={`relative flex items-center gap-2 px-3 sm:px-4 py-2.5 rounded-full border shadow-xl transition-all ${
                isLight
                  ? 'bg-white border-blue-200 shadow-blue-200/30 focus-within:border-blue-500'
                  : 'bg-[#080f24] border-blue-900/60 focus-within:border-blue-500'
              }`}
            >
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`p-2 rounded-full ${
                  isLight ? 'text-slate-500 hover:bg-blue-50 hover:text-blue-600' : 'text-zinc-400 hover:bg-blue-950/50 hover:text-blue-400'
                }`}
                title="Прикрепить файл"
              >
                <Plus className="w-5 h-5" />
              </button>

              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={isRecording ? 'Слушаю вас...' : 'Спросите DayzAI...'}
                className={`flex-1 min-w-0 bg-transparent border-none text-sm outline-none px-2 ${
                  isLight ? 'text-slate-900 placeholder-slate-400' : 'text-zinc-100 placeholder-zinc-500'
                }`}
              />

              {/* Direct Live Voice Orb Trigger */}
              <button
                type="button"
                onClick={() => {
                  unlockAudio();
                  onOpenVoiceOrb();
                }}
                className={`p-2 rounded-full transition-all shrink-0 flex items-center justify-center ${
                  isLight
                    ? 'text-blue-600 hover:bg-blue-100 bg-blue-50'
                    : 'text-blue-400 hover:bg-blue-900/50 bg-blue-950/40'
                }`}
                title="Голосовой диалог (Live Voice)"
              >
                <Radio className="w-4 h-4 text-blue-500 animate-pulse" />
              </button>

              {/* Auto Voice Output Toggle Button */}
              <button
                type="button"
                onClick={toggleAutoVoiceSpeech}
                className={`hidden sm:flex p-2 rounded-full transition-all shrink-0 items-center justify-center ${
                  voiceConfig.autoSpeakResponses
                    ? 'bg-blue-600 text-white shadow-xs'
                    : isLight
                    ? 'text-slate-500 hover:bg-blue-50 hover:text-blue-600'
                    : 'text-zinc-400 hover:bg-blue-950/50 hover:text-blue-400'
                }`}
                title={
                  voiceConfig.autoSpeakResponses
                    ? 'Озвучивание ответов: ВКЛ'
                    : 'Включить автоматическую озвучку ответов'
                }
              >
                {voiceConfig.autoSpeakResponses ? (
                  <Volume2 className="w-4 h-4 text-white" />
                ) : (
                  <VolumeX className="w-4 h-4 opacity-70" />
                )}
              </button>

              {/* Sound & Voice Settings Button */}
              <button
                type="button"
                onClick={() => {
                  unlockAudio();
                  if (onOpenVoiceStudio) onOpenVoiceStudio();
                }}
                className={`hidden sm:flex p-2 rounded-full transition-all shrink-0 items-center justify-center ${
                  isLight
                    ? 'text-slate-500 hover:bg-blue-50 hover:text-blue-600'
                    : 'text-zinc-400 hover:bg-blue-950/50 hover:text-blue-400'
                }`}
                title="Настройка звука и приятных голосов"
              >
                <Sliders className="w-4 h-4" />
              </button>

              {/* Speech-to-Text Microphone Button */}
              <button
                type="button"
                onClick={toggleRecording}
                className={`p-2 rounded-full transition-all shrink-0 ${
                  isRecording
                    ? 'bg-red-500 text-white animate-pulse'
                    : isLight
                    ? 'text-slate-600 hover:text-blue-600 hover:bg-blue-50'
                    : 'text-zinc-400 hover:text-blue-400 hover:bg-blue-950/50'
                }`}
                title="Голосовой набор текста"
              >
                {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              <button
                type="submit"
                disabled={(!inputText.trim() && attachments.length === 0) || isLoading}
                className="p-2 rounded-full bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-40 transition shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
