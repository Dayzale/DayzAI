/**
 * DayzAI Local Storage & Encrypted Vault Engine
 * Handles offline storage in localStorage / IndexedDB, session management,
 * document vault records, and full state import/export.
 */

import { ChatSession, VaultDocument, VoiceAssistantConfig, HomeworkItem, SyncSettings, ThemeMode } from '../types';
import { generateSyncCode, getOrCreateDeviceId } from './crypto';

const STORAGE_KEYS = {
  SESSIONS: 'dayzai_sessions_v1',
  CURRENT_SESSION_ID: 'dayzai_current_session_id',
  VAULT: 'dayzai_vault_documents_v1',
  VOICE_CONFIG: 'dayzai_voice_config_v1',
  HOMEWORK_HISTORY: 'dayzai_homework_history_v1',
  SYNC_SETTINGS: 'dayzai_sync_settings_v1',
  THEME: 'dayzai_theme_v1',
  MASTER_KEY_SET: 'dayzai_e2ee_enabled',
};

// Default Voice Assistant Configuration
export const DEFAULT_VOICE_CONFIG: VoiceAssistantConfig = {
  id: 'default-voice',
  name: 'DayzAI Спутник',
  persona: 'mentor',
  customSystemPrompt: 'Отвечай дружелюбно, точно, емко и по делу приятным естественным голосом.',
  geminiVoice: 'Aoede',
  speechRate: 1.0,
  pitch: 1.0,
  volume: 1.0,
  autoSpeakResponses: false,
  useGeminiTTS: false, // Default to Natural Voice Engine with authentic Russian phonetics for warm, pleasant sound!
  soundClarityFilter: true, // Warm studio acoustic filter
  enableChimes: true,
  voiceEngine: 'natural',
  presetVoiceId: 'svetlana',
};

// Initial default welcome session
export function createDefaultSession(): ChatSession {
  return {
    id: 'session-' + Date.now(),
    title: 'Знакомство с DayzAI',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    messages: [
      {
        id: 'msg-welcome',
        role: 'model',
        text: `Привет! Я **DayzAI** — твой персональный искусственный интеллект.

Вот что я умею:
✨ **Умный чат и анализ**: задавай любые вопросы, анализируй изображения, код и документы.
📚 **Домашка & Репетитор**: помогу решить любую задачу (алгебра, физика, русский язык, история) с пошаговым ходом мысли и правилами.
✍️ **Редактор & Корректор**: исправлю все ошибки в тексте, сочинении или коде с наглядным diff-сравнением.
🗄️ **Хранилище документов**: загружай файлы в зашифрованное хранилище (Vault) и общайся с ними.
🎙️ **Голосовой помощник**: приятные живые голоса, тонкая настройка звука, живой голосовой орб и голосовой ввод на русском языке.
🔐 **Сквозное шифрование (E2EE)**: твои личные данные защищены 256-битным ключом AES-GCM.
🔄 **Синхронизация**: синхронизируй данные между компьютером и телефоном по Sync-коду.
⚡ **Офлайн-режим**: работай с сохраненными данными даже без интернета.

Чем займемся сегодня?`,
        timestamp: Date.now(),
      },
    ],
  };
}

// Storage helpers
export function loadSessions(): ChatSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SESSIONS);
    if (!raw) {
      const def = createDefaultSession();
      saveSessions([def]);
      return [def];
    }
    let parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      // Clean any legacy "Gemini" mentions from cached sessions
      parsed = parsed.map((s: ChatSession) => ({
        ...s,
        messages: (s.messages || []).map((m) => ({
          ...m,
          text: typeof m.text === 'string'
            ? m.text
                .replace(/со всеми возможностями Gemini\.?/gi, '')
                .replace(/персональный ИИ с возможностями Gemini/gi, 'персональный ИИ DayzAI')
                .replace(/серверы Gemini/gi, 'серверы DayzAI')
            : m.text,
        })),
      }));
      return parsed;
    }
    return [createDefaultSession()];
  } catch (err) {
    console.error('Failed to load sessions:', err);
    return [createDefaultSession()];
  }
}

export function saveSessions(sessions: ChatSession[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));
  } catch (err) {
    console.error('Failed to save sessions:', err);
  }
}

