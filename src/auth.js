import jwt from 'jsonwebtoken';
import { scryptSync, timingSafeEqual } from 'node:crypto';
import { hashPassword } from './db.js';
import { AppError, badInput, conflict, unauthorized } from './errors.js';
import { ALL_POSITIONS_SET } from './sports.js';
import { clampMannerTemp, getMannerGrade } from './reviews.js';

const ISSUER = 'matchup-service';
const AUDIENCE = 'matchup-web';
const ALLOWED_SIGNUP_ROLES = new Set(['PLAYER', 'HOST']);

export function toPublicUser(row) {
  if (!row) return null;
  const mannerTemp = clampMannerTemp(row.manner_temp ?? 36.5);
  return {
    id: row.id,
    username: row.username,
    name: row.name,
    role: row.role,
    position: row.position,
    noShowCount: row.no_show_count,
    penaltyActive: Boolean(row.penalty_active),
    mannerTemp,
    mannerGrade: getMannerGrade(mannerTemp),
    createdAt: row.created_at,
  };
}

export function createAuth(db, { jwtSecret, jwtExpiresIn = '4h' }) {
  function signToken(userRow) {
    return jwt.sign(
      { role: userRow.role },
      jwtSecret,
      {
        algorithm: 'HS256',
        subject: String(userRow.id),
        issuer: ISSUER,
        audience: AUDIENCE,
        expiresIn: jwtExpiresIn,
      }
    );
  }

  function register({ username, name, password, role = 'PLAYER', position = 'ALL' } = {}) {
    const cleanUsername = typeof username === 'string' ? username.trim() : '';
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const rawPassword = typeof password === 'string' ? password : '';

    if (!/^[a-zA-Z0-9_]{3,24}$/.test(cleanUsername)) {
      throw badInput('아이디는 영문, 숫자, 밑줄(_) 3~24자여야 합니다.');
    }
    if (cleanName.length < 2 || cleanName.length > 30) {
      throw badInput('이름은 2~30자여야 합니다.');
    }
    if (rawPassword.length < 8 || rawPassword.length > 64) {
      throw badInput('비밀번호는 8~64자여야 합니다.');
    }
    if (!ALLOWED_SIGNUP_ROLES.has(role)) {
      throw badInput('가입 역할은 PLAYER 또는 HOST만 선택할 수 있습니다.');
    }
    if (!ALL_POSITIONS_SET.has(position)) {
      throw badInput('유효하지 않은 선호 포지션입니다.');
    }

    const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(cleanUsername);
    if (existing) {
      throw conflict('USERNAME_TAKEN', '이미 사용 중인 아이디입니다.');
    }

    const { salt, passwordHash } = hashPassword(rawPassword);
    try {
      const info = db
        .prepare(`
          INSERT INTO users (username, name, role, position, salt, password_hash)
          VALUES (?, ?, ?, ?, ?, ?)
        `)
        .run(cleanUsername, cleanName, role, position, salt, passwordHash);

      const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(info.lastInsertRowid));
      return {
        accessToken: signToken(userRow),
        user: toPublicUser(userRow),
      };
    } catch (err) {
      if (String(err.message).includes('UNIQUE constraint failed')) {
        throw conflict('USERNAME_TAKEN', '이미 사용 중인 아이디입니다.');
      }
      throw err;
    }
  }

  function login({ username, password } = {}) {
    const cleanUsername = typeof username === 'string' ? username.trim() : '';
    const rawPassword = typeof password === 'string' ? password : '';
    if (!cleanUsername || !rawPassword) {
      throw badInput('아이디와 비밀번호를 모두 입력해주세요.');
    }

    const userRow = db.prepare('SELECT * FROM users WHERE username = ?').get(cleanUsername);
    if (!userRow) {
      throw unauthorized('INVALID_CREDENTIALS', '아이디 또는 비밀번호가 올바르지 않습니다.');
    }

    const computed = scryptSync(rawPassword, userRow.salt, 64);
    const stored = Buffer.from(userRow.password_hash, 'hex');
    if (computed.length !== stored.length || !timingSafeEqual(computed, stored)) {
      throw unauthorized('INVALID_CREDENTIALS', '아이디 또는 비밀번호가 올바르지 않습니다.');
    }

    return {
      accessToken: signToken(userRow),
      user: toPublicUser(userRow),
    };
  }

  function resolveUserFromHeader(headerValue) {
    if (!headerValue) return null;
    if (!headerValue.startsWith('Bearer ')) {
      throw unauthorized('INVALID_TOKEN', '유효한 Bearer 토큰 형식이 아닙니다.');
    }
    const token = headerValue.slice(7).trim();
    if (!token) {
      throw unauthorized('TOKEN_REQUIRED', '인증 토큰이 필요합니다.');
    }

    let payload;
    try {
      payload = jwt.verify(token, jwtSecret, {
        algorithms: ['HS256'],
        issuer: ISSUER,
        audience: AUDIENCE,
      });
    } catch (err) {
      throw unauthorized(
        err.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN',
        '로그인이 만료되었거나 토큰이 유효하지 않습니다.'
      );
    }

    if (typeof payload !== 'object' || !/^\d+$/.test(String(payload.sub))) {
      throw unauthorized('INVALID_TOKEN', '토큰 정보가 올바르지 않습니다.');
    }

    const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(payload.sub));
    if (!userRow) {
      throw unauthorized('INVALID_TOKEN', '존재하지 않는 사용자입니다.');
    }
    return toPublicUser(userRow);
  }

  function requireAuth(req, res, next) {
    const header = req.get('Authorization') || '';
    if (!header) {
      return next(unauthorized('TOKEN_REQUIRED', '로그인이 필요한 기능입니다.'));
    }
    try {
      req.user = resolveUserFromHeader(header);
      return next();
    } catch (err) {
      return next(err instanceof AppError ? err : unauthorized('INVALID_TOKEN', '인증에 실패했습니다.'));
    }
  }

  function optionalAuth(req, res, next) {
    const header = req.get('Authorization') || '';
    if (!header) {
      req.user = null;
      return next();
    }
    try {
      req.user = resolveUserFromHeader(header);
      return next();
    } catch (err) {
      return next(err instanceof AppError ? err : unauthorized('INVALID_TOKEN', '인증에 실패했습니다.'));
    }
  }

  return {
    register,
    login,
    requireAuth,
    optionalAuth,
  };
}
