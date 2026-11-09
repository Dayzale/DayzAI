import React, { useState, useRef } from 'react';
import {
  GraduationCap,
  Sparkles,
  Camera,
  Upload,
  Copy,
  Check,
  Archive,
  Volume2,
  Trash2,
  ArrowLeft,
} from 'lucide-react';
import { Attachment, HomeworkItem, VoiceAssistantConfig, ThemeMode } from '../types';
import { solveMathOffline } from '../lib/offline-ai';
import { speakText } from '../lib/speech';
import { FormattedText } from './FormattedText';

interface HomeworkViewProps {
  onSolveHomework: (
    problemText: string,
    subject: string,
    grade: string,
    attachments: Attachment[]
  ) => Promise<string>;
  history: HomeworkItem[];
  onSaveToVault: (item: HomeworkItem) => void;
  onDeleteHistoryItem: (id: string) => void;
  isOnline: boolean;
  voiceConfig: VoiceAssistantConfig;
  theme: ThemeMode;
  onBackToChat: () => void;
}

const SUBJECTS = [
  'Алгебра и Математика',
  'Геометрия',
  'Физика',
  'Химия',
  'Русский язык',
  'Литература',
  'Английский язык',
  'История',
  'Информатика и Код',
];

const GRADES = ['1-4 класс', '5-9 класс', '10-11 класс', 'Студент / ВУЗ'];

