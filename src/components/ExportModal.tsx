import React, { useState, useRef } from 'react';
import {
  Download,
  Upload,
  FileJson,
  FileText,
  Shield,
  Check,
  X,
} from 'lucide-react';
import { exportAllDataPackage, importDataPackage } from '../lib/storage';
import { encryptData, decryptData } from '../lib/crypto';
import { ThemeMode } from '../types';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDataRestored: () => void;
  masterPassphrase: string;
  theme?: ThemeMode;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  onDataRestored,
  masterPassphrase,
  theme = 'dark',
}) => {
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;
  const isLight = theme === 'light';

  const handleExportJSON = () => {
    const data = exportAllDataPackage();
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `DayzAI_backup_${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportEncrypted = async () => {
    if (!masterPassphrase) {
      alert('Сначала задайте мастер-пароль в разделе Синхронизация & E2EE');
      return;
    }
    const data = exportAllDataPackage();
    const encryptedString = await encryptData(data, masterPassphrase);
    const blob = new Blob([encryptedString], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `DayzAI_vault_${new Date().toISOString().slice(0, 10)}.dayzai-vault`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportMarkdown = () => {
    const data = exportAllDataPackage();
    let md = `# DayzAI Экспорт Диалогов и Заметок\n\n*Дата экспорта: ${new Date().toLocaleString('ru-RU')}*\n\n---\n\n`;

    data.sessions.forEach((s, idx) => {
      md += `## Диалог ${idx + 1}: ${s.title}\n*Создан: ${new Date(s.createdAt).toLocaleString('ru-RU')}*\n\n`;
      s.messages.forEach((m) => {
        md += `### ${m.role === 'user' ? 'Пользователь' : 'DayzAI'}:\n${m.text}\n\n`;
      });
      md += `---\n\n`;
    });

    if (data.homeworkHistory.length > 0) {
      md += `# Решенные домашние задания\n\n`;
      data.homeworkHistory.forEach((hw, i) => {
        md += `## Задание ${i + 1} (${hw.subject})\n${hw.problemText}\n\n### Решение:\n${hw.solution}\n\n---\n\n`;
      });
    }

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `DayzAI_notes_${new Date().toISOString().slice(0, 10)}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const content = reader.result as string;
        let parsed: any;

        if (file.name.endsWith('.dayzai-vault')) {
          if (!masterPassphrase) {
            setImportStatus('Для этого файла требуется мастер-пароль шифрования!');
            return;
          }
          parsed = await decryptData(content, masterPassphrase);
        } else {
          parsed = JSON.parse(content);
        }

        const success = importDataPackage(parsed);
        if (success) {
          setImportStatus('Данные успешно импортированы!');
          onDataRestored();
        } else {
          setImportStatus('Ошибка: неверный формат резервной копии.');
        }
      } catch (err: any) {
        setImportStatus(`Ошибка импорта: ${err.message}`);
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm select-none">
      <div
        className={`w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden transition-colors ${
          isLight
            ? 'bg-white border-blue-200 text-slate-900 shadow-blue-200/50'
            : 'bg-[#0b1120] border-blue-900/60 text-zinc-100 shadow-black'
        }`}
      >
        <div className={`flex items-center justify-between p-4 border-b ${isLight ? 'border-blue-100' : 'border-blue-950/60'}`}>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-blue-500/10 text-blue-500">
              <Download className="w-5 h-5" />
            </span>
            <h2 className="font-bold text-sm sm:text-base">Центр Экспорта и Резервного Копирования</h2>
          </div>
          <button
            onClick={onClose}
            className={`p-1.5 rounded-lg transition ${
              isLight ? 'text-slate-400 hover:bg-blue-50' : 'text-zinc-400 hover:bg-zinc-800'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 text-xs">
          {importStatus && (
            <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-500 flex items-center gap-2 font-medium">
              <Check className="w-4 h-4 shrink-0" />
              <span>{importStatus}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              onClick={handleExportJSON}
              className={`p-3.5 rounded-xl border text-left transition flex flex-col justify-between group ${
                isLight
                  ? 'bg-blue-50/30 hover:bg-blue-50 border-blue-100 hover:border-blue-300'
                  : 'bg-[#050811] hover:bg-blue-950/40 border-blue-950'
              }`}
            >
              <FileJson className="w-5 h-5 text-blue-500 mb-2 group-hover:scale-110 transition-transform" />
              <div>
                <div className="font-bold text-xs">Формат JSON</div>
                <div className="text-[10px] text-slate-400 mt-0.5">Полный бэкап данных</div>
              </div>
            </button>

            <button
              onClick={handleExportMarkdown}
              className={`p-3.5 rounded-xl border text-left transition flex flex-col justify-between group ${
                isLight
                  ? 'bg-blue-50/30 hover:bg-blue-50 border-blue-100 hover:border-blue-300'
                  : 'bg-[#050811] hover:bg-blue-950/40 border-blue-950'
              }`}
            >
              <FileText className="w-5 h-5 text-blue-400 mb-2 group-hover:scale-110 transition-transform" />
              <div>
                <div className="font-bold text-xs">Формат Markdown</div>
                <div className="text-[10px] text-slate-400 mt-0.5">Для заметок и чтения</div>
              </div>
            </button>

            <button
              onClick={handleExportEncrypted}
              className={`p-3.5 rounded-xl border text-left transition flex flex-col justify-between group ${
                isLight
                  ? 'bg-blue-50/30 hover:bg-blue-50 border-blue-100 hover:border-blue-300'
                  : 'bg-[#050811] hover:bg-blue-950/40 border-blue-950'
              }`}
            >
              <Shield className="w-5 h-5 text-blue-500 mb-2 group-hover:scale-110 transition-transform" />
              <div>
                <div className="font-bold text-xs">Зашифрованный Vault</div>
                <div className="text-[10px] text-slate-400 mt-0.5">AES-256 .dayzai-vault</div>
              </div>
            </button>
          </div>

          <div
            className={`p-4 rounded-xl border space-y-2.5 ${
              isLight ? 'bg-blue-50/40 border-blue-100' : 'bg-[#050811] border-blue-950'
            }`}
          >
            <h3 className="font-bold text-xs">Импорт и восстановление данных</h3>
            <p className={`text-[11px] leading-relaxed ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
              Выберите ранее сохраненный файл <code>.json</code> или <code>.dayzai-vault</code> для восстановления.
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.dayzai-vault"
              onChange={handleFileImport}
              className="hidden"
            />

            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-blue-600/30 transition active:scale-95"
            >
              <Upload className="w-4 h-4" />
              <span>Выбрать файл для восстановления</span>
            </button>
          </div>
        </div>

        <div className={`p-4 border-t flex justify-end ${isLight ? 'bg-blue-50/30 border-blue-100' : 'bg-[#050811] border-blue-950/60'}`}>
          <button
            onClick={onClose}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
              isLight
                ? 'bg-white hover:bg-blue-50 border-blue-200 text-slate-700'
                : 'bg-[#0b1120] hover:bg-blue-950 border-blue-900/60 text-zinc-300'
            }`}
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
};
