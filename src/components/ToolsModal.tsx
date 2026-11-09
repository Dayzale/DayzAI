import React from 'react';
import {
  GraduationCap,
  PenTool,
  Archive,
  Volume2,
  X,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { ActiveTab, ThemeMode } from '../types';

interface ToolsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTab: (tab: ActiveTab) => void;
  theme: ThemeMode;
}

export const ToolsModal: React.FC<ToolsModalProps> = ({
  isOpen,
  onClose,
  onSelectTab,
  theme,
}) => {
  if (!isOpen) return null;
  const isLight = theme === 'light';

  const tools = [
    {
      tab: 'homework' as ActiveTab,
      title: 'Домашка & Репетитор',
      desc: 'Пошаговые решения школьных и студенческих задач, формулы, правила и проверка по фото.',
      icon: <GraduationCap className="w-5 h-5 text-blue-500" />,
      badge: 'ТОП',
    },
    {
      tab: 'grammar' as ActiveTab,
      title: 'Редактор & Корректор',
      desc: 'Исправление орфографии, пунктуации, речевых ошибок и стилистики с наглядным diff-сравнением.',
      icon: <PenTool className="w-5 h-5 text-cyan-500" />,
      badge: 'Правила',
    },
    {
      tab: 'vault' as ActiveTab,
      title: 'Хранилище Документов (Vault)',
      desc: 'Зашифрованное хранилище конспектов, файлов и учебников. Сквозное шифрование AES-256.',
      icon: <Archive className="w-5 h-5 text-blue-400" />,
      badge: 'E2EE',
    },
    {
      tab: 'voice' as ActiveTab,
      title: 'Студия Звука & Приятные Голоса',
      desc: 'Выбор приятных голосов, настройка звука, громкости, скорости речи, тембра и голосовой помощник DayzAI.',
      icon: <Volume2 className="w-5 h-5 text-blue-500" />,
      badge: 'HD Звук',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm select-none">
      <div
        className={`w-full max-w-lg rounded-2xl border p-5 shadow-2xl transition-all ${
          isLight
            ? 'bg-white border-blue-200 text-slate-900 shadow-blue-200/50'
            : 'bg-[#0b1120] border-blue-900/60 text-zinc-100 shadow-black'
        }`}
      >
        <div className={`flex items-center justify-between pb-3 border-b mb-4 ${isLight ? 'border-blue-100' : 'border-blue-950/60'}`}>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-blue-500/10 text-blue-500">
              <Sparkles className="w-4 h-4" />
            </span>
            <h2 className="font-bold text-sm sm:text-base">Инструменты DayzAI</h2>
          </div>
          <button
            onClick={onClose}
            className={`p-1 rounded-lg transition ${
              isLight ? 'text-slate-400 hover:bg-blue-50' : 'text-zinc-400 hover:bg-zinc-800'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          {tools.map((t) => (
            <div
              key={t.tab}
              onClick={() => {
                onSelectTab(t.tab);
                onClose();
              }}
              className={`p-3.5 rounded-xl border cursor-pointer transition flex items-center justify-between group ${
                isLight
                  ? 'bg-blue-50/30 hover:bg-blue-50/80 border-blue-100 hover:border-blue-300'
                  : 'bg-[#050811] hover:bg-blue-950/40 border-blue-950/80 hover:border-blue-900/60'
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`p-2 rounded-xl shrink-0 ${
                    isLight ? 'bg-white border border-blue-200' : 'bg-[#0b1120] border border-blue-900/50'
                  }`}
                >
                  {t.icon}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs sm:text-sm">{t.title}</span>
                    {t.badge && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-500 border border-blue-500/20">
                        {t.badge}
                      </span>
                    )}
                  </div>
                  <p className={`text-xs mt-0.5 leading-relaxed line-clamp-2 ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
                    {t.desc}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 group-hover:text-blue-500 transition shrink-0 ml-2" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
