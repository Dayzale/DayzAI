import { DayzUser, UserRole } from '../types';

const USER_SESSION_KEY = 'dayzai_current_user_session_v2';
const USERS_CACHE_KEY = 'dayzai_registered_users_cache_v2';

const OWNER_LOGIN = 'Dayzale';
const OWNER_PASS = 'Redzika5';
const OWNER_NAME = 'Далер Фахридинов';

export function getCurrentUser(): DayzUser | null {
  try {
    const raw = localStorage.getItem(USER_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export const getAdminSession = getCurrentUser;

export function isAdminUser(user: DayzUser | null): boolean {
  return Boolean(user && (user.role === 'owner' || user.role === 'admin'));
}

export function getClientDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Браузер';
  const ua = navigator.userAgent;
  if (/iPhone/i.test(ua)) return 'Apple iPhone';
  if (/iPad/i.test(ua)) return 'Apple iPad';
  if (/Android/i.test(ua)) return 'Android Смартфон';
  if (/Macintosh|Mac OS/i.test(ua)) return 'macOS ПК';
  if (/Windows/i.test(ua)) return 'Windows ПК';
  if (/Linux/i.test(ua)) return 'Linux ПК';
  return 'Web Браузер';
}

export async function loginUser(
  username: string,
  password: string
): Promise<{ success: boolean; user?: DayzUser; error?: string }> {
  const cleanUser = username.trim();
  const cleanPass = password.trim();

  if (!cleanUser || !cleanPass) {
    return { success: false, error: 'Пожалуйста, введите ваш логин и пароль.' };
  }

  // 1. Try server login
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: cleanUser,
        password: cleanPass,
        ipOrDevice: getClientDeviceLabel(),
      }),
    });

    const data = await res.json();
    if (res.ok && data.success && data.user) {
      localStorage.setItem(USER_SESSION_KEY, JSON.stringify(data.user));
      return { success: true, user: data.user };
    }

    if (data.error) {
      return { success: false, error: data.error };
    }
  } catch (err) {
    console.warn('Server auth unreachable, using local fallback:', err);
  }

  // Local fallback for offline mode
  if (cleanUser.toLowerCase() === OWNER_LOGIN.toLowerCase() && cleanPass === OWNER_PASS) {
    const owner: DayzUser = {
      id: 'user-owner-1',
      username: OWNER_LOGIN,
      displayName: `${OWNER_NAME} (Создатель)`,
      role: 'owner',
      registeredAt: 1700000000000,
      lastLogin: Date.now(),
      sessionsCount: 156,
      status: 'online',
      ipOrDevice: getClientDeviceLabel(),
    };
    localStorage.setItem(USER_SESSION_KEY, JSON.stringify(owner));
    return { success: true, user: owner };
  }

  return { success: false, error: 'Неверный логин или пароль.' };
}

export const loginAdmin = loginUser;

export async function registerUser(
  username: string,
  password: string,
  displayName?: string
): Promise<{ success: boolean; user?: DayzUser; error?: string }> {
  const cleanUser = username.trim();
  const cleanPass = password.trim();

  if (!cleanUser || !cleanPass) {
    return { success: false, error: 'Введите логин и пароль для регистрации.' };
  }
  if (cleanUser.length < 3) {
    return { success: false, error: 'Логин должен содержать не менее 3 символов.' };
  }
  if (cleanPass.length < 4) {
    return { success: false, error: 'Пароль должен содержать не менее 4 символов.' };
  }

  // Send registration to server so it is saved in central database across all devices
  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: cleanUser,
        password: cleanPass,
        displayName,
        ipOrDevice: getClientDeviceLabel(),
      }),
    });

    const data = await res.json();
    if (res.ok && data.success && data.user) {
      localStorage.setItem(USER_SESSION_KEY, JSON.stringify(data.user));
      return { success: true, user: data.user };
    }

    if (data.error) {
      return { success: false, error: data.error };
    }
  } catch (err: any) {
    return { success: false, error: 'Ошибка соединения с сервером при регистрации.' };
  }

  return { success: false, error: 'Не удалось завершить регистрацию.' };
}

export const registerAdmin = registerUser;

// Fetch all registered users from the central server database
export async function fetchRegisteredUsers(): Promise<DayzUser[]> {
  try {
    const res = await fetch('/api/auth/users');
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.users)) {
        localStorage.setItem(USERS_CACHE_KEY, JSON.stringify(data.users));
        return data.users;
      }
    }
  } catch (err) {
    console.warn('Could not fetch server users, using cache:', err);
  }

  // Fallback to cache
  return getAllRegisteredUsers();
}

export function getAllRegisteredUsers(): DayzUser[] {
  try {
    const cached = localStorage.getItem(USERS_CACHE_KEY);
    if (cached) {
      return JSON.parse(cached);
    }
  } catch {
    // ignore
  }

  return [
    {
      id: 'user-owner-1',
      username: OWNER_LOGIN,
      displayName: `${OWNER_NAME} (Создатель)`,
      role: 'owner',
      registeredAt: 1700000000000,
      lastLogin: Date.now(),
      sessionsCount: 156,
      status: 'online',
      ipOrDevice: 'Dayzale Primary Station',
    },
  ];
}

export async function deleteRegisteredUser(userId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch(`/api/auth/users/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (res.ok && data.success) {
      // update cache
      const cached = getAllRegisteredUsers().filter((u) => u.id !== userId);
      localStorage.setItem(USERS_CACHE_KEY, JSON.stringify(cached));
      return { success: true };
    }
    return { success: false, error: data.error || 'Ошибка удаления.' };
  } catch (err: any) {
    return { success: false, error: err.message || 'Ошибка сети при удалении.' };
  }
}

export function logoutUser(): void {
  try {
    localStorage.removeItem(USER_SESSION_KEY);
  } catch {
    // ignore
  }
}

export const logoutAdmin = logoutUser;

export function getOrCreateVisitorId(): string {
  try {
    let vid = localStorage.getItem('dayzai_visitor_id');
    if (!vid) {
      vid = 'vis-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
      localStorage.setItem('dayzai_visitor_id', vid);
    }
    return vid;
  } catch {
    return 'vis-' + Date.now();
  }
}

export async function sendVisitorHeartbeat(): Promise<void> {
  try {
    const visitorId = getOrCreateVisitorId();
    const currentUser = getCurrentUser();
    await fetch('/api/auth/heartbeat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        visitorId,
        username: currentUser?.username,
        deviceName: getClientDeviceLabel(),
      }),
    });
  } catch (err) {
    // silent
  }
}
