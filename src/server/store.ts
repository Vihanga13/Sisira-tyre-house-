import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createInitialDatabaseState, type DatabaseState, type StoredUser } from './seedData.ts';
import type { AuditLog, NotificationItem, User, UserRole } from '../types/index.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'store.json');

const globalForStore = globalThis as unknown as {
  __sisiraStoreState?: DatabaseState | null;
};

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadStore(): DatabaseState {
  if (globalForStore.__sisiraStoreState) return globalForStore.__sisiraStoreState;
  ensureDataDir();
  if (fs.existsSync(DATA_FILE)) {
    try {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw) as DatabaseState;
      if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.orders)) {
        globalForStore.__sisiraStoreState = parsed;
        return globalForStore.__sisiraStoreState;
      }
    } catch (err) {
      console.error('Failed to parse persisted store.json, re-initializing seed data:', err);
    }
  }
  const initial = createInitialDatabaseState();
  globalForStore.__sisiraStoreState = initial;
  saveStore(initial);
  return initial;
}

export function saveStore(state: DatabaseState): void {
  globalForStore.__sisiraStoreState = state;
  ensureDataDir();
  const tmpFile = `${DATA_FILE}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
}

export function toPublicUser(user: StoredUser): User {
  const { passwordHash: _omit, ...rest } = user;
  return rest;
}

export function appendAuditLog(
  state: DatabaseState,
  entry: Omit<AuditLog, 'id' | 'timestamp'>
): void {
  state.auditLogs.unshift({
    ...entry,
    id: `aud-${crypto.randomBytes(4).toString('hex')}`,
    timestamp: new Date().toISOString(),
  });
  if (state.auditLogs.length > 200) {
    state.auditLogs.length = 200;
  }
}

export function appendNotification(
  state: DatabaseState,
  entry: Omit<NotificationItem, 'id' | 'createdAt' | 'read'>
): void {
  state.notifications.unshift({
    ...entry,
    id: `not-${crypto.randomBytes(4).toString('hex')}`,
    read: false,
    createdAt: new Date().toISOString(),
  });
  if (state.notifications.length > 200) {
    state.notifications.length = 200;
  }
}

export function generateOrderNumber(existingCount: number): string {
  const year = new Date().getFullYear();
  const seq = 1005 + existingCount;
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `STH-${year}-${seq}-${suffix}`;
}

export function createId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(5).toString('hex')}`;
}

export function hasConfiguredAdminPasscode(): boolean {
  return Boolean(process.env.ADMIN_BOOTSTRAP_PASSCODE && process.env.ADMIN_BOOTSTRAP_PASSCODE.trim().length > 0);
}

export function isStaffSetupRequired(state: DatabaseState): boolean {
  if (hasConfiguredAdminPasscode()) return false;
  return !state.staffClaimed;
}

export function findUserById(state: DatabaseState, id: string): StoredUser | undefined {
  return state.users.find((u) => u.id === id);
}

export function findUserByRole(state: DatabaseState, role: UserRole): StoredUser | undefined {
  return state.users.find((u) => u.role === role);
}
