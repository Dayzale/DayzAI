import React from 'react';
import {
  SquarePen,
  Search,
  LayoutGrid,
  FolderClosed,
  Clock,
  Settings,
  Volume2,
  ShieldCheck,
  MessageSquare,
  GraduationCap,
} from 'lucide-react';
import { DayzIcon } from './DayzLogo';
import { ActiveTab, ThemeMode } from '../types';

interface SidebarRailProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onNewChat: () => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
  onOpenTools: () => void;
  onOpenVoiceOrb: () => void;
  onOpenAdmin: () => void;
  isAdminLoggedIn?: boolean;
  theme: ThemeMode;
}

export const SidebarRail: React.FC<SidebarRailProps> = ({
  activeTab,
  onSelectTab,
  onNewChat,
  onOpenHistory,
  onOpenSettings,
  onOpenTools,
  onOpenVoiceOrb,
  onOpenAdmin,
  isAdminLoggedIn = false,
  theme,
}) => {
  const isLight = theme === 'light';

  const iconBase = `p-2.5 rounded-xl transition-all relative flex items-center justify-center ${
    isLight
      ? 'text-slate-600 hover:text-blue-600 hover:bg-blue-50'
      : 'text-zinc-400 hover:text-blue-400 hover:bg-blue-950/40'
  }`;

  const iconActive = isLight
    ? 'text-blue-600 bg-blue-100/70 font-semibold shadow-xs'
    : 'text-blue-400 bg-blue-950/60 border border-blue-800/40 font-semibold shadow-md shadow-blue-950/50';

  return (
    <>
      {/* DESKTOP / TABLET: Vertical Left Rail */}
      <nav
        className={`hidden sm:flex w-14 sm:w-16 shrink-0 h-full flex-col items-center justify-between py-4 border-r transition-colors z-20 select-none ${
          isLight
            ? 'bg-white border-blue-100 text-slate-800'
            : 'bg-[#050811] border-blue-950/60 text-zinc-100'
        }`}
      >
        {/* Top Group: DayzAI Brand Icon + Navigation */}
        <div className="flex flex-col items-center gap-3 w-full">
          {/* DayzAI Official Logo Icon */}
          <button
            onClick={() => onSelectTab('chat')}
            className="p-1 hover:scale-105 active:scale-95 transition-transform"
            title="DayzAI"
          >
            <DayzIcon className="w-8 h-8 shadow-xs" />
          </button>

          <div
            className={`w-8 border-t my-0.5 ${
              isLight ? 'border-blue-100' : 'border-blue-950/60'
            }`}
          />

          {/* 1. New Chat */}
          <button onClick={onNewChat} className={iconBase} title="Новый диалог">
            <SquarePen className="w-5 h-5" />
          </button>

          {/* 2. Search / History */}
          <button onClick={onOpenHistory} className={iconBase} title="Поиск диалогов">
            <Search className="w-5 h-5" />
          </button>

          {/* 3. Grid / Tools (Homework & Grammar) */}
          <button
            onClick={onOpenTools}
            className={`${iconBase} ${
              activeTab === 'homework' || activeTab === 'grammar' ? iconActive : ''
            }`}
            title="Инструменты: Домашка и Корректор"
          >
            <LayoutGrid className="w-5 h-5" />
          </button>

          {/* 4. Vault / Documents */}
          <button
            onClick={() => onSelectTab('vault')}
            className={`${iconBase} ${activeTab === 'vault' ? iconActive : ''}`}
            title="Хранилище Документов (Vault)"
          >
            <FolderClosed className="w-5 h-5" />
          </button>

          {/* 5. Voice Assistant Quick Launch */}
          <button
            onClick={onOpenVoiceOrb}
            className={`${iconBase} group`}
            title="Голосовой Помощник DayzAI (Live Voice)"
          >
            <Volume2 className="w-5 h-5 group-hover:text-blue-500 transition-colors" />
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
          </button>

          {/* 6. Clock / History */}
          <button onClick={onOpenHistory} className={iconBase} title="История диалогов">
            <Clock className="w-5 h-5" />
          </button>
        </div>

        {/* Bottom Group: Admin Panel + Settings + Profile */}
        <div className="flex flex-col items-center gap-2.5 w-full">
          {/* Admin Panel button */}
          <button
            onClick={onOpenAdmin}
            className={`${iconBase} ${activeTab === 'admin' ? iconActive : ''} relative`}
            title="Личная админ-панель Dayzale (Далер Фахридинов)"
          >
            <ShieldCheck className="w-5 h-5 text-blue-500" />
            {isAdminLoggedIn && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            )}
          </button>

          {/* Settings */}
          <button
            onClick={onOpenSettings}
            className={`${iconBase} relative`}
            title="Настройки, E2EE и Синхронизация"
          >
            <Settings className="w-5 h-5" />
            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-blue-500" />
          </button>

          {/* User Avatar Circle */}
          <div
            className="w-8 h-8 rounded-full bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center justify-center cursor-pointer transition shadow-md shadow-blue-600/30"
            title="Профиль администратора Dayzale"
            onClick={onOpenAdmin}
          >
            D
          </div>
        </div>
      </nav>

      {/* MOBILE: Sleek Touch-Friendly Bottom Bar (All Phones) */}
      <nav
        className={`sm:hidden fixed bottom-0 left-0 right-0 z-40 h-14 border-t flex items-center justify-around px-2 backdrop-blur-md select-none transition-colors ${
          isLight
            ? 'bg-white/95 border-slate-200 text-slate-800'
            : 'bg-[#040815]/95 border-blue-950/80 text-zinc-100'
        }`}
      >
        {/* Chat */}
        <button
          onClick={() => onSelectTab('chat')}
          className={`flex flex-col items-center gap-0.5 p-1.5 rounded-xl ${
            activeTab === 'chat' ? 'text-blue-500 font-bold' : 'text-slate-400'
          }`}
        >
          <MessageSquare className="w-5 h-5" />
          <span className="text-[10px]">Чат</span>
        </button>

        {/* Homework / Tools */}
        <button
          onClick={onOpenTools}
          className={`flex flex-col items-center gap-0.5 p-1.5 rounded-xl ${
            activeTab === 'homework' || activeTab === 'grammar'
              ? 'text-blue-500 font-bold'
              : 'text-slate-400'
          }`}
        >
          <GraduationCap className="w-5 h-5" />
          <span className="text-[10px]">Домашка</span>
        </button>

        {/* Live Voice Center Button */}
        <button
          onClick={onOpenVoiceOrb}
          className="relative -top-2 w-12 h-12 rounded-full bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center shadow-lg shadow-blue-500/40 active:scale-95 transition"
        >
          <Volume2 className="w-6 h-6 animate-pulse" />
        </button>

        {/* Vault */}
        <button
          onClick={() => onSelectTab('vault')}
          className={`flex flex-col items-center gap-0.5 p-1.5 rounded-xl ${
            activeTab === 'vault' ? 'text-blue-500 font-bold' : 'text-slate-400'
          }`}
        >
          <FolderClosed className="w-5 h-5" />
          <span className="text-[10px]">Vault</span>
        </button>

        {/* Profile / Admin */}
        <button
          onClick={onOpenAdmin}
          className={`flex flex-col items-center gap-0.5 p-1.5 rounded-xl relative ${
            activeTab === 'admin' ? 'text-blue-500 font-bold' : 'text-slate-400'
          }`}
          title={isAdminLoggedIn ? 'Личная админ-панель Dayzale' : 'Вход в аккаунт'}
        >
          <ShieldCheck className="w-5 h-5" />
          <span className="text-[10px]">{isAdminLoggedIn ? 'Админ' : 'Вход'}</span>
          {isAdminLoggedIn && (
            <span className="absolute top-1 right-2 w-1.5 h-1.5 rounded-full bg-emerald-500" />
          )}
        </button>
      </nav>
    </>
  );
};
