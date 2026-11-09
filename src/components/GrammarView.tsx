import React, { useState } from 'react';
import {
  PenTool,
  CheckCircle,
  Sparkles,
  Copy,
  Check,
  RotateCcw,
  SlidersHorizontal,
  ArrowRight,
  ArrowLeft,
  BookOpen,
} from 'lucide-react';
import { GrammarReport, ThemeMode } from '../types';
import { analyzeGrammarOffline } from '../lib/offline-ai';

interface GrammarViewProps {
  onCheckGrammar: (text: string, mode: string, tone: string) => Promise<GrammarReport>;
  isOnline: boolean;
  theme: ThemeMode;
  onBackToChat: () => void;
}

export const GrammarView: React.FC<GrammarViewProps> = ({
  onCheckGrammar,
  isOnline,
  theme,
  onBackToChat,
}) => {
  const [inputText, setInputText] = useState('');
  const [report, setReport] = useState<GrammarReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [selectedMode, setSelectedMode] = useState('full');
  const [selectedTone, setSelectedTone] = useState('natural');

  const isLight = theme === 'light';

  const handleCheck = async () => {
    if (!inputText.trim()) return;
    setIsLoading(true);

    try {
      if (!isOnline) {
        const offlineRes = analyzeGrammarOffline(inputText);
        setReport(offlineRes);
        setIsLoading(false);
        return;
      }

      const res = await onCheckGrammar(inputText, selectedMode, selectedTone);
      setReport(res);
    } catch {
      const offlineRes = analyzeGrammarOffline(inputText);
      setReport(offlineRes);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyCorrected = () => {
    if (!report?.correctedText) return;
    navigator.clipboard.writeText(report.correctedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className={`flex-1 overflow-y-auto p-4 md:p-6 transition-colors ${
        isLight ? 'bg-[#fcfcfd] text-zinc-900' : 'bg-black text-zinc-100'
      }`}
    >
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <button
            onClick={onBackToChat}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition ${
              isLight
                ? 'bg-white hover:bg-zinc-100 text-zinc-700 border-zinc-200'
                : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border-zinc-800'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Вернуться в чат</span>
          </button>
        </div>

        {/* Banner */}
        <div
          className={`p-5 rounded-2xl border transition-colors ${
            isLight
              ? 'bg-gradient-to-r from-emerald-50 via-teal-50 to-white border-emerald-100 text-zinc-900'
              : 'bg-zinc-950 border-zinc-800/80 text-zinc-100'
          }`}
        >
          <div className="flex items-center gap-2 mb-1.5">
            <PenTool className="w-5 h-5 text-emerald-500" />
            <h1 className="text-lg md:text-xl font-semibold">
              Редактор & Корректор Текста
            </h1>
          </div>
          <p className={`text-xs max-w-xl ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
            Проверка сочинений, эссе и домашних заданий. Находит орфографические, пунктуационные и речевые ошибки с правилами.
          </p>
        </div>

        {/* Mode Bar */}
        <div
          className={`flex flex-wrap items-center gap-2 text-xs p-3 rounded-xl border ${
            isLight ? 'bg-white border-zinc-200' : 'bg-zinc-950 border-zinc-800'
          }`}
        >
          {[
            { id: 'full', label: 'Полная проверка' },
            { id: 'essay', label: 'Сочинение / Эссе' },
            { id: 'business', label: 'Деловой стиль' },
            { id: 'spelling_only', label: 'Только орфография' },
          ].map((m) => (
            <button
              key={m.id}
              onClick={() => setSelectedMode(m.id)}
              className={`px-2.5 py-1 rounded-lg transition ${
                selectedMode === m.id
                  ? 'bg-emerald-600 text-white font-medium'
                  : isLight
                  ? 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                  : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Text Input */}
        <div className="space-y-2">
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Вставьте текст или сочинение для проверки..."
            rows={4}
            className={`w-full p-3.5 rounded-xl border text-sm outline-none focus:border-emerald-500 transition ${
              isLight ? 'bg-white border-zinc-200 text-zinc-900' : 'bg-zinc-950 border-zinc-800 text-zinc-100'
            }`}
          />

          <button
            onClick={handleCheck}
            disabled={!inputText.trim() || isLoading}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md transition disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <Sparkles className="w-4 h-4 animate-spin" />
                <span>DayzAI проверяет правила...</span>
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4" />
                <span>Проверить и исправить ошибки</span>
              </>
            )}
          </button>
        </div>

        {/* Report Output */}
        {report && (
          <div className="space-y-4">
            <div
              className={`flex items-center justify-between p-4 rounded-xl border ${
                isLight ? 'bg-white border-zinc-200' : 'bg-zinc-950 border-zinc-800'
              }`}
            >
              <div className="text-xs">
                <div className="font-semibold">{report.summary}</div>
              </div>
              <div className="font-bold text-sm text-emerald-500">
                {report.score} / 100
              </div>
            </div>

            {/* Diff */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div
                className={`p-4 rounded-xl border ${
                  isLight ? 'bg-zinc-50 border-zinc-200' : 'bg-zinc-950 border-zinc-800'
                }`}
              >
                <div className="text-xs font-semibold text-zinc-400 mb-2">БЫЛО</div>
                <p className="text-xs leading-relaxed whitespace-pre-wrap">{inputText}</p>
              </div>

              <div
                className={`p-4 rounded-xl border ${
                  isLight ? 'bg-emerald-50/50 border-emerald-200' : 'bg-emerald-950/20 border-emerald-900/40'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-500 mb-2">
                  <span>ИСПРАВЛЕНО</span>
                  <button
                    onClick={handleCopyCorrected}
                    className="flex items-center gap-1 text-[11px] hover:underline"
                  >
                    {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copied ? 'Скопировано' : 'Копировать'}</span>
                  </button>
                </div>
                <p className="text-xs leading-relaxed whitespace-pre-wrap font-medium">
                  {report.correctedText}
                </p>
              </div>
            </div>

            {/* Rules list */}
            {report.changes && report.changes.length > 0 && (
              <div
                className={`p-4 rounded-xl border space-y-2 ${
                  isLight ? 'bg-white border-zinc-200' : 'bg-zinc-950 border-zinc-800'
                }`}
              >
                <div className="text-xs font-semibold uppercase text-zinc-500 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Правила русского языка ({report.changes.length})</span>
                </div>
                {report.changes.map((c, idx) => (
                  <div
                    key={idx}
                    className={`p-2.5 rounded-lg text-xs space-y-1 ${
                      isLight ? 'bg-zinc-50' : 'bg-zinc-900/60'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="line-through text-red-500 font-mono">{c.original}</span>
                      <ArrowRight className="w-3 h-3 text-zinc-400" />
                      <span className="text-emerald-500 font-semibold font-mono">{c.corrected}</span>
                    </div>
                    <div className="text-zinc-500 text-[11px]">{c.rule}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
