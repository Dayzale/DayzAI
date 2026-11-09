import React, { useState } from 'react';
import {
  ShieldCheck,
  Key,
  Copy,
  Check,
  Smartphone,
  AlertCircle,
  X,
  UploadCloud,
  DownloadCloud,
} from 'lucide-react';
import { SyncSettings, ThemeMode } from '../types';
import { generateSyncCode } from '../lib/crypto';

interface SyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  syncSettings: SyncSettings;
  onUpdateSyncSettings: (newSettings: SyncSettings) => void;
  onPushSync: (passphrase: string) => Promise<boolean>;
  onPullSync: (syncIdToPull: string, passphrase: string) => Promise<boolean>;
  isSyncing: boolean;
  masterPassphrase: string;
  onSetMasterPassphrase: (pass: string) => void;
  theme?: ThemeMode;
}

export const SyncModal: React.FC<SyncModalProps> = ({
  isOpen,
  onClose,
  syncSettings,
  onUpdateSyncSettings,
  onPushSync,
  onPullSync,
  isSyncing,
  masterPassphrase,
  onSetMasterPassphrase,
  theme = 'dark',
}) => {
  const [passphraseInput, setPassphraseInput] = useState(masterPassphrase);
  const [copiedSyncId, setCopiedSyncId] = useState(false);
  const [targetSyncId, setTargetSyncId] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  if (!isOpen) return null;
  const isLight = theme === 'light';

  const handleSavePassphrase = () => {
    if (!passphraseInput.trim()) {
      setStatusMsg({ text: 'Мастер-пароль не может быть пустым', type: 'error' });
      return;
    }
    onSetMasterPassphrase(passphraseInput.trim());
    setStatusMsg({
      text: 'Мастер-пароль сохранен. Данные шифруются ключом AES-256-GCM.',
      type: 'success',
    });
  };

  const copySyncId = () => {
    navigator.clipboard.writeText(syncSettings.syncId);
    setCopiedSyncId(true);
    setTimeout(() => setCopiedSyncId(false), 2000);
  };

  const handleGenerateNewSyncId = () => {
    const newId = generateSyncCode();
    onUpdateSyncSettings({ ...syncSettings, syncId: newId });
  };

  const handlePush = async () => {
    if (!passphraseInput) {
      setStatusMsg({ text: 'Сначала задайте мастер-пароль шифрования', type: 'error' });
      return;
    }
    const ok = await onPushSync(passphraseInput);
    if (ok) {
      setStatusMsg({ text: 'Данные зашифрованы и успешно синхронизированы в сейф!', type: 'success' });
    } else {
      setStatusMsg({ text: 'Ошибка синхронизации данных', type: 'error' });
    }
  };

  const handlePull = async () => {
    const idToUse = targetSyncId.trim() || syncSettings.syncId;
    if (!idToUse) {
      setStatusMsg({ text: 'Укажите Sync ID для загрузки', type: 'error' });
      return;
    }
    if (!passphraseInput) {
      setStatusMsg({ text: 'Введите пароль для расшифровки данных', type: 'error' });
      return;
    }
    const ok = await onPullSync(idToUse, passphraseInput);
    if (ok) {
      setStatusMsg({ text: 'Данные успешно загружены и расшифрованы!', type: 'success' });
    } else {
      setStatusMsg({ text: 'Не удалось загрузить данные или неверный пароль', type: 'error' });
    }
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
        {/* Header */}
        <div className={`flex items-center justify-between p-4 border-b ${isLight ? 'border-blue-100' : 'border-blue-950/60'}`}>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-blue-500/10 text-blue-500">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-bold text-sm sm:text-base">Сквозное Шифрование (E2EE) и Синхронизация</h2>
              <p className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
                Стандарт AES-GCM 256-bit и доступ между вашими устройствами
              </p>
            </div>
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

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 text-xs">
          {statusMsg && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                statusMsg.type === 'success'
                  ? 'bg-blue-500/10 border-blue-500/30 text-blue-400 font-medium'
                  : 'bg-red-500/10 border-red-500/30 text-red-400'
              }`}
            >
              {statusMsg.type === 'success' ? (
                <Check className="w-4 h-4 shrink-0 text-blue-500" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
              )}
              <span>{statusMsg.text}</span>
            </div>
          )}

          {/* Master Key */}
          <div
            className={`p-4 rounded-xl border space-y-3 ${
              isLight ? 'bg-blue-50/40 border-blue-100' : 'bg-[#050811] border-blue-950'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Key className="w-4 h-4 text-blue-500" />
                <span className="font-bold text-sm">Мастер-пароль шифрования</span>
              </div>
              <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-blue-500/10 text-blue-500 border border-blue-500/20">
                AES-256-GCM
              </span>
            </div>

            <p className={`text-[11px] leading-relaxed ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
              Ваши диалоги и документы Vault шифруются на клиенте. Сервер видит только зашифрованные блоки (Zero-Knowledge).
            </p>

            <div className="flex gap-2">
              <input
                type="password"
                placeholder="Придумайте надежный пароль..."
                value={passphraseInput}
                onChange={(e) => setPassphraseInput(e.target.value)}
                className={`flex-1 px-3 py-2 rounded-xl border text-sm outline-none focus:border-blue-500 ${
                  isLight ? 'bg-white border-blue-200 text-slate-900' : 'bg-[#0b1120] border-blue-900/60 text-white'
                }`}
              />
              <button
                onClick={handleSavePassphrase}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md shadow-blue-600/30 transition"
              >
                Сохранить
              </button>
            </div>
          </div>

          {/* Sync ID */}
          <div
            className={`p-4 rounded-xl border space-y-2.5 ${
              isLight ? 'bg-blue-50/40 border-blue-100' : 'bg-[#050811] border-blue-950'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-blue-500" />
                <span className="font-bold text-xs sm:text-sm">Код синхронизации (Sync ID)</span>
              </div>
              <button
                onClick={handleGenerateNewSyncId}
                className="text-[11px] text-blue-500 hover:underline"
              >
                Обновить код
              </button>
            </div>

            <div
              className={`flex items-center gap-2 p-2.5 rounded-xl border ${
                isLight ? 'bg-white border-blue-200' : 'bg-[#0b1120] border-blue-900/60'
              }`}
            >
              <span className="font-mono font-bold text-sm text-blue-500 tracking-wider flex-1">
                {syncSettings.syncId}
              </span>
              <button
                onClick={copySyncId}
                className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-medium border transition ${
                  isLight
                    ? 'bg-blue-50 hover:bg-blue-100 border-blue-200 text-blue-700'
                    : 'bg-blue-950/60 hover:bg-blue-900 border-blue-900 text-blue-300'
                }`}
              >
                {copiedSyncId ? <Check className="w-3.5 h-3.5 text-blue-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSyncId ? 'Скопировано' : 'Копировать'}</span>
              </button>
            </div>
          </div>

          {/* Sync actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              onClick={handlePush}
              disabled={isSyncing}
              className={`p-3 rounded-xl border text-left transition flex flex-col gap-1 disabled:opacity-50 ${
                isLight
                  ? 'bg-white hover:bg-blue-50 border-blue-200'
                  : 'bg-[#050811] hover:bg-blue-950/40 border-blue-950'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-blue-500">
                <UploadCloud className="w-4 h-4" />
                <span>Отправить в сейф</span>
              </div>
              <span className="text-[10px] text-slate-400">
                Зашифровать и синхронизировать
              </span>
            </button>

            <button
              onClick={handlePull}
              disabled={isSyncing}
              className={`p-3 rounded-xl border text-left transition flex flex-col gap-1 disabled:opacity-50 ${
                isLight
                  ? 'bg-white hover:bg-blue-50 border-blue-200'
                  : 'bg-[#050811] hover:bg-blue-950/40 border-blue-950'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-cyan-500">
                <DownloadCloud className="w-4 h-4" />
                <span>Загрузить из сейфа</span>
              </div>
              <span className="text-[10px] text-slate-400">
                Скачать и расшифровать данные
              </span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className={`p-4 border-t flex justify-between items-center text-xs ${isLight ? 'bg-blue-50/30 border-blue-100 text-slate-500' : 'bg-[#050811] border-blue-950/60 text-zinc-500'}`}>
          <div>
            Устройство: <span className="font-mono text-blue-500">{syncSettings.deviceId}</span>
          </div>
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
