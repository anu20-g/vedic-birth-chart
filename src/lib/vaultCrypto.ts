/* Zero-plaintext Web Crypto Vault: PBKDF2-HMAC-SHA256 (600,000 rounds) + AES-256-GCM */

const ITERATIONS = 600000;
const VERIFIER_SALT_B64 = 'CQpcODXPA+k51BIaUb6eRQ==';
const VERIFIER_IV_B64 = 'E9dk8+0ohZbGc/iT';
const VERIFIER_CT_B64 = '4tsHLmzSExrBSjZ1Nsq93g1/6cvwFhky+W6X47Ghq6JYsUABFStEpmx3VjQITTNVinUcYoFBxDzVtWR01LmyKAOXX0E7EXPEF8oa2b5gntcacGMW0tA=';

function b64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const bin = atob(b64);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function bytesToB64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

/**
 * Derives a non-extractable AES-256-GCM CryptoKey from passphrase via PBKDF2 (600,000 rounds).
 * The key stays strictly in RAM and cannot be exported or read from DevTools storage.
 */
async function deriveAesKey(passphrase: string, saltBytes: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: saltBytes, iterations: ITERATIONS, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Authenticates the passphrase by decrypting the AES-256-GCM verifier blob.
 * Returns the derived non-extractable CryptoKey on success, or null on failure.
 */
export async function unlockVaultWithPassword(passphrase: string): Promise<CryptoKey | null> {
  try {
    const salt = b64ToBytes(VERIFIER_SALT_B64);
    const iv = b64ToBytes(VERIFIER_IV_B64);
    const ct = b64ToBytes(VERIFIER_CT_B64);
    const key = await deriveAesKey(passphrase, salt);
    const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
    const parsed = JSON.parse(new TextDecoder().decode(plainBuf));
    if (parsed?.vault === 'jyotish-match-v2' && parsed?.ok === true) {
      return key;
    }
    return null;
  } catch {
    return null;
  }
}

export interface EncryptedRecord {
  iv: string;
  ct: string;
}

/**
 * Encrypts arbitrary JSON data with AES-256-GCM and a fresh 96-bit random IV.
 */
export async function encryptVaultJson(key: CryptoKey, data: unknown): Promise<EncryptedRecord> {
  const iv = crypto.getRandomValues(new Uint8Array(new ArrayBuffer(12)));
  const encoded = new TextEncoder().encode(JSON.stringify(data));
  const ctBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
  return {
    iv: bytesToB64(iv),
    ct: bytesToB64(new Uint8Array(ctBuf)),
  };
}

/**
 * Decrypts an AES-256-GCM EncryptedRecord using the in-memory CryptoKey.
 */
export async function decryptVaultJson<T>(key: CryptoKey, rec: EncryptedRecord): Promise<T | null> {
  try {
    const iv = b64ToBytes(rec.iv);
    const ct = b64ToBytes(rec.ct);
    const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
    return JSON.parse(new TextDecoder().decode(plainBuf)) as T;
  } catch {
    return null;
  }
}

/* Brute-force throttling state (exponential backoff after 5 failed attempts) */
const LOCK_STATE_KEY = 'jyotish_match_lock_state_v2';

export interface LockoutState {
  fails: number;
  lockedUntilMs: number;
}

export function getLockoutState(): LockoutState {
  try {
    const raw = localStorage.getItem(LOCK_STATE_KEY);
    if (!raw) return { fails: 0, lockedUntilMs: 0 };
    const parsed = JSON.parse(raw);
    return { fails: Number(parsed.fails) || 0, lockedUntilMs: Number(parsed.lockedUntilMs) || 0 };
  } catch {
    return { fails: 0, lockedUntilMs: 0 };
  }
}

export function recordFailedAttempt(): LockoutState {
  const prev = getLockoutState();
  const fails = prev.fails + 1;
  let cooldownMs = 0;
  if (fails === 5) cooldownMs = 30_000;        // 30s
  else if (fails === 6) cooldownMs = 120_000;  // 2 min
  else if (fails === 7) cooldownMs = 600_000;  // 10 min
  else if (fails >= 8) cooldownMs = 1_800_000; // 30 min
  const next = { fails, lockedUntilMs: cooldownMs > 0 ? Date.now() + cooldownMs : 0 };
  try { localStorage.setItem(LOCK_STATE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  return next;
}

export function clearLockout(): void {
  try { localStorage.removeItem(LOCK_STATE_KEY); } catch { /* ignore */ }
}
