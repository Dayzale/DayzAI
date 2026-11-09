import React, { useState } from 'react';
import { Search, X, MessageSquare, Trash2, Plus } from 'lucide-react';
import { ChatSession, ThemeMode } from '../types';

interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: ChatSession[];
  currentSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewSession: () => void;
  onDeleteSession: (id: string, e: React.MouseEvent) => void;
  theme: ThemeMode;
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  isOpen,
  onClose,
  sessions,
  currentSessionId,
  onSelectSession,
  onNewSession,
  onDeleteSession,
  theme,
}) => {
  const [search, setSearch] = useState('');
  if (!isOpen) return null;

  const isLight = theme === 'light';

  const filtered = sessions.filter((s) =>
    s.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />
      <div
        className={`fixed inset-y-0 left-14 sm:left-16 z-50 w-72 sm:w-80 border-r flex flex-col shadow-2xl transition-all duration-200 select-none ${
          isLight
            ? 'bg-white border-blue-200 text-slate-900'
            : 'bg-[#050811] border-blue-950/80 text-zinc-100'
        }`}
      >
        {/* Drawer Header */}
        <div className={`p-4 border-b flex items-center justify-between ${isLight ? 'border-blue-100' : 'border-blue-950/60'}`}>
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm">История диалогов</span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold ${isLight ? 'bg-blue-50 text-blue-600' : 'bg-blue-950/50 text-blue-400'}`}>
              {sessions.length}
            </span>
          </div>
          <button
            onClick={onClose}
            className={`p-1 rounded-lg ${isLight ? 'text-slate-400 hover:bg-blue-50' : 'text-zinc-400 hover:bg-zinc-800'}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Action: New Chat */}
        <div className="p-3">
          <button
            onClick={() => {
              onNewSession();
              onClose();
            }}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs shadow-md shadow-blue-600/30 transition active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Новый диалог</span>
          </button>
        </div>

        {/* Search */}
        <div className="px-3 mb-2">
          <div className="relative">
            <Search className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 ${isLight ? 'text-slate-400' : 'text-zinc-500'}`} />
            <input
              type="text"
              placeholder="Поиск диалогов..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`w-full pl-8 pr-3 py-1.5 rounded-xl text-xs border focus:outline-none focus:border-blue-500 transition ${
                isLight
                  ? 'bg-blue-50/30 border-blue-200 text-slate-900 placeholder-slate-400'
                  : 'bg-[#0b1120] border-blue-950 text-zinc-200 placeholder-zinc-500'
              }`}
            />
          </div>
        </div>

        {/* Sessions list */}
        <div className="flex-1 overflow-y-auto px-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-400">
              {search ? 'Ничего не найдено' : 'История пуста'}
            </div>
          ) : (
            filtered.map((s) => {
              const isSelected = s.id === currentSessionId;
              return (
                <div
                  key={s.id}
                  onClick={() => {
                    onSelectSession(s.id);
                    onClose();
                  }}
                  className={`group flex items-center justify-between px-3 py-2.5 rounded-xl text-xs cursor-pointer transition ${
                    isSelected
                      ? isLight
                        ? 'bg-blue-50 text-blue-600 font-bold border border-blue-200'
                        : 'bg-blue-950/40 text-blue-400 font-bold border border-blue-900/60'
                      : isLight
                      ? 'text-slate-600 hover:bg-blue-50/50 hover:text-blue-600'
                      : 'text-zinc-400 hover:bg-blue-950/20 hover:text-zinc-200'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate pr-2">
                    <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-70" />
                    <span className="truncate">{s.title || 'Новый диалог'}</span>
                  </div>
                  <button
                    onClick={(e) => onDeleteSession(s.id, e)}
                    className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 p-1 rounded transition"
                    title="Удалить"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </>
  );
};
