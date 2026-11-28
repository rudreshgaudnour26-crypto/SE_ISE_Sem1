import { getDatabase } from '../config/database.ts';
import type { UserDTO, UserRole, VehicleTier } from './types.ts';

interface UserRow {
  id: string;
  email: string;
  display_name: string;
  phone: string;
  preferred_tier: VehicleTier;
  avatar_path: string;
  role: UserRole;
  password_hash: string;
  is_demo: number;
  created_at: string;
}

export interface UserWithSecret {
  user: UserDTO;
  passwordHash: string;
}

function mapUser(row: UserRow): UserDTO {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    phone: row.phone,
    preferredTier: row.preferred_tier,
    avatarPath: row.avatar_path || '',
    role: row.role,
    isDemo: Boolean(row.is_demo),
    createdAt: row.created_at,
  };
}

const USER_COLUMNS =
  'id, email, display_name, phone, preferred_tier, avatar_path, role, password_hash, is_demo, created_at';

export const userModel = {
  findByEmailWithSecret(email: string): UserWithSecret | null {
    const db = getDatabase();
    const row = db
      .prepare(`SELECT ${USER_COLUMNS} FROM users WHERE email = ?`)
      .get(email.toLowerCase()) as UserRow | undefined;
    if (!row) return null;
    return { user: mapUser(row), passwordHash: row.password_hash };
  },

  findById(id: string): UserDTO | null {
    const db = getDatabase();
    const row = db.prepare(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`).get(id) as UserRow | undefined;
    return row ? mapUser(row) : null;
  },

  hasAnyAdmin(): boolean {
    const db = getDatabase();
    const row = db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'admin'").get() as { cnt: number };
    return row.cnt > 0;
  },

  create(input: {
    id: string;
    email: string;
    displayName: string;
    phone: string;
    preferredTier: VehicleTier;
    avatarPath?: string;
    role: UserRole;
    passwordHash: string;
    isDemo?: boolean;
    createdAt: string;
  }): UserDTO {
    const db = getDatabase();
    db.prepare(
      `INSERT INTO users (id, email, display_name, phone, preferred_tier, avatar_path, role, password_hash, is_demo, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      input.id,
      input.email.toLowerCase(),
      input.displayName,
      input.phone,
      input.preferredTier,
      input.avatarPath || '',
      input.role,
      input.passwordHash,
      input.isDemo ? 1 : 0,
      input.createdAt
    );
    return this.findById(input.id)!;
  },

  updateProfile(id: string, input: { displayName: string; phone: string; preferredTier: VehicleTier }): UserDTO | null {
    const db = getDatabase();
    db.prepare('UPDATE users SET display_name = ?, phone = ?, preferred_tier = ? WHERE id = ?').run(
      input.displayName,
      input.phone,
      input.preferredTier,
      id
    );
    return this.findById(id);
  },

  updateAvatarPath(id: string, avatarPath: string): UserDTO | null {
    const db = getDatabase();
    db.prepare('UPDATE users SET avatar_path = ? WHERE id = ?').run(avatarPath, id);
    return this.findById(id);
  },
};
