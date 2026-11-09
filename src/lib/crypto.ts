/**
 * DayzAI Client-Side End-to-End Encryption (E2EE) Module
 * Implements 256-bit AES-GCM encryption with PBKDF2 key derivation (SHA-256, 100,000 iterations).
 * The server never sees the plaintext or the master passphrase (Zero-Knowledge Architecture).
 */

const PBKDF2_ITERATIONS = 100000;

// Convert ArrayBuffer to Base64
export function bufferToBase64(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Convert Base64 to Uint8Array
export function base64ToBuffer(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

// Derive AES-GCM Key from user passphrase & salt
async function deriveKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as unknown as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

// Encrypt any JSON-serializable object
export async function encryptData<T>(data: T, passphrase: string): Promise<string> {
  if (!passphrase) {
    throw new Error('Пароль шифрования не может быть пустым');
  }

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt);

  const enc = new TextEncoder();
  const encodedData = enc.encode(JSON.stringify(data));

  const cipherBuffer = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: iv as unknown as BufferSource,
    },
    key,
    encodedData
  );

  const payload = {
    salt: bufferToBase64(salt),
    iv: bufferToBase64(iv),
    ciphertext: bufferToBase64(cipherBuffer),
    version: '1.0',
    timestamp: Date.now(),
  };

  return btoa(JSON.stringify(payload));
}

// Decrypt encrypted payload
export async function decryptData<T>(encryptedBase64: string, passphrase: string): Promise<T> {
  if (!passphrase) {
    throw new Error('Введите мастер-пароль для расшифровки');
  }

  try {
    const jsonStr = atob(encryptedBase64);
    const payload = JSON.parse(jsonStr);

    if (!payload.salt || !payload.iv || !payload.ciphertext) {
      throw new Error('Неверная структура зашифрованного пакета');
    }

    const salt = base64ToBuffer(payload.salt);
    const iv = base64ToBuffer(payload.iv);
    const ciphertext = base64ToBuffer(payload.ciphertext);

    const key = await deriveKey(passphrase, salt);

    const decryptedBuffer = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: iv as unknown as BufferSource,
      },
      key,
      ciphertext as unknown as BufferSource
    );

    const dec = new TextDecoder();
    return JSON.parse(dec.decode(decryptedBuffer)) as T;
  } catch (err: any) {
    console.error('Decryption failed:', err);
    throw new Error('Ошибка расшифровки: неверный пароль или поврежденные данные.');
  }
}

// SHA-256 hash for local validation without saving actual passphrase
export async function hashPassphrase(passphrase: string): Promise<string> {
  const enc = new TextEncoder();
  const hash = await crypto.subtle.digest('SHA-256', enc.encode(passphrase));
  return bufferToBase64(hash);
}

// Generate human-friendly Sync Code (e.g. DAYZ-9X4K-7M2Q)
export function generateSyncCode(): string {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let p1 = '';
  let p2 = '';
  for (let i = 0; i < 4; i++) {
    p1 += chars.charAt(Math.floor(Math.random() * chars.length));
    p2 += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `DAYZ-${p1}-${p2}`;
}

// Generate unique Device ID
export function getOrCreateDeviceId(): string {
  const key = 'dayzai_device_id';
  let id = localStorage.getItem(key);
  if (!id) {
    id = 'dev-' + Math.random().toString(36).substring(2, 9) + '-' + Date.now().toString(36);
    localStorage.setItem(key, id);
  }
  return id;
}
