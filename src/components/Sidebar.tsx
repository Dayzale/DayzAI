import React, { useState } from 'react';
import {
  MessageSquare,
  GraduationCap,
  PenTool,
  Archive,
  Volume2,
  Shield,
  Download,
  Plus,
  Trash2,
  Search,
  Pin,
  X,
  Sparkles,
} from 'lucide-react';
import { ActiveTab, ChatSession } from '../types';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  sessions: ChatSession[];
  currentSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewSession: () => void;
  onDeleteSession: (id: string, e: React.MouseEvent) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  sessions,
  currentSessionId,
  onSelectSession,
  onNewSession,
  onDeleteSession,
  isOpenMobile,
  onCloseMobile,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredSessions = sessions.filter((s) =>
    s.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const navItems: Array<{ tab: ActiveTab; label: string; icon: React.ReactNode; badge?: string }> = [
    { tab: 'chat', label: 'Чат DayzAI', icon: <MessageSquare className="w-4 h-4" /> },
    { tab: 'homework', label: 'Домашка & Репетитор', icon: <GraduationCap className="w-4 h-4" />, badge: 'AI' },
    { tab: 'grammar', label: 'Редактор & Корректор', icon: <PenTool className="w-4 h-4" /> },
    { tab: 'vault', label: 'Хранилище Документов', icon: <Archive className="w-4 h-4" /> },
    { tab: 'voice', label: 'Голосовой Помощник', icon: <Volume2 className="w-4 h-4" /> },
    { tab: 'sync', label: 'Синхронизация & E2EE', icon: <Shield className="w-4 h-4" /> },
    { tab: 'export', label: 'Экспорт & Бэкап', icon: <Download className="w-4 h-4" /> },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
          onClick={onCloseMobile}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed md:static inset-y-0 left-0 z-50 flex flex-col w-72 bg-zinc-950 border-r border-zinc-800/80 text-zinc-200 transition-transform duration-300 ease-in-out md:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Mobile Header / Close Button */}
        <div className="flex items-center justify-between p-3.5 border-b border-zinc-800/60 md:hidden">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-indigo-600 to-pink-500 flex items-center justify-center font-bold text-xs text-white">
              D
            </div>
            <span className="font-semibold text-sm">DayzAI Навигация</span>
          </div>
          <button
            onClick={onCloseMobile}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action: New Chat Button */}
        <div className="p-3">
          <button
            onClick={() => {
              onNewSession();
              onSelectTab('chat');
              onCloseMobile();
            }}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-medium text-sm shadow-md shadow-indigo-600/15 transition active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" />
            <span>Новый диалог</span>
          </button>
        </div>

        {/* Primary Navigation Tabs */}
        <div className="px-2 space-y-0.5">
          {navItems.map((item) => {
            const isActive = activeTab === item.tab;
            return (
              <button
                key={item.tab}
                onClick={() => {
                  onSelectTab(item.tab);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs sm:text-sm font-medium transition ${
                  isActive
                    ? 'bg-zinc-800/90 text-white shadow-inner font-semibold border border-zinc-700/60'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/80'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className={isActive ? 'text-indigo-400' : 'text-zinc-400'}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="my-2 border-t border-zinc-800/80 mx-3" />

        {/* Chat History Section */}
        <div className="flex items-center justify-between px-3 mb-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            История диалогов
          </span>
          <span className="text-[10px] text-zinc-500 bg-zinc-900 px-1.5 py-0.5 rounded">
            {sessions.length}
          </span>
        </div>

        {/* Search Chats Input */}
        <div className="px-3 mb-2">
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 absolute left-2.5 text-zinc-500 pointer-events-none" />
            <input
              type="text"
              placeholder="Поиск диалогов..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-zinc-900/80 border border-zinc-800/80 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-indigo-500 transition"
            />
          </div>
        </div>

        {/* Sessions List */}
        <div className="flex-1 overflow-y-auto px-2 space-y-1">
          {filteredSessions.length === 0 ? (
            <div className="text-center py-6 text-zinc-500 text-xs">
              {searchQuery ? 'Диалогов не найдено' : 'Пока нет сохраненных чатов'}
            </div>
          ) : (
            filteredSessions.map((session) => {
              const isSelected = activeTab === 'chat' && currentSessionId === session.id;
              return (
                <div
                  key={session.id}
                  onClick={() => {
                    onSelectSession(session.id);
                    onSelectTab('chat');
                    onCloseMobile();
                  }}
                  className={`group relative flex items-center justify-between px-3 py-2 rounded-xl text-xs cursor-pointer transition ${
                    isSelected
                      ? 'bg-zinc-800/70 text-zinc-100 font-medium border border-zinc-700/50'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate pr-2">
                    <MessageSquare className="w-3.5 h-3.5 shrink-0 text-zinc-500 group-hover:text-zinc-300" />
                    <span className="truncate">{session.title || 'Новый диалог'}</span>
                  </div>

                  {/* Actions on hover */}
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                    <button
                      onClick={(e) => onDeleteSession(session.id, e)}
                      className="p-1 rounded text-zinc-500 hover:text-red-400 hover:bg-zinc-800"
                      title="Удалить диалог"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* User / Storage Footer */}
        <div className="p-3 border-t border-zinc-800/80 bg-zinc-950/60 text-xs text-zinc-400 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="font-mono text-[11px] text-zinc-300">DayzAI Core</span>
          </div>
          <span className="text-[10px] text-zinc-500">v2.5 Local/E2EE</span>
        </div>
      </aside>
    </>
  );
};
