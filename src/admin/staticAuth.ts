const STATIC_CRED_KEY = 'st_clinic_staff_cred_v1';

interface StoredStaticCredential {
  email: string;
  salt: string;
  hash: string;
  algo: 'pbkdf2-sha256' | 'sha256';
  updatedAt: string;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fromHex(hex: string): Uint8Array {
  const clean = hex.trim();
  const out = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16) || 0;
  }
  return out;
}

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function randomSaltHex(): string {
  const bytes = new Uint8Array(16);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return toHex(bytes);
}

async function deriveHash(
  password: string,
  saltHex: string,
  preferPbkdf2 = true
): Promise<{ hash: string; algo: 'pbkdf2-sha256' | 'sha256' }> {
  const subtle = typeof window !== 'undefined' ? window.crypto?.subtle : undefined;
  const enc = new TextEncoder();

  if (subtle && preferPbkdf2) {
    try {
      const keyMaterial = await subtle.importKey(
        'raw',
        enc.encode(password),
        'PBKDF2',
        false,
        ['deriveBits']
      );
      const saltBuffer = fromHex(saltHex);
      const bits = await subtle.deriveBits(
        {
          name: 'PBKDF2',
          salt: saltBuffer.buffer as ArrayBuffer,
          iterations: 100000,
          hash: 'SHA-256',
        },
        keyMaterial,
        256
      );
      return { hash: toHex(new Uint8Array(bits)), algo: 'pbkdf2-sha256' };
    } catch {
      // Fall through to SHA-256 fallback if PBKDF2 is unavailable
    }
  }

  if (subtle) {
    const digest = await subtle.digest('SHA-256', enc.encode(`${saltHex}:${password}`));
    return { hash: toHex(new Uint8Array(digest)), algo: 'sha256' };
  }

  // Last-resort deterministic hash only when WebCrypto subtle is unavailable (e.g. non-HTTPS local preview)
  const input = `${saltHex}:${password}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193);
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b);
  }
  return {
    hash: `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`,
    algo: 'sha256',
  };
}

function readStoredCredential(): StoredStaticCredential | null {
  try {
    const raw = localStorage.getItem(STATIC_CRED_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredStaticCredential>;
    if (
      typeof parsed.email === 'string' &&
      typeof parsed.salt === 'string' &&
      typeof parsed.hash === 'string' &&
      parsed.hash.length >= 16
    ) {
      return {
        email: parsed.email,
        salt: parsed.salt,
        hash: parsed.hash,
        algo: parsed.algo === 'sha256' ? 'sha256' : 'pbkdf2-sha256',
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function hasStaticCredential(): boolean {
  return Boolean(readStoredCredential());
}

export function getStaticCredentialEmail(): string | null {
  return readStoredCredential()?.email ?? null;
}

export function createMemorySessionToken(): string {
  return `static-${randomSaltHex()}`;
}

export async function setupStaticCredential(email: string, password: string): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase() || 'info.sayantathakur@gmail.com';
  const salt = randomSaltHex();
  const { hash, algo } = await deriveHash(password, salt, true);
  const record: StoredStaticCredential = {
    email: normalizedEmail,
    salt,
    hash,
    algo,
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(STATIC_CRED_KEY, JSON.stringify(record));
}

export async function verifyStaticCredential(
  email: string,
  password: string
): Promise<{ ok: boolean; error?: string }> {
  const stored = readStoredCredential();
  if (!stored) {
    return { ok: false, error: 'Initial staff password setup is required.' };
  }
  const normalizedEmail = email.trim().toLowerCase();
  if (normalizedEmail && normalizedEmail !== stored.email.toLowerCase()) {
    return { ok: false, error: 'Incorrect staff email or password. Please try again.' };
  }
  const { hash } = await deriveHash(password, stored.salt, stored.algo === 'pbkdf2-sha256');
  if (!timingSafeEqualStr(hash, stored.hash)) {
    return { ok: false, error: 'Incorrect password. Please try again.' };
  }
  return { ok: true };
}

export async function updateStaticPassword(
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean; error?: string }> {
  const stored = readStoredCredential();
  if (!stored) {
    return { ok: false, error: 'No local staff credential found.' };
  }
  const { hash: currentHash } = await deriveHash(
    currentPassword,
    stored.salt,
    stored.algo === 'pbkdf2-sha256'
  );
  if (!timingSafeEqualStr(currentHash, stored.hash)) {
    return { ok: false, error: 'Current password is incorrect.' };
  }
  const newSalt = randomSaltHex();
  const { hash: nextHash, algo } = await deriveHash(newPassword, newSalt, true);
  const updated: StoredStaticCredential = {
    email: stored.email,
    salt: newSalt,
    hash: nextHash,
    algo,
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(STATIC_CRED_KEY, JSON.stringify(updated));
  return { ok: true };
}
