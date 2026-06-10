import { createId, db, ensureLocalDbReady, nowIso, type LocalUser } from "../lib/local-db";

const SESSION_STORAGE_KEY = "my-little-ledger.sessionId";

export interface AuthUser {
  id: string;
  email: string;
  display_name?: string;
}

export interface SignUpInput {
  email: string;
  password: string;
  display_name?: string;
}

export const authService = {
  getCurrentUser: async (): Promise<AuthUser | null> => {
    await ensureLocalDbReady();
    const sessionId = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!sessionId) return null;

    const session = await db.sessions.get(sessionId);
    if (!session) {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }

    const user = await db.users.get(session.user_id);
    if (!user) {
      await db.sessions.delete(sessionId);
      localStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }

    await db.sessions.update(sessionId, { last_seen_at: nowIso() });
    return toAuthUser(user);
  },

  signUp: async ({ email, password, display_name }: SignUpInput): Promise<AuthUser> => {
    await ensureLocalDbReady();
    const normalizedEmail = normalizeEmail(email);
    validateCredentials(normalizedEmail, password);

    const existing = await db.users.where("email").equals(normalizedEmail).first();
    if (existing) throw new Error("An account already exists for this email");

    const password_salt = createSalt();
    const password_hash = await hashPassword(password, password_salt);
    const now = nowIso();
    const user: LocalUser = {
      id: createId(),
      email: normalizedEmail,
      display_name: display_name?.trim() || normalizedEmail.split("@")[0],
      password_hash,
      password_salt,
      created_at: now,
      updated_at: now,
    };

    await db.users.add(user);
    await createSession(user.id);
    return toAuthUser(user);
  },

  signIn: async (email: string, password: string): Promise<AuthUser> => {
    await ensureLocalDbReady();
    const normalizedEmail = normalizeEmail(email);
    const user = await db.users.where("email").equals(normalizedEmail).first();
    if (!user) throw new Error("Invalid email or password");

    const passwordHash = await hashPassword(password, user.password_salt);
    if (passwordHash !== user.password_hash) {
      throw new Error("Invalid email or password");
    }

    await createSession(user.id);
    return toAuthUser(user);
  },

  signOut: async (): Promise<void> => {
    await ensureLocalDbReady();
    const sessionId = localStorage.getItem(SESSION_STORAGE_KEY);
    if (sessionId) {
      await db.sessions.delete(sessionId);
    }
    localStorage.removeItem(SESSION_STORAGE_KEY);
  },
};

async function createSession(userId: string) {
  const session = {
    id: createId(),
    user_id: userId,
    created_at: nowIso(),
    last_seen_at: nowIso(),
  };

  await db.sessions.add(session);
  localStorage.setItem(SESSION_STORAGE_KEY, session.id);
}

function toAuthUser(user: LocalUser): AuthUser {
  return {
    id: user.id,
    email: user.email,
    display_name: user.display_name,
  };
}

function validateCredentials(email: string, password: string) {
  if (!email.includes("@")) throw new Error("Enter a valid email address");
  if (password.length < 8) throw new Error("Password must be at least 8 characters");
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function createSalt() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return bytesToBase64(bytes);
}

async function hashPassword(password: string, salt: string) {
  const encoded = new TextEncoder().encode(`${salt}:${password}`);
  const hashBuffer = await crypto.subtle.digest("SHA-256", encoded);
  return bytesToBase64(new Uint8Array(hashBuffer));
}

function bytesToBase64(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}
