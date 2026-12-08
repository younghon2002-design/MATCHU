import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(fileURLToPath(new URL('..', import.meta.url)));

function loadEnvFile() {
  const envPath = resolve(rootDir, '.env');
  if (!existsSync(envPath)) return;
  const content = readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

loadEnvFile();

const rawJwtSecret = (process.env.JWT_SECRET || '').trim();

export const config = {
  rootDir,
  port: Number(process.env.PORT || 3000),
  host: process.env.HOST || '0.0.0.0',
  hasJwtSecret: rawJwtSecret.length > 0,
  jwtSecret: rawJwtSecret || randomBytes(32).toString('hex'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '4h',
  dbPath: process.env.DB_PATH
    ? resolve(rootDir, process.env.DB_PATH)
    : resolve(rootDir, 'data/matchup.sqlite'),
  corsOrigin: process.env.CORS_ORIGIN || '',
  isProduction: process.env.NODE_ENV === 'production',
  // 시연용 시드 계정 비밀번호: 배포(production)에서는 반드시 환경변수로 지정해야 함
  seedUserPassword: process.env.SEED_USER_PASSWORD || '',
  seedAdminPassword: process.env.SEED_ADMIN_PASSWORD || '',
  penaltyThreshold: 2,
};

export function validateProductionConfig(cfg = config) {
  if (!cfg.isProduction) return;
  if (!cfg.hasJwtSecret || String(cfg.jwtSecret || '').trim().length < 32) {
    throw new Error('배포 환경(NODE_ENV=production)에서는 32자 이상의 JWT_SECRET 환경변수를 반드시 설정해야 합니다.');
  }
}
