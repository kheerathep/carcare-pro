import { supabase } from '../lib/supabase';

export const isValidPin = (pin: string) => /^\d{6}$/.test(pin);

const PIN_HASH_STORAGE_KEY_PREFIX = 'carcare.pin_hash.';
const V2_PREFIX = 'v2:';

async function sha256Hex(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Legacy unsalted SHA-256 kept only for seamless backward verification. */
export const hashPin = async (pin: string): Promise<string> => {
  return sha256Hex(pin);
};

/** Salted per-user SHA-256 hash with `v2:` prefix. */
export const hashPinForUser = async (userId: string, pin: string): Promise<string> => {
  const digest = await sha256Hex(`${userId}:${pin}`);
  return `${V2_PREFIX}${digest}`;
};

export const verifyPinHash = async (
  userId: string,
  pin: string,
  storedHash: string,
): Promise<{ valid: boolean; needsUpgrade: boolean }> => {
  if (!storedHash) return { valid: false, needsUpgrade: false };

  if (storedHash.startsWith(V2_PREFIX)) {
    const candidate = await hashPinForUser(userId, pin);
    return { valid: candidate === storedHash, needsUpgrade: false };
  }

  // Legacy hash fallback — mark for automatic upgrade on successful login
  const legacyCandidate = await hashPin(pin);
  return { valid: legacyCandidate === storedHash, needsUpgrade: legacyCandidate === storedHash };
};

export const getStoredPinHash = (userId: string): string | null => {
  if (typeof window === 'undefined' || !userId) return null;

  try {
    return window.sessionStorage.getItem(`${PIN_HASH_STORAGE_KEY_PREFIX}${userId}`);
  } catch {
    return null;
  }
};

export const setStoredPinHash = (userId: string, pinHash: string) => {
  if (typeof window === 'undefined' || !userId || !pinHash) return;

  try {
    window.sessionStorage.setItem(`${PIN_HASH_STORAGE_KEY_PREFIX}${userId}`, pinHash);
  } catch (error) {
    console.error('Failed to persist PIN hash in browser session:', error);
  }
};

export const clearStoredPinHash = (userId: string) => {
  if (typeof window === 'undefined' || !userId) return;

  try {
    window.sessionStorage.removeItem(`${PIN_HASH_STORAGE_KEY_PREFIX}${userId}`);
  } catch (error) {
    console.error('Failed to clear PIN hash from browser session:', error);
  }
};

export const getProfilePinHash = async (userId: string): Promise<string | null> => {
  const { data, error } = await supabase
    .from('profiles')
    .select('pin_hash')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data?.pin_hash ?? null;
};

export const saveProfilePinHash = async (userId: string, pinHash: string) => {
  const { error } = await supabase
    .from('profiles')
    .upsert(
      {
        id: userId,
        pin_hash: pinHash,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' },
    );

  if (error) {
    throw error;
  }
};
