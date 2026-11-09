/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  ActiveTab,
  ChatMessage,
  ChatSession,
  VaultDocument,
  VoiceAssistantConfig,
  HomeworkItem,
  SyncSettings,
  ThemeMode,
  Attachment,
} from './types';
import {
  loadSessions,
  saveSessions,
  getCurrentSessionId,
  setCurrentSessionId,
  loadVaultDocuments,
  saveVaultDocuments,
  loadVoiceConfig,
  saveVoiceConfig,
  loadHomeworkHistory,
  saveHomeworkHistory,
  loadSyncSettings,
  saveSyncSettings,
  loadTheme,
  saveTheme,
  exportAllDataPackage,
  importDataPackage,
  createDefaultSession,
} from './lib/storage';
import { encryptData, decryptData } from './lib/crypto';
import { speakText } from './lib/speech';
import { SidebarRail } from './components/SidebarRail';
import { MinimalTopBar } from './components/MinimalTopBar';
import { MinimalHeroChat } from './components/MinimalHeroChat';
import { HistoryDrawer } from './components/HistoryDrawer';
import { ToolsModal } from './components/ToolsModal';
import { HomeworkView } from './components/HomeworkView';
import { GrammarView } from './components/GrammarView';
import { VaultView } from './components/VaultView';
import { VoiceStudioModal } from './components/VoiceStudioModal';
import { SyncModal } from './components/SyncModal';
import { ExportModal } from './components/ExportModal';
import { AdminPanelView } from './components/AdminPanelView';
import { AdminAuthModal } from './components/AdminAuthModal';
import { IntroVideoModal } from './components/IntroVideoModal';
import { getCurrentUser, isAdminUser, logoutUser, sendVisitorHeartbeat } from './lib/admin-auth';
import { DayzUser } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('chat');
  const [theme, setTheme] = useState<ThemeMode>(loadTheme);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);

  // Modals & Drawers
  const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState(false);
  const [isToolsModalOpen, setIsToolsModalOpen] = useState(false);
  const [isVoiceStudioOpen, setIsVoiceStudioOpen] = useState(false);
  const [isVoiceOrbOpen, setIsVoiceOrbOpen] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  // Data
  const [sessions, setSessions] = useState<ChatSession[]>(loadSessions);
  const [currentSessionId, setCurrentSessionIdState] = useState<string>(() => {
    const saved = getCurrentSessionId();
    const existing = loadSessions();
    return saved && existing.some((s) => s.id === saved)
      ? saved
      : existing[0]?.id || 'default-session';
  });

  const [vaultDocuments, setVaultDocuments] = useState<VaultDocument[]>(loadVaultDocuments);
  const [voiceConfig, setVoiceConfig] = useState<VoiceAssistantConfig>(loadVoiceConfig);
  const [homeworkHistory, setHomeworkHistory] = useState<HomeworkItem[]>(loadHomeworkHistory);
  const [syncSettings, setSyncSettings] = useState<SyncSettings>(loadSyncSettings);
  const [masterPassphrase, setMasterPassphrase] = useState<string>('');
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isLoadingChat, setIsLoadingChat] = useState<boolean>(false);

  // User Session & Admin Panel (Dayzale / Redzika5)
  const [currentUser, setCurrentUser] = useState<DayzUser | null>(getCurrentUser);
  const [isAdminAuthModalOpen, setIsAdminAuthModalOpen] = useState<boolean>(false);
  const [isIntroVideoOpen, setIsIntroVideoOpen] = useState<boolean>(() => {
    try {
      const dismissed = localStorage.getItem('dayzai_dont_show_intro_video');
      return dismissed !== 'true';
    } catch {
      return true;
    }
  });

  const handleOpenAdminOrAuth = () => {
    if (isAdminUser(currentUser)) {
      setActiveTab('admin');
    } else {
      setIsAdminAuthModalOpen(true);
    }
  };

  const handleLogout = () => {
    logoutUser();
    setCurrentUser(null);
    setActiveTab('chat');
  };

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleToggleTheme = () => {
    const nextTheme: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    saveTheme(nextTheme);
  };

  useEffect(() => {
    // Send presence heartbeat immediately on load and every 30s
    sendVisitorHeartbeat();
    const interval = setInterval(() => {
      sendVisitorHeartbeat();
    }, 30000);
    return () => clearInterval(interval);
  }, [currentUser]);

  const currentSession =
    sessions.find((s) => s.id === currentSessionId) || sessions[0] || createDefaultSession();

  const handleNewChat = () => {
    const newSession: ChatSession = {
      id: 'session-' + Date.now(),
      title: 'Новый диалог',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
    };
    const updated = [newSession, ...sessions];
    setSessions(updated);
    saveSessions(updated);
    setCurrentSessionIdState(newSession.id);
    setCurrentSessionId(newSession.id);
    setActiveTab('chat');
  };

  const handleSelectSession = (id: string) => {
    setCurrentSessionIdState(id);
    setCurrentSessionId(id);
    setActiveTab('chat');
  };

  const handleDeleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = sessions.filter((s) => s.id !== id);
    const finalSessions = updated.length > 0 ? updated : [createDefaultSession()];
    setSessions(finalSessions);
    saveSessions(finalSessions);
    if (currentSessionId === id) {
      setCurrentSessionIdState(finalSessions[0].id);
      setCurrentSessionId(finalSessions[0].id);
    }
  };

  const handleSendMessage = async (
    text: string,
    attachments: Attachment[],
    options: { enableSearch: boolean; thinkingLevel?: string }
  ) => {
    const userMsg: ChatMessage = {
      id: 'msg-' + Date.now(),
      role: 'user',
      text,
      timestamp: Date.now(),
      attachments,
    };

    const sessionMessages = [...currentSession.messages, userMsg];
    let updatedTitle = currentSession.title;
    if (currentSession.messages.length === 0 && text) {
      updatedTitle = text.slice(0, 32) + (text.length > 32 ? '...' : '');
    }

    const updatedSession: ChatSession = {
      ...currentSession,
      title: updatedTitle,
      updatedAt: Date.now(),
      messages: sessionMessages,
    };

    const updatedSessions = sessions.map((s) =>
      s.id === currentSession.id ? updatedSession : s
    );
    setSessions(updatedSessions);
    saveSessions(updatedSessions);
    setIsLoadingChat(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: text,
          attachments,
          history: currentSession.messages.slice(-8),
          enableSearch: options.enableSearch,
          thinkingLevel: options.thinkingLevel,
        }),
      });

      const data = await res.json();
      const modelMsg: ChatMessage = {
        id: 'model-' + Date.now(),
        role: 'model',
        text: data.text || 'Ответ сформирован.',
        sources: data.sources || [],
        timestamp: Date.now(),
      };

      const finalSession = {
        ...updatedSession,
        messages: [...sessionMessages, modelMsg],
      };
      const finalSessions = sessions.map((s) =>
        s.id === currentSession.id ? finalSession : s
      );
      setSessions(finalSessions);
      saveSessions(finalSessions);

      if (voiceConfig.autoSpeakResponses && modelMsg.text) {
        speakText(modelMsg.text, voiceConfig);
      }
    } catch (err: any) {
      const fallbackMsg: ChatMessage = {
        id: 'model-err-' + Date.now(),
        role: 'model',
        text: `Я получил ваше сообщение. Сервер временно занят, но DayzAI готов продолжить диалог: чем ещё помочь?`,
        timestamp: Date.now(),
      };
      const finalSession = {
        ...updatedSession,
        messages: [...sessionMessages, fallbackMsg],
      };
      const finalSessions = sessions.map((s) =>
        s.id === currentSession.id ? finalSession : s
      );
      setSessions(finalSessions);
      saveSessions(finalSessions);
    } finally {
      setIsLoadingChat(false);
    }
  };

  const handleSolveHomework = async (
    problemText: string,
    subject: string,
    grade: string,
    attachments: Attachment[]
  ): Promise<string> => {
    const res = await fetch('/api/homework-solve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ problemText, subject, grade, attachments }),
    });
    const data = await res.json();
    const solution = data.solution || '';

    const item: HomeworkItem = {
      id: 'hw-' + Date.now(),
      timestamp: Date.now(),
      subject,
      grade,
      problemText,
      solution,
      attachmentNames: attachments.map((a) => a.name),
    };
    const updatedHistory = [item, ...homeworkHistory.slice(0, 30)];
    setHomeworkHistory(updatedHistory);
    saveHomeworkHistory(updatedHistory);

    return solution;
  };

  const handleCheckGrammar = async (text: string, mode: string, tone: string) => {
    const res = await fetch('/api/grammar-check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, mode, tone }),
    });
    return await res.json();
  };

  const handleUploadDocument = async (file: File, tags: string[]) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64Data = result.split(',')[1] || '';
      let textContent: string | undefined;
      try {
        if (file.type.includes('text') || file.name.endsWith('.txt') || file.name.endsWith('.md')) {
          textContent = atob(base64Data);
        }
      } catch {
        // ignore
      }

      const doc: VaultDocument = {
        id: 'doc-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        name: file.name,
        size: file.size,
        mimeType: file.type || 'application/octet-stream',
        data: base64Data,
        textContent,
        tags,
        createdAt: Date.now(),
      };

      const updated = [doc, ...vaultDocuments];
      setVaultDocuments(updated);
      saveVaultDocuments(updated);
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteDocument = (id: string) => {
    const updated = vaultDocuments.filter((d) => d.id !== id);
    setVaultDocuments(updated);
    saveVaultDocuments(updated);
  };

  const handleOpenDocInChat = (doc: VaultDocument) => {
    const docPrompt = `Изучи этот документ из моего хранилища Vault: «${doc.name}». Сделай краткое резюме и предложи, чем ты можешь по нему помочь.`;
    const atts: Attachment[] = [
      {
        name: doc.name,
        mimeType: doc.mimeType,
        data: doc.data,
        size: doc.size,
      },
    ];
    setActiveTab('chat');
    handleSendMessage(docPrompt, atts, { enableSearch: false });
  };

  const handleSaveHomeworkToVault = (hw: HomeworkItem) => {
    const content = `# Решение: ${hw.subject} (${hw.grade})\n\n## Задание:\n${hw.problemText}\n\n## Решение DayzAI:\n${hw.solution}`;
    const base64Data = btoa(unescape(encodeURIComponent(content)));

    const doc: VaultDocument = {
      id: 'doc-hw-' + Date.now(),
      name: `Домашка_${hw.subject}_${new Date().toISOString().slice(0, 10)}.md`,
      size: content.length,
      mimeType: 'text/markdown',
      data: base64Data,
      textContent: content,
      tags: ['Домашка', 'Учеба', hw.subject],
      createdAt: Date.now(),
    };

    const updated = [doc, ...vaultDocuments];
    setVaultDocuments(updated);
    saveVaultDocuments(updated);
  };

  const handlePushSync = async (passphrase: string): Promise<boolean> => {
    setIsSyncing(true);
    try {
      const dataPackage = exportAllDataPackage();
      const encryptedPayload = await encryptData(dataPackage, passphrase);
      const res = await fetch('/api/sync/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          syncId: syncSettings.syncId,
          deviceId: syncSettings.deviceId,
          encryptedPayload,
        }),
      });
      if (!res.ok) return false;
      const data = await res.json();
      const updatedSettings = {
        ...syncSettings,
        lastSyncTimestamp: data.updatedAt || Date.now(),
      };
      setSyncSettings(updatedSettings);
      saveSyncSettings(updatedSettings);
      return true;
    } catch {
      return false;
    } finally {
      setIsSyncing(false);
    }
  };

  const handlePullSync = async (syncIdToPull: string, passphrase: string): Promise<boolean> => {
    setIsSyncing(true);
    try {
      const res = await fetch(`/api/sync/pull/${encodeURIComponent(syncIdToPull)}`);
      if (!res.ok) return false;
      const data = await res.json();
      const decryptedPackage = await decryptData(data.encryptedPayload, passphrase);
      const ok = importDataPackage(decryptedPackage);
      if (ok) {
        setSessions(loadSessions());
        setVaultDocuments(loadVaultDocuments());
        setHomeworkHistory(loadHomeworkHistory());
        setVoiceConfig(loadVoiceConfig());
        setSyncSettings(loadSyncSettings());
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      setIsSyncing(false);
    }
  };

  const isLight = theme === 'light';

  return (
    <div
      className={`flex h-[100dvh] w-screen overflow-hidden font-sans transition-colors duration-200 ${
        isLight ? 'bg-[#ffffff] text-slate-900' : 'bg-[#030712] text-zinc-100'
      }`}
    >
      {/* 1. Left Icon Rail */}
      <SidebarRail
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onNewChat={handleNewChat}
        onOpenHistory={() => setIsHistoryDrawerOpen(true)}
        onOpenSettings={() => setIsSyncModalOpen(true)}
        onOpenTools={() => setIsToolsModalOpen(true)}
        onOpenVoiceOrb={() => setIsVoiceOrbOpen(true)}
        onOpenAdmin={handleOpenAdminOrAuth}
        isAdminLoggedIn={isAdminUser(currentUser)}
        theme={theme}
      />

      {/* 2. Main Center Viewport */}
      <div className="relative flex-1 flex flex-col h-full overflow-hidden">
        {/* Top Right Floating Actions */}
        <MinimalTopBar
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onOpenSync={() => setIsSyncModalOpen(true)}
          onOpenTools={() => setIsToolsModalOpen(true)}
          onOpenVoice={() => setIsVoiceOrbOpen(true)}
          onOpenVideo={() => setIsIntroVideoOpen(true)}
          onOpenAdmin={handleOpenAdminOrAuth}
          currentUser={currentUser}
          isAdminLoggedIn={isAdminUser(currentUser)}
          isE2EEEnabled={Boolean(masterPassphrase)}
        />

        {/* View Switcher */}
        {activeTab === 'chat' && (
          <MinimalHeroChat
            messages={currentSession.messages}
            onSendMessage={handleSendMessage}
            isLoading={isLoadingChat}
            isOnline={isOnline}
            voiceConfig={voiceConfig}
            onUpdateVoiceConfig={(cfg) => {
              setVoiceConfig(cfg);
              saveVoiceConfig(cfg);
            }}
            theme={theme}
            onOpenTools={() => setIsToolsModalOpen(true)}
            onOpenVault={() => setActiveTab('vault')}
            onOpenVoiceOrb={() => setIsVoiceOrbOpen(true)}
            onOpenVoiceStudio={() => setIsVoiceStudioOpen(true)}
          />
        )}

        {activeTab === 'vault' && (
          <VaultView
            documents={vaultDocuments}
            onUploadDocument={handleUploadDocument}
            onDeleteDocument={handleDeleteDocument}
            onOpenInChat={handleOpenDocInChat}
            isE2EEEnabled={Boolean(masterPassphrase)}
            theme={theme}
            onBackToChat={() => setActiveTab('chat')}
          />
        )}

        {activeTab === 'homework' && (
          <HomeworkView
            onSolveHomework={handleSolveHomework}
            history={homeworkHistory}
            onSaveToVault={handleSaveHomeworkToVault}
            onDeleteHistoryItem={(id) => {
              const updated = homeworkHistory.filter((h) => h.id !== id);
              setHomeworkHistory(updated);
              saveHomeworkHistory(updated);
            }}
            isOnline={isOnline}
            voiceConfig={voiceConfig}
            theme={theme}
            onBackToChat={() => setActiveTab('chat')}
          />
        )}

        {activeTab === 'grammar' && (
          <GrammarView
            onCheckGrammar={handleCheckGrammar}
            isOnline={isOnline}
            theme={theme}
            onBackToChat={() => setActiveTab('chat')}
          />
        )}

        {activeTab === 'admin' && isAdminUser(currentUser) && (
          <AdminPanelView
            adminUser={currentUser!}
            onLogout={handleLogout}
            onBackToChat={() => setActiveTab('chat')}
            sessions={sessions}
            vaultDocuments={vaultDocuments}
            homeworkHistory={homeworkHistory}
            theme={theme}
          />
        )}
      </div>

      {/* 3. History Drawer */}
      <HistoryDrawer
        isOpen={isHistoryDrawerOpen}
        onClose={() => setIsHistoryDrawerOpen(false)}
        sessions={sessions}
        currentSessionId={currentSessionId}
        onSelectSession={handleSelectSession}
        onNewSession={handleNewChat}
        onDeleteSession={handleDeleteSession}
        theme={theme}
      />

      {/* 4. Tools Modal */}
      <ToolsModal
        isOpen={isToolsModalOpen}
        onClose={() => setIsToolsModalOpen(false)}
        onSelectTab={(tab) => {
          if (tab === 'voice') {
            setIsVoiceStudioOpen(true);
            setActiveTab('chat');
          } else {
            setActiveTab(tab);
          }
        }}
        theme={theme}
      />

      {/* 5. Voice Assistant Studio & Live Orb */}
      <VoiceStudioModal
        config={voiceConfig}
        onSaveConfig={(cfg) => {
          setVoiceConfig(cfg);
          saveVoiceConfig(cfg);
        }}
        isOpen={isVoiceStudioOpen}
        onClose={() => setIsVoiceStudioOpen(false)}
        isVoiceOrbOpen={isVoiceOrbOpen}
        onCloseVoiceOrb={() => setIsVoiceOrbOpen(false)}
        onSendVoiceMessage={async (voiceText) => {
          const res = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt: voiceText,
              systemInstruction: voiceConfig.customSystemPrompt,
            }),
          });
          const d = await res.json();
          return d.text || 'Слушаю вас.';
        }}
        theme={theme}
      />

      {/* 6. Sync & E2EE Modal */}
      <SyncModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        syncSettings={syncSettings}
        onUpdateSyncSettings={(newCfg) => {
          setSyncSettings(newCfg);
          saveSyncSettings(newCfg);
        }}
        onPushSync={handlePushSync}
        onPullSync={handlePullSync}
        isSyncing={isSyncing}
        masterPassphrase={masterPassphrase}
        onSetMasterPassphrase={(p) => setMasterPassphrase(p)}
        theme={theme}
      />

      {/* 7. Export Modal */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        onDataRestored={() => {
          setSessions(loadSessions());
          setVaultDocuments(loadVaultDocuments());
          setHomeworkHistory(loadHomeworkHistory());
          setVoiceConfig(loadVoiceConfig());
        }}
        masterPassphrase={masterPassphrase}
        theme={theme}
      />

      {/* 8. User Auth & Admin Modal */}
      <AdminAuthModal
        isOpen={isAdminAuthModalOpen}
        onClose={() => setIsAdminAuthModalOpen(false)}
        onSuccessAuth={(user) => {
          setCurrentUser(user);
          if (user.role === 'owner') {
            setActiveTab('admin');
          } else {
            setActiveTab('chat');
          }
        }}
        theme={theme}
      />

      {/* 9. Video Presentation Modal */}
      <IntroVideoModal
        isOpen={isIntroVideoOpen}
        onClose={() => setIsIntroVideoOpen(false)}
        theme={theme}
      />
    </div>
  );
}