export const HomeworkView: React.FC<HomeworkViewProps> = ({
  onSolveHomework,
  history,
  onSaveToVault,
  onDeleteHistoryItem,
  isOnline,
  voiceConfig,
  theme,
  onBackToChat,
}) => {
  const [selectedSubject, setSelectedSubject] = useState(SUBJECTS[0]);
  const [selectedGrade, setSelectedGrade] = useState(GRADES[1]);
  const [problemText, setProblemText] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [currentSolution, setCurrentSolution] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedVaultId, setSavedVaultId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isLight = theme === 'light';

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = reader.result as string;
        const b64 = res.split(',')[1] || '';
        setAttachments((prev) => [
          ...prev,
          {
            name: file.name,
            mimeType: file.type || 'image/jpeg',
            data: b64,
            size: file.size,
          },
        ]);
      };
      reader.readAsDataURL(file);
    });

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSolve = async () => {
    if (!problemText.trim() && attachments.length === 0) return;
    setIsLoading(true);
    setCurrentSolution(null);
    setSavedVaultId(null);

    try {
      if (!isOnline) {
        const offlineMath = solveMathOffline(problemText);
        if (offlineMath) {
          setCurrentSolution(offlineMath);
          setIsLoading(false);
          return;
        }
      }

      const solution = await onSolveHomework(
        problemText,
        selectedSubject,
        selectedGrade,
        attachments
      );
      setCurrentSolution(solution);
    } catch (err: any) {
      setCurrentSolution(
        `❌ Ошибка при решении: ${err.message || 'Попробуйте снова'}.`
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    if (!currentSolution) return;
    navigator.clipboard.writeText(currentSolution);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveVault = () => {
    if (!currentSolution) return;
    const item: HomeworkItem = {
      id: 'hw-' + Date.now(),
      timestamp: Date.now(),
      subject: selectedSubject,
      grade: selectedGrade,
      problemText,
      solution: currentSolution,
      attachmentNames: attachments.map((a) => a.name),
    };
    onSaveToVault(item);
    setSavedVaultId(item.id);
  };

  return (
    <div
      className={`flex-1 overflow-y-auto p-4 md:p-6 transition-colors ${
        isLight ? 'bg-[#fcfcfd] text-zinc-900' : 'bg-black text-zinc-100'
      }`}
    >
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Top return button */}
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
              ? 'bg-gradient-to-r from-indigo-50 via-purple-50 to-white border-indigo-100 text-zinc-900'
              : 'bg-zinc-950 border-zinc-800/80 text-zinc-100'
          }`}
        >
          <div className="flex items-center gap-2 mb-1.5">
            <GraduationCap className="w-5 h-5 text-indigo-500" />
            <h1 className="text-lg md:text-xl font-semibold">
              Домашка & Персональный Репетитор
            </h1>
          </div>
          <p className={`text-xs max-w-xl ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
            Сфотографируйте задание или вставьте условие задачи. DayzAI сформирует пошаговый ход решения, формулы и простое объяснение.
          </p>
        </div>

        {/* Solver Form */}
        <div
          className={`p-4 md:p-6 rounded-2xl border space-y-4 shadow-xs ${
            isLight ? 'bg-white border-zinc-200' : 'bg-zinc-950 border-zinc-800'
          }`}
        >
          {/* Subjects */}
          <div>
            <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">
              Предмет:
            </label>
            <div className="flex flex-wrap gap-1.5">
              {SUBJECTS.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSelectedSubject(sub)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                    selectedSubject === sub
                      ? 'bg-indigo-600 text-white'
                      : isLight
                      ? 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                      : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800'
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>
          </div>

          {/* Grade */}
          <div>
            <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">
              Уровень сложности:
            </label>
            <div className="flex flex-wrap gap-2">
              {GRADES.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setSelectedGrade(g)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition border ${
                    selectedGrade === g
                      ? 'bg-purple-500/10 border-purple-500 text-purple-600 font-semibold'
                      : isLight
                      ? 'bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {/* Problem Textarea */}
          <div>
            <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">
              Условие задачи:
            </label>
            <textarea
              value={problemText}
              onChange={(e) => setProblemText(e.target.value)}
              placeholder="Вставьте условие задачи или уравнение..."
              rows={3}
              className={`w-full p-3 rounded-xl border text-sm outline-none focus:border-indigo-500 transition ${
                isLight ? 'bg-zinc-50 border-zinc-200 text-zinc-900' : 'bg-zinc-900 border-zinc-800 text-zinc-100'
              }`}
            />
          </div>

          {/* Attachments */}
          <div>
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileUpload}
              multiple
              accept="image/*,.pdf"
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`w-full py-2.5 px-4 rounded-xl border border-dashed text-xs flex items-center justify-center gap-2 transition ${
                isLight
                  ? 'border-zinc-300 hover:border-zinc-400 text-zinc-600'
                  : 'border-zinc-800 hover:border-zinc-700 text-zinc-400'
              }`}
            >
              <Camera className="w-4 h-4 text-indigo-500" />
              <span>
                {attachments.length > 0
                  ? `Прикреплено фото: ${attachments.length} шт.`
                  : 'Прикрепить фото тетради или скриншот задачи'}
              </span>
            </button>
          </div>

          {/* Submit */}
          <button
            onClick={handleSolve}
            disabled={(!problemText.trim() && attachments.length === 0) || isLoading}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-md transition disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <Sparkles className="w-4 h-4 animate-spin" />
                <span>DayzAI решает задачу...</span>
              </>
            ) : (
              <>
                <GraduationCap className="w-4 h-4" />
                <span>Решить задачу с пошаговым объяснением</span>
              </>
            )}
          </button>
        </div>

        {/* Solution Output */}
        {currentSolution && (
          <div
            className={`p-5 rounded-2xl border space-y-3 shadow-md ${
              isLight ? 'bg-white border-indigo-200 text-zinc-900' : 'bg-zinc-950 border-zinc-800 text-zinc-100'
            }`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800/20">
              <span className="font-semibold text-sm text-indigo-500">
                Решение от DayzAI Репетитора:
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={handleCopy}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs transition ${
                    isLight ? 'bg-zinc-100 hover:bg-zinc-200' : 'bg-zinc-900 hover:bg-zinc-800'
                  }`}
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Скопировано' : 'Копировать'}</span>
                </button>
                <button
                  onClick={handleSaveVault}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                    savedVaultId
                      ? 'bg-emerald-500/10 text-emerald-500'
                      : 'bg-indigo-600 text-white'
                  }`}
                >
                  <Archive className="w-3.5 h-3.5" />
                  <span>{savedVaultId ? 'В хранилище' : 'Сохранить'}</span>
                </button>
              </div>
            </div>

            <div className="pt-1">
              <FormattedText text={currentSolution} isLight={isLight} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