export function getCurrentSessionId(): string | null {
  return localStorage.getItem(STORAGE_KEYS.CURRENT_SESSION_ID);
}

export function setCurrentSessionId(id: string): void {
  localStorage.setItem(STORAGE_KEYS.CURRENT_SESSION_ID, id);
}

// Vault Documents
export function loadVaultDocuments(): VaultDocument[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.VAULT);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveVaultDocuments(docs: VaultDocument[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.VAULT, JSON.stringify(docs));
  } catch (err) {
    console.error('Failed to save vault documents:', err);
  }
}

// Voice Config
export function loadVoiceConfig(): VoiceAssistantConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.VOICE_CONFIG);
    if (!raw) return DEFAULT_VOICE_CONFIG;
    const parsed = JSON.parse(raw);
    const cfg: VoiceAssistantConfig = { ...DEFAULT_VOICE_CONFIG, ...parsed };
    // If user's stored prompt contains internal developer text or old default, reset it to clean user prompt
    if (
      !cfg.customSystemPrompt ||
      cfg.customSystemPrompt.includes('Далер Фахридинов') ||
      cfg.customSystemPrompt.includes('Dayzale') ||
      cfg.customSystemPrompt.includes('Gemini') ||
      cfg.customSystemPrompt.includes('Google')
    ) {
      cfg.customSystemPrompt = DEFAULT_VOICE_CONFIG.customSystemPrompt;
    }
    return cfg;
  } catch {
    return DEFAULT_VOICE_CONFIG;
  }
}

export function saveVoiceConfig(config: VoiceAssistantConfig): void {
  try {
    localStorage.setItem(STORAGE_KEYS.VOICE_CONFIG, JSON.stringify(config));
  } catch (err) {
    console.error('Failed to save voice config:', err);
  }
}

// Homework history
export function loadHomeworkHistory(): HomeworkItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.HOMEWORK_HISTORY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveHomeworkHistory(items: HomeworkItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.HOMEWORK_HISTORY, JSON.stringify(items));
  } catch (err) {
    console.error('Failed to save homework history:', err);
  }
}

// Sync Settings
export function loadSyncSettings(): SyncSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SYNC_SETTINGS);
    if (raw) return JSON.parse(raw);
  } catch {
    // fallback
  }

  const def: SyncSettings = {
    syncId: generateSyncCode(),
    masterPassphraseHash: '',
    deviceId: getOrCreateDeviceId(),
    autoSync: false,
    lastSyncTimestamp: 0,
  };
  saveSyncSettings(def);
  return def;
}

export function saveSyncSettings(settings: SyncSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SYNC_SETTINGS, JSON.stringify(settings));
  } catch (err) {
    console.error('Failed to save sync settings:', err);
  }
}

// Theme
export function loadTheme(): ThemeMode {
  const t = localStorage.getItem(STORAGE_KEYS.THEME) as ThemeMode;
  return t === 'light' || t === 'midnight' ? t : 'dark';
}

export function saveTheme(theme: ThemeMode): void {
  localStorage.setItem(STORAGE_KEYS.THEME, theme);
}

// Export All Data as complete snapshot
export function exportAllDataPackage() {
  return {
    version: '1.0',
    appName: 'DayzAI',
    exportedAt: new Date().toISOString(),
    sessions: loadSessions(),
    vault: loadVaultDocuments(),
    voiceConfig: loadVoiceConfig(),
    homeworkHistory: loadHomeworkHistory(),
    syncSettings: loadSyncSettings(),
  };
}

// Import All Data
export function importDataPackage(pkg: any): boolean {
  if (!pkg || typeof pkg !== 'object') return false;

  if (Array.isArray(pkg.sessions)) {
    saveSessions(pkg.sessions);
  }
  if (Array.isArray(pkg.vault)) {
    saveVaultDocuments(pkg.vault);
  }
  if (pkg.voiceConfig && typeof pkg.voiceConfig === 'object') {
    saveVoiceConfig(pkg.voiceConfig);
  }
  if (Array.isArray(pkg.homeworkHistory)) {
    saveHomeworkHistory(pkg.homeworkHistory);
  }
  if (pkg.syncSettings && typeof pkg.syncSettings === 'object') {
    saveSyncSettings({ ...loadSyncSettings(), ...pkg.syncSettings });
  }

  return true;
}
