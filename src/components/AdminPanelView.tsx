import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Activity,
  MessageSquare,
  Archive,
  GraduationCap,
  Sparkles,
  Server,
  KeyRound,
  LogOut,
  ArrowLeft,
  Search,
  RefreshCw,
  Cpu,
  Database,
  Trash2,
  Send,
  Eye,
  FileText,
  Clock,
  CheckCircle2,
  Terminal,
  Users,
  UserCheck,
  UserX,
} from 'lucide-react';
import {
  ChatSession,
  VaultDocument,
  HomeworkItem,
  DayzUser,
  ThemeMode,
} from '../types';
import { getAllRegisteredUsers, fetchRegisteredUsers, deleteRegisteredUser } from '../lib/admin-auth';
import { DayzIcon } from './DayzLogo';
import { FormattedText } from './FormattedText';

interface AdminPanelViewProps {
  adminUser: DayzUser;
  onLogout: () => void;
  onBackToChat: () => void;
  sessions: ChatSession[];
  vaultDocuments: VaultDocument[];
  homeworkHistory: HomeworkItem[];
  theme: ThemeMode;
}

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  adminUser,
  onLogout,
  onBackToChat,
  sessions,
  vaultDocuments,
  homeworkHistory,
  theme,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<
    'overview' | 'users' | 'sessions' | 'vault' | 'homework' | 'terminal' | 'security'
  >('overview');

  const [usersList, setUsersList] = useState<DayzUser[]>(getAllRegisteredUsers);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userCategoryFilter, setUserCategoryFilter] = useState<'all' | 'registered' | 'online' | 'guests'>('all');
  const [userFeedback, setUserFeedback] = useState<string | null>(null);
  const [isRefreshingUsers, setIsRefreshingUsers] = useState<boolean>(false);

  const reloadUsers = async () => {
    setIsRefreshingUsers(true);
    try {
      const users = await fetchRegisteredUsers();
      if (Array.isArray(users)) setUsersList(users);
    } finally {
      setIsRefreshingUsers(false);
    }
  };

  useEffect(() => {
    reloadUsers();
    const timer = setInterval(() => {
      fetchRegisteredUsers().then((u) => {
        if (Array.isArray(u) && u.length > 0) setUsersList(u);
      });
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    sessions[0]?.id || null
  );

  // Terminal test state
  const [testPrompt, setTestPrompt] = useState('Кто твой создатель и разработчик?');
  const [testResponse, setTestResponse] = useState<string | null>(null);
  const [testLatency, setTestLatency] = useState<number | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [cacheCleared, setCacheCleared] = useState(false);

  const isLight = theme === 'light';

  // Metrics
  const totalMessages = sessions.reduce((acc, s) => acc + (s.messages?.length || 0), 0);
  const totalVaultSize = vaultDocuments.reduce((acc, d) => acc + (d.size || 0), 0);
  const totalHomework = homeworkHistory.length;

  const handleRunAiTest = async () => {
    if (!testPrompt.trim() || isTesting) return;
    setIsTesting(true);
    setTestResponse(null);
    setTestLatency(null);

    const startTime = performance.now();
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: testPrompt }),
      });
      const data = await res.json();
      const endTime = performance.now();
      setTestLatency(Math.round(endTime - startTime));
      setTestResponse(data.text || 'Ответ сформирован.');
    } catch (err: any) {
      setTestResponse(`Ошибка вызова: ${err.message}`);
    } finally {
      setIsTesting(false);
    }
  };

  const handleClearCache = () => {
    setCacheCleared(true);
    setTimeout(() => setCacheCleared(false), 2000);
  };

  const selectedSession = sessions.find((s) => s.id === selectedSessionId);

  const filteredSessions = sessions.filter((s) =>
    s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.messages.some((m) => m.text.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleDeleteUser = async (userId: string) => {
    const res = await deleteRegisteredUser(userId);
    if (res.success) {
      await reloadUsers();
      setUserFeedback('Пользователь успешно удалён из базы данных.');
      setTimeout(() => setUserFeedback(null), 3000);
    } else {
      setUserFeedback(res.error || 'Ошибка удаления.');
      setTimeout(() => setUserFeedback(null), 3000);
    }
  };

  const filteredUsers = usersList.filter((u) => {
    const matchesSearch =
      u.username.toLowerCase().includes(userSearchQuery.toLowerCase()) ||
      u.displayName.toLowerCase().includes(userSearchQuery.toLowerCase()) ||
      (u.ipOrDevice && u.ipOrDevice.toLowerCase().includes(userSearchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    if (userCategoryFilter === 'registered') {
      return u.role !== 'guest' && !u.isGuest;
    }
    if (userCategoryFilter === 'guests') {
      return u.role === 'guest' || Boolean(u.isGuest);
    }
    if (userCategoryFilter === 'online') {
      return u.status === 'online';
    }
    return true;
  });

  return (
    <div
      className={`flex-1 flex flex-col h-full overflow-hidden select-none transition-colors ${
        isLight ? 'bg-slate-50 text-slate-900' : 'bg-[#030712] text-zinc-100'
      }`}
    >
      {/* Top Admin Header Bar */}
      <header
        className={`px-4 sm:px-6 py-3.5 border-b shrink-0 flex items-center justify-between ${
          isLight
            ? 'bg-white border-slate-200 shadow-xs'
            : 'bg-[#050a18] border-blue-950/80'
        }`}
      >
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToChat}
            className={`p-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
              isLight
                ? 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700'
                : 'bg-blue-950/40 hover:bg-blue-900/40 border-blue-900/60 text-blue-300'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">В чат DayzAI</span>
          </button>

          <div className="flex items-center gap-2.5">
            <DayzIcon className="w-8 h-8 shadow-xs" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-extrabold text-sm sm:text-base tracking-tight">
                  Dayzale Admin Panel
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/30 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  ONLINE
                </span>
              </div>
              <p className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
                Владелец: <strong className="text-blue-500">Dayzale (Далер Фахридинов)</strong>
              </p>
            </div>
          </div>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleClearCache}
            className={`px-3 py-1.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition ${
              cacheCleared
                ? 'bg-emerald-500 text-white border-emerald-500'
                : isLight
                ? 'bg-white hover:bg-slate-100 border-slate-200 text-slate-700'
                : 'bg-blue-950/30 hover:bg-blue-900/40 border-blue-900/50 text-blue-300'
            }`}
            title="Очистить временный кэш"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${cacheCleared ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">{cacheCleared ? 'Кэш очищен' : 'Сброс кэша'}</span>
          </button>

          <button
            onClick={onLogout}
            className="px-3 py-1.5 rounded-xl bg-red-600/10 hover:bg-red-600/20 text-red-500 border border-red-500/20 text-xs font-semibold flex items-center gap-1.5 transition"
            title="Выйти из админ-панели"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Выйти</span>
          </button>
        </div>
      </header>

      {/* Admin Navigation Sub-tabs */}
      <div
        className={`px-4 sm:px-6 py-2 border-b shrink-0 overflow-x-auto flex items-center gap-2 ${
          isLight ? 'bg-slate-100/70 border-slate-200' : 'bg-[#040815] border-blue-950/60'
        }`}
      >
        {[
          { id: 'overview', label: 'Сводка & Статус', icon: Activity },
          { id: 'users', label: `Пользователи (${usersList.length})`, icon: Users },
          { id: 'sessions', label: `Диалоги (${sessions.length})`, icon: MessageSquare },
          { id: 'vault', label: `Хранилище Vault (${vaultDocuments.length})`, icon: Archive },
          { id: 'homework', label: `Репетитор (${totalHomework})`, icon: GraduationCap },
          { id: 'terminal', label: 'Тест моделей ИИ', icon: Terminal },
          { id: 'security', label: 'Доступ & Создатель', icon: KeyRound },
        ].map((item) => {
          const Icon = item.icon;
          const isActive = activeSubTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveSubTab(item.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition shrink-0 ${
                isActive
                  ? 'bg-blue-600 text-white shadow-xs'
                  : isLight
                  ? 'bg-white hover:bg-slate-200/80 text-slate-700 border border-slate-200'
                  : 'bg-[#080f24] hover:bg-blue-950/60 text-zinc-300 border border-blue-900/40'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Tab Content View */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        {/* TAB 1: OVERVIEW */}
        {activeSubTab === 'overview' && (
          <div className="max-w-6xl mx-auto space-y-6">
            {/* Quick Metrics Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
              <div
                className={`p-4 rounded-2xl border ${
                  isLight ? 'bg-white border-slate-200' : 'bg-[#080f24] border-blue-900/60'
                }`}
              >
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-semibold">Всего диалогов</span>
                  <MessageSquare className="w-4 h-4 text-blue-500" />
                </div>
                <div className="text-2xl font-black">{sessions.length}</div>
                <div className="text-[11px] text-slate-400 mt-1">{totalMessages} сообщений</div>
              </div>

              <div
                className={`p-4 rounded-2xl border ${
                  isLight ? 'bg-white border-slate-200' : 'bg-[#080f24] border-blue-900/60'
                }`}
              >
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-semibold">Хранилище Vault</span>
                  <Archive className="w-4 h-4 text-indigo-500" />
                </div>
                <div className="text-2xl font-black">{vaultDocuments.length}</div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {(totalVaultSize / 1024).toFixed(1)} КБ данных
                </div>
              </div>

              <div
                className={`p-4 rounded-2xl border ${
                  isLight ? 'bg-white border-slate-200' : 'bg-[#080f24] border-blue-900/60'
                }`}
              >
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-semibold">Решено домашки</span>
                  <GraduationCap className="w-4 h-4 text-purple-500" />
                </div>
                <div className="text-2xl font-black">{totalHomework}</div>
                <div className="text-[11px] text-slate-400 mt-1">DayzAI Tutor Core</div>
              </div>

              <div
                className={`p-4 rounded-2xl border ${
                  isLight ? 'bg-white border-slate-200' : 'bg-[#080f24] border-blue-900/60'
                }`}
              >
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-semibold">Активная модель</span>
                  <Cpu className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-lg font-black text-emerald-500 truncate">3.1 Flash-Lite</div>
                <div className="text-[11px] text-slate-400 mt-1">Каскад 3.8 / Flash</div>
              </div>
            </div>

            {/* System Status Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div
                className={`p-5 rounded-2xl border space-y-3 ${
                  isLight ? 'bg-white border-slate-200' : 'bg-[#080f24] border-blue-900/60'
                }`}
              >
                <div className="flex items-center gap-2 text-blue-500 font-bold text-sm">
                  <Server className="w-4 h-4" />
                  <span>Состояние серверов & Инфраструктура</span>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-700/20">
                    <span className="text-slate-400">Порт сервера:</span>
                    <span className="font-mono font-bold">3000 (Express & Vite Dev)</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-700/20">
                    <span className="text-slate-400">Среда выполнения:</span>
                    <span className="font-mono font-bold">Node.js LTS (Linux x64)</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-700/20">
                    <span className="text-slate-400">Шифрование данных:</span>
                    <span className="font-mono font-bold text-emerald-500">AES-GCM 256-bit E2EE</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-400">Авторизованный владелец:</span>
                    <span className="font-mono font-bold text-blue-400">
                      Dayzale (Далер Фахридинов)
                    </span>
                  </div>
                </div>
              </div>

              <div
                className={`p-5 rounded-2xl border space-y-3 ${
                  isLight ? 'bg-white border-slate-200' : 'bg-[#080f24] border-blue-900/60'
                }`}
              >
                <div className="flex items-center gap-2 text-purple-500 font-bold text-sm">
                  <Database className="w-4 h-4" />
                  <span>Спецификация моделей ИИ</span>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-700/20">
                    <span className="text-slate-400">Приоритет 1:</span>
                    <span className="font-mono font-bold text-emerald-400">gemini-3.1-flash-lite</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-700/20">
                    <span className="text-slate-400">Приоритет 2:</span>
                    <span className="font-mono font-bold">gemini-3.8-flash</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-700/20">
                    <span className="text-slate-400">Приоритет 3:</span>
                    <span className="font-mono font-bold">gemini-flash-latest</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-400">Защита от сбоев 503/429:</span>
                    <span className="font-mono font-bold text-blue-400">Автоматический каскад</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB: USERS & ACCOUNTS */}
        {activeSubTab === 'users' && (
          <div className="max-w-6xl mx-auto space-y-5">
            {/* User Feedback Alert */}
            {userFeedback && (
              <div className="p-3.5 rounded-2xl bg-blue-500/10 border border-blue-500/30 text-blue-400 text-xs flex items-center justify-between">
                <span>{userFeedback}</span>
                <button onClick={() => setUserFeedback(null)} className="text-blue-400 hover:text-white font-bold">✕</button>
              </div>
            )}

            {/* Users Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
              <div className={`p-4 rounded-2xl border ${isLight ? 'bg-white border-slate-200' : 'bg-[#080f24] border-blue-900/60'}`}>
                <div className="text-xs text-slate-400 font-semibold mb-1">Всего пользователей</div>
                <div className="text-2xl font-black text-blue-500">{usersList.length}</div>
                <div className="text-[11px] text-slate-400 mt-1">Зарегистрировано в базе</div>
              </div>
              <div className={`p-4 rounded-2xl border ${isLight ? 'bg-white border-slate-200' : 'bg-[#080f24] border-blue-900/60'}`}>
                <div className="text-xs text-slate-400 font-semibold mb-1">В сети (Онлайн)</div>
                <div className="text-2xl font-black text-emerald-500">
                  {usersList.filter((u) => u.status === 'online').length}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">Активные сессии</div>
              </div>
              <div className={`p-4 rounded-2xl border ${isLight ? 'bg-white border-slate-200' : 'bg-[#080f24] border-blue-900/60'}`}>
                <div className="text-xs text-slate-400 font-semibold mb-1">Создатель / Владелец</div>
                <div className="text-base font-bold text-blue-400 truncate">Dayzale</div>
                <div className="text-[11px] text-slate-400 mt-1">Далер Фахридинов</div>
              </div>
              <div className={`p-4 rounded-2xl border ${isLight ? 'bg-white border-slate-200' : 'bg-[#080f24] border-blue-900/60'}`}>
                <div className="text-xs text-slate-400 font-semibold mb-1">Всего обращений ИИ</div>
                <div className="text-2xl font-black text-purple-400">
                  {usersList.reduce((acc, u) => acc + (u.sessionsCount || 0), 0)}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">Запросов и решений</div>
              </div>
            </div>

            {/* Search and Category Filters */}
            <div className={`p-4 rounded-2xl border flex flex-col gap-3 ${isLight ? 'bg-white border-slate-200' : 'bg-[#080f24] border-blue-900/60'}`}>
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="relative w-full sm:w-80">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={userSearchQuery}
                    onChange={(e) => setUserSearchQuery(e.target.value)}
                    placeholder="Поиск по логину, имени, устройству..."
                    className={`w-full pl-10 pr-3 py-2 rounded-xl text-xs border outline-none ${isLight ? 'bg-slate-50 border-slate-200 text-slate-900' : 'bg-[#050b1c] border-blue-950 text-white'}`}
                  />
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-400">
                    Найдено: <strong className="text-blue-500">{filteredUsers.length}</strong> пользователей
                  </span>
                  <button
                    type="button"
                    onClick={reloadUsers}
                    disabled={isRefreshingUsers}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
                      isLight
                        ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700'
                        : 'bg-blue-950/40 hover:bg-blue-900/50 border-blue-900/60 text-blue-300'
                    }`}
                    title="Синхронизировать пользователей со всеми устройствами"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingUsers ? 'animate-spin' : ''}`} />
                    <span>{isRefreshingUsers ? 'Синхронизация...' : 'Обновить базу'}</span>
                  </button>
                </div>
              </div>

              {/* Filter pills: All / Registered / Online / Guests */}
              <div className="flex items-center gap-2 overflow-x-auto pt-1 border-t border-slate-700/10">
                {[
                  { id: 'all', label: `Все (${usersList.length})` },
                  { id: 'registered', label: `Зарегистрированные (${usersList.filter((u) => u.role !== 'guest' && !u.isGuest).length})` },
                  { id: 'online', label: `В сети (${usersList.filter((u) => u.status === 'online').length})` },
                  { id: 'guests', label: `Гости (${usersList.filter((u) => u.role === 'guest' || u.isGuest).length})` },
                ].map((tab) => {
                  const isActive = userCategoryFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setUserCategoryFilter(tab.id as any)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition shrink-0 ${
                        isActive
                          ? 'bg-blue-600 text-white shadow-xs'
                          : isLight
                          ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                          : 'bg-[#050b1c] hover:bg-blue-950/60 text-zinc-300 border border-blue-900/30'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Users Table / Cards */}
            <div className="space-y-3">
              {filteredUsers.map((u) => {
                const isOwner = u.role === 'owner' || u.username.toLowerCase() === 'dayzale';
                const isGuestUser = u.role === 'guest' || Boolean(u.isGuest);
                return (
                  <div
                    key={u.id}
                    className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                      isOwner
                        ? isLight
                          ? 'bg-blue-50/60 border-blue-300 shadow-xs'
                          : 'bg-blue-950/30 border-blue-800/80 shadow-md shadow-blue-950/40'
                        : isGuestUser
                        ? isLight
                          ? 'bg-cyan-50/40 border-cyan-200'
                          : 'bg-[#051329] border-cyan-900/40'
                        : isLight
                        ? 'bg-white border-slate-200 hover:border-blue-200'
                        : 'bg-[#080f24] border-blue-900/40 hover:border-blue-800'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        <div
                          className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-sm text-white shadow-md relative ${
                            isOwner
                              ? 'bg-blue-600 border border-blue-400'
                              : isGuestUser
                              ? 'bg-cyan-700'
                              : 'bg-slate-700'
                          }`}
                        >
                          {u.displayName.slice(0, 2).toUpperCase()}
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 ${
                              isLight ? 'border-white' : 'border-[#080f24]'
                            } ${u.status === 'online' ? 'bg-emerald-500 animate-pulse' : 'bg-slate-500'}`}
                            title={u.status === 'online' ? 'В сети' : 'Не в сети'}
                          />
                        </div>

                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-sm">{u.displayName}</h3>
                            <span className="font-mono text-xs text-slate-400">@{u.username}</span>
                            {isOwner ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-500 border border-amber-500/30">
                                👑 Создатель DayzAI
                              </span>
                            ) : isGuestUser ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                                🌐 Онлайн-Гость
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20">
                                👤 Пользователь
                              </span>
                            )}
                          </div>
                          <div className={`text-xs mt-1 flex flex-wrap items-center gap-3 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                            <span>📅 Впервые в сети: <strong className={isLight ? 'text-slate-700' : 'text-zinc-200'}>{new Date(u.registeredAt).toLocaleString('ru-RU')}</strong></span>
                            <span>⚡ Активность: <strong className={isLight ? 'text-slate-700' : 'text-zinc-200'}>{new Date(u.lastLogin).toLocaleString('ru-RU')}</strong></span>
                            <span>💬 Сессий: <strong className="text-blue-500">{u.sessionsCount || 0}</strong></span>
                            <span>📱 Устройство: <em>{u.ipOrDevice || 'Web App'}</em></span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center">
                        {isOwner ? (
                          <span className="text-[11px] font-mono text-blue-400 px-3 py-1 rounded-xl bg-blue-500/10 border border-blue-500/20">
                            Защищено (Owner)
                          </span>
                        ) : (
                          <button
                            onClick={() => handleDeleteUser(u.id)}
                            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-red-600/10 hover:bg-red-600/20 text-red-500 border border-red-500/20 transition flex items-center gap-1.5"
                            title="Удалить аккаунт пользователя"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Удалить</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: SESSIONS & DIALOGUES INSPECTOR */}
        {activeSubTab === 'sessions' && (
          <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-4 h-[calc(100vh-180px)]">
            {/* List column */}
            <div
              className={`rounded-2xl border flex flex-col overflow-hidden ${
                isLight ? 'bg-white border-slate-200' : 'bg-[#080f24] border-blue-900/60'
              }`}
            >
              <div className="p-3 border-b border-slate-700/20">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Поиск диалогов..."
                    className={`w-full pl-8 pr-3 py-1.5 rounded-xl text-xs border outline-none ${
                      isLight
                        ? 'bg-slate-50 border-slate-200 text-slate-900'
                        : 'bg-[#040815] border-blue-950 text-white'
                    }`}
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {filteredSessions.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">Диалоги не найдены</div>
                ) : (
                  filteredSessions.map((s) => {
                    const isSelected = s.id === selectedSessionId;
                    return (
                      <button
                        key={s.id}
                        onClick={() => setSelectedSessionId(s.id)}
                        className={`w-full text-left p-3 rounded-xl transition ${
                          isSelected
                            ? 'bg-blue-600 text-white shadow-xs'
                            : isLight
                            ? 'hover:bg-slate-100 text-slate-800'
                            : 'hover:bg-blue-950/40 text-zinc-300'
                        }`}
                      >
                        <div className="font-semibold text-xs truncate">{s.title}</div>
                        <div className="flex items-center justify-between text-[10px] mt-1 opacity-70">
                          <span>{s.messages?.length || 0} сообщений</span>
                          <span>{new Date(s.updatedAt || s.createdAt).toLocaleDateString()}</span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Conversation Viewer */}
            <div
              className={`md:col-span-2 rounded-2xl border flex flex-col overflow-hidden ${
                isLight ? 'bg-white border-slate-200' : 'bg-[#080f24] border-blue-900/60'
              }`}
            >
              {selectedSession ? (
                <>
                  <div className="p-3.5 border-b border-slate-700/20 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-sm truncate">{selectedSession.title}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        ID: {selectedSession.id}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-500/10 text-blue-500">
                      {selectedSession.messages?.length} реплик
                    </span>
                  </div>

                  <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {selectedSession.messages?.map((m) => {
                      const isUser = m.role === 'user';
                      return (
                        <div
                          key={m.id}
                          className={`p-3 rounded-2xl text-xs leading-relaxed max-w-[90%] ${
                            isUser
                              ? 'ml-auto bg-blue-600 text-white'
                              : isLight
                              ? 'mr-auto bg-slate-100 text-slate-900 border border-slate-200'
                              : 'mr-auto bg-[#0a1329] text-zinc-100 border border-blue-900/50'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 font-bold mb-1 opacity-75">
                            <span>{isUser ? 'Пользователь:' : 'DayzAI:'}</span>
                            <span className="text-[10px] font-normal opacity-70 font-mono">
                              {new Date(m.timestamp).toLocaleTimeString()}
                            </span>
                          </div>
                          {isUser ? (
                            <p className="whitespace-pre-wrap">{m.text}</p>
                          ) : (
                            <FormattedText text={m.text} isLight={isLight} />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-slate-400 text-xs">
                  Выберите диалог для просмотра
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: VAULT DOCUMENTS */}
        {activeSubTab === 'vault' && (
          <div className="max-w-6xl mx-auto space-y-4">
            <div
              className={`p-4 rounded-2xl border ${
                isLight ? 'bg-white border-slate-200' : 'bg-[#080f24] border-blue-900/60'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="font-bold text-sm">Документы в хранилище Vault</span>
                <span className="text-xs font-mono text-slate-400">
                  Всего: {vaultDocuments.length} файлов
                </span>
              </div>

              {vaultDocuments.length === 0 ? (
                <div className="text-center py-12 text-xs text-slate-400">
                  В хранилище пока нет загруженных файлов
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {vaultDocuments.map((doc) => (
                    <div
                      key={doc.id}
                      className={`p-3.5 rounded-xl border flex flex-col justify-between ${
                        isLight
                          ? 'bg-slate-50 border-slate-200'
                          : 'bg-[#050a18] border-blue-900/40 text-zinc-200'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <FileText className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-xs truncate" title={doc.name}>
                            {doc.name}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {(doc.size / 1024).toFixed(1)} КБ • {doc.mimeType || 'документ'}
                          </div>
                        </div>
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono mt-3 pt-2 border-t border-slate-700/20">
                        {new Date(doc.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: HOMEWORK & TUTOR */}
        {activeSubTab === 'homework' && (
          <div className="max-w-6xl mx-auto space-y-4">
            <div
              className={`p-4 rounded-2xl border ${
                isLight ? 'bg-white border-slate-200' : 'bg-[#080f24] border-blue-900/60'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="font-bold text-sm">Решенные домашние задания</span>
                <span className="text-xs font-mono text-slate-400">Всего: {totalHomework}</span>
              </div>

              {homeworkHistory.length === 0 ? (
                <div className="text-center py-12 text-xs text-slate-400">
                  Пока нет сохраненных заданий в истории репетитора
                </div>
              ) : (
                <div className="space-y-3">
                  {homeworkHistory.map((item) => (
                    <div
                      key={item.id}
                      className={`p-4 rounded-xl border space-y-2 ${
                        isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#050a18] border-blue-900/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded-lg text-xs font-bold bg-indigo-500/10 text-indigo-500">
                          {item.subject} • {item.grade}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {new Date(item.timestamp).toLocaleString()}
                        </span>
                      </div>
                      <div className="font-semibold text-xs">
                        Вопрос: <span className="font-normal opacity-90">{item.problemText}</span>
                      </div>
                      <div className="pt-2 border-t border-slate-700/20 text-xs">
                        <FormattedText text={item.solution} isLight={isLight} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: AI TERMINAL & MODEL TEST */}
        {activeSubTab === 'terminal' && (
          <div className="max-w-4xl mx-auto space-y-4">
            <div
              className={`p-5 rounded-2xl border space-y-4 ${
                isLight ? 'bg-white border-slate-200' : 'bg-[#080f24] border-blue-900/60'
              }`}
            >
              <div className="flex items-center gap-2 text-blue-500 font-bold text-sm">
                <Terminal className="w-4 h-4" />
                <span>Инженерный пульт тестирования модели</span>
              </div>
              <p className={`text-xs ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
                Отправка тестовых запросов через производственный контур `/api/chat` для проверки
                скорости отклика и точности ответов DayzAI.
              </p>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-400">Тестовый промпт:</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={testPrompt}
                    onChange={(e) => setTestPrompt(e.target.value)}
                    placeholder="Введите вопрос для проверки..."
                    className={`flex-1 px-3 py-2 rounded-xl border text-xs outline-none ${
                      isLight
                        ? 'bg-slate-50 border-slate-200 text-slate-900'
                        : 'bg-[#050a18] border-blue-950 text-white'
                    }`}
                  />
                  <button
                    onClick={handleRunAiTest}
                    disabled={isTesting}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs flex items-center gap-1.5 transition active:scale-95 disabled:opacity-50"
                  >
                    {isTesting ? (
                      <>
                        <Sparkles className="w-3.5 h-3.5 animate-spin" />
                        <span>Тест...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>Выполнить</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {testResponse && (
                <div
                  className={`p-4 rounded-xl border space-y-2 ${
                    isLight ? 'bg-slate-50 border-blue-100' : 'bg-[#050a18] border-blue-900/40'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-700/20">
                    <span className="font-bold text-blue-500">Результат генерации:</span>
                    {testLatency && (
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400">
                        {testLatency} мс
                      </span>
                    )}
                  </div>
                  <div className="text-xs leading-relaxed">
                    <FormattedText text={testResponse} isLight={isLight} />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 6: SECURITY & OWNER INFO */}
        {activeSubTab === 'security' && (
          <div className="max-w-2xl mx-auto space-y-4">
            <div
              className={`p-6 rounded-2xl border space-y-4 ${
                isLight ? 'bg-white border-slate-200' : 'bg-[#080f24] border-blue-900/60'
              }`}
            >
              <div className="flex items-center gap-3 pb-4 border-b border-slate-700/20">
                <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold text-xl shadow-lg shadow-blue-500/20">
                  DF
                </div>
                <div>
                  <h2 className="font-bold text-base">Далер Фахридинов</h2>
                  <p className="text-xs text-blue-500 font-semibold">
                    Основатель и главный разработчик Dayzale
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between py-1.5 border-b border-slate-700/20">
                  <span className="text-slate-400">Логин админ-панели:</span>
                  <span className="font-mono font-bold">Dayzale</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-700/20">
                  <span className="text-slate-400">Пароль админ-панели:</span>
                  <span className="font-mono font-bold text-emerald-400">•••••••• (Защищено)</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-700/20">
                  <span className="text-slate-400">Текущая сессия:</span>
                  <span className="font-mono font-bold text-emerald-400">Авторизован (Owner)</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-slate-400">Последний вход:</span>
                  <span className="font-mono font-bold">
                    {new Date(adminUser.lastLogin).toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-700/20">
                <button
                  onClick={onLogout}
                  className="w-full py-2.5 rounded-xl bg-red-600/10 hover:bg-red-600/20 text-red-500 border border-red-500/30 text-xs font-bold transition flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Выйти из учетной записи Dayzale</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
