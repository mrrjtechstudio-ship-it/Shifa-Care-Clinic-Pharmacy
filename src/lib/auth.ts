import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { NextResponse } from 'next/server';
import type { AppUser, StaffAccount, UserRole } from '../types/clinic';

interface SessionPayload {
  sub: string;
  role: UserRole;
  email: string;
  exp: number;
}

declare global {
  var _shifaAuthSecret: string | undefined;
}

function getAuthSecret(): string {
  const envSecret = process.env.AUTH_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  if (!global._shifaAuthSecret) {
    global._shifaAuthSecret = crypto.randomBytes(32).toString('hex');
  }
  return global._shifaAuthSecret;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexHash] = parts;
  if (!salt || !hexHash) return false;
  const expected = Buffer.from(hexHash, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function signSessionToken(user: { id: string; role: UserRole; email: string }): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload: SessionPayload = {
    sub: user.id,
    role: user.role,
    email: user.email,
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getAuthSecret())
    .update(`${header}.${encodedPayload}`)
    .digest('base64url');
  return `${header}.${encodedPayload}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, payloadStr, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', getAuthSecret())
      .update(`${header}.${payloadStr}`)
      .digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }
    const payload = JSON.parse(Buffer.from(payloadStr, 'base64url').toString('utf8')) as SessionPayload;
    if (!payload.sub || !payload.role || !payload.exp) return null;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export interface DbUserRow {
  id: string;
  email: string;
  phone: string;
  display_name: string;
  role: UserRole;
  active: number;
  permissions_json: string;
}

export function rowToAppUser(row: DbUserRow): AppUser {
  return {
    uid: row.id,
    displayName: row.display_name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    emailVerified: true,
  };
}

export function rowToStaffAccount(row: DbUserRow): StaffAccount {
  let permissions: StaffAccount['permissions'] = {
    inventory: true,
    orders: true,
    appointments: true,
    pos: true,
    reports: row.role === 'admin',
    settings: row.role === 'admin',
  };
  try {
    const parsed = JSON.parse(row.permissions_json);
    if (parsed && typeof parsed === 'object') {
      permissions = { ...permissions, ...parsed };
    }
  } catch {
    // keep defaults
  }
  return {
    uid: row.id,
    name: row.display_name,
    email: row.email,
    role: row.role === 'admin' ? 'admin' : 'staff',
    active: row.active === 1,
    permissions,
  };
}

export function getAuthUserFromRequest(
  req: Request,
  db: DatabaseSync
): (AppUser & { permissions: StaffAccount['permissions'] }) | null {
  const header = req.headers.get('authorization');
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  if (!token) return null;
  const payload = verifySessionToken(token);
  if (!payload) return null;

  const row = db
    .prepare(
      'SELECT id, email, phone, display_name, role, active, permissions_json FROM users WHERE id = ?'
    )
    .get(payload.sub) as unknown as DbUserRow | undefined;
  if (!row || row.active !== 1) return null;

  const staff = rowToStaffAccount(row);
  return {
    ...rowToAppUser(row),
    permissions: staff.permissions,
  };
}

export function requireAuth(
  req: Request,
  db: DatabaseSync,
  allowedRoles?: UserRole[]
):
  | { user: AppUser & { permissions: StaffAccount['permissions'] }; errorResponse?: never }
  | { user?: never; errorResponse: NextResponse } {
  const user = getAuthUserFromRequest(req, db);
  if (!user) {
    return {
      errorResponse: NextResponse.json({ error: 'Authentication required.' }, { status: 401 }),
    };
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return {
      errorResponse: NextResponse.json(
        { error: 'Forbidden: insufficient role permissions.' },
        { status: 403 }
      ),
    };
  }
  return { user };
}

export function isAdminConfigured(db: DatabaseSync): boolean {
  if (process.env.SEED_ADMIN_PASSWORD && process.env.SEED_ADMIN_PASSWORD.trim().length >= 6) {
    return true;
  }
  const row = db
    .prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'admin' AND active = 1")
    .get() as { cnt: number } | undefined;
  return Boolean(row && row.cnt > 0);
}
