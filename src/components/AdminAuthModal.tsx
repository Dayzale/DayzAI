import React, { useState } from 'react';
import {
  Lock,
  User,
  Eye,
  EyeOff,
  X,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  LogIn,
  UserPlus,
} from 'lucide-react';
import { loginUser, registerUser } from '../lib/admin-auth';
import { DayzUser, ThemeMode } from '../types';

interface AdminAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccessAuth: (user: DayzUser) => void;
  theme: ThemeMode;
}

export const AdminAuthModal: React.FC<AdminAuthModalProps> = ({
  isOpen,
  onClose,
  onSuccessAuth,
  theme,
}) => {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const isLight = theme === 'light';

  const resetForm = () => {
    setUsername('');
    setDisplayName('');
    setPassword('');
    setConfirmPassword('');
    setError(null);
    setSuccessMsg(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);

    try {
      const res = await loginUser(username, password);
      setIsLoading(false);
      if (res.success && res.user) {
        if (res.user.role === 'owner') {
          setSuccessMsg('Добро пожаловать в личную панель создателя!');
        } else {
          setSuccessMsg(`Добро пожаловать в DayzAI, ${res.user.displayName}!`);
        }
        setTimeout(() => {
          onSuccessAuth(res.user!);
          handleClose();
        }, 500);
      } else {
        setError(res.error || 'Ошибка входа.');
      }
    } catch {
      setIsLoading(false);
      setError('Ошибка соединения при авторизации.');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (password !== confirmPassword) {
      setError('Введённые пароли не совпадают.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await registerUser(username, password, displayName);
      setIsLoading(false);
      if (res.success && res.user) {
        if (res.user.role === 'owner') {
          setSuccessMsg('Панель администратора активирована!');
        } else {
          setSuccessMsg(`Регистрация успешна! Добро пожаловать, ${res.user.displayName}!`);
        }
        setTimeout(() => {
          onSuccessAuth(res.user!);
          handleClose();
        }, 500);
      } else {
        setError(res.error || 'Ошибка регистрации.');
      }
    } catch {
      setIsLoading(false);
      setError('Ошибка соединения при регистрации.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm select-none">
      <div
        className={`w-full max-w-md rounded-3xl border shadow-2xl overflow-hidden transition-all duration-200 ${
          isLight
            ? 'bg-white border-blue-200 text-slate-900'
            : 'bg-[#060c1d] border-blue-900/80 text-zinc-100'
        }`}
      >
        {/* Header */}
        <div
          className={`p-6 border-b relative ${
            isLight
              ? 'bg-gradient-to-r from-blue-50/70 via-indigo-50/40 to-white border-blue-100'
              : 'bg-gradient-to-r from-blue-950/50 via-[#0a1329] to-[#060c1d] border-blue-950'
          }`}
        >
          <button
            onClick={handleClose}
            className={`absolute top-4 right-4 p-1.5 rounded-xl transition ${
              isLight ? 'hover:bg-slate-200 text-slate-500' : 'hover:bg-blue-950 text-zinc-400'
            }`}
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-black border border-white/20 text-white flex items-center justify-center shadow-md relative overflow-hidden">
              <span className="font-extrabold text-lg text-white">D</span>
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-blue-500" />
            </div>
            <div>
              <h2 className="font-bold text-lg tracking-tight">
                {tab === 'login' ? 'Вход в DayzAI' : 'Регистрация аккаунта'}
              </h2>
              <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
                {tab === 'login'
                  ? 'Введите ваш логин и пароль для доступа'
                  : 'Создайте личный аккаунт для сохранения данных'}
              </p>
            </div>
          </div>
        </div>

        {/* Tab switch */}
        <div className="p-5 pb-0">
          <div
            className={`grid grid-cols-2 p-1 rounded-2xl border text-xs font-semibold ${
              isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#0a1124] border-blue-950'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setError(null);
              }}
              className={`py-2 rounded-xl flex items-center justify-center gap-1.5 transition ${
                tab === 'login'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : isLight
                  ? 'text-slate-600 hover:text-slate-900'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Вход</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setError(null);
              }}
              className={`py-2 rounded-xl flex items-center justify-center gap-1.5 transition ${
                tab === 'register'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : isLight
                  ? 'text-slate-600 hover:text-slate-900'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Регистрация</span>
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={tab === 'login' ? handleLogin : handleRegister} className="p-5 space-y-3.5">
          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Login field */}
          <div>
            <label className="block text-xs font-semibold mb-1 text-blue-500">
              Логин
            </label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Ваш логин"
                required
                autoComplete="username"
                className={`w-full pl-10 pr-3 py-2.5 rounded-xl border text-sm outline-none transition font-medium ${
                  isLight
                    ? 'bg-slate-50 border-slate-200 text-slate-900 focus:border-blue-500'
                    : 'bg-[#091124] border-blue-900/60 text-white focus:border-blue-500'
                }`}
              />
            </div>
          </div>

          {/* Optional Display Name on Registration */}
          {tab === 'register' && (
            <div>
              <label className="block text-xs font-semibold mb-1 text-blue-500">
                Имя или никнейм (по желанию)
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Например: Далер или Alex"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none transition font-medium ${
                  isLight
                    ? 'bg-slate-50 border-slate-200 text-slate-900 focus:border-blue-500'
                    : 'bg-[#091124] border-blue-900/60 text-white focus:border-blue-500'
                }`}
              />
            </div>
          )}

          {/* Password field */}
          <div>
            <label className="block text-xs font-semibold mb-1 text-blue-500">
              Пароль
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                className={`w-full pl-10 pr-10 py-2.5 rounded-xl border text-sm outline-none transition font-medium ${
                  isLight
                    ? 'bg-slate-50 border-slate-200 text-slate-900 focus:border-blue-500'
                    : 'bg-[#091124] border-blue-900/60 text-white focus:border-blue-500'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 p-1"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Confirm Password on Registration */}
          {tab === 'register' && (
            <div>
              <label className="block text-xs font-semibold mb-1 text-blue-500">
                Подтверждение пароля
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Повторите пароль"
                  required
                  autoComplete="new-password"
                  className={`w-full pl-10 pr-3 py-2.5 rounded-xl border text-sm outline-none transition font-medium ${
                    isLight
                      ? 'bg-slate-50 border-slate-200 text-slate-900 focus:border-blue-500'
                      : 'bg-[#091124] border-blue-900/60 text-white focus:border-blue-500'
                  }`}
                />
              </div>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 active:scale-98 text-white font-bold text-sm shadow-lg shadow-blue-600/30 transition flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Sparkles className="w-4 h-4 animate-spin" />
                <span>Проверка...</span>
              </>
            ) : tab === 'login' ? (
              <>
                <LogIn className="w-4 h-4" />
                <span>Войти</span>
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                <span>Зарегистрироваться</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
