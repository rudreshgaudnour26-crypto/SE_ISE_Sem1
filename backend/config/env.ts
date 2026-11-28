import crypto from 'node:crypto';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config();

const runtimeSessionSecret = crypto.randomBytes(32).toString('hex');

export const env = {
  port: Number(process.env.PORT || 3000),
  nodeEnv: process.env.NODE_ENV || 'development',
  databasePath: path.resolve(process.cwd(), process.env.DATABASE_PATH || './data/triproute.db'),
  sessionSecret: process.env.SESSION_SECRET || runtimeSessionSecret,
  adminPasscode: process.env.ADMIN_PASSCODE || '',
  allowedOrigins: (process.env.ALLOWED_ORIGIN || process.env.APP_URL || 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};
