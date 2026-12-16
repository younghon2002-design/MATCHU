import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { randomBytes, scryptSync } from 'node:crypto';
import { config } from './config.js';
import { epochMsToKst, kstToEpochMs } from './match-service.js';

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const passwordHash = scryptSync(password, salt, 64).toString('hex');
  return { salt, passwordHash };
}

export function openDb(dbPath = config.dbPath, { seed = true, seedBaseTime } = {}) {
  if (dbPath !== ':memory:') {
    mkdirSync(dirname(resolve(dbPath)), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('PLAYER', 'HOST', 'ADMIN')),
      position TEXT NOT NULL DEFAULT 'ALL' CHECK(position IN ('ALL','PIVO','ALA','FIXO','GK','FW','MF','DF','PG','SG','SF','PF','C','FRONT','BACK','SINGLES')),
      no_show_count INTEGER NOT NULL DEFAULT 0 CHECK(no_show_count >= 0),
      penalty_active INTEGER NOT NULL DEFAULT 0 CHECK(penalty_active IN (0, 1)),
      manner_temp REAL NOT NULL DEFAULT 36.5 CHECK(manner_temp >= 0 AND manner_temp <= 99.9),
      salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );

    CREATE TABLE IF NOT EXISTS teams (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      sport TEXT NOT NULL CHECK(sport IN ('FUTSAL', 'SOCCER', 'BASKETBALL', 'BADMINTON')),
      skill_level TEXT NOT NULL DEFAULT 'INTERMEDIATE' CHECK(skill_level IN ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')),
      color TEXT NOT NULL DEFAULT '#10b981',
      description TEXT NOT NULL DEFAULT '',
      captain_id INTEGER NOT NULL REFERENCES users(id),
      wins INTEGER NOT NULL DEFAULT 0 CHECK(wins >= 0),
      draws INTEGER NOT NULL DEFAULT 0 CHECK(draws >= 0),
      losses INTEGER NOT NULL DEFAULT 0 CHECK(losses >= 0),
      no_show_count INTEGER NOT NULL DEFAULT 0 CHECK(no_show_count >= 0),
      penalty_active INTEGER NOT NULL DEFAULT 0 CHECK(penalty_active IN (0, 1)),
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );

    CREATE TABLE IF NOT EXISTS team_members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      team_id INTEGER NOT NULL REFERENCES teams(id),
      user_id INTEGER NOT NULL REFERENCES users(id),
      role TEXT NOT NULL DEFAULT 'MEMBER' CHECK(role IN ('CAPTAIN', 'MEMBER')),
      joined_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      UNIQUE(team_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS matches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      host_id INTEGER NOT NULL REFERENCES users(id),
      match_type TEXT NOT NULL DEFAULT 'MERCENARY' CHECK(match_type IN ('MERCENARY', 'TEAM_BATTLE')),
      skill_level TEXT NOT NULL DEFAULT 'ANY' CHECK(skill_level IN ('ANY', 'BEGINNER', 'INTERMEDIATE', 'ADVANCED')),
      home_team_id INTEGER REFERENCES teams(id),
      away_team_id INTEGER REFERENCES teams(id),
      title TEXT NOT NULL,
      sport TEXT NOT NULL CHECK(sport IN ('FUTSAL', 'SOCCER', 'BASKETBALL', 'BADMINTON')),
      location TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      fee INTEGER NOT NULL DEFAULT 0 CHECK(fee >= 0),
      max_players INTEGER NOT NULL CHECK(max_players >= 2 AND max_players <= 30),
      confirmed_count INTEGER NOT NULL DEFAULT 0 CHECK(confirmed_count >= 0),
      status TEXT NOT NULL DEFAULT 'RECRUITING' CHECK(status IN ('RECRUITING', 'FULL', 'CLOSED', 'COMPLETED', 'CANCELLED')),
      score_a INTEGER CHECK(score_a IS NULL OR score_a >= 0),
      score_b INTEGER CHECK(score_b IS NULL OR score_b >= 0),
      away_no_show INTEGER NOT NULL DEFAULT 0 CHECK(away_no_show IN (0, 1)),
      cancel_reason TEXT,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      CHECK(end_time > start_time),
      CHECK(confirmed_count <= max_players)
    );

    CREATE TABLE IF NOT EXISTS participations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      match_id INTEGER NOT NULL REFERENCES matches(id),
      user_id INTEGER NOT NULL REFERENCES users(id),
      position TEXT NOT NULL DEFAULT 'ALL' CHECK(position IN ('ALL','PIVO','ALA','FIXO','GK','FW','MF','DF','PG','SG','SF','PF','C','FRONT','BACK','SINGLES')),
      team TEXT CHECK(team IS NULL OR team IN ('A', 'B')),
      party_code TEXT,
      status TEXT NOT NULL CHECK(status IN ('CONFIRMED', 'WAITLISTED', 'CANCELLED', 'LATE_CANCELLED', 'ATTENDED', 'NO_SHOW', 'MATCH_CANCELLED')),
      late_promoted INTEGER NOT NULL DEFAULT 0 CHECK(late_promoted IN (0, 1)),
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      UNIQUE(match_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS match_challenges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      match_id INTEGER NOT NULL REFERENCES matches(id),
      challenger_team_id INTEGER NOT NULL REFERENCES teams(id),
      requester_id INTEGER NOT NULL REFERENCES users(id),
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING', 'ACCEPTED', 'REJECTED', 'WITHDRAWN')),
      reject_reason TEXT,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      UNIQUE(match_id, challenger_team_id)
    );

    CREATE TABLE IF NOT EXISTS mercenary_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE REFERENCES users(id),
      sport TEXT NOT NULL CHECK(sport IN ('FUTSAL', 'SOCCER', 'BASKETBALL', 'BADMINTON')),
      position TEXT NOT NULL DEFAULT 'ALL' CHECK(position IN ('ALL','PIVO','ALA','FIXO','GK','FW','MF','DF','PG','SG','SF','PF','C','FRONT','BACK','SINGLES')),
      skill_level TEXT NOT NULL DEFAULT 'INTERMEDIATE' CHECK(skill_level IN ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')),
      preferred_foot TEXT NOT NULL DEFAULT 'RIGHT' CHECK(preferred_foot IN ('RIGHT', 'LEFT', 'BOTH')),
      region TEXT NOT NULL,
      available_time TEXT NOT NULL,
      bio TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'OPEN' CHECK(status IN ('OPEN', 'PAUSED')),
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );

    CREATE TABLE IF NOT EXISTS scout_offers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      profile_id INTEGER NOT NULL REFERENCES mercenary_profiles(id),
      target_user_id INTEGER NOT NULL REFERENCES users(id),
      sender_id INTEGER NOT NULL REFERENCES users(id),
      offer_type TEXT NOT NULL CHECK(offer_type IN ('MATCH_INVITE', 'TEAM_INVITE')),
      target_match_id INTEGER REFERENCES matches(id),
      target_team_id INTEGER REFERENCES teams(id),
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING', 'ACCEPTED', 'DECLINED', 'CANCELLED')),
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );

    CREATE TABLE IF NOT EXISTS player_reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      match_id INTEGER NOT NULL REFERENCES matches(id),
      reviewer_id INTEGER NOT NULL REFERENCES users(id),
      reviewee_id INTEGER NOT NULL REFERENCES users(id),
      sentiment TEXT NOT NULL CHECK(sentiment IN ('GOOD', 'BAD')),
      skill_rating INTEGER NOT NULL DEFAULT 5 CHECK(skill_rating >= 1 AND skill_rating <= 5),
      skill_tags TEXT NOT NULL DEFAULT '[]',
      manner_tags TEXT NOT NULL DEFAULT '[]',
      comment TEXT NOT NULL DEFAULT '',
      temp_delta REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      CHECK(reviewer_id <> reviewee_id),
      UNIQUE(match_id, reviewer_id, reviewee_id)
    );

    CREATE TABLE IF NOT EXISTS match_pom_votes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      match_id INTEGER NOT NULL REFERENCES matches(id),
      voter_id INTEGER NOT NULL REFERENCES users(id),
      nominee_id INTEGER NOT NULL REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      CHECK(voter_id <> nominee_id),
      UNIQUE(match_id, voter_id)
    );

    CREATE TABLE IF NOT EXISTS match_audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      match_id INTEGER REFERENCES matches(id),
      participation_id INTEGER REFERENCES participations(id),
      target_user_id INTEGER REFERENCES users(id),
      target_team_id INTEGER REFERENCES teams(id),
      actor_id INTEGER NOT NULL REFERENCES users(id),
      action TEXT NOT NULL CHECK(action IN (
        'CREATE_MATCH', 'UPDATE_MATCH', 'CLOSE_MATCH', 'COMPLETE_MATCH', 'CANCEL_MATCH',
        'JOIN_CONFIRMED', 'JOIN_WAITLISTED', 'CANCEL_PARTICIPATION', 'LATE_CANCEL_PARTICIPATION', 'AUTO_PROMOTE',
        'MARK_ATTENDED', 'MARK_NO_SHOW', 'PENALTY_TRIGGERED', 'RESET_PENALTY',
        'ASSIGN_TEAMS', 'SWAP_TEAM', 'RECORD_SCORE',
        'CREATE_TEAM', 'SEND_CHALLENGE', 'WITHDRAW_CHALLENGE',
        'ACCEPT_CHALLENGE', 'REJECT_CHALLENGE', 'AUTO_REJECT_CHALLENGE',
        'TEAM_PENALTY_TRIGGERED', 'RESET_TEAM_PENALTY',
        'UPSERT_PROFILE', 'SEND_SCOUT_OFFER', 'ACCEPT_SCOUT_OFFER', 'DECLINE_SCOUT_OFFER', 'CANCEL_SCOUT_OFFER',
        'SUBMIT_REVIEW', 'VOTE_POM'
      )),
      from_status TEXT,
      to_status TEXT,
      reason TEXT,
      cause_log_id INTEGER REFERENCES match_audit_logs(id),
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );

    CREATE INDEX IF NOT EXISTS idx_matches_status_start ON matches(status, start_time);
    CREATE INDEX IF NOT EXISTS idx_matches_type_status ON matches(match_type, status);
    CREATE INDEX IF NOT EXISTS idx_participations_match_status ON participations(match_id, status, created_at, id);
    CREATE INDEX IF NOT EXISTS idx_participations_user_status ON participations(user_id, status);
    CREATE INDEX IF NOT EXISTS idx_challenges_match_status ON match_challenges(match_id, status, created_at, id);
    CREATE INDEX IF NOT EXISTS idx_team_members_user ON team_members(user_id);
    CREATE INDEX IF NOT EXISTS idx_profiles_status_sport ON mercenary_profiles(status, sport);
    CREATE INDEX IF NOT EXISTS idx_scout_offers_target ON scout_offers(target_user_id, status);
    CREATE INDEX IF NOT EXISTS idx_reviews_match ON player_reviews(match_id, id);
    CREATE INDEX IF NOT EXISTS idx_reviews_reviewee ON player_reviews(reviewee_id, id);
    CREATE INDEX IF NOT EXISTS idx_pom_match ON match_pom_votes(match_id, nominee_id);
    CREATE INDEX IF NOT EXISTS idx_pom_nominee ON match_pom_votes(nominee_id);
    CREATE INDEX IF NOT EXISTS idx_audit_match ON match_audit_logs(match_id, id);
  `);

  // 이전 스키마 DB 보호: CHECK 제약은 ALTER로 바꿀 수 없어 자동 마이그레이션 대신 초기화를 안내한다.
  const participationsSql =
    db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'participations'").get()?.sql || '';
  const participationCols = db.prepare('PRAGMA table_info(participations)').all();
  if (!participationsSql.includes('LATE_CANCELLED') || !participationCols.some((c) => c.name === 'late_promoted')) {
    db.close();
    throw new Error('DB 스키마가 이전 버전입니다. npm run db:reset 으로 초기화한 뒤 다시 실행하세요.');
  }

  const userCols = db.prepare('PRAGMA table_info(users)').all();
  if (!userCols.some((c) => c.name === 'manner_temp')) {
    db.exec('ALTER TABLE users ADD COLUMN manner_temp REAL NOT NULL DEFAULT 36.5');
  }

  if (seed && db.prepare('SELECT COUNT(*) AS n FROM users').get().n === 0) {
    seedInitialData(db, { baseTime: seedBaseTime });
  }
  return db;
}

// 로컬 개발·자동화 테스트 전용 기본값. 배포(NODE_ENV=production)에서는 사용하지 않는다.
const LOCAL_DEFAULT_USER_PASSWORD = 'MatchUp123!';
const LOCAL_DEFAULT_ADMIN_PASSWORD = 'Admin1234!';

function resolveSeedPasswords() {
  let user = config.seedUserPassword;
  let admin = config.seedAdminPassword;
  if (config.isProduction && (!user || !admin)) {
    throw new Error('배포 환경에서는 SEED_USER_PASSWORD, SEED_ADMIN_PASSWORD 환경변수를 설정해야 시드 계정을 만들 수 있습니다.');
  }
  user = user || LOCAL_DEFAULT_USER_PASSWORD;
  admin = admin || LOCAL_DEFAULT_ADMIN_PASSWORD;
  for (const [name, value] of [['SEED_USER_PASSWORD', user], ['SEED_ADMIN_PASSWORD', admin]]) {
    if (value.length < 8) throw new Error(`${name}는 8자 이상이어야 합니다.`);
  }
  return { user, admin };
}

export function seedInitialData(db, { baseTime = new Date() } = {}) {
  const seedPasswords = resolveSeedPasswords();
  if (!Number.isFinite(baseTime?.getTime?.())) {
    throw new Error('시드 기준 시각(baseTime)이 올바른 날짜가 아닙니다.');
  }
  // 시드 날짜는 기준 시각의 한국 날짜에서 센 상대 일수로 정한다.
  // 과거 매치는 -1일 이전, 미래 매치는 +1일 이후라 시드를 만든 시각과 관계없이 과거·미래가 뒤바뀌지 않는다.
  const DAY_MS = 24 * 60 * 60 * 1000;
  const baseDayStartMs = kstToEpochMs(`${epochMsToKst(baseTime.getTime()).slice(0, 10)}T00:00`);
  // 매치 시각: 기준일 + dayOffset일의 한국 시간 'YYYY-MM-DDTHH:MM' (기존 저장 형식)
  const kstAt = (dayOffset, hhmm) => `${epochMsToKst(baseDayStartMs + dayOffset * DAY_MS).slice(0, 10)}T${hhmm}`;
  // 기록 시각(created_at): 같은 한국 시각을 UTC ISO 문자열('...Z')로 (기존 저장 형식)
  const recordAt = (dayOffset, hhmm) => new Date(kstToEpochMs(kstAt(dayOffset, hhmm))).toISOString();

  db.exec('BEGIN IMMEDIATE');
  try {
    const insertUser = db.prepare(`
      INSERT INTO users (username, name, role, position, no_show_count, penalty_active, manner_temp, salt, password_hash)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const demoUsers = [
      ['host1', '김민수', 'HOST', 'ALA', 0, 0, 38.2, seedPasswords.user],
      ['host2', '박지훈', 'HOST', 'FIXO', 0, 0, 37.6, seedPasswords.user],
      ['player1', '이서연', 'PLAYER', 'PIVO', 0, 0, 38.9, seedPasswords.user],
      ['player2', '정우성', 'PLAYER', 'ALA', 0, 0, 37.8, seedPasswords.user],
      ['player3', '최하늘', 'PLAYER', 'GK', 1, 0, 35.1, seedPasswords.user],
      ['player4', '강도윤', 'PLAYER', 'FIXO', 2, 1, 30.5, seedPasswords.user],
      ['admin1', '운영관리자', 'ADMIN', 'ALL', 0, 0, 36.5, seedPasswords.admin],
      // 5vs5 팀 대결 시연용 풀 스쿼드 팀원 시드 (각 팀 5명 충족)
      ['member1', '박현우', 'PLAYER', 'FIXO', 0, 0, 37.4, seedPasswords.user],
      ['member2', '김태영', 'PLAYER', 'GK', 0, 0, 38.0, seedPasswords.user],
      ['member3', '윤지호', 'PLAYER', 'PIVO', 0, 0, 37.5, seedPasswords.user],
      ['member4', '한소민', 'PLAYER', 'ALA', 0, 0, 38.1, seedPasswords.user],
      ['member5', '송민재', 'PLAYER', 'FIXO', 0, 0, 37.2, seedPasswords.user],
      ['member6', '장서준', 'PLAYER', 'PIVO', 0, 0, 37.9, seedPasswords.user],
      ['member7', '임도현', 'PLAYER', 'FIXO', 0, 0, 37.3, seedPasswords.user],
      ['member8', '오채원', 'PLAYER', 'GK', 0, 0, 38.4, seedPasswords.user],
      // 팀 #1 전용 팀원 (player1·player2는 팀 #3 소속이라 팀 #1과 겹치지 않게 분리)
      ['member9', '문지환', 'PLAYER', 'PIVO', 0, 0, 37.7, seedPasswords.user],
      ['member10', '배유진', 'PLAYER', 'ALA', 0, 0, 37.6, seedPasswords.user],
    ];

    const userIds = {};
    for (const [username, name, role, position, noShowCount, penaltyActive, mannerTemp, password] of demoUsers) {
      const { salt, passwordHash } = hashPassword(password);
      const res = insertUser.run(username, name, role, position, noShowCount, penaltyActive, mannerTemp, salt, passwordHash);
      userIds[username] = Number(res.lastInsertRowid);
    }

    const insertTeam = db.prepare(`
      INSERT INTO teams (name, sport, skill_level, color, description, captain_id, wins, draws, losses, no_show_count, penalty_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertMember = db.prepare(`
      INSERT INTO team_members (team_id, user_id, role)
      VALUES (?, ?, ?)
    `);

    const t1 = Number(insertTeam.run(
      '전북대 불꽃 FC', 'FUTSAL', 'INTERMEDIATE', '#f43f5e',
      '매주 수·금 야간 풋살을 즐기는 전북대 공대 기반 풋살 크루입니다.',
      userIds.host1, 4, 1, 1, 0, 0
    ).lastInsertRowid);
    insertMember.run(t1, userIds.host1, 'CAPTAIN');
    insertMember.run(t1, userIds.member9, 'MEMBER');
    insertMember.run(t1, userIds.member10, 'MEMBER');
    insertMember.run(t1, userIds.member1, 'MEMBER');
    insertMember.run(t1, userIds.member2, 'MEMBER');

    const t2 = Number(insertTeam.run(
      '덕진 유나이티드', 'FUTSAL', 'INTERMEDIATE', '#3b82f6',
      '탄탄한 수비와 패스 플레이 중심의 매너 풋살팀입니다. 친선 대결 환영!',
      userIds.host2, 3, 2, 1, 0, 0
    ).lastInsertRowid);
    insertMember.run(t2, userIds.host2, 'CAPTAIN');
    insertMember.run(t2, userIds.player3, 'MEMBER');
    insertMember.run(t2, userIds.member3, 'MEMBER');
    insertMember.run(t2, userIds.member4, 'MEMBER');
    insertMember.run(t2, userIds.member5, 'MEMBER');

    const t3 = Number(insertTeam.run(
      '캠퍼스 스트라이커즈', 'FUTSAL', 'BEGINNER', '#10b981',
      '입문자·초급자 중심으로 즐겁게 뛰는 신생 동아리 팀입니다.',
      userIds.player1, 2, 0, 2, 0, 0
    ).lastInsertRowid);
    insertMember.run(t3, userIds.player1, 'CAPTAIN');
    insertMember.run(t3, userIds.player2, 'MEMBER');
    insertMember.run(t3, userIds.member6, 'MEMBER');
    insertMember.run(t3, userIds.member7, 'MEMBER');
    insertMember.run(t3, userIds.member8, 'MEMBER');

    const t4 = Number(insertTeam.run(
      '고스트 일레븐', 'FUTSAL', 'BEGINNER', '#f59e0b',
      '전북대 근처에서 가볍게 모여 뛰는 입문자 풋살팀입니다.',
      userIds.player4, 0, 0, 2, 2, 1
    ).lastInsertRowid);
    insertMember.run(t4, userIds.player4, 'CAPTAIN');

    const insertMatch = db.prepare(`
      INSERT INTO matches (
        host_id, match_type, skill_level, home_team_id, away_team_id,
        title, sport, location, description, start_time, end_time,
        fee, max_players, confirmed_count, status, created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertParticipation = db.prepare(`
      INSERT INTO participations (match_id, user_id, position, team, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const insertChallenge = db.prepare(`
      INSERT INTO match_challenges (match_id, challenger_team_id, requester_id, message, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const insertLog = db.prepare(`
      INSERT INTO match_audit_logs (match_id, participation_id, target_user_id, target_team_id, actor_id, action, from_status, to_status, reason, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    // 시드 신청과 서비스가 남기는 JOIN_CONFIRMED 감사 로그 (수행자는 참가자 본인, 시각은 신청 시각)
    const insertConfirmedJoin = (matchId, username, position, team, status, at) => {
      const participationId = Number(insertParticipation.run(matchId, userIds[username], position, team, status, at).lastInsertRowid);
      insertLog.run(matchId, participationId, userIds[username], null, userIds[username], 'JOIN_CONFIRMED', null, 'CONFIRMED', null, at);
      return participationId;
    };

    // 매치 배치 (기준일 대비): 과거 #7 -3일 · #6 -2일 · #4 -1일 / 가까운 미래 #8 +2 · #10 +4 · #11 +7 · #12 +10일 (홈 날씨 예보 16일 범위)
    // 핵심 시연 #3 +33 · #1·#2 +35 · #5 +38일, 먼 미래 #9 +50 · #13 +58일 (채점이 1~2달 늦어져도 미래로 남는다)
    // 신청·대결 신청 기록 시각은 원래 순서를 유지한다 (대기열 순서는 created_at ASC).

    // 1. 용병 매치 (FULL) + 대기자 1명 (취소 → 신청 순(페널티 대기자 제외) 자동 승급 시연) — 기준 +35일
    const m1 = Number(insertMatch.run(
      userIds.host1, 'MERCENARY', 'INTERMEDIATE', null, null,
      '전북대 대운동장 야간 풋살 용병 2명 급구',
      'FUTSAL',
      '전북대 대운동장 인조잔디 A구장',
      '5vs5 경기에 팀마다 1자리씩 비어서 용병 2명 구합니다. 초중급 환영! 풋살화 필수, 조끼와 공은 호스트가 준비합니다.',
      kstAt(35, '19:00'),
      kstAt(35, '21:00'),
      5000, 2, 2, 'FULL', recordAt(-10, '18:00')
    ).lastInsertRowid);
    insertLog.run(m1, null, null, null, userIds.host1, 'CREATE_MATCH', null, 'RECRUITING', null, recordAt(-10, '18:00'));

    const p1 = Number(insertParticipation.run(m1, userIds.player1, 'PIVO', 'A', 'CONFIRMED', recordAt(-10, '19:00')).lastInsertRowid);
    insertLog.run(m1, p1, userIds.player1, null, userIds.player1, 'JOIN_CONFIRMED', null, 'CONFIRMED', null, recordAt(-10, '19:00'));

    const p2 = Number(insertParticipation.run(m1, userIds.player2, 'ALA', 'B', 'CONFIRMED', recordAt(-10, '19:05')).lastInsertRowid);
    insertLog.run(m1, p2, userIds.player2, null, userIds.player2, 'JOIN_CONFIRMED', null, 'CONFIRMED', null, recordAt(-10, '19:05'));

    const p3 = Number(insertParticipation.run(m1, userIds.player3, 'GK', null, 'WAITLISTED', recordAt(-10, '19:10')).lastInsertRowid);
    insertLog.run(m1, p3, userIds.player3, null, userIds.player3, 'JOIN_WAITLISTED', null, 'WAITLISTED', null, recordAt(-10, '19:10'));

    // 2. m1과 같은 날 시간이 겹치는 용병 매치 (TIME_CONFLICT 시연) — 기준 +35일
    const m2 = Number(insertMatch.run(
      userIds.host2, 'MERCENARY', 'ANY', null, null,
      '덕진 풋살파크 실내 용병 4명 모집',
      'FUTSAL',
      '덕진 풋살파크 실내 2구장',
      '6vs6 경기에 팀마다 2자리씩 비어서 용병 4명 모집합니다. 매너 게임 지향! 비가 와도 진행하는 실내 구장입니다.',
      kstAt(35, '20:00'),
      kstAt(35, '22:00'),
      8000, 4, 0, 'RECRUITING', recordAt(-10, '18:20')
    ).lastInsertRowid);
    insertLog.run(m2, null, null, null, userIds.host2, 'CREATE_MATCH', null, 'RECRUITING', null, recordAt(-10, '18:20'));

    // 3. 모집 중 용병 농구 매치 — 기준 +33일
    const m3 = Number(insertMatch.run(
      userIds.host2, 'MERCENARY', 'BEGINNER', null, null,
      '오전 3vs3 반코트 농구 용병 모집',
      'BASKETBALL',
      '전북대 체육관 야외 농구코트',
      '가볍게 땀 빼실 분 구합니다. 초보자도 부담 없이 신청하세요.',
      kstAt(33, '10:00'),
      kstAt(33, '12:00'),
      3000, 6, 1, 'RECRUITING', recordAt(-10, '18:40')
    ).lastInsertRowid);
    insertLog.run(m3, null, null, null, userIds.host2, 'CREATE_MATCH', null, 'RECRUITING', null, recordAt(-10, '18:40'));

    const p4 = Number(insertParticipation.run(m3, userIds.player2, 'PG', 'A', 'CONFIRMED', recordAt(-10, '20:00')).lastInsertRowid);
    insertLog.run(m3, p4, userIds.player2, null, userIds.player2, 'JOIN_CONFIRMED', null, 'CONFIRMED', null, recordAt(-10, '20:00'));

    // 4. CLOSED 용병 매치 (호스트 출석/노쇼 & 팀 배정 & 스코어 시연) — 기준 -1일, 출석·노쇼 바로 가능
    const m4 = Number(insertMatch.run(
      userIds.host1, 'MERCENARY', 'ANY', null, null,
      '퇴근 후 배드민턴 복식 친선전',
      'BADMINTON',
      '덕진 실내 배드민턴장 3코트',
      '셔틀콕 공동 부담, 경기 직후 호스트 출석 체크 진행합니다.',
      kstAt(-1, '19:00'),
      kstAt(-1, '21:00'),
      4000, 4, 2, 'CLOSED', recordAt(-11, '22:00')
    ).lastInsertRowid);
    insertLog.run(m4, null, null, null, userIds.host1, 'CREATE_MATCH', null, 'RECRUITING', null, recordAt(-11, '22:00'));

    const p5 = Number(insertParticipation.run(m4, userIds.player1, 'FRONT', 'A', 'CONFIRMED', recordAt(-11, '23:00')).lastInsertRowid);
    insertLog.run(m4, p5, userIds.player1, null, userIds.player1, 'JOIN_CONFIRMED', null, 'CONFIRMED', null, recordAt(-11, '23:00'));

    const p6 = Number(insertParticipation.run(m4, userIds.player3, 'BACK', 'B', 'CONFIRMED', recordAt(-11, '23:30')).lastInsertRowid);
    insertLog.run(m4, p6, userIds.player3, null, userIds.player3, 'JOIN_CONFIRMED', null, 'CONFIRMED', null, recordAt(-11, '23:30'));
    insertLog.run(m4, null, null, null, userIds.host1, 'CLOSE_MATCH', 'RECRUITING', 'CLOSED', null, recordAt(-1, '12:00'));

    // 5. 팀 대결 매치 (RECRUITING) — 도전 팀 2개(덕진 유나이티드, 캠퍼스 스트라이커즈) 대기 중! — 기준 +38일
    const m5 = Number(insertMatch.run(
      userIds.host1, 'TEAM_BATTLE', 'INTERMEDIATE', t1, null,
      '전북대 불꽃 FC 5vs5 친선전 상대 팀 모집',
      'FUTSAL',
      '전주 혁신도시 풋살아레나 1구장',
      '매너 좋은 5vs5 팀 대결 상대 찾습니다! 구장비 반반(팀당 25,000원), 유니폼 RED 착용합니다.',
      kstAt(38, '19:00'),
      kstAt(38, '21:00'),
      25000, 10, 0, 'RECRUITING', recordAt(-10, '20:30')
    ).lastInsertRowid);
    insertLog.run(m5, null, null, t1, userIds.host1, 'CREATE_MATCH', null, 'RECRUITING', null, recordAt(-10, '20:30'));

    const m5ChallengeT2 = '덕진 유나이티드입니다! 5명 전원 참석 가능하며 깔끔한 매너 경기 자신 있습니다.';
    insertChallenge.run(m5, t2, userIds.host2, m5ChallengeT2, 'PENDING', recordAt(-10, '21:00'));
    insertLog.run(m5, null, null, t2, userIds.host2, 'SEND_CHALLENGE', null, 'PENDING', m5ChallengeT2, recordAt(-10, '21:00'));

    const m5ChallengeT3 = '캠퍼스 스트라이커즈 도전합니다! 입문 팀이지만 열정 가득하게 뛰겠습니다.';
    insertChallenge.run(m5, t3, userIds.player1, m5ChallengeT3, 'PENDING', recordAt(-10, '21:15'));
    insertLog.run(m5, null, null, t3, userIds.player1, 'SEND_CHALLENGE', null, 'PENDING', m5ChallengeT3, recordAt(-10, '21:15'));

    // 6. 팀 대결 매치 (CLOSED, 대결 성사 완료) — 스코어 입력 & 전적 반영 시연용! — 기준 -2일 (#5보다 이전)
    const m6 = Number(insertMatch.run(
      userIds.host2, 'TEAM_BATTLE', 'INTERMEDIATE', t2, t3,
      '덕진 유나이티드 실내 5vs5 친선전',
      'FUTSAL',
      '덕진 풋살파크 실내 1구장',
      '실내 1구장에서 5vs5 친선 대결할 팀 찾습니다. 구장비는 팀당 20,000원, 깔끔한 매너 경기 부탁드립니다.',
      kstAt(-2, '20:00'),
      kstAt(-2, '22:00'),
      20000, 10, 0, 'CLOSED', recordAt(-10, '21:30')
    ).lastInsertRowid);
    insertLog.run(m6, null, null, t2, userIds.host2, 'CREATE_MATCH', null, 'RECRUITING', null, recordAt(-10, '21:30'));
    const m6ChallengeT3 = '실내 구장 친선전 신청합니다!';
    insertChallenge.run(m6, t3, userIds.player1, m6ChallengeT3, 'ACCEPTED', recordAt(-10, '22:00'));
    insertLog.run(m6, null, null, t3, userIds.player1, 'SEND_CHALLENGE', null, 'PENDING', m6ChallengeT3, recordAt(-10, '22:00'));
    insertLog.run(m6, null, null, t3, userIds.host2, 'ACCEPT_CHALLENGE', 'RECRUITING', 'CLOSED', '캠퍼스 스트라이커즈 대결 수락', recordAt(-9, '12:00'));

    // FA 용병 이력서 시드 데이터 3건 + 초기 스카우트 제안 1건
    const insertProfile = db.prepare(`
      INSERT INTO mercenary_profiles (user_id, sport, position, skill_level, preferred_foot, region, available_time, bio, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertOffer = db.prepare(`
      INSERT INTO scout_offers (profile_id, target_user_id, sender_id, offer_type, target_match_id, target_team_id, message, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const prof1 = Number(insertProfile.run(
      userIds.player1, 'FUTSAL', 'PIVO', 'INTERMEDIATE', 'RIGHT',
      '전북대 · 덕진구', '평일 야간 19:00~22:00 / 주말 오후',
      '활동량 많고 전방 압박·피보 연계 플레이 좋아합니다. 시간 엄수 100%, 매너 경기 자신 있습니다.',
      'OPEN'
    ).lastInsertRowid);

    insertProfile.run(
      userIds.player2, 'BASKETBALL', 'PG', 'INTERMEDIATE', 'BOTH',
      '전주 혁신도시 · 만성동', '주말 오전 09:00~13:00',
      '농구 포인트가드 및 경기 조율, 패스 위주 팀플레이 선호합니다. 3vs3 반코트·풀코트 모두 환영!',
      'OPEN'
    );

    insertProfile.run(
      userIds.player3, 'FUTSAL', 'GK', 'ADVANCED', 'RIGHT',
      '전북대 · 효자동', '평일 저녁 18:30~23:00',
      '대학 동아리 주전 골키퍼 경력 3년! 안정적인 빌드업과 선방 가능합니다. 골키퍼 급구 매치 환영합니다.',
      'OPEN'
    );

    const scoutOfferMessage = '덕진 유나이티드 팀장입니다! 공격수 보강 중인데 저희 팀에 합류해보실 의향 있으신가요?';
    insertOffer.run(prof1, userIds.player1, userIds.host2, 'TEAM_INVITE', null, t2, scoutOfferMessage, 'PENDING', recordAt(-1, '18:00'));
    insertLog.run(null, null, userIds.player1, t2, userIds.host2, 'SEND_SCOUT_OFFER', null, 'PENDING', scoutOfferMessage, recordAt(-1, '18:00'));

    // 7. COMPLETED 용병 매치 (경기 후 선수 평가 · 한 줄 코멘트 · POM 투표 즉시 시연용!) — 기준 -3일
    const m7 = Number(db.prepare(`
      INSERT INTO matches (
        host_id, match_type, skill_level, home_team_id, away_team_id,
        title, sport, location, description, start_time, end_time,
        fee, max_players, confirmed_count, status, score_a, score_b, created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      userIds.host1, 'MERCENARY', 'INTERMEDIATE', null, null,
      '전북대 대운동장 저녁 매너 풋살',
      'FUTSAL',
      '전북대 대운동장 인조잔디 A구장',
      '용병 6명 모집합니다. 경기가 끝나면 함께 뛴 동료에게 칭찬 태그·한 줄 코멘트와 POM 투표를 남겨 주세요!',
      kstAt(-3, '19:00'),
      kstAt(-3, '21:00'),
      5000, 6, 3, 'COMPLETED', 4, 3, recordAt(-5, '18:00')
    ).lastInsertRowid);
    insertLog.run(m7, null, null, null, userIds.host1, 'CREATE_MATCH', null, 'RECRUITING', null, recordAt(-5, '18:00'));
    const p7_1 = insertConfirmedJoin(m7, 'player1', 'PIVO', 'A', 'ATTENDED', recordAt(-4, '19:00'));
    const p7_2 = insertConfirmedJoin(m7, 'player2', 'ALA', 'A', 'ATTENDED', recordAt(-4, '19:15'));
    const p7_3 = insertConfirmedJoin(m7, 'player3', 'GK', 'B', 'ATTENDED', recordAt(-4, '19:30'));
    insertLog.run(m7, null, null, null, userIds.host1, 'CLOSE_MATCH', 'RECRUITING', 'CLOSED', null, recordAt(-3, '12:00'));
    insertLog.run(m7, p7_1, userIds.player1, null, userIds.host1, 'MARK_ATTENDED', 'CONFIRMED', 'ATTENDED', null, recordAt(-3, '18:55'));
    insertLog.run(m7, p7_2, userIds.player2, null, userIds.host1, 'MARK_ATTENDED', 'CONFIRMED', 'ATTENDED', null, recordAt(-3, '18:56'));
    insertLog.run(m7, p7_3, userIds.player3, null, userIds.host1, 'MARK_ATTENDED', 'CONFIRMED', 'ATTENDED', null, recordAt(-3, '18:57'));
    insertLog.run(m7, null, null, null, userIds.host1, 'COMPLETE_MATCH', 'CLOSED', 'COMPLETED', '최종 스코어 RED 4 : 3 BLUE', recordAt(-3, '21:10'));

    // 경기 종료(-3일 21:00) 이후 기준 시각 이전에 남긴 평가·POM
    const insertReview = db.prepare(`
      INSERT INTO player_reviews (match_id, reviewer_id, reviewee_id, sentiment, skill_rating, skill_tags, manner_tags, comment, temp_delta, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const review1Comment = '패스 타이밍 정말 좋았고 실수해도 괜찮다고 격려해 주셔서 분위기 최고였습니다!';
    const review2Comment = '경기 시작 15분 전에 도착해 준비 도와주시고, 중원 조율도 깔끔했습니다.';
    insertReview.run(
      m7, userIds.player2, userIds.player1, 'GOOD', 5,
      JSON.stringify(['PASS_SENSE', 'HIGH_WORKRATE']),
      JSON.stringify(['MOOD_MAKER', 'FAIR_PLAY']),
      review1Comment,
      0.8, recordAt(-3, '22:00')
    );
    insertReview.run(
      m7, userIds.host1, userIds.player2, 'GOOD', 5,
      JSON.stringify(['GAME_READING']),
      JSON.stringify(['GREAT_TEAMWORK', 'PUNCTUAL']),
      review2Comment,
      0.8, recordAt(-3, '22:10')
    );
    insertLog.run(m7, null, userIds.player1, null, userIds.player2, 'SUBMIT_REVIEW', null, 'GOOD', `선수 평가 등록 (+0.8°C) — ${review1Comment.slice(0, 40)}`, recordAt(-3, '22:00'));
    insertLog.run(m7, null, userIds.player2, null, userIds.host1, 'SUBMIT_REVIEW', null, 'GOOD', `선수 평가 등록 (+0.8°C) — ${review2Comment.slice(0, 40)}`, recordAt(-3, '22:10'));

    db.prepare(`
      INSERT INTO match_pom_votes (match_id, voter_id, nominee_id, created_at)
      VALUES (?, ?, ?, ?)
    `).run(m7, userIds.player2, userIds.player1, recordAt(-3, '22:15'));
    insertLog.run(m7, null, userIds.player1, null, userIds.player2, 'VOTE_POM', null, 'VOTED', '오늘의 POM 투표 (+0.8°C)', recordAt(-3, '22:15'));

    // 8~13. 다양한 날짜·종목·구장 시연 매치 (홈 기간 캘린더 필터 & 실시간 날씨 체험용) — 기준 +2~+58일
    const m8 = Number(insertMatch.run(
      userIds.host2, 'MERCENARY', 'ANY', null, null,
      '저녁 전북대 6vs6 가벼운 풋살',
      'FUTSAL',
      '전북대 대운동장 인조잔디 A구장',
      '저녁에 가볍게 땀 빼실 용병 모집합니다. 초보·중급 모두 환영!',
      kstAt(2, '18:00'),
      kstAt(2, '20:00'),
      5000, 12, 4, 'RECRUITING', recordAt(-8, '17:00')
    ).lastInsertRowid);
    insertLog.run(m8, null, null, null, userIds.host2, 'CREATE_MATCH', null, 'RECRUITING', null, recordAt(-8, '17:00'));
    insertConfirmedJoin(m8, 'member1', 'FIXO', 'A', 'CONFIRMED', recordAt(-8, '18:00'));
    insertConfirmedJoin(m8, 'member2', 'ALA', 'A', 'CONFIRMED', recordAt(-8, '18:05'));
    insertConfirmedJoin(m8, 'member4', 'PIVO', 'B', 'CONFIRMED', recordAt(-8, '18:10'));
    insertConfirmedJoin(m8, 'member6', 'GK', 'B', 'CONFIRMED', recordAt(-8, '18:15'));

    const m9 = Number(insertMatch.run(
      userIds.host1, 'MERCENARY', 'INTERMEDIATE', null, null,
      '야간 전주 월드컵 보조구장 9vs9 축구',
      'SOCCER',
      '전주 월드컵경기장 보조구장',
      '넓은 인조잔디 구장에서 9vs9 친선 축구! 포지션 균형 배정 진행합니다.',
      kstAt(50, '19:30'),
      kstAt(50, '21:30'),
      7000, 18, 4, 'RECRUITING', recordAt(-8, '17:10')
    ).lastInsertRowid);
    insertLog.run(m9, null, null, null, userIds.host1, 'CREATE_MATCH', null, 'RECRUITING', null, recordAt(-8, '17:10'));
    insertConfirmedJoin(m9, 'member1', 'DF', 'A', 'CONFIRMED', recordAt(-8, '19:00'));
    insertConfirmedJoin(m9, 'member3', 'MF', 'A', 'CONFIRMED', recordAt(-8, '19:05'));
    insertConfirmedJoin(m9, 'member5', 'FW', 'B', 'CONFIRMED', recordAt(-8, '19:10'));
    insertConfirmedJoin(m9, 'member7', 'GK', 'B', 'CONFIRMED', recordAt(-8, '19:15'));

    const m10 = Number(insertMatch.run(
      userIds.host2, 'MERCENARY', 'BEGINNER', null, null,
      '실내 배드민턴 남녀 혼합 복식 용병',
      'BADMINTON',
      '덕진 실내 배드민턴장 1·2코트',
      '코트 2면에서 혼합 복식을 돌아가며 진행합니다. 라켓 대여 가능하며 입문자도 편하게 참여하세요.',
      kstAt(4, '20:00'),
      kstAt(4, '22:00'),
      4000, 8, 2, 'RECRUITING', recordAt(-8, '17:20')
    ).lastInsertRowid);
    insertLog.run(m10, null, null, null, userIds.host2, 'CREATE_MATCH', null, 'RECRUITING', null, recordAt(-8, '17:20'));
    insertConfirmedJoin(m10, 'member4', 'FRONT', 'A', 'CONFIRMED', recordAt(-8, '20:00'));
    insertConfirmedJoin(m10, 'member8', 'BACK', 'B', 'CONFIRMED', recordAt(-8, '20:05'));

    const m11 = Number(insertMatch.run(
      userIds.host1, 'MERCENARY', 'INTERMEDIATE', null, null,
      '저녁 전북대 야외 코트 5vs5 풀코트 농구',
      'BASKETBALL',
      '전북대 체육관 야외 농구코트',
      '저녁 풀코트 5vs5 픽업 게임! 가드·포워드·센터 전 포지션 환영합니다.',
      kstAt(7, '19:00'),
      kstAt(7, '21:00'),
      3000, 10, 3, 'RECRUITING', recordAt(-8, '17:30')
    ).lastInsertRowid);
    insertLog.run(m11, null, null, null, userIds.host1, 'CREATE_MATCH', null, 'RECRUITING', null, recordAt(-8, '17:30'));
    insertConfirmedJoin(m11, 'member2', 'PG', 'A', 'CONFIRMED', recordAt(-8, '21:00'));
    insertConfirmedJoin(m11, 'member5', 'SF', 'A', 'CONFIRMED', recordAt(-8, '21:05'));
    insertConfirmedJoin(m11, 'member6', 'C', 'B', 'CONFIRMED', recordAt(-8, '21:10'));

    const m12 = Number(insertMatch.run(
      userIds.host2, 'TEAM_BATTLE', 'INTERMEDIATE', t2, null,
      '덕진 유나이티드 오전 5vs5 친선전',
      'FUTSAL',
      '덕진 풋살파크 실내 1구장',
      '오전 실내 구장에서 깔끔하게 5vs5 친선 대결할 팀 찾습니다!',
      kstAt(10, '10:00'),
      kstAt(10, '12:00'),
      20000, 10, 0, 'RECRUITING', recordAt(-8, '17:40')
    ).lastInsertRowid);
    insertLog.run(m12, null, null, t2, userIds.host2, 'CREATE_MATCH', null, 'RECRUITING', null, recordAt(-8, '17:40'));

    const m13 = Number(insertMatch.run(
      userIds.host1, 'MERCENARY', 'ANY', null, null,
      '오전 전주 혁신도시 5vs5 힐링 풋살',
      'FUTSAL',
      '전주 혁신도시 풋살아레나 1구장',
      '아침 상쾌하게 한 경기 뛰고 하루 시작하실 용병 구합니다!',
      kstAt(58, '10:00'),
      kstAt(58, '12:00'),
      6000, 10, 3, 'RECRUITING', recordAt(-8, '17:50')
    ).lastInsertRowid);
    insertLog.run(m13, null, null, null, userIds.host1, 'CREATE_MATCH', null, 'RECRUITING', null, recordAt(-8, '17:50'));
    insertConfirmedJoin(m13, 'member1', 'FIXO', 'A', 'CONFIRMED', recordAt(-8, '22:00'));
    insertConfirmedJoin(m13, 'member7', 'ALA', 'B', 'CONFIRMED', recordAt(-8, '22:05'));
    insertConfirmedJoin(m13, 'member8', 'PIVO', 'B', 'CONFIRMED', recordAt(-8, '22:10'));

    db.exec('COMMIT');
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch {}
    throw err;
  }
}
