import React from 'react';
import {
  Download,
  Sparkles,
  Sun,
  Moon,
  ShieldCheck,
  ShieldAlert,
  Volume2,
  Play,
  User,
  LogIn,
} from 'lucide-react';
import { ThemeMode, DayzUser } from '../types';

interface MinimalTopBarProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenSync: () => void;
  onOpenTools: () => void;
  onOpenVoice: () => void;
  onOpenVideo?: () => void;
  onOpenAdmin?: () => void;
  currentUser?: DayzUser | null;
  isAdminLoggedIn?: boolean;
  isE2EEEnabled: boolean;
}

export const MinimalTopBar: React.FC<MinimalTopBarProps> = ({
  theme,
  onToggleTheme,
  onOpenSync,
  onOpenTools,
  onOpenVoice,
  onOpenVideo,
  onOpenAdmin,
  currentUser,
  isAdminLoggedIn = false,
  isE2EEEnabled,
}) => {
  const isLight = theme === 'light';

  return (
    <div className="absolute top-2 sm:top-3 right-2 sm:right-4 z-30 flex items-center gap-1.5 sm:gap-2 select-none">
      {/* Intro Video Presentation Button */}
      {onOpenVideo && (
        <button
          onClick={onOpenVideo}
          className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-semibold border transition active:scale-95 shadow-xs ${
            isLight
              ? 'bg-blue-50/90 hover:bg-blue-100 text-blue-700 border-blue-200'
              : 'bg-blue-950/40 hover:bg-blue-900/60 text-blue-300 border-blue-900/60'
          }`}
          title="Смотреть видео-презентацию DayzAI"
        >
          <Play className="w-3.5 h-3.5 text-blue-500 fill-blue-500/20" />
          <span className="hidden sm:inline">Видео</span>
        </button>
      )}

      {/* Admin / User Profile Button */}
      {onOpenAdmin && (
        <button
          onClick={onOpenAdmin}
          className={`flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-full text-xs font-semibold border transition active:scale-95 ${
            isAdminLoggedIn
              ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30'
              : currentUser
              ? 'bg-blue-500/10 text-blue-400 border-blue-500/30'
              : isLight
              ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200 shadow-xs'
              : 'bg-[#0b1120] hover:bg-blue-950/50 text-blue-300 border-blue-900/60'
          }`}
          title={
            isAdminLoggedIn
              ? 'Личная админ-панель Dayzale'
              : currentUser
              ? `Вы вошли как ${currentUser.displayName}`
              : 'Вход или регистрация в DayzAI'
          }
        >
          {isAdminLoggedIn ? (
            <>
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span className="font-mono font-bold">Dayzale</span>
            </>
          ) : currentUser ? (
            <>
              <User className="w-3.5 h-3.5 text-blue-500" />
              <span className="max-w-[90px] truncate">{currentUser.displayName}</span>
            </>
          ) : (
            <>
              <LogIn className="w-3.5 h-3.5 text-blue-500" />
              <span className="hidden sm:inline">Вход</span>
            </>
          )}
        </button>
      )}

      {/* Voice Assistant Shortcut */}
      <button
        onClick={onOpenVoice}
        className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition active:scale-95 ${
          isLight
            ? 'bg-blue-50/80 hover:bg-blue-100 text-blue-700 border-blue-200'
            : 'bg-blue-950/40 hover:bg-blue-900/50 text-blue-300 border-blue-800/50'
        }`}
        title="Запустить голосового помощника"
      >
        <Volume2 className="w-3.5 h-3.5 text-blue-500 animate-pulse" />
        <span>Голос</span>
      </button>

      {/* E2EE indicator badge */}
      <button
        onClick={onOpenSync}
        className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition ${
          isE2EEEnabled
            ? 'bg-blue-500/10 text-blue-400 border-blue-500/30'
            : isLight
            ? 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            : 'bg-[#0b1120] text-zinc-400 border-blue-950/80 hover:bg-zinc-900'
        }`}
        title="Сквозное шифрование E2EE (AES-256)"
      >
        {isE2EEEnabled ? (
          <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
        ) : (
          <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
        )}
        <span className="hidden md:inline">E2EE</span>
      </button>

      {/* "Get app" button */}
      <button
        onClick={onOpenSync}
        className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition ${
          isLight
            ? 'bg-white hover:bg-blue-50 text-slate-700 border-blue-200'
            : 'bg-[#0b1120] hover:bg-blue-950/40 text-zinc-300 border-blue-950/80'
        }`}
        title="Синхронизация между устройствами"
      >
        <Download className="w-3.5 h-3.5 text-blue-500" />
        <span className="hidden md:inline">Get app</span>
      </button>

      {/* "DayzAI Pro" Pill button */}
      <button
        onClick={onOpenTools}
        className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-600/30 transition active:scale-95"
      >
        <Sparkles className="w-3.5 h-3.5" />
        <span>Pro</span>
      </button>

      {/* Theme Toggle Button */}
      <button
        onClick={onToggleTheme}
        className={`p-1.5 sm:p-2 rounded-full border transition-colors ${
          isLight
            ? 'bg-white hover:bg-blue-50 border-blue-200 text-blue-600 shadow-xs'
            : 'bg-[#0b1120] hover:bg-blue-950/40 border-blue-950/80 text-blue-400'
        }`}
        title="Переключить тему"
      >
        {isLight ? (
          <Moon className="w-4 h-4 text-blue-600" />
        ) : (
          <Sun className="w-4 h-4 text-amber-400" />
        )}
      </button>
    </div>
  );
};
