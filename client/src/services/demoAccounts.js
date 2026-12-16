const DATABASE_NAME = 'smart-life-planner-demo-accounts';
const DATABASE_VERSION = 1;
const STORE_NAME = 'accounts';
const PASSWORD_ITERATIONS = 310_000;

function openDatabase() {
  if (!globalThis.indexedDB) {
    return Promise.reject(new Error('This browser does not support persistent local accounts.'));
  }
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: 'email' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Unable to open local account storage.'));
    request.onblocked = () => reject(new Error('Local account storage is busy in another browser tab. Close older planner tabs and try again.'));
  });
}

async function useStore(mode, operation) {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, mode);
    const request = operation(transaction.objectStore(STORE_NAME));
    let result;
    request.onsuccess = () => { result = request.result; };
    request.onerror = () => reject(request.error || new Error('Unable to access the local account.'));
    transaction.oncomplete = () => {
      database.close();
      resolve(result);
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error || new Error('The local account transaction failed.'));
    };
    transaction.onabort = () => {
      database.close();
      reject(transaction.error || new Error('The local account transaction was cancelled.'));
    };
  });
}

function encode(bytes) {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function decode(value) {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
  return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
}

function randomBytes(length) {
  return crypto.getRandomValues(new Uint8Array(length));
}

async function derivePasswordVerifier(password, salt) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits({
    name: 'PBKDF2',
    salt,
    iterations: PASSWORD_ITERATIONS,
    hash: 'SHA-256',
  }, key, 256);
  return encode(new Uint8Array(bits));
}

function matches(a, b) {
  const left = decode(a);
  const right = decode(b);
  if (left.length !== right.length) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) mismatch |= left[index] ^ right[index];
  return mismatch === 0;
}

export function normalizeGmail(email) {
  return email.trim().toLowerCase();
}

export function isGmailAddress(email) {
  return /^[^\s@]+@gmail\.com$/i.test(email.trim());
}

export function passwordRequirementError(password) {
  if (password.length < 8 || password.length > 128) return 'Password must be 8–128 characters long.';
  if (!/[A-Z]/.test(password)) return 'Password must include at least one capital letter.';
  if (!/[a-z]/.test(password)) return 'Password must include at least one small letter.';
  if (!/[0-9]/.test(password)) return 'Password must include at least one number.';
  if (!/[^A-Za-z0-9\s]/.test(password)) return 'Password must include at least one special character.';
  return '';
}

export async function createLocalAccount(email, password) {
  const normalizedEmail = normalizeGmail(email);
  if (!isGmailAddress(normalizedEmail)) throw new Error('Use an email address ending in @gmail.com.');
  const passwordError = passwordRequirementError(password);
  if (passwordError) throw new Error(passwordError);
  if (!globalThis.crypto?.subtle) throw new Error('Secure browser cryptography is unavailable. Open the planner on localhost or HTTPS.');

  const passwordSalt = randomBytes(16);
  const passwordHash = await derivePasswordVerifier(password, passwordSalt);
  try {
    await useStore('readwrite', (store) => store.add({
      email: normalizedEmail,
      passwordSalt: encode(passwordSalt),
      passwordHash,
      createdAt: new Date().toISOString(),
    }));
  } catch (error) {
    if (error.name === 'ConstraintError') throw new Error('An account already exists for this email.');
    throw error;
  }
}

export async function verifyLocalAccount(email, password) {
  const normalizedEmail = normalizeGmail(email);
  const account = await useStore('readonly', (store) => store.get(normalizedEmail));
  if (!account) return false;
  const verifier = await derivePasswordVerifier(password, decode(account.passwordSalt));
  return matches(verifier, account.passwordHash);
}
