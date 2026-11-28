import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { env } from '../config/env.ts';
import { AuthError, ConflictError, ValidationError } from '../middleware/errorMiddleware.ts';
import { userModel } from '../models/userModel.ts';
import type { UserDTO, VehicleTier } from '../models/types.ts';
import { auditService } from './auditService.ts';

const AVATAR_DIR = path.resolve(path.dirname(env.databasePath), 'uploads', 'avatars');
const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB

function detectImageExtension(buffer: Buffer): '.jpg' | '.png' | '.webp' | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return '.jpg';
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return '.png';
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return '.webp';
  }
  return null;
}

function deleteStoredAvatarFile(avatarPath: string): void {
  if (!avatarPath.startsWith('/uploads/avatars/')) return;
  const filename = path.basename(avatarPath);
  const resolved = path.resolve(AVATAR_DIR, filename);
  if (!resolved.startsWith(AVATAR_DIR + path.sep)) return;
  if (fs.existsSync(resolved)) {
    fs.unlinkSync(resolved);
  }
}

interface TokenPayload {
  sub: string;
  email: string;
  role: UserDTO['role'];
  exp: number;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function signToken(user: UserDTO): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload: TokenPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 12,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', env.sessionSecret)
    .update(`${header}.${encodedPayload}`)
    .digest('base64url');
  return `${header}.${encodedPayload}.${sig}`;
}

export function verifyToken(token: string): TokenPayload {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new AuthError('Invalid access token');
  }
  const [header, payloadStr, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', env.sessionSecret)
    .update(`${header}.${payloadStr}`)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    throw new AuthError('Invalid access token signature');
  }

  let payload: TokenPayload;
  try {
    payload = JSON.parse(Buffer.from(payloadStr, 'base64url').toString('utf8')) as TokenPayload;
  } catch {
    throw new AuthError('Malformed access token');
  }

  if (!payload.sub || !payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
    throw new AuthError('Session expired, please sign in again');
  }

  return payload;
}

export const authService = {
  getBootstrapStatus(): { adminClaimed: boolean; requiresEnvPasscode: boolean } {
    return {
      adminClaimed: userModel.hasAnyAdmin(),
      requiresEnvPasscode: Boolean(env.adminPasscode),
    };
  },

  register(input: {
    email: string;
    password: string;
    displayName: string;
    phone: string;
    preferredTier: VehicleTier;
  }): { accessToken: string; user: UserDTO } {
    if (input.password.length < 8) {
      throw new ValidationError('Password must be at least 8 characters long');
    }
    const existing = userModel.findByEmailWithSecret(input.email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const user = userModel.create({
      id: crypto.randomUUID(),
      email: input.email,
      displayName: input.displayName,
      phone: input.phone,
      preferredTier: input.preferredTier,
      role: 'traveler',
      passwordHash: hashPassword(input.password),
      isDemo: false,
      createdAt: new Date().toISOString(),
    });

    auditService.log(user, 'register', 'user', user.id, `Registered traveler account ${user.email}`);
    return { accessToken: signToken(user), user };
  },

  login(email: string, password: string): { accessToken: string; user: UserDTO } {
    const record = userModel.findByEmailWithSecret(email);
    if (!record || !verifyPassword(password, record.passwordHash)) {
      throw new AuthError('Invalid email or password');
    }

    auditService.log(record.user, 'login', 'user', record.user.id, `Signed in as ${record.user.email}`);
    return { accessToken: signToken(record.user), user: record.user };
  },

  bootstrapAdmin(input: {
    email: string;
    password: string;
    displayName: string;
    passcode?: string;
  }): { accessToken: string; user: UserDTO } {
    if (env.adminPasscode) {
      if (!input.passcode || input.passcode !== env.adminPasscode) {
        throw new AuthError('Invalid coordinator passcode');
      }
    } else if (userModel.hasAnyAdmin()) {
      throw new ConflictError('Coordinator admin account has already been claimed');
    }

    if (input.password.length < 8) {
      throw new ValidationError('Password must be at least 8 characters long');
    }

    const existing = userModel.findByEmailWithSecret(input.email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const admin = userModel.create({
      id: crypto.randomUUID(),
      email: input.email,
      displayName: input.displayName,
      phone: '',
      preferredTier: 'Executive Sedan',
      role: 'admin',
      passwordHash: hashPassword(input.password),
      isDemo: false,
      createdAt: new Date().toISOString(),
    });

    auditService.log(admin, 'bootstrap_admin', 'user', admin.id, `Claimed coordinator admin account ${admin.email}`);
    return { accessToken: signToken(admin), user: admin };
  },

  issueDemoSession(): { accessToken: string; user: UserDTO } {
    const demoEmail = 'traveler.demo@triproute.local';
    const existing = userModel.findByEmailWithSecret(demoEmail);
    if (!existing) {
      throw new AuthError('Demo workspace has not been initialized');
    }
    return { accessToken: signToken(existing.user), user: existing.user };
  },

  updateProfile(
    userId: string,
    input: { displayName: string; phone: string; preferredTier: VehicleTier }
  ): UserDTO {
    const updated = userModel.updateProfile(userId, input);
    if (!updated) {
      throw new AuthError('User account not found');
    }
    auditService.log(updated, 'update', 'user', updated.id, 'Updated traveler profile preferences');
    return updated;
  },

  saveAvatar(userId: string, dataUrl: string): UserDTO {
    const existing = userModel.findById(userId);
    if (!existing) {
      throw new AuthError('User account not found');
    }

    const match = /^data:image\/(?:png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
    if (!match) {
      throw new ValidationError('Please upload a valid PNG, JPEG, or WebP image');
    }

    const buffer = Buffer.from(match[1], 'base64');
    if (buffer.length === 0 || buffer.length > MAX_AVATAR_BYTES) {
      throw new ValidationError('Profile photo must be under 2 MB');
    }

    const ext = detectImageExtension(buffer);
    if (!ext) {
      throw new ValidationError('Unsupported image file format. Use PNG, JPEG, or WebP');
    }

    fs.mkdirSync(AVATAR_DIR, { recursive: true });
    const filename = `${crypto.randomUUID()}${ext}`;
    const targetPath = path.resolve(AVATAR_DIR, filename);
    if (!targetPath.startsWith(AVATAR_DIR + path.sep)) {
      throw new ValidationError('Invalid upload path');
    }

    fs.writeFileSync(targetPath, buffer);
    deleteStoredAvatarFile(existing.avatarPath);

    const publicPath = `/uploads/avatars/${filename}`;
    const updated = userModel.updateAvatarPath(userId, publicPath)!;
    auditService.log(updated, 'update_avatar', 'user', updated.id, `Updated profile photo (${publicPath})`);
    return updated;
  },

  removeAvatar(userId: string): UserDTO {
    const existing = userModel.findById(userId);
    if (!existing) {
      throw new AuthError('User account not found');
    }
    deleteStoredAvatarFile(existing.avatarPath);
    const updated = userModel.updateAvatarPath(userId, '')!;
    auditService.log(updated, 'remove_avatar', 'user', updated.id, 'Removed profile photo');
    return updated;
  },
};

