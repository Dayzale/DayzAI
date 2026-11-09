import React, { useRef, useState, useEffect } from 'react';
import {
  X,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  Sparkles,
  ArrowRight,
  GraduationCap,
} from 'lucide-react';
import { ThemeMode } from '../types';
import { DayzIcon, DayzWordmark } from './DayzLogo';

interface IntroVideoModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme: ThemeMode;
}

export const IntroVideoModal: React.FC<IntroVideoModalProps> = ({
  isOpen,
  onClose,
  theme,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsPlaying(true);
      // Try to autoplay with sound, fallback if browser requires user gesture
      if (videoRef.current) {
        videoRef.current.currentTime = 0;
        videoRef.current
          .play()
          .catch(() => {
            // If autoplay with sound was blocked, mute and retry
            if (videoRef.current) {
              videoRef.current.muted = true;
              setIsMuted(true);
              videoRef.current.play().catch(() => {});
            }
          });
      }
    } else {
      if (videoRef.current) {
        videoRef.current.pause();
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isLight = theme === 'light';

  const handleTogglePlay = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play();
      setIsPlaying(true);
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  const handleToggleMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !videoRef.current.muted;
    setIsMuted(videoRef.current.muted);
  };

  const handleFullScreen = () => {
    if (!videoRef.current) return;
    if (videoRef.current.requestFullscreen) {
      videoRef.current.requestFullscreen();
    }
  };

  const handleDismiss = () => {
    if (dontShowAgain) {
      try {
        localStorage.setItem('dayzai_dont_show_intro_video', 'true');
      } catch {
        // ignore
      }
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md select-none transition-all">
      <div
        className={`w-full max-w-2xl rounded-3xl border shadow-2xl overflow-hidden flex flex-col transition-all ${
          isLight
            ? 'bg-white border-blue-200 text-slate-900 shadow-blue-200/50'
            : 'bg-[#060c1d] border-blue-900/80 text-zinc-100 shadow-black'
        }`}
      >
        {/* Top Header */}
        <div
          className={`px-4 sm:px-6 py-3.5 border-b flex items-center justify-between shrink-0 ${
            isLight
              ? 'bg-slate-50 border-slate-200'
              : 'bg-[#040814] border-blue-950/80'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <DayzIcon className="w-7 h-7" />
            <DayzWordmark isLight={isLight} className="text-lg" />
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Sparkles className="w-3 h-3 text-blue-500" />
              Презентация
            </span>
          </div>

          <button
            onClick={handleDismiss}
            className={`p-1.5 rounded-xl transition ${
              isLight ? 'hover:bg-slate-200 text-slate-500' : 'hover:bg-blue-950 text-zinc-400'
            }`}
            title="Закрыть"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Video Player Area */}
        <div className="relative bg-black aspect-video flex items-center justify-center overflow-hidden group">
          <video
            ref={videoRef}
            src="/assets/aistudio/dayzai_sound_42c4b319.mp4"
            playsInline
            onEnded={() => setIsPlaying(false)}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            className="w-full h-full object-contain cursor-pointer"
            onClick={handleTogglePlay}
          />

          {/* Quick overlay controls */}
          <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex items-center justify-between opacity-90 group-hover:opacity-100 transition-opacity">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="p-2 rounded-xl bg-white/20 hover:bg-white/30 text-white backdrop-blur-xs transition"
                title={isPlaying ? 'Пауза' : 'Воспроизведение'}
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={handleToggleMute}
                className="p-2 rounded-xl bg-white/20 hover:bg-white/30 text-white backdrop-blur-xs transition"
                title={isMuted ? 'Включить звук' : 'Выключить звук'}
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>

            <button
              type="button"
              onClick={handleFullScreen}
              className="p-2 rounded-xl bg-white/20 hover:bg-white/30 text-white backdrop-blur-xs transition"
              title="На весь экран"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Footer Info & Action */}
        <div className="p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <label className="flex items-center gap-2 cursor-pointer text-xs select-none">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
            />
            <span className={isLight ? 'text-slate-600' : 'text-zinc-400'}>
              Больше не показывать при входе
            </span>
          </label>

          <button
            onClick={handleDismiss}
            className="w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition shadow-md shadow-blue-600/30 flex items-center justify-center gap-2 active:scale-95"
          >
            <span>Перейти к DayzAI</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
