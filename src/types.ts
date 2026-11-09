export interface Attachment {
  name: string;
  mimeType: string;
  data: string; // Base64 encoded content
  size?: number;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
  attachments?: Attachment[];
  sources?: GroundingSource[];
  isError?: boolean;
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
  pinned?: boolean;
}

export interface VaultDocument {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  data: string; // Base64
  textContent?: string; // Extracted text if text/md/code
  tags: string[];
  createdAt: number;
  notes?: string;
}

export interface VoiceAssistantConfig {
  id: string;
  name: string;
  persona: 'mentor' | 'professor' | 'cyberpunk' | 'tutor' | 'custom';
  customSystemPrompt: string;
  geminiVoice: 'Aoede' | 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';
  speechRate: number; // 0.7 - 1.5
  pitch: number; // 0.7 - 1.3
  volume: number; // 0.0 - 1.0
  browserVoiceURI?: string;
  autoSpeakResponses: boolean;
  useGeminiTTS: boolean;
  soundClarityFilter: boolean; // Warm DSP acoustic filter
  enableChimes: boolean; // Subtle chime on record/response
  voiceEngine: 'natural' | 'cloud'; // Natural browser voice or Cloud neural voice
  presetVoiceId?: string; // e.g. 'svetlana' | 'dmitry' | 'milena' | 'yuri' | 'alena' | 'pavel' | 'aoede' | 'charon'
}

export interface GrammarChange {
  original: string;
  corrected: string;
  type: string;
  rule: string;
  explanation: string;
}

export interface GrammarReport {
  correctedText: string;
  summary: string;
  score: number;
  changes: GrammarChange[];
  improvedAlternative?: string;
}

export interface HomeworkItem {
  id: string;
  timestamp: number;
  subject: string;
  grade: string;
  problemText: string;
  solution: string;
  attachmentNames?: string[];
}

export interface SyncSettings {
  syncId: string;
  masterPassphraseHash: string; // SHA-256 for quick validation
  deviceId: string;
  autoSync: boolean;
  lastSyncTimestamp: number;
}

export type UserRole = 'owner' | 'admin' | 'user' | 'guest';

export interface DayzUser {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
  registeredAt: number;
  lastLogin: number;
  sessionsCount?: number;
  status: 'online' | 'offline';
  ipOrDevice?: string;
  isGuest?: boolean;
}

export type AdminUser = DayzUser;

export type ActiveTab = 'chat' | 'homework' | 'grammar' | 'vault' | 'voice' | 'sync' | 'export' | 'admin';
export type ThemeMode = 'dark' | 'midnight' | 'light';
