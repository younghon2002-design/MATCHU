import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from '../src/db.js';
import { createApp } from '../src/app.js';
import { validateProductionConfig } from '../src/config.js';
import { epochMsToKst, kstToEpochMs } from '../src/match-service.js';

// 테스트 기본 시각: 시드·테스트의 모든 매치보다 이전 (한국 시간)
const TEST_DEFAULT_NOW_KST = '2026-12-01T09:00';
// 시드 기준 시각 고정: 실제 날짜와 관계없이 시드 매치 날짜가 항상 같다 (한국 시간)
const TEST_SEED_BASE_KST = '2026-12-16T12:00';

async function startTestServer(dbPath = ':memory:', appOptions = {}) {
  const db = openDb(dbPath, { seed: true, seedBaseTime: new Date(kstToEpochMs(TEST_SEED_BASE_KST)) });
  // 조절 가능한 가짜 시계 (appOptions.nowFn을 넘기면 그것을 우선 사용)
  let fakeNowMs = kstToEpochMs(TEST_DEFAULT_NOW_KST);
  const { app } = createApp(db, {
    jwtSecret: 'test-secret-key-for-matchup-unit-tests-1234',
    nowFn: () => new Date(fakeNowMs),
    ...appOptions,
  });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  async function req(method, path, { token, body } = {}) {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, headers: res.headers, data };
  }

  async function login(username, password = 'MatchUp123!') {
    const res = await req('POST', '/api/auth/login', { body: { username, password } });
    assert.equal(res.status, 200, `Login failed for ${username}: ${JSON.stringify(res.data)}`);
    return res.data;
  }

  async function close() {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  }

  // 한국 시간 'YYYY-MM-DDTHH:MM'으로 현재 시각 지정
  function setNow(kstDateTime) {
    const ms = kstToEpochMs(kstDateTime);
    assert.ok(Number.isFinite(ms), `잘못된 테스트 시각: ${kstDateTime}`);
    fakeNowMs = ms;
  }

  // 매치 시작 시각 기준으로 현재 시각 이동 (offsetMinutes: -5 → 시작 5분 전)
  // 시드 날짜가 바뀌어도 동작하도록 시작 시각은 API로 읽는다.
  async function setNowFromMatch(matchId, offsetMinutes = 0) {
    const res = await req('GET', `/api/matches/${matchId}`);
    assert.equal(res.status, 200, `매치 #${matchId} 조회 실패: ${JSON.stringify(res.data)}`);
    fakeNowMs = kstToEpochMs(res.data.match.startTime) + offsetMinutes * 60 * 1000;
  }

  return { db, baseUrl, req, login, close, setNow, setNowFromMatch };
}

test('T01: 회원가입, 비밀번호 해시 저장, 중복 가입 차단 및 로그인/인증 검사', async () => {
  const ctx = await startTestServer();
  try {
    // 1. 정상 회원가입
    const reg = await ctx.req('POST', '/api/auth/register', {
      body: {
        username: 'rookie_fw',
        name: '신입공격수',
        password: 'Password123!',
        role: 'PLAYER',
        position: 'FW',
      },
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.data.user.username, 'rookie_fw');
    assert.equal(reg.data.user.role, 'PLAYER');
    assert.ok(reg.data.accessToken);

    // 2. DB에 평문 비밀번호가 저장되지 않았는지 확인
    const row = ctx.db.prepare('SELECT password_hash, salt FROM users WHERE username = ?').get('rookie_fw');
    assert.notEqual(row.password_hash, 'Password123!');
    assert.equal(row.password_hash.length, 128);
    assert.equal(row.salt.length, 32);

    // 3. 동일 아이디 중복 가입 409 거절
    const dupReg = await ctx.req('POST', '/api/auth/register', {
      body: { username: 'rookie_fw', name: '중복', password: 'Password123!', role: 'PLAYER' },
    });
    assert.equal(dupReg.status, 409);
    assert.equal(dupReg.data.error.code, 'USERNAME_TAKEN');

    // 4. ADMIN 역할 자가 가입 400 차단
    const adminReg = await ctx.req('POST', '/api/auth/register', {
      body: { username: 'fake_admin', name: '가짜관리자', password: 'Password123!', role: 'ADMIN' },
    });
    assert.equal(adminReg.status, 400);

    // 5. 인증 없이 보호 API 호출 401 거절
    const noAuth = await ctx.req('GET', '/api/me');
    assert.equal(noAuth.status, 401);
    assert.equal(noAuth.data.error.code, 'TOKEN_REQUIRED');

    // 6. 잘못된 비밀번호 로그인 401 거절
    const badLogin = await ctx.req('POST', '/api/auth/login', {
      body: { username: 'rookie_fw', password: 'WrongPassword!' },
    });
    assert.equal(badLogin.status, 401);
  } finally {
    await ctx.close();
  }
});

test('T02: 역할·소유권 접근 권한 검사 (매치 개설·수정·마감·셀프 참가 금지)', async () => {
  const ctx = await startTestServer();
  try {
    const player1 = await ctx.login('player1');
    const host1 = await ctx.login('host1');
    const host2 = await ctx.login('host2');

    const newMatchPayload = {
      title: '목요일 저녁 풋살',
      sport: 'FUTSAL',
      location: '전북대 C구장',
      startTime: '2026-12-24T19:00',
      endTime: '2026-12-24T21:00',
      fee: 5000,
      maxPlayers: 6,
    };

    // 1. PLAYER는 매치 개설 불가 (403)
    const pCreate = await ctx.req('POST', '/api/matches', {
      token: player1.accessToken,
      body: newMatchPayload,
    });
    assert.equal(pCreate.status, 403);

    // 2. HOST1 매치 개설 성공 (201 + Location)
    const hCreate = await ctx.req('POST', '/api/matches', {
      token: host1.accessToken,
      body: newMatchPayload,
    });
    assert.equal(hCreate.status, 201);
    assert.ok(hCreate.headers.get('location').includes(`/api/matches/${hCreate.data.match.id}`));
    const matchId = hCreate.data.match.id;

    // 3. HOST1 본인이 개설한 매치에 용병 셀프 참가 불가 (403 SELF_JOIN_FORBIDDEN)
    const selfJoin = await ctx.req('POST', `/api/matches/${matchId}/participations`, {
      token: host1.accessToken,
      body: { position: 'MF' },
    });
    assert.equal(selfJoin.status, 403);
    assert.equal(selfJoin.data.error.code, 'SELF_JOIN_FORBIDDEN');

    // 4. 타 호스트(HOST2)가 HOST1 매치 수정·취소·마감 불가 (403)
    const otherEdit = await ctx.req('PATCH', `/api/matches/${matchId}`, {
      token: host2.accessToken,
      body: { title: '탈취 시도' },
    });
    assert.equal(otherEdit.status, 403);

    const otherCancel = await ctx.req('POST', `/api/matches/${matchId}/cancel`, {
      token: host2.accessToken,
      body: { reason: '타인이 취소를 시도하는 사유입니다' },
    });
    assert.equal(otherCancel.status, 403);
  } finally {
    await ctx.close();
  }
});

test('T03: 정원 마감, 대기열 등록, 확정자 취소 시 FIFO 자동 승급 및 정원 복구', async () => {
  const ctx = await startTestServer();
  try {
    const host1 = await ctx.login('host1');
    const p1 = await ctx.login('player1');
    const p2 = await ctx.login('player2');
    const p3 = await ctx.login('player3');

    // 정원 2명 매치 개설
    const created = await ctx.req('POST', '/api/matches', {
      token: host1.accessToken,
      body: {
        title: '대기열 승급 테스트 매치',
        sport: 'FUTSAL',
        location: '테스트 구장',
        startTime: '2026-12-25T15:00',
        endTime: '2026-12-25T17:00',
        fee: 4000,
        maxPlayers: 2,
      },
    });
    const matchId = created.data.match.id;

    // player1, player2 -> CONFIRMED, 매치 FULL 전환
    const j1 = await ctx.req('POST', `/api/matches/${matchId}/participations`, { token: p1.accessToken });
    assert.equal(j1.status, 201);
    assert.equal(j1.data.participation.status, 'CONFIRMED');
    assert.equal(j1.data.match.status, 'RECRUITING');

    const j2 = await ctx.req('POST', `/api/matches/${matchId}/participations`, { token: p2.accessToken });
    assert.equal(j2.status, 201);
    assert.equal(j2.data.participation.status, 'CONFIRMED');
    assert.equal(j2.data.match.status, 'FULL');
    assert.equal(j2.data.match.confirmedCount, 2);

    // player3 -> WAITLISTED
    const j3 = await ctx.req('POST', `/api/matches/${matchId}/participations`, { token: p3.accessToken });
    assert.equal(j3.status, 201);
    assert.equal(j3.data.participation.status, 'WAITLISTED');
    assert.equal(j3.data.match.waitlistCount, 1);

    // 타인(player2)이 player1의 참가 취소 시도 -> 403
    const forbiddenCancel = await ctx.req('POST', `/api/participations/${j1.data.participation.id}/cancel`, {
      token: p2.accessToken,
    });
    assert.equal(forbiddenCancel.status, 403);

    // player1 본인 취소 -> player3 자동 승급 (CONFIRMED), 매치는 여전히 FULL
    const cancel1 = await ctx.req('POST', `/api/participations/${j1.data.participation.id}/cancel`, {
      token: p1.accessToken,
    });
    assert.equal(cancel1.status, 200);
    assert.equal(cancel1.data.cancelled.status, 'CANCELLED');
    assert.equal(cancel1.data.promoted.userId, p3.user.id);
    assert.equal(cancel1.data.promoted.status, 'CONFIRMED');
    assert.equal(cancel1.data.match.status, 'FULL');
    assert.equal(cancel1.data.match.confirmedCount, 2);

    // 대기자 없는 상태에서 player2 취소 -> FULL에서 RECRUITING으로 자동 복구!
    const cancel2 = await ctx.req('POST', `/api/participations/${j2.data.participation.id}/cancel`, {
      token: p2.accessToken,
    });
    assert.equal(cancel2.status, 200);
    assert.equal(cancel2.data.promoted, null);
    assert.equal(cancel2.data.match.status, 'RECRUITING');
    assert.equal(cancel2.data.match.confirmedCount, 1);

    // 감사 로그에 AUTO_PROMOTE의 causeLogId가 연결되어 있는지 확인
    const detail = await ctx.req('GET', `/api/matches/${matchId}`);
    const autoPromoteLog = detail.data.logs.find((l) => l.action === 'AUTO_PROMOTE');
    assert.ok(autoPromoteLog);
    assert.ok(autoPromoteLog.causeLogId > 0);
  } finally {
    await ctx.close();
  }
});

test('T04: 중복 요청(연속 2회), 시간대 중복(TIME_CONFLICT), 노쇼 페널티 차단', async () => {
  const ctx = await startTestServer();
  try {
    const p1 = await ctx.login('player1');
    const p4 = await ctx.login('player4'); // 초기 데이터: noShowCount=2, penaltyActive=true

    // 1. 초기 매치 #1(기준 +35일 19:00~21:00)에 이미 참가한 player1이 재신청 -> 409 ALREADY_JOINED
    const dupJoin = await ctx.req('POST', '/api/matches/1/participations', { token: p1.accessToken });
    assert.equal(dupJoin.status, 409);
    assert.equal(dupJoin.data.error.code, 'ALREADY_JOINED');

    // 2. 초기 매치 #2(기준 +35일 20:00~22:00)는 매치 #1과 시간이 겹침 -> player1 신청 시 409 TIME_CONFLICT!
    const overlapJoin = await ctx.req('POST', '/api/matches/2/participations', { token: p1.accessToken });
    assert.equal(overlapJoin.status, 409);
    assert.equal(overlapJoin.data.error.code, 'TIME_CONFLICT');

    // 3. 매치 #3(기준 +33일 10:00~12:00)에 player1 연속 2회 요청 -> 1회 성공(201), 2회 중복 거절(409)
    const first = await ctx.req('POST', '/api/matches/3/participations', { token: p1.accessToken });
    const second = await ctx.req('POST', '/api/matches/3/participations', { token: p1.accessToken });
    assert.equal(first.status, 201);
    assert.equal(second.status, 409);
    assert.equal(second.data.error.code, 'ALREADY_JOINED');

    // 4. 페널티 계정 player4가 매치 #3 신청 -> 403 PENALTY_RESTRICTED
    const penaltyJoin = await ctx.req('POST', '/api/matches/3/participations', { token: p4.accessToken });
    assert.equal(penaltyJoin.status, 403);
    assert.equal(penaltyJoin.data.error.code, 'PENALTY_RESTRICTED');
  } finally {
    await ctx.close();
  }
});

test('T05: 모집 확정(CLOSED), 출석·노쇼 기록 → 노쇼 2회 자동 페널티 발동 → 경기 완료 및 관리자 해제', async () => {
  const ctx = await startTestServer();
  try {
    const host1 = await ctx.login('host1');
    const p1 = await ctx.login('player1');
    const p3 = await ctx.login('player3'); // 초기 noShowCount=1, penaltyActive=false
    const admin1 = await ctx.login('admin1', 'Admin1234!');

    // 초기 매치 #4는 host1 담당, CLOSED 상태, player1과 player3이 CONFIRMED
    const detailBefore = await ctx.req('GET', '/api/matches/4');
    const p1Part = detailBefore.data.participations.find((p) => p.userId === p1.user.id);
    const p3Part = detailBefore.data.participations.find((p) => p.userId === p3.user.id);

    // 1. CLOSED 상태에서는 플레이어 자진 취소 불가 (409)
    const lateCancel = await ctx.req('POST', `/api/participations/${p1Part.id}/cancel`, {
      token: p1.accessToken,
    });
    assert.equal(lateCancel.status, 409);
    assert.equal(lateCancel.data.error.code, 'INVALID_STATE');

    // [시간 규칙] 출석·노쇼·완료는 경기 시작 이후 가능 -> 매치 #4 시작 시각으로 시계 이동
    await ctx.setNowFromMatch(4, 0);

    // 2. 출석 체크 미완료 상태에서 경기 완료 시도 -> 409 UNCHECKED_PARTICIPANTS
    const prematureComplete = await ctx.req('POST', '/api/matches/4/complete', {
      token: host1.accessToken,
    });
    assert.equal(prematureComplete.status, 409);
    assert.equal(prematureComplete.data.error.code, 'UNCHECKED_PARTICIPANTS');

    // 3. player1 출석 처리
    const att = await ctx.req('POST', `/api/participations/${p1Part.id}/attendance`, {
      token: host1.accessToken,
      body: { status: 'ATTENDED' },
    });
    assert.equal(att.status, 200);
    assert.equal(att.data.participation.status, 'ATTENDED');
    assert.equal(att.data.penaltyTriggered, false);

    // 4. player3 노쇼 처리 -> 누적 2회 도달 -> 자동 페널티 발동!
    const noShow = await ctx.req('POST', `/api/participations/${p3Part.id}/attendance`, {
      token: host1.accessToken,
      body: { status: 'NO_SHOW' },
    });
    assert.equal(noShow.status, 200);
    assert.equal(noShow.data.participation.status, 'NO_SHOW');
    assert.equal(noShow.data.participant.noShowCount, 2);
    assert.equal(noShow.data.participant.penaltyActive, true);
    assert.equal(noShow.data.penaltyTriggered, true);

    // 5. 이제 player3은 신규 매치 #3 신청 시 403 PENALTY_RESTRICTED로 차단됨!
    const blocked = await ctx.req('POST', '/api/matches/3/participations', { token: p3.accessToken });
    assert.equal(blocked.status, 403);
    assert.equal(blocked.data.error.code, 'PENALTY_RESTRICTED');

    // 6. 모든 확정자 체크 완료 -> 경기 완료(COMPLETED) 성공
    const completed = await ctx.req('POST', '/api/matches/4/complete', { token: host1.accessToken });
    assert.equal(completed.status, 200);
    assert.equal(completed.data.match.status, 'COMPLETED');

    // 7. COMPLETED 매치는 취소 불가 (409)
    const cancelCompleted = await ctx.req('POST', '/api/matches/4/cancel', {
      token: host1.accessToken,
      body: { reason: '이미 끝난 경기를 취소하려는 시도' },
    });
    assert.equal(cancelCompleted.status, 409);

    // 8. 일반 호스트는 페널티 해제 불가(403), 관리자(ADMIN)가 해제 후 player3 정상 신청 가능!
    const hostReset = await ctx.req('POST', `/api/users/${p3.user.id}/reset-penalty`, {
      token: host1.accessToken,
      body: { reason: '권한 없는 해제 시도입니다' },
    });
    assert.equal(hostReset.status, 403);

    const adminReset = await ctx.req('POST', `/api/users/${p3.user.id}/reset-penalty`, {
      token: admin1.accessToken,
      body: { reason: '질병 진단서 확인 후 노쇼 페널티 해제' },
    });
    assert.equal(adminReset.status, 200);
    assert.equal(adminReset.data.user.noShowCount, 0);
    assert.equal(adminReset.data.user.penaltyActive, false);

    const joinAfterReset = await ctx.req('POST', '/api/matches/3/participations', { token: p3.accessToken });
    assert.equal(joinAfterReset.status, 201);
  } finally {
    await ctx.close();
  }
});

test('T06: 매치 취소(비활성화) 시 참가자 일괄 해제 및 시간표 복구 + 정원 증원 시 자동 승급', async () => {
  const ctx = await startTestServer();
  try {
    const host1 = await ctx.login('host1');
    const p1 = await ctx.login('player1');

    // 1. 매치 #1(FULL, maxPlayers=2, 대기자 player3 있음) 정원을 3명으로 증원 -> player3 자동 승급!
    const expanded = await ctx.req('PATCH', '/api/matches/1', {
      token: host1.accessToken,
      body: { maxPlayers: 3 },
    });
    assert.equal(expanded.status, 200);
    assert.equal(expanded.data.promoted.length, 1);
    assert.equal(expanded.data.match.confirmedCount, 3);
    assert.equal(expanded.data.match.status, 'FULL');

    // 2. 참가자 존재 시 경기 시간 변경 시도 -> 409 PARTICIPANTS_EXIST
    const changeTime = await ctx.req('PATCH', '/api/matches/1', {
      token: host1.accessToken,
      body: { startTime: '2026-12-20T18:00', endTime: '2026-12-20T20:00' },
    });
    assert.equal(changeTime.status, 409);
    assert.equal(changeTime.data.error.code, 'PARTICIPANTS_EXIST');

    // 3. 사유 5자 미만 매치 취소 -> 400 BAD_INPUT
    const shortReason = await ctx.req('POST', '/api/matches/1/cancel', {
      token: host1.accessToken,
      body: { reason: '비옴' },
    });
    assert.equal(shortReason.status, 400);

    // 4. 매치 #1 정상 취소 -> 참가자 3명 일괄 MATCH_CANCELLED, 이제 player1은 겹치던 매치 #2 신청 가능!
    const cancelled = await ctx.req('POST', '/api/matches/1/cancel', {
      token: host1.accessToken,
      body: { reason: '폭우로 인해 야외 인조잔디 구장 사용 불가' },
    });
    assert.equal(cancelled.status, 200);
    assert.equal(cancelled.data.match.status, 'CANCELLED');
    assert.equal(cancelled.data.affectedParticipants, 3);

    const joinM2Now = await ctx.req('POST', '/api/matches/2/participations', { token: p1.accessToken });
    assert.equal(joinM2Now.status, 201);
    assert.equal(joinM2Now.data.participation.status, 'CONFIRMED');
  } finally {
    await ctx.close();
  }
});

test('T07: 트랜잭션 실패 주입(Fault Injection) — 자동 승급 및 노쇼 페널티 중간 오류 시 전체 롤백 검증', async () => {
  const ctx = await startTestServer();
  try {
    const p1 = await ctx.login('player1');
    const host1 = await ctx.login('host1');

    // A. 자동 승급 이력 저장 실패 트리거 설치 -> 매치 #1에서 player1 취소 시도
    ctx.db.exec(`
      CREATE TRIGGER fail_on_auto_promote
      BEFORE INSERT ON match_audit_logs
      WHEN NEW.action = 'AUTO_PROMOTE'
      BEGIN
        SELECT RAISE(ABORT, 'Injected failure during AUTO_PROMOTE');
      END;
    `);

    const m1Before = await ctx.req('GET', '/api/matches/1');
    const p1PartM1 = m1Before.data.participations.find((p) => p.username === 'player1');
    const logCountBeforeA = m1Before.data.logs.length;

    const failedCancel = await ctx.req('POST', `/api/participations/${p1PartM1.id}/cancel`, {
      token: p1.accessToken,
    });
    assert.equal(failedCancel.status, 500);

    // 롤백 검증: player1 여전히 CONFIRMED, player3 여전히 WAITLISTED, 로그 수 불변!
    const m1After = await ctx.req('GET', '/api/matches/1');
    assert.equal(m1After.data.participations.find((p) => p.username === 'player1').status, 'CONFIRMED');
    assert.equal(m1After.data.participations.find((p) => p.username === 'player3').status, 'WAITLISTED');
    assert.equal(m1After.data.match.confirmedCount, 2);
    assert.equal(m1After.data.logs.length, logCountBeforeA);

    ctx.db.exec('DROP TRIGGER fail_on_auto_promote;');

    // B. 페널티 발동 로그 저장 실패 트리거 설치 -> 매치 #4에서 player3(노쇼 1회) 노쇼 처리 시도
    ctx.db.exec(`
      CREATE TRIGGER fail_on_penalty_log
      BEFORE INSERT ON match_audit_logs
      WHEN NEW.action = 'PENALTY_TRIGGERED'
      BEGIN
        SELECT RAISE(ABORT, 'Injected failure during PENALTY_TRIGGERED');
      END;
    `);

    // [시간 규칙] 노쇼 처리는 경기 시작 이후 가능 -> 매치 #4 시작 시각으로 시계 이동
    await ctx.setNowFromMatch(4, 0);

    const m4Before = await ctx.req('GET', '/api/matches/4');
    const p3PartM4 = m4Before.data.participations.find((p) => p.username === 'player3');
    const logCountBeforeB = m4Before.data.logs.length;

    const failedNoShow = await ctx.req('POST', `/api/participations/${p3PartM4.id}/attendance`, {
      token: host1.accessToken,
      body: { status: 'NO_SHOW' },
    });
    assert.equal(failedNoShow.status, 500);

    // 롤백 검증: participation 여전히 CONFIRMED, player3의 no_show_count 여전히 1, penalty_active 여전히 0!
    const m4After = await ctx.req('GET', '/api/matches/4');
    assert.equal(m4After.data.participations.find((p) => p.username === 'player3').status, 'CONFIRMED');
    assert.equal(m4After.data.logs.length, logCountBeforeB);
    const p3Row = ctx.db.prepare('SELECT no_show_count, penalty_active FROM users WHERE username = ?').get('player3');
    assert.equal(p3Row.no_show_count, 1);
    assert.equal(p3Row.penalty_active, 0);
  } finally {
    await ctx.close();
  }
});

test('T08: 서버 재시작 영속성 및 OpenAPI/Health 엔드포인트 확인', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'matchup-persist-'));
  const dbPath = join(dir, 'persist.sqlite');
  let createdMatchId;

  // 1차 실행: 매치 생성 및 참가
  const ctx1 = await startTestServer(dbPath);
  try {
    const health = await ctx1.req('GET', '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.ok, true);
    assert.equal(health.data.demoLogin, true, '비배포(테스트) 환경에서는 빠른 입력 노출');

    const spec = await ctx1.req('GET', '/api/openapi.json');
    assert.equal(spec.status, 200);
    assert.equal(spec.data.info.title, 'MatchU API');

    const host1 = await ctx1.login('host1');
    const p1 = await ctx1.login('player1');
    const created = await ctx1.req('POST', '/api/matches', {
      token: host1.accessToken,
      body: {
        title: '영속성 확인용 매치',
        sport: 'SOCCER',
        location: '전주 월드컵 보조구장',
        startTime: '2026-12-28T14:00',
        endTime: '2026-12-28T16:00',
        fee: 6000,
        maxPlayers: 11,
      },
    });
    createdMatchId = created.data.match.id;
    await ctx1.req('POST', `/api/matches/${createdMatchId}/participations`, { token: p1.accessToken });
  } finally {
    await ctx1.close();
  }

  // 2차 실행(재시작): 동일 DB 파일에서 그대로 조회되는지 확인
  const ctx2 = await startTestServer(dbPath);
  try {
    const detail = await ctx2.req('GET', `/api/matches/${createdMatchId}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.data.match.title, '영속성 확인용 매치');
    assert.equal(detail.data.match.confirmedCount, 1);
    assert.equal(detail.data.participations.length, 1);
    assert.equal(detail.data.participations[0].username, 'player1');
  } finally {
    await ctx2.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('T09: 입력값 경계 검증 (종료<=시작, 정원 범위 초과, 음수 참가비, 잘못된 ID)', async () => {
  const ctx = await startTestServer();
  try {
    const host1 = await ctx.login('host1');

    // 종료 시각이 시작 시각보다 이르거나 같은 경우 -> 400
    const badTime = await ctx.req('POST', '/api/matches', {
      token: host1.accessToken,
      body: {
        title: '잘못된 시간 매치',
        sport: 'FUTSAL',
        location: '테스트 구장',
        startTime: '2026-12-26T20:00',
        endTime: '2026-12-26T19:00',
        fee: 5000,
        maxPlayers: 6,
      },
    });
    assert.equal(badTime.status, 400);

    // 정원 1명(최소 2명 미만) -> 400
    const badCap = await ctx.req('POST', '/api/matches', {
      token: host1.accessToken,
      body: {
        title: '정원 부족 매치',
        sport: 'FUTSAL',
        location: '테스트 구장',
        startTime: '2026-12-26T19:00',
        endTime: '2026-12-26T21:00',
        fee: 5000,
        maxPlayers: 1,
      },
    });
    assert.equal(badCap.status, 400);

    // 음수 참가비 -> 400
    const badFee = await ctx.req('POST', '/api/matches', {
      token: host1.accessToken,
      body: {
        title: '음수 참가비 매치',
        sport: 'FUTSAL',
        location: '테스트 구장',
        startTime: '2026-12-26T19:00',
        endTime: '2026-12-26T21:00',
        fee: -1000,
        maxPlayers: 6,
      },
    });
    assert.equal(badFee.status, 400);

    // 잘못된 ID 형식 -> 400, 존재하지 않는 ID -> 404
    const badId = await ctx.req('GET', '/api/matches/abc');
    assert.equal(badId.status, 400);
    const missingId = await ctx.req('GET', '/api/matches/99999');
    assert.equal(missingId.status, 404);
  } finally {
    await ctx.close();
  }
});

test('T10: 매치 취소(비활성화) 도중 감사 로그 오류 주입 시 전체 롤백 검증', async () => {
  const ctx = await startTestServer();
  try {
    const host1 = await ctx.login('host1');

    ctx.db.exec(`
      CREATE TRIGGER fail_on_cancel_match_log
      BEFORE INSERT ON match_audit_logs
      WHEN NEW.action = 'CANCEL_MATCH'
      BEGIN
        SELECT RAISE(ABORT, 'Injected failure during CANCEL_MATCH');
      END;
    `);

    const before = await ctx.req('GET', '/api/matches/1');
    const failed = await ctx.req('POST', '/api/matches/1/cancel', {
      token: host1.accessToken,
      body: { reason: '폭우로 인한 매치 취소 테스트 사유입니다' },
    });
    assert.equal(failed.status, 500);

    const after = await ctx.req('GET', '/api/matches/1');
    assert.equal(after.data.match.status, 'FULL');
    assert.equal(after.data.match.confirmedCount, before.data.match.confirmedCount);
    assert.equal(after.data.participations.filter((p) => p.status === 'CONFIRMED').length, 2);
    assert.equal(after.data.participations.filter((p) => p.status === 'WAITLISTED').length, 1);
  } finally {
    await ctx.close();
  }
});

test('T11: 팀(크루) 창단, 중복 팀명 차단, 가입·탈퇴 및 팀장 탈퇴 금지', async () => {
  const ctx = await startTestServer();
  try {
    const p2 = await ctx.login('player2');
    const p3 = await ctx.login('player3');

    // 1. player2 새 팀 창단 -> 생성자가 자동으로 CAPTAIN
    const created = await ctx.req('POST', '/api/teams', {
      token: p2.accessToken,
      body: {
        name: '전주 번개 FC',
        sport: 'FUTSAL',
        skillLevel: 'INTERMEDIATE',
        color: '#8b5cf6',
        description: '야간 풋살 친선팀입니다.',
      },
    });
    assert.equal(created.status, 201);
    const teamId = created.data.team.id;
    assert.equal(created.data.team.captainId, p2.user.id);
    assert.equal(created.data.team.memberCount, 1);

    // 2. 중복 팀명 창단 -> 409 TEAM_NAME_TAKEN
    const dup = await ctx.req('POST', '/api/teams', {
      token: p3.accessToken,
      body: { name: '전주 번개 FC', sport: 'FUTSAL' },
    });
    assert.equal(dup.status, 409);
    assert.equal(dup.data.error.code, 'TEAM_NAME_TAKEN');

    // 3. player3 팀 가입 -> 중복 가입 409 -> 탈퇴 성공
    const joined = await ctx.req('POST', `/api/teams/${teamId}/join`, { token: p3.accessToken });
    assert.equal(joined.status, 201);
    assert.equal(joined.data.team.memberCount, 2);

    const dupJoin = await ctx.req('POST', `/api/teams/${teamId}/join`, { token: p3.accessToken });
    assert.equal(dupJoin.status, 409);

    const left = await ctx.req('POST', `/api/teams/${teamId}/leave`, { token: p3.accessToken });
    assert.equal(left.status, 200);
    assert.equal(left.data.team.memberCount, 1);

    // 4. 팀장(player2) 직접 탈퇴 금지 -> 409 CAPTAIN_CANNOT_LEAVE
    const capLeave = await ctx.req('POST', `/api/teams/${teamId}/leave`, { token: p2.accessToken });
    assert.equal(capLeave.status, 409);
    assert.equal(capLeave.data.error.code, 'CAPTAIN_CANNOT_LEAVE');
  } finally {
    await ctx.close();
  }
});

test('T12: 용병 매치 포지션 균형 A/B 팀 배정, 수동 팀 스왑 및 스코어 기록 완료', async () => {
  const ctx = await startTestServer();
  try {
    const host1 = await ctx.login('host1');
    const host2 = await ctx.login('host2');
    const p1 = await ctx.login('player1');
    const p3 = await ctx.login('player3');

    // 타 호스트(host2)는 매치 #1 팀 배정 불가 -> 403
    const forbiddenAssign = await ctx.req('POST', '/api/matches/1/assign-teams', { token: host2.accessToken });
    assert.equal(forbiddenAssign.status, 403);

    // host1 포지션 균형 팀 배정 -> RED 1명, BLUE 1명
    const assigned = await ctx.req('POST', '/api/matches/1/assign-teams', { token: host1.accessToken });
    assert.equal(assigned.status, 200);
    assert.equal(assigned.data.teamACount, 1);
    assert.equal(assigned.data.teamBCount, 1);

    // 수동 팀 스왑 -> player1을 B팀으로 변경
    const p1Part = assigned.data.participations.find((p) => p.userId === p1.user.id);
    const swapped = await ctx.req('PATCH', `/api/participations/${p1Part.id}/team`, {
      token: host1.accessToken,
      body: { team: 'B' },
    });
    assert.equal(swapped.status, 200);
    assert.equal(swapped.data.participation.team, 'B');

    // 매치 #4(CLOSED) 출석 체크 후 최종 스코어(5:3)와 함께 완료
    // [시간 규칙] 출석·완료는 경기 시작 이후 가능 -> 매치 #4 시작 시각으로 시계 이동
    await ctx.setNowFromMatch(4, 0);
    const m4 = await ctx.req('GET', '/api/matches/4');
    for (const p of m4.data.participations) {
      await ctx.req('POST', `/api/participations/${p.id}/attendance`, {
        token: host1.accessToken,
        body: { status: 'ATTENDED' },
      });
    }
    const done = await ctx.req('POST', '/api/matches/4/complete', {
      token: host1.accessToken,
      body: { scoreA: 5, scoreB: 3 },
    });
    assert.equal(done.status, 200);
    assert.equal(done.data.match.status, 'COMPLETED');
    assert.equal(done.data.match.scoreA, 5);
    assert.equal(done.data.match.scoreB, 3);
  } finally {
    await ctx.close();
  }
});

test('T13: 팀 대결 신청 권한·셀프 대결 금지·페널티 팀 차단·팀 시간 중복 차단', async () => {
  const ctx = await startTestServer();
  try {
    const host1 = await ctx.login('host1'); // 팀 #1 전북대 불꽃 FC 팀장
    const player2 = await ctx.login('player2'); // 팀 #1 멤버 (팀장 아님)
    const player4 = await ctx.login('player4'); // 팀 #4 고스트 일레븐 (페널티 제한 팀장)

    // 1. 매치 #5(팀 #1 홈)에 본인 팀 #1로 셀프 대결 신청 -> 403 SELF_CHALLENGE_FORBIDDEN
    const selfCh = await ctx.req('POST', '/api/matches/5/challenges', {
      token: host1.accessToken,
      body: { challengerTeamId: 1, message: '우리 팀에 직접 도전합니다!' },
    });
    assert.equal(selfCh.status, 403);
    assert.equal(selfCh.data.error.code, 'SELF_CHALLENGE_FORBIDDEN');

    // 2. 팀장이 아닌 멤버(player2)가 팀 #3으로 대결 신청 -> 403 FORBIDDEN
    const nonCap = await ctx.req('POST', '/api/matches/5/challenges', {
      token: player2.accessToken,
      body: { challengerTeamId: 3, message: '팀원인데 대결 신청해봅니다!' },
    });
    assert.equal(nonCap.status, 403);

    // 3. 노쇼 페널티 팀 #4(player4)가 대결 신청 -> 403 TEAM_PENALTY_RESTRICTED
    const penTeam = await ctx.req('POST', '/api/matches/5/challenges', {
      token: player4.accessToken,
      body: { challengerTeamId: 4, message: '페널티 팀인데 도전합니다!' },
    });
    assert.equal(penTeam.status, 403);
    assert.equal(penTeam.data.error.code, 'TEAM_PENALTY_RESTRICTED');

    // 4. 팀 대결 매치 #5에 개인 용병 신청 시도 -> 409 INVALID_MATCH_TYPE
    const wrongType = await ctx.req('POST', '/api/matches/5/participations', {
      token: player2.accessToken,
    });
    assert.equal(wrongType.status, 409);
    assert.equal(wrongType.data.error.code, 'INVALID_MATCH_TYPE');

    // 5. 매치 #6(팀 #2 vs 팀 #3 확정)과 겹치는 시간(#6 시작 30분 후)에 팀 #1이 새 대결 매치 개설 후 팀 #3이 신청 -> 409 TEAM_TIME_CONFLICT!
    //    시드 날짜가 바뀌어도 동작하도록 #6 시작 시각은 API로 읽는다.
    const m6StartMs = kstToEpochMs((await ctx.req('GET', '/api/matches/6')).data.match.startTime);
    const overlapBattle = await ctx.req('POST', '/api/matches', {
      token: host1.accessToken,
      body: {
        matchType: 'TEAM_BATTLE',
        homeTeamId: 1,
        title: '겹치는 시간 팀 대결',
        sport: 'FUTSAL',
        location: '전북대 구장',
        startTime: epochMsToKst(m6StartMs + 30 * 60 * 1000),
        endTime: epochMsToKst(m6StartMs + 150 * 60 * 1000),
        fee: 20000,
        maxPlayers: 10,
      },
    });
    assert.equal(overlapBattle.status, 201);

    const p1 = await ctx.login('player1'); // 팀 #3 팀장
    const timeConflict = await ctx.req('POST', `/api/matches/${overlapBattle.data.match.id}/challenges`, {
      token: p1.accessToken,
      body: { challengerTeamId: 3, message: '겹치는 시간대지만 신청해봅니다!' },
    });
    assert.equal(timeConflict.status, 409);
    assert.equal(timeConflict.data.error.code, 'TEAM_TIME_CONFLICT');
  } finally {
    await ctx.close();
  }
});

test('T14: 팀 대결 수락(타 신청 자동 거절) → 스코어 반영 전적 갱신 & 원정 노쇼 페널티/해제', async () => {
  const ctx = await startTestServer();
  try {
    const host1 = await ctx.login('host1'); // 매치 #5 홈 팀 #1 팀장
    const host2 = await ctx.login('host2'); // 매치 #6 홈 팀 #2 팀장
    const admin1 = await ctx.login('admin1', 'Admin1234!');

    // 1. 매치 #5에는 팀 #2(덕진 유나이티드), 팀 #3(캠퍼스 스트라이커즈) 2건의 PENDING 신청 존재
    const m5Before = await ctx.req('GET', '/api/matches/5');
    assert.equal(m5Before.data.challenges.length, 2);
    const chTeam2 = m5Before.data.challenges.find((c) => c.challengerTeamId === 2);

    // host1이 팀 #2 대결 수락 -> 팀 #2 ACCEPTED, 팀 #3 자동 REJECTED, 매치 CLOSED!
    const accepted = await ctx.req('POST', `/api/challenges/${chTeam2.id}/accept`, {
      token: host1.accessToken,
    });
    assert.equal(accepted.status, 200);
    assert.equal(accepted.data.match.status, 'CLOSED');
    assert.equal(accepted.data.match.awayTeamId, 2);
    assert.equal(accepted.data.autoRejected.length, 1);
    assert.equal(accepted.data.autoRejected[0].challengerTeamId, 3);
    assert.equal(accepted.data.autoRejected[0].status, 'REJECTED');

    // 감사 로그에 AUTO_REJECT_CHALLENGE의 causeLogId가 연결되어 있는지 검증
    const m5After = await ctx.req('GET', '/api/matches/5');
    const autoRejLog = m5After.data.logs.find((l) => l.action === 'AUTO_REJECT_CHALLENGE');
    assert.ok(autoRejLog);
    assert.ok(autoRejLog.causeLogId > 0);

    // 2. 매치 #5 스코어 입력 완료 (홈 팀 #1 4 : 2 원정 팀 #2) -> 팀 #1 승리+1, 팀 #2 패배+1
    const t1Before = (await ctx.req('GET', '/api/teams/1')).data.team;
    const t2Before = (await ctx.req('GET', '/api/teams/2')).data.team;

    // [시간 규칙] 완료 처리는 경기 시작 이후 가능 -> 매치 #5 시작 시각으로 시계 이동 (더 이른 매치 #6도 이후 완료 가능)
    await ctx.setNowFromMatch(5, 0);

    const scored = await ctx.req('POST', '/api/matches/5/complete', {
      token: host1.accessToken,
      body: { scoreA: 4, scoreB: 2 },
    });
    assert.equal(scored.status, 200);
    assert.equal(scored.data.match.status, 'COMPLETED');
    assert.equal(scored.data.homeTeam.wins, t1Before.wins + 1);
    assert.equal(scored.data.awayTeam.losses, t2Before.losses + 1);

    // 3. 매치 #6(팀 #2 vs 팀 #3, CLOSED) 원정 노쇼 처리 -> 3:0 부전승 + 팀 #3 노쇼 카운트 1 증가
    const noShowBattle = await ctx.req('POST', '/api/matches/6/complete', {
      token: host2.accessToken,
      body: { awayNoShow: true },
    });
    assert.equal(noShowBattle.status, 200);
    assert.equal(noShowBattle.data.match.awayNoShow, true);
    assert.equal(noShowBattle.data.match.scoreA, 3);
    assert.equal(noShowBattle.data.match.scoreB, 0);
    assert.equal(noShowBattle.data.awayTeam.noShowCount, 1);

    // 4. 관리자(admin1)가 페널티 팀 #4 해제
    const resetTeam = await ctx.req('POST', '/api/teams/4/reset-penalty', {
      token: admin1.accessToken,
      body: { reason: '팀장 사과 및 소명 확인 후 페널티 해제' },
    });
    assert.equal(resetTeam.status, 200);
    assert.equal(resetTeam.data.team.noShowCount, 0);
    assert.equal(resetTeam.data.team.penaltyActive, false);
  } finally {
    await ctx.close();
  }
});

test('T15: 팀 대결 수락 중 AUTO_REJECT_CHALLENGE 실패 주입 시 전체 롤백 검증', async () => {
  const ctx = await startTestServer();
  try {
    const host1 = await ctx.login('host1');
    const m5Before = await ctx.req('GET', '/api/matches/5');
    const chTeam2 = m5Before.data.challenges.find((c) => c.challengerTeamId === 2);
    const logsBefore = m5Before.data.logs.length;

    ctx.db.exec(`
      CREATE TRIGGER fail_on_auto_reject_challenge
      BEFORE INSERT ON match_audit_logs
      WHEN NEW.action = 'AUTO_REJECT_CHALLENGE'
      BEGIN
        SELECT RAISE(ABORT, 'Injected failure during AUTO_REJECT_CHALLENGE');
      END;
    `);

    const failed = await ctx.req('POST', `/api/challenges/${chTeam2.id}/accept`, {
      token: host1.accessToken,
    });
    assert.equal(failed.status, 500);

    // 전체 롤백 검증: 매치 여전히 RECRUITING, awayTeamId null, 두 신청 모두 여전히 PENDING, 로그 수 불변!
    const m5After = await ctx.req('GET', '/api/matches/5');
    assert.equal(m5After.data.match.status, 'RECRUITING');
    assert.equal(m5After.data.match.awayTeamId, null);
    assert.equal(m5After.data.challenges.filter((c) => c.status === 'PENDING').length, 2);
    assert.equal(m5After.data.logs.length, logsBefore);
  } finally {
    await ctx.close();
  }
});

test('T16: 용병 이력서(FA 프로필) 등록·수정·일시중지 및 페널티 계정 공개 차단', async () => {
  const ctx = await startTestServer();
  try {
    const p1 = await ctx.login('player1');
    const p4 = await ctx.login('player4'); // 노쇼 페널티 제한 상태

    // 1. 페널티 계정 player4가 이력서 공개(OPEN) 등록 시도 -> 403 PENALTY_RESTRICTED
    const blocked = await ctx.req('PUT', '/api/profiles/me', {
      token: p4.accessToken,
      body: {
        sport: 'FUTSAL',
        position: 'DF',
        skillLevel: 'BEGINNER',
        preferredFoot: 'RIGHT',
        region: '전북대',
        availableTime: '주말 오후',
        bio: '페널티 상태이지만 이력서를 등록해보려고 합니다.',
        status: 'OPEN',
      },
    });
    assert.equal(blocked.status, 403);
    assert.equal(blocked.data.error.code, 'PENALTY_RESTRICTED');

    // 2. player1 이력서 수정 -> 목록 조회 필터링 확인
    const updated = await ctx.req('PUT', '/api/profiles/me', {
      token: p1.accessToken,
      body: {
        sport: 'SOCCER',
        position: 'FW',
        skillLevel: 'ADVANCED',
        preferredFoot: 'BOTH',
        region: '전주 월드컵경기장 인근',
        availableTime: '토요일 오전 08:00~12:00',
        bio: '양발 윙어 및 스트라이커 가능합니다. 풀타임 체력 자신 있습니다.',
        status: 'OPEN',
      },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.data.profile.sport, 'SOCCER');
    assert.equal(updated.data.profile.region, '전주 월드컵경기장 인근');

    const filtered = await ctx.req('GET', '/api/profiles?sport=SOCCER&position=FW');
    assert.equal(filtered.status, 200);
    assert.equal(filtered.data.profiles.length, 1);
    assert.equal(filtered.data.profiles[0].username, 'player1');

    // 3. player1 이력서 일시중지(PAUSED) -> 공개 목록에서 숨김 확인
    const paused = await ctx.req('PATCH', '/api/profiles/me/status', {
      token: p1.accessToken,
      body: { status: 'PAUSED' },
    });
    assert.equal(paused.status, 200);
    assert.equal(paused.data.profile.status, 'PAUSED');

    const afterPause = await ctx.req('GET', '/api/profiles?sport=SOCCER&position=FW');
    assert.equal(afterPause.data.profiles.length, 0);
  } finally {
    await ctx.close();
  }
});

test('T17: 스카우트 제안 발송(매치 초대·팀 영입), 권한·중복 차단 및 수락 시 자동 확정/합류', async () => {
  const ctx = await startTestServer();
  try {
    const host2 = await ctx.login('host2'); // 매치 #2, #3 호스트 & 팀 #2 팀장
    const p1 = await ctx.login('player1');  // 프로필 #1, 시드 제안 #1(팀 #2 영입) 대기 중
    const p3 = await ctx.login('player3');  // 프로필 #3

    // 1. 본인 프로필 셀프 스카우트 차단 -> 403 SELF_SCOUT_FORBIDDEN
    const selfOffer = await ctx.req('POST', '/api/profiles/1/offers', {
      token: p1.accessToken,
      body: { offerType: 'TEAM_INVITE', targetTeamId: 3, message: '내 프로필에 내가 제안 보내기' },
    });
    assert.equal(selfOffer.status, 403);
    assert.equal(selfOffer.data.error.code, 'SELF_SCOUT_FORBIDDEN');

    // 2. player1이 시드 스카우트 제안 #1 (덕진 유나이티드 팀 영입) 수락 -> 팀 #2 멤버 자동 합류!
    const teamAccept = await ctx.req('POST', '/api/scout-offers/1/accept', { token: p1.accessToken });
    assert.equal(teamAccept.status, 200);
    assert.equal(teamAccept.data.offer.status, 'ACCEPTED');
    assert.equal(teamAccept.data.team.id, 2);
    const t2Detail = await ctx.req('GET', '/api/teams/2');
    assert.ok(t2Detail.data.members.some((m) => m.userId === p1.user.id));

    // 3. host2가 player3(프로필 #3)에게 모집 중 매치 #3(농구)으로 용병 초대 발송
    const sentMatchOffer = await ctx.req('POST', '/api/profiles/3/offers', {
      token: host2.accessToken,
      body: {
        offerType: 'MATCH_INVITE',
        targetMatchId: 3,
        message: '주말 오전 농구 매치에 꼭 모시고 싶습니다!',
      },
    });
    assert.equal(sentMatchOffer.status, 201);
    const offerId = sentMatchOffer.data.offer.id;

    // 4. 동일 매치 중복 초대 차단 -> 409 DUPLICATE_OFFER
    const dupOffer = await ctx.req('POST', '/api/profiles/3/offers', {
      token: host2.accessToken,
      body: { offerType: 'MATCH_INVITE', targetMatchId: 3, message: '한 번 더 초대합니다!' },
    });
    assert.equal(dupOffer.status, 409);
    assert.equal(dupOffer.data.error.code, 'DUPLICATE_OFFER');

    // 5. 타인(player1)이 player3의 초대 수락 시도 -> 403
    const wrongAccept = await ctx.req('POST', `/api/scout-offers/${offerId}/accept`, { token: p1.accessToken });
    assert.equal(wrongAccept.status, 403);

    // 6. player3 본인이 매치 초대 수락 -> 매치 #3에 CONFIRMED 자동 확정 + confirmedCount 증가!
    const m3Before = (await ctx.req('GET', '/api/matches/3')).data.match;
    const accepted = await ctx.req('POST', `/api/scout-offers/${offerId}/accept`, { token: p3.accessToken });
    assert.equal(accepted.status, 200);
    assert.equal(accepted.data.offer.status, 'ACCEPTED');
    assert.equal(accepted.data.participation.status, 'CONFIRMED');
    assert.equal(accepted.data.match.confirmedCount, m3Before.confirmedCount + 1);
  } finally {
    await ctx.close();
  }
});

test('T18: 스카우트 매치 초대 수락 도중 오류 주입 시 제안·참가·정원 전체 롤백 검증', async () => {
  const ctx = await startTestServer();
  try {
    const host2 = await ctx.login('host2');
    const p3 = await ctx.login('player3');

    const sent = await ctx.req('POST', '/api/profiles/3/offers', {
      token: host2.accessToken,
      body: { offerType: 'MATCH_INVITE', targetMatchId: 3, message: '롤백 테스트용 매치 초대입니다.' },
    });
    const offerId = sent.data.offer.id;
    const m3Before = await ctx.req('GET', '/api/matches/3');

    ctx.db.exec(`
      CREATE TRIGGER fail_on_scout_join_log
      BEFORE INSERT ON match_audit_logs
      WHEN NEW.action = 'JOIN_CONFIRMED'
      BEGIN
        SELECT RAISE(ABORT, 'Injected failure during scout accept JOIN_CONFIRMED');
      END;
    `);

    const failed = await ctx.req('POST', `/api/scout-offers/${offerId}/accept`, { token: p3.accessToken });
    assert.equal(failed.status, 500);

    // 롤백 검증: 스카우트 제안 여전히 PENDING, 매치 #3 참가자 수·인원 불변!
    const received = await ctx.req('GET', '/api/scout-offers/received', { token: p3.accessToken });
    assert.equal(received.data.offers.find((o) => o.id === offerId).status, 'PENDING');
    const m3After = await ctx.req('GET', '/api/matches/3');
    assert.equal(m3After.data.match.confirmedCount, m3Before.data.match.confirmedCount);
    assert.equal(m3After.data.participations.length, m3Before.data.participations.length);
  } finally {
    await ctx.close();
  }
});

test('T19: 종목별 맞춤 포지션 검증 (농구 PG/C 허용·GK 거절, 풋살 PIVO 허용·PG 거절, 배드민턴 FRONT 허용)', async () => {
  const ctx = await startTestServer();
  try {
    const p1 = await ctx.login('player1');
    const p2 = await ctx.login('player2');

    // 1. 농구 매치 #3에 골키퍼(GK)로 참가 신청 -> 400 BAD_INPUT
    const badBball = await ctx.req('POST', '/api/matches/3/participations', {
      token: p1.accessToken,
      body: { position: 'GK' },
    });
    assert.equal(badBball.status, 400);

    // 2. 농구 매치 #3에 센터(C)로 참가 신청 -> 201 성공
    const okBball = await ctx.req('POST', '/api/matches/3/participations', {
      token: p1.accessToken,
      body: { position: 'C' },
    });
    assert.equal(okBball.status, 201);
    assert.equal(okBball.data.participation.position, 'C');

    // 3. 풋살 이력서에 농구 포지션(PG) 저장 시도 -> 400 BAD_INPUT
    const badFutsalProfile = await ctx.req('PUT', '/api/profiles/me', {
      token: p2.accessToken,
      body: {
        sport: 'FUTSAL',
        position: 'PG',
        skillLevel: 'INTERMEDIATE',
        preferredFoot: 'RIGHT',
        region: '전북대',
        availableTime: '평일 야간',
        bio: '풋살에 농구 포지션을 넣는 잘못된 요청 테스트입니다.',
      },
    });
    assert.equal(badFutsalProfile.status, 400);

    // 4. 배드민턴 이력서에 전위(FRONT) 저장 -> 200 성공
    const okBadmintonProfile = await ctx.req('PUT', '/api/profiles/me', {
      token: p2.accessToken,
      body: {
        sport: 'BADMINTON',
        position: 'FRONT',
        skillLevel: 'INTERMEDIATE',
        preferredFoot: 'RIGHT',
        region: '덕진구',
        availableTime: '주말 오전',
        bio: '배드민턴 복식 전위 네트 플레이 자신 있습니다!',
      },
    });
    assert.equal(okBadmintonProfile.status, 200);
    assert.equal(okBadmintonProfile.data.profile.position, 'FRONT');
  } finally {
    await ctx.close();
  }
});

test('T20: 초대 코드 합류 방식 친구 그룹(최대 3인), PARTY_FULL·페널티 차단, friendUsernames 거절 및 같은 팀 우선 배정', async () => {
  const ctx = await startTestServer();
  try {
    const host1 = await ctx.login('host1');
    const host2 = await ctx.login('host2');
    const p1 = await ctx.login('player1');
    const p2 = await ctx.login('player2');
    const p3 = await ctx.login('player3');
    const p4 = await ctx.login('player4'); // 페널티 제한 상태

    // 정원 6명 풋살 매치 개설
    const mRes = await ctx.req('POST', '/api/matches', {
      token: host1.accessToken,
      body: {
        title: '친구 동반 테스트 풋살',
        sport: 'FUTSAL',
        location: '전북대 대운동장',
        startTime: '2026-12-27T19:00',
        endTime: '2026-12-27T21:00',
        fee: 5000,
        maxPlayers: 6,
      },
    });
    const matchId = mRes.data.match.id;

    // 1. player1 혼자 신청 -> CONFIRMED + 초대 코드(partyCode) 발급, 응답 participations는 1개짜리 배열
    const soloJoin = await ctx.req('POST', `/api/matches/${matchId}/participations`, {
      token: p1.accessToken,
      body: { position: 'PIVO' },
    });
    assert.equal(soloJoin.status, 201);
    assert.equal(soloJoin.data.participations.length, 1);
    assert.equal(soloJoin.data.participation.status, 'CONFIRMED');
    const partyCode = soloJoin.data.partyCode;
    assert.match(partyCode, /^P-[A-Z0-9]{4}$/);
    assert.equal(soloJoin.data.participation.partyCode, partyCode);

    // 2. player2가 초대 코드로 직접 합류 (2인)
    const join2 = await ctx.req('POST', `/api/matches/${matchId}/participations`, {
      token: p2.accessToken,
      body: { position: 'ALA', partyCode },
    });
    assert.equal(join2.status, 201);
    assert.equal(join2.data.participation.partyCode, partyCode);

    // 3. 페널티 계정(player4)이 같은 초대 코드로 합류 시도 -> 403 PENALTY_RESTRICTED, 인원 불변
    //    (그룹에 자리가 남아 있을 때 시도해야 PARTY_FULL보다 페널티 검사가 먼저 드러난다)
    const penJoin = await ctx.req('POST', `/api/matches/${matchId}/participations`, {
      token: p4.accessToken,
      body: { position: 'FIXO', partyCode },
    });
    assert.equal(penJoin.status, 403);
    assert.equal(penJoin.data.error.code, 'PENALTY_RESTRICTED');
    assert.equal((await ctx.req('GET', `/api/matches/${matchId}`)).data.match.confirmedCount, 2);

    // 4. player3이 초대 코드로 합류 (총 3인) -> 성공
    const join3 = await ctx.req('POST', `/api/matches/${matchId}/participations`, {
      token: p3.accessToken,
      body: { position: 'GK', partyCode },
    });
    assert.equal(join3.status, 201);
    assert.equal(join3.data.participation.partyCode, partyCode);

    // 5. 4번째 사용자(host2)가 같은 partyCode로 합류 시도 -> 409 PARTY_FULL
    const partyFull = await ctx.req('POST', `/api/matches/${matchId}/participations`, {
      token: host2.accessToken,
      body: { position: 'ALA', partyCode },
    });
    assert.equal(partyFull.status, 409);
    assert.equal(partyFull.data.error.code, 'PARTY_FULL');

    // 6. friendUsernames로 다른 사용자를 직접 등록하려 하면 400 BAD_INPUT (비어 있지 않은 배열 / 배열이 아닌 값)
    for (const friendUsernames of [['member1'], 'member1']) {
      const friendReq = await ctx.req('POST', `/api/matches/${matchId}/participations`, {
        token: host2.accessToken,
        body: { position: 'ALA', friendUsernames },
      });
      assert.equal(friendReq.status, 400);
      assert.equal(friendReq.data.error.code, 'BAD_INPUT');
      assert.equal(friendReq.data.error.message, '친구는 초대 코드(partyCode)로 직접 합류해야 합니다.');
    }
    assert.equal((await ctx.req('GET', `/api/matches/${matchId}`)).data.match.confirmedCount, 3);

    // 7. 빈 배열은 허용: host2 혼자 신청, 새 플레이어 2명 더 신청(총 6명) 후 팀 배정 -> 3인 그룹 전원 같은 팀
    const host2Solo = await ctx.req('POST', `/api/matches/${matchId}/participations`, {
      token: host2.accessToken,
      body: { position: 'ALA', friendUsernames: [] },
    });
    assert.equal(host2Solo.status, 201);
    const u5 = await ctx.req('POST', '/api/auth/register', { body: { username: 'solo_a', name: '솔로A', password: 'Password123!', role: 'PLAYER', position: 'FIXO' } });
    const u6 = await ctx.req('POST', '/api/auth/register', { body: { username: 'solo_b', name: '솔로B', password: 'Password123!', role: 'PLAYER', position: 'GK' } });
    await ctx.req('POST', `/api/matches/${matchId}/participations`, { token: u5.data.accessToken, body: { position: 'FIXO' } });
    await ctx.req('POST', `/api/matches/${matchId}/participations`, { token: u6.data.accessToken, body: { position: 'GK' } });

    const assigned = await ctx.req('POST', `/api/matches/${matchId}/assign-teams`, { token: host1.accessToken });
    assert.equal(assigned.status, 200);
    assert.equal(assigned.data.teamACount, 3);
    assert.equal(assigned.data.teamBCount, 3);
    assert.equal(assigned.data.keptParties, 1);

    const partyMembers = assigned.data.participations.filter((p) => p.partyCode === partyCode);
    assert.equal(partyMembers.length, 3);
    assert.equal(new Set(partyMembers.map((p) => p.team)).size, 1, '동반 친구 3명은 전원 같은 팀이어야 합니다.');
  } finally {
    await ctx.close();
  }
});

test('T21: 초대 코드 합류 도중 감사 로그 오류 주입 시 참가·정원 롤백 검증', async () => {
  const ctx = await startTestServer();
  try {
    const p1 = await ctx.login('player1');
    const p3 = await ctx.login('player3');

    // 1. player1이 먼저 정상 신청해 초대 코드를 발급받는다
    const soloJoin = await ctx.req('POST', '/api/matches/3/participations', {
      token: p1.accessToken,
      body: { position: 'PG' },
    });
    assert.equal(soloJoin.status, 201);
    const partyCode = soloJoin.data.partyCode;
    const m3Before = await ctx.req('GET', '/api/matches/3');

    // 2. 그다음 JOIN_CONFIRMED 감사 로그 기록 실패 트리거 주입
    ctx.db.exec(`
      CREATE TRIGGER fail_on_party_join_audit
      BEFORE INSERT ON match_audit_logs
      WHEN NEW.action = 'JOIN_CONFIRMED'
      BEGIN
        SELECT RAISE(ABORT, 'Injected failure during party code join audit');
      END;
    `);

    // 3. player3이 초대 코드로 합류 -> 감사 로그 단계에서 실패해 500
    const failed = await ctx.req('POST', '/api/matches/3/participations', {
      token: p3.accessToken,
      body: { position: 'C', partyCode },
    });
    assert.equal(failed.status, 500);

    // 4. 롤백 검증: player3 참가 레코드가 남지 않고 매치 #3 참가 수·확정 인원 불변
    const m3After = await ctx.req('GET', '/api/matches/3');
    assert.equal(m3After.data.match.confirmedCount, m3Before.data.match.confirmedCount);
    assert.equal(m3After.data.participations.length, m3Before.data.participations.length);
    const p3Row = ctx.db
      .prepare('SELECT id FROM participations WHERE match_id = 3 AND user_id = ?')
      .get(p3.user.id);
    assert.equal(p3Row, undefined);
  } finally {
    await ctx.close();
  }
});

test('T22: 배포 환경 JWT_SECRET 필수·길이(32자+) 검사 및 프론트엔드 평문 비밀번호 미포함 검증', () => {
  // 1. 개발 모드에서는 JWT_SECRET 미설정이어도 통과
  assert.doesNotThrow(() => validateProductionConfig({ isProduction: false, hasJwtSecret: false, jwtSecret: '' }));

  // 2. 배포 모드에서 JWT_SECRET 미설정 또는 32자 미만이면 시작 차단
  assert.throws(
    () => validateProductionConfig({ isProduction: true, hasJwtSecret: false, jwtSecret: 'a'.repeat(40) }),
    /JWT_SECRET/
  );
  assert.throws(
    () => validateProductionConfig({ isProduction: true, hasJwtSecret: true, jwtSecret: 'too-short-secret' }),
    /JWT_SECRET/
  );

  // 3. 배포 모드에서 32자 이상 설정 시 통과
  assert.doesNotThrow(() =>
    validateProductionConfig({ isProduction: true, hasJwtSecret: true, jwtSecret: 'a'.repeat(32) })
  );

  // 4. 프론트엔드 HTML에 data-pass 평문 비밀번호 속성이 없는지 검증
  const indexHtmlPath = resolve(fileURLToPath(new URL('../public/index.html', import.meta.url)));
  const html = readFileSync(indexHtmlPath, 'utf8');
  assert.equal(html.includes('data-pass='), false, 'public/index.html에 평문 data-pass 속성이 남아 있으면 안 됩니다.');
});

test('T23: 경기 후 선수 평가(실력/매너 태그·한 줄 코멘트), POM 투표, 권한·중복 차단 및 매너 온도/스카우트 연동 검증', async () => {
  const ctx = await startTestServer();
  try {
    const p1 = await ctx.login('player1');
    const p2 = await ctx.login('player2');
    const p3 = await ctx.login('player3');
    const p4 = await ctx.login('player4');

    // 1. 미완료 매치(#1 FULL)에서 평가 시도 -> 409 INVALID_STATE
    const notCompleted = await ctx.req('POST', '/api/matches/1/reviews', {
      token: p1.accessToken,
      body: { revieweeId: p2.user.id, sentiment: 'GOOD', skillRating: 5, mannerTags: ['FAIR_PLAY'] },
    });
    assert.equal(notCompleted.status, 409);
    assert.equal(notCompleted.data.error.code, 'INVALID_STATE');

    // 2. 완료 매치(#7)에 미참가자(player4)가 평가/POM 투표 시도 -> 403
    const outsiderReview = await ctx.req('POST', '/api/matches/7/reviews', {
      token: p4.accessToken,
      body: { revieweeId: p1.user.id, sentiment: 'GOOD', skillRating: 5, mannerTags: ['FAIR_PLAY'] },
    });
    assert.equal(outsiderReview.status, 403);
    assert.equal(outsiderReview.data.error.code, 'NOT_ELIGIBLE_REVIEWER');

    const outsiderPom = await ctx.req('POST', '/api/matches/7/pom', {
      token: p4.accessToken,
      body: { nomineeId: p1.user.id },
    });
    assert.equal(outsiderPom.status, 403);
    assert.equal(outsiderPom.data.error.code, 'NOT_ELIGIBLE_VOTER');

    // 3. 셀프 평가 & 셀프 POM 투표 금지 -> 403
    const selfReview = await ctx.req('POST', '/api/matches/7/reviews', {
      token: p1.accessToken,
      body: { revieweeId: p1.user.id, sentiment: 'GOOD', skillRating: 5, mannerTags: ['FAIR_PLAY'] },
    });
    assert.equal(selfReview.status, 403);
    assert.equal(selfReview.data.error.code, 'SELF_REVIEW_FORBIDDEN');

    const selfPom = await ctx.req('POST', '/api/matches/7/pom', {
      token: p1.accessToken,
      body: { nomineeId: p1.user.id },
    });
    assert.equal(selfPom.status, 403);
    assert.equal(selfPom.data.error.code, 'SELF_VOTE_FORBIDDEN');

    // 4. 한 줄 코멘트 120자 초과 -> 400 BAD_INPUT
    const longComment = await ctx.req('POST', '/api/matches/7/reviews', {
      token: p1.accessToken,
      body: { revieweeId: p2.user.id, sentiment: 'GOOD', skillRating: 5, mannerTags: ['FAIR_PLAY'], comment: '가'.repeat(121) },
    });
    assert.equal(longComment.status, 400);

    // 5. 정상 긍정 평가 (player1 -> player2, 매너 태그 2개 + 실력 태그 1개 + 한 줄 코멘트) -> +0.8°C 반영
    const p2Before = (await ctx.req('GET', `/api/users/${p2.user.id}/reputation`)).data.reputation.mannerTemp;
    const goodRes = await ctx.req('POST', '/api/matches/7/reviews', {
      token: p1.accessToken,
      body: {
        revieweeId: p2.user.id,
        sentiment: 'GOOD',
        skillRating: 5,
        skillTags: ['PASS_SENSE'],
        mannerTags: ['MOOD_MAKER', 'FAIR_PLAY'],
        comment: '연계 패스가 정말 깔끔했고 끝까지 매너 있게 뛰어서 즐거웠습니다!',
      },
    });
    assert.equal(goodRes.status, 201);
    assert.equal(goodRes.data.tempDelta, 0.8);
    assert.equal(goodRes.data.reviewee.mannerTemp, Math.round((p2Before + 0.8) * 10) / 10);
    assert.equal(goodRes.data.review.comment, '연계 패스가 정말 깔끔했고 끝까지 매너 있게 뛰어서 즐거웠습니다!');

    // 6. 같은 상대 중복 평가 차단 -> 409 ALREADY_REVIEWED
    const dupReview = await ctx.req('POST', '/api/matches/7/reviews', {
      token: p1.accessToken,
      body: { revieweeId: p2.user.id, sentiment: 'GOOD', skillRating: 5, mannerTags: ['FAIR_PLAY'] },
    });
    assert.equal(dupReview.status, 409);
    assert.equal(dupReview.data.error.code, 'ALREADY_REVIEWED');

    // 7. 비매너 피드백 (player1 -> player3, BAD + ROUGH_PLAY) -> -1.5°C 반영
    const p3Before = (await ctx.req('GET', `/api/users/${p3.user.id}/reputation`)).data.reputation.mannerTemp;
    const badRes = await ctx.req('POST', '/api/matches/7/reviews', {
      token: p1.accessToken,
      body: {
        revieweeId: p3.user.id,
        sentiment: 'BAD',
        skillRating: 2,
        mannerTags: ['ROUGH_PLAY'],
        comment: '경합 시 조금만 더 조심해 주시면 좋겠습니다.',
      },
    });
    assert.equal(badRes.status, 201);
    assert.equal(badRes.data.tempDelta, -1.5);
    assert.equal(badRes.data.reviewee.mannerTemp, Math.round((p3Before - 1.5) * 10) / 10);

    // 8. POM 투표 (player1 -> player2) -> +0.8°C 반영 + 중복 투표 409 차단
    const pomRes = await ctx.req('POST', '/api/matches/7/pom', {
      token: p1.accessToken,
      body: { nomineeId: p2.user.id },
    });
    assert.equal(pomRes.status, 201);
    assert.equal(pomRes.data.nominee.mannerTemp, Math.round((p2Before + 1.6) * 10) / 10);
    assert.equal(pomRes.data.pomSummary.totalVotes, 2);

    const dupPom = await ctx.req('POST', '/api/matches/7/pom', {
      token: p1.accessToken,
      body: { nomineeId: p3.user.id },
    });
    assert.equal(dupPom.status, 409);
    assert.equal(dupPom.data.error.code, 'ALREADY_VOTED_POM');

    // 9. FA 스카우트 프로필 & 개인 평판 API에 매너 온도·칭찬 태그·POM 반영 확인
    const rep2 = await ctx.req('GET', `/api/users/${p2.user.id}/reputation`);
    assert.equal(rep2.status, 200);
    assert.equal(rep2.data.reputation.pomCount, 1);
    assert.ok(rep2.data.reputation.recentReviews.some((r) => r.comment.includes('연계 패스')));

    const profilesRes = await ctx.req('GET', '/api/profiles');
    const p2Profile = profilesRes.data.profiles.find((pr) => pr.userId === p2.user.id);
    assert.ok(p2Profile);
    assert.equal(p2Profile.mannerTemp, Math.round((p2Before + 1.6) * 10) / 10);
    assert.equal(p2Profile.pomCount, 1);
  } finally {
    await ctx.close();
  }
});

test('T24: 선수 평가·POM 투표 도중 감사 로그 오류 주입 시 리뷰·투표·매너 온도 전체 롤백 검증', async () => {
  const ctx = await startTestServer();
  try {
    const p1 = await ctx.login('player1');
    const p2 = await ctx.login('player2');
    const p2Before = (await ctx.req('GET', `/api/users/${p2.user.id}/reputation`)).data.reputation.mannerTemp;
    const reviewsBefore = (await ctx.req('GET', '/api/matches/7/reviews')).data.reviews.length;

    ctx.db.exec(`
      CREATE TRIGGER fail_on_review_and_pom_log
      BEFORE INSERT ON match_audit_logs
      WHEN NEW.action IN ('SUBMIT_REVIEW', 'VOTE_POM')
      BEGIN
        SELECT RAISE(ABORT, 'Injected failure during review/pom audit');
      END;
    `);

    const failedReview = await ctx.req('POST', '/api/matches/7/reviews', {
      token: p1.accessToken,
      body: { revieweeId: p2.user.id, sentiment: 'GOOD', skillRating: 5, mannerTags: ['FAIR_PLAY'], comment: '롤백 테스트' },
    });
    assert.equal(failedReview.status, 500);

    const failedPom = await ctx.req('POST', '/api/matches/7/pom', {
      token: p1.accessToken,
      body: { nomineeId: p2.user.id },
    });
    assert.equal(failedPom.status, 500);

    // 롤백 검증: 매너 온도, 리뷰 개수, POM 투표 수 모두 원상 유지!
    const p2After = (await ctx.req('GET', `/api/users/${p2.user.id}/reputation`)).data.reputation.mannerTemp;
    const reviewsAfter = (await ctx.req('GET', '/api/matches/7/reviews')).data;
    assert.equal(p2After, p2Before);
    assert.equal(reviewsAfter.reviews.length, reviewsBefore);
    assert.equal(reviewsAfter.pomSummary.totalVotes, 1);
  } finally {
    await ctx.close();
  }
});

test('T25: 통합 일정 API(/api/schedule/mine) — 용병 참가·호스트 운영·소속 팀 대결 통합 및 미평가 카운트 검증', async () => {
  const ctx = await startTestServer();
  try {
    // 1. 비로그인 호출 차단 -> 401
    const unauth = await ctx.req('GET', '/api/schedule/mine');
    assert.equal(unauth.status, 401);

    // 2. player1: 용병 참가(#1, #4, #7) + 소속 팀 대결(#5, #6) 모두 통합 조회 & 완료 매치 #7 미평가 인원(2명) 확인
    const p1 = await ctx.login('player1');
    const p1Sched = await ctx.req('GET', '/api/schedule/mine', { token: p1.accessToken });
    assert.equal(p1Sched.status, 200);
    const p1Items = p1Sched.data.items;
    assert.ok(p1Items.some((i) => i.matchId === 1 && i.relation === 'PARTICIPANT' && i.participationStatus === 'CONFIRMED'));
    assert.ok(p1Items.some((i) => i.matchId === 6 && i.relation === 'TEAM_BATTLE'));
    const m7Item = p1Items.find((i) => i.matchId === 7);
    assert.ok(m7Item);
    assert.equal(m7Item.canReview, true);
    assert.equal(m7Item.unreviewedCount, 2);

    // 3. host1: 본인이 개설한 용병·팀 대결 매치(#1, #4, #5, #7)가 HOST 일정으로 조회되는지 확인
    const host1 = await ctx.login('host1');
    const h1Sched = await ctx.req('GET', '/api/schedule/mine', { token: host1.accessToken });
    assert.equal(h1Sched.status, 200);
    const h1Items = h1Sched.data.items;
    assert.ok(h1Items.some((i) => i.matchId === 1 && i.relation === 'HOST'));
    assert.ok(h1Items.some((i) => i.matchId === 5 && i.relation === 'HOST'));
    const h1M7 = h1Items.find((i) => i.matchId === 7);
    assert.ok(h1M7);
    assert.equal(h1M7.canReview, true);
    assert.equal(h1M7.unreviewedCount, 2); // player2는 이미 시드에서 평가, player1·player3 2명 남음
  } finally {
    await ctx.close();
  }
});

test('T26: 종목이 일치하는 팀 기준 팀 대결 최소 로스터 인원 검사 (풋살 5명·축구 9명·배드민턴 2명) 및 수락 시점 재검사', async () => {
  const ctx = await startTestServer();
  try {
    const p2 = await ctx.login('player2');
    const host1 = await ctx.login('host1'); // 팀 #1 (5명)

    // 1. 1인 신생 풋살 팀 창단 -> 5명 미만이라 풋살 팀 대결 개설 & 대결 신청 모두 409 INSUFFICIENT_TEAM_MEMBERS 차단
    const newTeamRes = await ctx.req('POST', '/api/teams', {
      token: p2.accessToken,
      body: { name: '신생 1인 풋살팀', sport: 'FUTSAL', skillLevel: 'BEGINNER' },
    });
    assert.equal(newTeamRes.status, 201);
    const smallTeamId = newTeamRes.data.team.id;

    const failCreateFutsal = await ctx.req('POST', '/api/matches', {
      token: p2.accessToken,
      body: {
        matchType: 'TEAM_BATTLE',
        homeTeamId: smallTeamId,
        title: '인원 부족 풋살 대결',
        sport: 'FUTSAL',
        location: '전북대 구장',
        startTime: '2026-12-26T19:00',
        endTime: '2026-12-26T21:00',
        fee: 20000,
        maxPlayers: 10,
      },
    });
    assert.equal(failCreateFutsal.status, 409);
    assert.equal(failCreateFutsal.data.error.code, 'INSUFFICIENT_TEAM_MEMBERS');

    const failChallengeFutsal = await ctx.req('POST', '/api/matches/5/challenges', {
      token: p2.accessToken,
      body: { challengerTeamId: smallTeamId, message: '1명이지만 5:5 대결 신청합니다!' },
    });
    assert.equal(failChallengeFutsal.status, 409);
    assert.equal(failChallengeFutsal.data.error.code, 'INSUFFICIENT_TEAM_MEMBERS');

    // 2. 축구 팀 대결은 9명 이상 필수 -> SOCCER 팀을 새로 만들어 5명을 채워도 축구 대결 개설 시 409 INSUFFICIENT_TEAM_MEMBERS 차단!
    const soccerTeamRes = await ctx.req('POST', '/api/teams', {
      token: host1.accessToken,
      body: { name: '전북대 불꽃 축구단', sport: 'SOCCER', skillLevel: 'INTERMEDIATE' },
    });
    assert.equal(soccerTeamRes.status, 201);
    const soccerTeamId = soccerTeamRes.data.team.id;
    for (const username of ['player1', 'player2', 'member1', 'member2']) {
      const member = await ctx.login(username);
      const joined = await ctx.req('POST', `/api/teams/${soccerTeamId}/join`, { token: member.accessToken });
      assert.equal(joined.status, 201);
    }

    const failCreateSoccer = await ctx.req('POST', '/api/matches', {
      token: host1.accessToken,
      body: {
        matchType: 'TEAM_BATTLE',
        homeTeamId: soccerTeamId,
        title: '5명 축구팀의 축구 대결 시도',
        sport: 'SOCCER',
        location: '전북대 대운동장',
        startTime: '2026-12-27T14:00',
        endTime: '2026-12-27T16:00',
        fee: 30000,
        maxPlayers: 18,
      },
    });
    assert.equal(failCreateSoccer.status, 409);
    assert.equal(failCreateSoccer.data.error.code, 'INSUFFICIENT_TEAM_MEMBERS');

    // 3. 배드민턴(최소 2명)은 BADMINTON 팀을 새로 만들어 팀원 1명 추가해 2명이 되면 대결 개설 성공!
    const badmintonTeamRes = await ctx.req('POST', '/api/teams', {
      token: p2.accessToken,
      body: { name: '덕진 셔틀콕 듀오', sport: 'BADMINTON', skillLevel: 'BEGINNER' },
    });
    assert.equal(badmintonTeamRes.status, 201);
    const badmintonTeamId = badmintonTeamRes.data.team.id;
    const p3 = await ctx.login('player3');
    await ctx.req('POST', `/api/teams/${badmintonTeamId}/join`, { token: p3.accessToken });
    const okBadminton = await ctx.req('POST', '/api/matches', {
      token: p2.accessToken,
      body: {
        matchType: 'TEAM_BATTLE',
        homeTeamId: badmintonTeamId,
        title: '2vs2 배드민턴 팀 대결',
        sport: 'BADMINTON',
        location: '덕진 실내 배드민턴장',
        startTime: '2026-12-28T19:00',
        endTime: '2026-12-28T21:00',
        fee: 10000,
        maxPlayers: 4,
      },
    });
    assert.equal(okBadminton.status, 201);

    // 4. 수락 시점 재검사: 팀 #2 멤버 1명이 탈퇴해 4명이 되면 매치 #5(풋살) 대결 수락이 409 INSUFFICIENT_TEAM_MEMBERS로 차단!
    const m3User = await ctx.login('member3');
    const leftRes = await ctx.req('POST', '/api/teams/2/leave', { token: m3User.accessToken });
    assert.equal(leftRes.status, 200);
    assert.equal(leftRes.data.team.memberCount, 4);

    const m5 = await ctx.req('GET', '/api/matches/5');
    const chTeam2 = m5.data.challenges.find((c) => c.challengerTeamId === 2);
    const failAccept = await ctx.req('POST', `/api/challenges/${chTeam2.id}/accept`, { token: host1.accessToken });
    assert.equal(failAccept.status, 409);
    assert.equal(failAccept.data.error.code, 'INSUFFICIENT_TEAM_MEMBERS');
  } finally {
    await ctx.close();
  }
});

test('T27: 팀 대결(TEAM_BATTLE) 완료 후 소속 멤버 간 선수 평가·POM 투표, 제3자 403 차단 및 부전승 평가 차단', async () => {
  const ctx = await startTestServer();
  try {
    const host2 = await ctx.login('host2'); // 매치 #6(팀 #2 vs 팀 #3) 홈 팀장
    const player1 = await ctx.login('player1'); // 팀 #3(원정) 팀장
    const player2 = await ctx.login('player2'); // 미소속 제3자
    const host1 = await ctx.login('host1'); // 매치 #5 홈 팀장

    // [시간 규칙] 완료 처리는 경기 시작 이후 가능 -> 매치 #6 시작 시각으로 시계 이동
    await ctx.setNowFromMatch(6, 0);

    // 1. 매치 #6(팀 대결, CLOSED)을 4:2 정상 스코어로 완료
    const compRes = await ctx.req('POST', '/api/matches/6/complete', {
      token: host2.accessToken,
      body: { scoreA: 4, scoreB: 2 },
    });
    assert.equal(compRes.status, 200);
    assert.equal(compRes.data.match.status, 'COMPLETED');

    // 2. 원정 팀 멤버(player1)가 홈 팀장(host2)에게 선수 평가 & POM 투표 성공
    const revOk = await ctx.req('POST', '/api/matches/6/reviews', {
      token: player1.accessToken,
      body: {
        revieweeId: host2.user.id,
        sentiment: 'GOOD',
        skillRating: 5,
        skillTags: ['PASS_SENSE'],
        mannerTags: ['FAIR_PLAY'],
        comment: '깔끔한 팀 대결이었습니다! 다음에도 같이 차요.',
      },
    });
    assert.equal(revOk.status, 201);
    assert.ok(revOk.data.tempDelta > 0);

    const pomOk = await ctx.req('POST', '/api/matches/6/pom', {
      token: player1.accessToken,
      body: { nomineeId: host2.user.id },
    });
    assert.equal(pomOk.status, 201);
    assert.equal(pomOk.data.pomSummary.totalVotes, 1);

    // 3. 경기에 출전하지 않은 제3자(host1 — 팀 #1 소속)는 403 NOT_ELIGIBLE_REVIEWER / NOT_ELIGIBLE_VOTER 차단
    const revForbidden = await ctx.req('POST', '/api/matches/6/reviews', {
      token: host1.accessToken,
      body: { revieweeId: host2.user.id, sentiment: 'GOOD', skillRating: 5, mannerTags: ['FAIR_PLAY'] },
    });
    assert.equal(revForbidden.status, 403);
    assert.equal(revForbidden.data.error.code, 'NOT_ELIGIBLE_REVIEWER');

    const pomForbidden = await ctx.req('POST', '/api/matches/6/pom', {
      token: host1.accessToken,
      body: { nomineeId: host2.user.id },
    });
    assert.equal(pomForbidden.status, 403);
    assert.equal(pomForbidden.data.error.code, 'NOT_ELIGIBLE_VOTER');

    // 4. player1의 통합 일정에서도 매치 #6이 평가 가능(canReview: true)으로 표시되는지 확인
    const sched = await ctx.req('GET', '/api/schedule/mine', { token: player1.accessToken });
    const m6Sched = sched.data.items.find((i) => i.matchId === 6);
    assert.ok(m6Sched);
    assert.equal(m6Sched.canReview, true);
    assert.ok(m6Sched.unreviewedCount >= 1);

    // 5. 원정 노쇼 부전승 경기에서는 평가·POM 투표가 409 FORFEIT_NO_REVIEW로 차단됨
    const m5 = await ctx.req('GET', '/api/matches/5');
    const chTeam2 = m5.data.challenges.find((c) => c.challengerTeamId === 2);
    await ctx.req('POST', `/api/challenges/${chTeam2.id}/accept`, { token: host1.accessToken });
    // [시간 규칙] 수락은 시작 전(현재 매치 #6 시각), 완료는 시작 이후 -> 매치 #5 시작 시각으로 시계 이동
    await ctx.setNowFromMatch(5, 0);
    const forfeitRes = await ctx.req('POST', '/api/matches/5/complete', {
      token: host1.accessToken,
      body: { awayNoShow: true },
    });
    assert.equal(forfeitRes.status, 200);

    const revForfeit = await ctx.req('POST', '/api/matches/5/reviews', {
      token: host1.accessToken,
      body: { revieweeId: host2.user.id, sentiment: 'GOOD', skillRating: 4, mannerTags: ['FAIR_PLAY'] },
    });
    assert.equal(revForfeit.status, 409);
    assert.equal(revForfeit.data.error.code, 'FORFEIT_NO_REVIEW');
  } finally {
    await ctx.close();
  }
});

test('T28: 인앱 알림 센터(/api/notifications), 팀 로스터 상세(/api/teams/:id) 및 선수 평판 프로필 조회 검증', async () => {
  const ctx = await startTestServer();
  try {
    const host1 = await ctx.login('host1');
    const player1 = await ctx.login('player1');
    const player3 = await ctx.login('player3');

    // 1. host1 알림 센터에 매치 #5의 대기 중 대결 신청(PENDING_CHALLENGE) 2건이 잡혀야 함
    const hostNotifs = await ctx.req('GET', '/api/notifications', { token: host1.accessToken });
    assert.equal(hostNotifs.status, 200);
    const challengeNotifs = hostNotifs.data.items.filter((i) => i.type === 'PENDING_CHALLENGE');
    assert.equal(challengeNotifs.length, 2);
    assert.ok(hostNotifs.data.actionableCount >= 2);

    // 2. player1이 매치 #1을 취소하면 대기자 player3가 자동 승급되고, player3 알림에 AUTO_PROMOTED + 완료 매치 미평가 알림 포함
    const p1Parts = await ctx.req('GET', '/api/participations/mine', { token: player1.accessToken });
    const m1Part = p1Parts.data.participations.find((p) => p.matchId === 1);
    await ctx.req('POST', `/api/participations/${m1Part.id}/cancel`, { token: player1.accessToken });

    const p3Notifs = await ctx.req('GET', '/api/notifications', { token: player3.accessToken });
    assert.equal(p3Notifs.status, 200);
    assert.ok(p3Notifs.data.items.some((i) => i.type === 'AUTO_PROMOTED'));

    // 3. 팀 상세(/api/teams/2)에 5명 로스터 + 매너 온도 + 최소 인원 충족 정보 + 최근 팀 대결이 함께 내려오는지 검증
    const teamDetail = await ctx.req('GET', '/api/teams/2', { token: player1.accessToken });
    assert.equal(teamDetail.status, 200);
    assert.equal(teamDetail.data.members.length, 5);
    assert.equal(teamDetail.data.minRosterRequired, 5);
    assert.equal(teamDetail.data.rosterReady, true);
    assert.ok(teamDetail.data.members.every((m) => typeof m.mannerTemp === 'number' && m.mannerGrade?.label));
    assert.ok(Array.isArray(teamDetail.data.recentMatches) && teamDetail.data.recentMatches.length >= 1);

    // 4. 선수 매너 평판 API(/api/users/:id/reputation)에 role, position, mannerTemp가 포함되는지 검증
    const repRes = await ctx.req('GET', `/api/users/${player1.user.id}/reputation`);
    assert.equal(repRes.status, 200);
    assert.equal(repRes.data.reputation.username, 'player1');
    assert.ok(repRes.data.reputation.role);
    assert.ok(repRes.data.reputation.position);
    assert.ok(typeof repRes.data.reputation.mannerTemp === 'number');
  } finally {
    await ctx.close();
  }
});

test('T29: 외부 날씨 API 프록시(/api/matches/:id/weather) 정상 매핑·TTL 캐시·장애 격리(Fallback) 및 구장 검색 검증', async () => {
  let fetchCallCount = 0;
  let shouldFailFetch = false;
  // 목 데이터의 시간대는 API로 읽은 매치 #1 시작 시각 기준으로 만든다 (시드 날짜가 바뀌어도 동작)
  let m1StartMs = null;
  const m1HourAt = (offsetHours) => epochMsToKst(m1StartMs + offsetHours * 60 * 60 * 1000);

  const mockFetch = async (url) => {
    fetchCallCount += 1;
    if (shouldFailFetch) {
      throw new Error('SIMULATED_NETWORK_DOWN');
    }
    if (url.includes('api.open-meteo.com')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          hourly: {
            time: [m1HourAt(-1), m1HourAt(0), m1HourAt(1)],
            temperature_2m: [4.2, 3.5, 2.8],
            apparent_temperature: [1.5, 0.9, 0.2],
            precipitation_probability: [20, 75, 40],
            precipitation: [0, 1.8, 0.2],
            weather_code: [2, 61, 3],
            wind_speed_10m: [8.4, 12.6, 10.1],
          },
        }),
      };
    }
    if (url.includes('air-quality-api.open-meteo.com')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          hourly: {
            time: [m1HourAt(0)],
            pm2_5: [14],
          },
        }),
      };
    }
    return { ok: true, status: 200, json: async () => [] };
  };

  const ctx = await startTestServer(':memory:', {
    externalApiOptions: {
      fetchImpl: mockFetch,
      // 날씨 시계: 매치 #1 시작 2일 전 (예보 범위 -2~+15일 안). 시드 날짜가 바뀌어도 동작하도록 #1 시각 기준으로 정한다.
      // 5단계 장애 Fallback 검증을 위해 매치 #3도 이 시계의 예보 범위 안에 있어야 한다.
      nowFn: () => new Date(m1StartMs - 2 * 24 * 60 * 60 * 1000),
      cacheTtlMs: 30 * 60 * 1000,
    },
  });

  try {
    // 1. 매치 상세에 venueGeo 좌표·길찾기 링크가 포함되는지 확인
    const detail = await ctx.req('GET', '/api/matches/1');
    assert.equal(detail.status, 200);
    m1StartMs = kstToEpochMs(detail.data.match.startTime);
    assert.equal(detail.data.venueGeo.indoor, false);
    assert.ok(detail.data.venueGeo.lat > 35 && detail.data.venueGeo.lng > 127);
    assert.ok(detail.data.venueGeo.kakaoMapUrl.includes('map.kakao.com'));

    // 2. 야외 매치 #1 날씨 조회 -> 강수확률 75% + WMO 61(비) -> 우천 주의 배지
    const w1 = await ctx.req('GET', '/api/matches/1/weather');
    assert.equal(w1.status, 200);
    assert.equal(w1.data.source, 'open-meteo');
    assert.equal(w1.data.cached, false);
    assert.equal(w1.data.forecast.tempC, 3.5);
    assert.equal(w1.data.forecast.rainProb, 75);
    assert.equal(w1.data.advisory.level, 'warn');
    assert.equal(w1.data.advisory.badge, '우천 주의');
    const callsAfterFirst = fetchCallCount;
    assert.ok(callsAfterFirst >= 1);

    // 3. 동일 매치 재조회 시 TTL 캐시 히트 (외부 API 추가 호출 없음!)
    const w1Cached = await ctx.req('GET', '/api/matches/1/weather');
    assert.equal(w1Cached.status, 200);
    assert.equal(w1Cached.data.cached, true);
    assert.equal(fetchCallCount, callsAfterFirst);

    // 4. 실내 구장 매치 #2 날씨 조회 -> 실내 구장 우천 무관 판정
    const w2 = await ctx.req('GET', '/api/matches/2/weather');
    assert.equal(w2.status, 200);
    assert.equal(w2.data.venue.indoor, true);
    assert.equal(w2.data.advisory.level, 'safe');
    assert.ok(w2.data.advisory.badge.includes('실내 구장'));

    // 5. 외부 API 장애 시에도 500 오류 없이 200 OK Fallback 응답 (장애 격리)
    shouldFailFetch = true;
    const w3Fallback = await ctx.req('GET', '/api/matches/3/weather');
    assert.equal(w3Fallback.status, 200);
    assert.equal(w3Fallback.data.source, 'fallback');
    assert.equal(w3Fallback.data.forecast, null);
    assert.equal(w3Fallback.data.errorReason, 'SIMULATED_NETWORK_DOWN');

    // 6. 구장 검색 API(/api/venues/search) 전주 프리셋 검색 확인
    const venues = await ctx.req('GET', '/api/venues/search?q=전북대');
    assert.equal(venues.status, 200);
    assert.ok(venues.data.results.length >= 2);
    assert.ok(venues.data.results.some((v) => v.name.includes('전북대')));
  } finally {
    await ctx.close();
  }
});

test('T30: 홈 화면용 주간·현재 날씨 프록시(/api/weather/forecast) 정상 매핑, TTL 캐시 히트 및 Fallback 격리 검증', async () => {
  let calls = 0;
  let failMode = false;

  const mockFetch = async (url) => {
    calls += 1;
    if (failMode) throw new Error('FORECAST_TIMEOUT');
    if (url.includes('air-quality-api.open-meteo.com')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ current: { pm2_5: 12 } }),
      };
    }
    if (url.includes('api.open-meteo.com')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          current: {
            temperature_2m: 4.3,
            apparent_temperature: 1.8,
            weather_code: 2,
            wind_speed_10m: 7.5,
            precipitation: 0,
          },
          daily: {
            time: ['2026-12-10', '2026-12-11', '2026-12-12'],
            weather_code: [2, 61, 0],
            temperature_2m_max: [7.4, 6.2, 8.9],
            temperature_2m_min: [-1.2, 1.1, -2.0],
            precipitation_probability_max: [15, 80, 5],
          },
        }),
      };
    }
    return { ok: true, status: 200, json: async () => ({}) };
  };

  const ctx = await startTestServer(':memory:', {
    externalApiOptions: {
      fetchImpl: mockFetch,
      nowFn: () => new Date('2026-12-10T06:00:00Z'),
      cacheTtlMs: 30 * 60 * 1000,
    },
  });

  try {
    // 1. 정상 조회: 현재 날씨 + 초미세먼지 + 3일 일별 요약(12/11 우천 판정)
    const r1 = await ctx.req('GET', '/api/weather/forecast');
    assert.equal(r1.status, 200);
    assert.equal(r1.data.source, 'open-meteo');
    assert.equal(r1.data.cached, false);
    assert.equal(r1.data.current.tempC, 4.3);
    assert.equal(r1.data.current.dust.grade, '좋음');
    assert.equal(r1.data.daily['2026-12-11'].rainy, true);
    assert.equal(r1.data.daily['2026-12-11'].rainProb, 80);
    assert.equal(r1.data.daily['2026-12-12'].rainy, false);
    const firstCalls = calls;
    assert.equal(firstCalls, 2);

    // 2. 재조회 시 TTL 캐시 히트 (외부 호출 증가 0)
    const r2 = await ctx.req('GET', '/api/weather/forecast');
    assert.equal(r2.status, 200);
    assert.equal(r2.data.cached, true);
    assert.equal(calls, firstCalls);
  } finally {
    await ctx.close();
  }

  // 3. 외부 API 장애 시 200 OK Fallback 응답 (홈 로딩 차단 없음)
  failMode = true;
  const ctxFail = await startTestServer(':memory:', {
    externalApiOptions: { fetchImpl: mockFetch },
  });
  try {
    const rFail = await ctxFail.req('GET', '/api/weather/forecast');
    assert.equal(rFail.status, 200);
    assert.equal(rFail.data.source, 'fallback');
    assert.equal(rFail.data.current, null);
    assert.equal(rFail.data.errorReason, 'FORECAST_TIMEOUT');
  } finally {
    await ctxFail.close();
  }
});

test('T31: 종목(sport) 일관성 — 팀 종목과 다른 대결 개설·신청 409 SPORT_MISMATCH, 참가자 있는 매치 종목 변경 409 SPORT_CHANGE_FORBIDDEN', async () => {
  const ctx = await startTestServer();
  try {
    const host1 = await ctx.login('host1'); // 팀 #1 "전북대 불꽃 FC"(FUTSAL, 5명) 팀장
    const host2 = await ctx.login('host2');
    const p3 = await ctx.login('player3');
    const matchCountBefore = ctx.db.prepare('SELECT COUNT(*) AS n FROM matches').get().n;

    // 1. 풋살팀(#1, 5명)으로 배드민턴 대결 개설 -> 인원(배드민턴 최소 2명)은 충분해도 409 SPORT_MISMATCH, 매치 미생성
    const mismatchCreate = await ctx.req('POST', '/api/matches', {
      token: host1.accessToken,
      body: {
        matchType: 'TEAM_BATTLE',
        homeTeamId: 1,
        title: '풋살팀의 배드민턴 대결 시도',
        sport: 'BADMINTON',
        location: '덕진 실내 배드민턴장',
        startTime: '2026-12-29T19:00',
        endTime: '2026-12-29T21:00',
        fee: 10000,
        maxPlayers: 4,
      },
    });
    assert.equal(mismatchCreate.status, 409);
    assert.equal(mismatchCreate.data.error.code, 'SPORT_MISMATCH');
    assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM matches').get().n, matchCountBefore);

    // 2. 1인 배드민턴 팀이 풋살 대결(매치 #5)에 신청 -> 최소 로스터 검사보다 먼저 409 SPORT_MISMATCH, 신청 미기록
    const badmintonTeamRes = await ctx.req('POST', '/api/teams', {
      token: p3.accessToken,
      body: { name: '하늘 배드민턴', sport: 'BADMINTON', skillLevel: 'ADVANCED' },
    });
    assert.equal(badmintonTeamRes.status, 201);
    const challengesBefore = (await ctx.req('GET', '/api/matches/5')).data.challenges.length;
    const mismatchChallenge = await ctx.req('POST', '/api/matches/5/challenges', {
      token: p3.accessToken,
      body: { challengerTeamId: badmintonTeamRes.data.team.id, message: '배드민턴 팀이지만 도전합니다!' },
    });
    assert.equal(mismatchChallenge.status, 409);
    assert.equal(mismatchChallenge.data.error.code, 'SPORT_MISMATCH');
    assert.equal((await ctx.req('GET', '/api/matches/5')).data.challenges.length, challengesBefore);

    // 3. 참가자(player2 확정)가 있는 용병 농구 매치(#3) 종목 변경 -> 409 SPORT_CHANGE_FORBIDDEN, DB 값 유지
    const changeWithParticipants = await ctx.req('PATCH', '/api/matches/3', {
      token: host2.accessToken,
      body: { sport: 'FUTSAL' },
    });
    assert.equal(changeWithParticipants.status, 409);
    assert.equal(changeWithParticipants.data.error.code, 'SPORT_CHANGE_FORBIDDEN');
    assert.equal(ctx.db.prepare('SELECT sport FROM matches WHERE id = 3').get().sport, 'BASKETBALL');

    //    같은 종목 값(소문자 포함)을 다시 보내는 것은 변경으로 보지 않음 -> 200
    const sameSport = await ctx.req('PATCH', '/api/matches/3', {
      token: host2.accessToken,
      body: { sport: 'basketball', description: '종목은 그대로, 설명만 수정합니다.' },
    });
    assert.equal(sameSport.status, 200);

    //    팀 대결 매치(#5)는 참가자가 없어도 홈 팀 종목에 고정 -> 409 SPORT_CHANGE_FORBIDDEN
    const changeTeamBattle = await ctx.req('PATCH', '/api/matches/5', {
      token: host1.accessToken,
      body: { sport: 'BADMINTON' },
    });
    assert.equal(changeTeamBattle.status, 409);
    assert.equal(changeTeamBattle.data.error.code, 'SPORT_CHANGE_FORBIDDEN');
    assert.equal(ctx.db.prepare('SELECT sport FROM matches WHERE id = 5').get().sport, 'FUTSAL');

    // 4. 참가자가 없는 용병 매치 종목 변경 -> 200, DB 반영
    const freshMatch = await ctx.req('POST', '/api/matches', {
      token: host1.accessToken,
      body: {
        title: '종목 변경 테스트 용병 매치',
        sport: 'FUTSAL',
        location: '전북대 대운동장',
        startTime: '2026-12-30T19:00',
        endTime: '2026-12-30T21:00',
        fee: 5000,
        maxPlayers: 10,
      },
    });
    assert.equal(freshMatch.status, 201);
    const freshId = freshMatch.data.match.id;
    const changeEmpty = await ctx.req('PATCH', `/api/matches/${freshId}`, {
      token: host1.accessToken,
      body: { sport: 'BASKETBALL' },
    });
    assert.equal(changeEmpty.status, 200);
    assert.equal(changeEmpty.data.match.sport, 'BASKETBALL');
    assert.equal(ctx.db.prepare('SELECT sport FROM matches WHERE id = ?').get(freshId).sport, 'BASKETBALL');
  } finally {
    await ctx.close();
  }
});

test('T32: 경기 시각 규칙 — 과거 개설 400, 시작 이후 신청·대결·수정 409, 출석 5분 전·노쇼 시작 시각부터, 시작 전 완료 409', async () => {
  const ctx = await startTestServer(); // 기본 시각 2026-12-01T09:00 (한국 시간)
  try {
    const host1 = await ctx.login('host1');
    const host2 = await ctx.login('host2'); // 팀 #2 팀장, 매치 #3·#6 호스트
    const p1 = await ctx.login('player1'); // 팀 #3 팀장
    const userRow = (username) =>
      ctx.db.prepare('SELECT id, no_show_count FROM users WHERE username = ?').get(username);
    const partStatus = (matchId, username) =>
      ctx.db
        .prepare('SELECT p.status FROM participations p JOIN users u ON u.id = p.user_id WHERE p.match_id = ? AND u.username = ?')
        .get(matchId, username)?.status;
    const baseMatch = {
      sport: 'FUTSAL',
      location: '전북대 대운동장',
      fee: 5000,
      maxPlayers: 10,
    };

    // 1. 과거 시작 매치 개설 -> 400 BAD_INPUT
    const pastCreate = await ctx.req('POST', '/api/matches', {
      token: host1.accessToken,
      body: { ...baseMatch, title: '이미 지난 시각 매치', startTime: '2026-11-30T19:00', endTime: '2026-11-30T21:00' },
    });
    assert.equal(pastCreate.status, 400);
    assert.equal(pastCreate.data.error.code, 'BAD_INPUT');
    assert.equal(pastCreate.data.error.message, '경기 시작 시각은 현재 이후여야 합니다.');

    //    미래 매치는 개설되지만, 시간을 과거로 바꾸는 수정은 400 BAD_INPUT
    const fresh = await ctx.req('POST', '/api/matches', {
      token: host1.accessToken,
      body: { ...baseMatch, title: '시간 규칙 수정 테스트', startTime: '2026-12-28T19:00', endTime: '2026-12-28T21:00' },
    });
    assert.equal(fresh.status, 201);
    const freshId = fresh.data.match.id;
    const pastEdit = await ctx.req('PATCH', `/api/matches/${freshId}`, {
      token: host1.accessToken,
      body: { startTime: '2026-11-30T19:00', endTime: '2026-11-30T21:00' },
    });
    assert.equal(pastEdit.status, 400);
    assert.equal(pastEdit.data.error.code, 'BAD_INPUT');

    //    (대결 신청 검증용) 팀 #2 홈 팀 대결 매치 개설
    const battle = await ctx.req('POST', '/api/matches', {
      token: host2.accessToken,
      body: {
        ...baseMatch,
        matchType: 'TEAM_BATTLE',
        homeTeamId: 2,
        title: '시간 규칙 팀 대결',
        startTime: '2026-12-29T19:00',
        endTime: '2026-12-29T21:00',
      },
    });
    assert.equal(battle.status, 201);
    const battleId = battle.data.match.id;

    // 2. 매치 #3 시작 이후 용병 신청 -> 409 MATCH_ALREADY_STARTED, 참가 미기록·인원 불변
    await ctx.setNowFromMatch(3, 0);
    const m3Count = (await ctx.req('GET', '/api/matches/3')).data.match.confirmedCount;
    const lateJoin = await ctx.req('POST', '/api/matches/3/participations', { token: p1.accessToken });
    assert.equal(lateJoin.status, 409);
    assert.equal(lateJoin.data.error.code, 'MATCH_ALREADY_STARTED');
    assert.equal(partStatus(3, 'player1'), undefined);
    assert.equal((await ctx.req('GET', '/api/matches/3')).data.match.confirmedCount, m3Count);

    //    시작 이후 스카우트 매치 초대 발송도 409 MATCH_ALREADY_STARTED
    const lateOffer = await ctx.req('POST', '/api/profiles/3/offers', {
      token: host2.accessToken,
      body: { offerType: 'MATCH_INVITE', targetMatchId: 3, message: '이미 시작한 매치로 초대해봅니다.' },
    });
    assert.equal(lateOffer.status, 409);
    assert.equal(lateOffer.data.error.code, 'MATCH_ALREADY_STARTED');

    // 3. 출석(ATTENDED): 매치 #4 시작 6분 전 409 ATTENDANCE_NOT_OPEN -> 시작 5분 전 200
    const m4 = await ctx.req('GET', '/api/matches/4');
    const p1Part = m4.data.participations.find((p) => p.username === 'player1');
    const p3Part = m4.data.participations.find((p) => p.username === 'player3');

    await ctx.setNowFromMatch(4, -6);
    const earlyAttend = await ctx.req('POST', `/api/participations/${p1Part.id}/attendance`, {
      token: host1.accessToken,
      body: { status: 'ATTENDED' },
    });
    assert.equal(earlyAttend.status, 409);
    assert.equal(earlyAttend.data.error.code, 'ATTENDANCE_NOT_OPEN');
    assert.equal(partStatus(4, 'player1'), 'CONFIRMED');

    await ctx.setNowFromMatch(4, -5);
    const okAttend = await ctx.req('POST', `/api/participations/${p1Part.id}/attendance`, {
      token: host1.accessToken,
      body: { status: 'ATTENDED' },
    });
    assert.equal(okAttend.status, 200);
    assert.equal(okAttend.data.participation.status, 'ATTENDED');

    // 4. 노쇼(NO_SHOW): 시작 1분 전 409 ATTENDANCE_NOT_OPEN (상태·노쇼 횟수 불변) -> 시작 시각 200
    const p3NoShowBefore = userRow('player3').no_show_count;
    await ctx.setNowFromMatch(4, -1);
    const earlyNoShow = await ctx.req('POST', `/api/participations/${p3Part.id}/attendance`, {
      token: host1.accessToken,
      body: { status: 'NO_SHOW' },
    });
    assert.equal(earlyNoShow.status, 409);
    assert.equal(earlyNoShow.data.error.code, 'ATTENDANCE_NOT_OPEN');
    assert.equal(partStatus(4, 'player3'), 'CONFIRMED');
    assert.equal(userRow('player3').no_show_count, p3NoShowBefore);

    await ctx.setNowFromMatch(4, 0);
    const okNoShow = await ctx.req('POST', `/api/participations/${p3Part.id}/attendance`, {
      token: host1.accessToken,
      body: { status: 'NO_SHOW' },
    });
    assert.equal(okNoShow.status, 200);
    assert.equal(okNoShow.data.participation.status, 'NO_SHOW');
    assert.equal(userRow('player3').no_show_count, p3NoShowBefore + 1);

    // 5. 완료 처리: 매치 #6(CLOSED) 시작 1분 전 -> 409 MATCH_NOT_STARTED, 매치 상태·팀 전적 불변
    const t2WinsBefore = (await ctx.req('GET', '/api/teams/2')).data.team.wins;
    await ctx.setNowFromMatch(6, -1);
    const earlyComplete = await ctx.req('POST', '/api/matches/6/complete', {
      token: host2.accessToken,
      body: { scoreA: 2, scoreB: 1 },
    });
    assert.equal(earlyComplete.status, 409);
    assert.equal(earlyComplete.data.error.code, 'MATCH_NOT_STARTED');
    assert.equal(ctx.db.prepare('SELECT status FROM matches WHERE id = 6').get().status, 'CLOSED');
    assert.equal((await ctx.req('GET', '/api/teams/2')).data.team.wins, t2WinsBefore);

    // 6. 매치 #5 시작 이후 대결 수락 -> 409 MATCH_ALREADY_STARTED, 신청 PENDING·매치 RECRUITING 유지
    await ctx.setNowFromMatch(5, 0);
    const m5 = await ctx.req('GET', '/api/matches/5');
    const chTeam2 = m5.data.challenges.find((c) => c.challengerTeamId === 2);
    const lateAccept = await ctx.req('POST', `/api/challenges/${chTeam2.id}/accept`, { token: host1.accessToken });
    assert.equal(lateAccept.status, 409);
    assert.equal(lateAccept.data.error.code, 'MATCH_ALREADY_STARTED');
    const m5After = await ctx.req('GET', '/api/matches/5');
    assert.equal(m5After.data.match.status, 'RECRUITING');
    assert.equal(m5After.data.challenges.find((c) => c.id === chTeam2.id).status, 'PENDING');

    // 7. 팀 대결 시작 이후 대결 신청 -> 409 MATCH_ALREADY_STARTED, 신청 미기록
    await ctx.setNowFromMatch(battleId, 0);
    const lateChallenge = await ctx.req('POST', `/api/matches/${battleId}/challenges`, {
      token: p1.accessToken,
      body: { challengerTeamId: 3, message: '이미 시작했지만 도전합니다!' },
    });
    assert.equal(lateChallenge.status, 409);
    assert.equal(lateChallenge.data.error.code, 'MATCH_ALREADY_STARTED');
    assert.equal((await ctx.req('GET', `/api/matches/${battleId}`)).data.challenges.length, 0);

    // 8. 이미 시작한 매치 수정 -> 409 MATCH_ALREADY_STARTED, 제목 그대로
    const lateEdit = await ctx.req('PATCH', `/api/matches/${freshId}`, {
      token: host1.accessToken,
      body: { title: '시작 후 제목 변경 시도' },
    });
    assert.equal(lateEdit.status, 409);
    assert.equal(lateEdit.data.error.code, 'MATCH_ALREADY_STARTED');
    assert.equal(ctx.db.prepare('SELECT title FROM matches WHERE id = ?').get(freshId).title, '시간 규칙 수정 테스트');
  } finally {
    await ctx.close();
  }
});

test('T33: 직전 취소 — 8시간 전 일반 취소, 8시간 이내 LATE_CANCELLED(매너 -1.0°C), 늦은 자동 승급자 예외, 대기자 취소, 시작 후 409', async () => {
  const ctx = await startTestServer();
  try {
    const host1 = await ctx.login('host1');
    const a = await ctx.login('player1');
    const b = await ctx.login('player2');
    const w1 = await ctx.login('member1');
    const w2 = await ctx.login('member2');
    const w3 = await ctx.login('member3');
    const w4 = await ctx.login('member4');
    const userRow = (username) =>
      ctx.db.prepare('SELECT manner_temp, no_show_count FROM users WHERE username = ?').get(username);
    const statusOf = (participationId) =>
      ctx.db.prepare('SELECT status FROM participations WHERE id = ?').get(participationId).status;

    // 정원 2명 매치: player1·player2 확정, member1~4 순서대로 대기
    const created = await ctx.req('POST', '/api/matches', {
      token: host1.accessToken,
      body: {
        title: '직전 취소 규칙 테스트',
        sport: 'FUTSAL',
        location: '전북대 대운동장',
        startTime: '2026-12-28T19:00',
        endTime: '2026-12-28T21:00',
        fee: 5000,
        maxPlayers: 2,
      },
    });
    assert.equal(created.status, 201);
    const matchId = created.data.match.id;
    const myView = async (user) =>
      (await ctx.req('GET', `/api/matches/${matchId}`, { token: user.accessToken })).data;

    const part = {};
    for (const [key, user] of [['a', a], ['b', b], ['w1', w1], ['w2', w2], ['w3', w3], ['w4', w4]]) {
      const joined = await ctx.req('POST', `/api/matches/${matchId}/participations`, { token: user.accessToken });
      assert.equal(joined.status, 201);
      part[key] = joined.data.participation;
    }
    assert.equal(part.b.status, 'CONFIRMED');
    assert.equal(part.w1.status, 'WAITLISTED');

    // 1. 시작 9시간 전 확정자(player1) 취소 -> CANCELLED, 매너 온도 그대로, cancelType NORMAL
    await ctx.setNowFromMatch(matchId, -9 * 60);
    const viewA = await myView(a);
    assert.equal(viewA.timeRules.started, false);
    assert.equal(viewA.timeRules.lateCancelFrom, '2026-12-28T11:00');
    assert.equal(viewA.myParticipation.cancelPolicy, 'NORMAL');

    const aTempBefore = userRow('player1').manner_temp;
    const cancelA = await ctx.req('POST', `/api/participations/${part.a.id}/cancel`, { token: a.accessToken });
    assert.equal(cancelA.status, 200);
    assert.equal(cancelA.data.cancelType, 'NORMAL');
    assert.equal(cancelA.data.cancelled.status, 'CANCELLED');
    assert.equal(userRow('player1').manner_temp, aTempBefore);
    //    8시간 전 승급자(member1)는 latePromoted false
    assert.equal(cancelA.data.promoted.userId, w1.user.id);
    assert.equal(cancelA.data.promoted.latePromoted, false);

    // 2. 시작 7시간 전 확정자(player2) 취소 -> LATE_CANCELLED, 매너 -1.0, 노쇼 횟수 그대로, cancelType LATE
    await ctx.setNowFromMatch(matchId, -7 * 60);
    assert.equal((await myView(b)).myParticipation.cancelPolicy, 'LATE');
    assert.equal((await myView(w1)).myParticipation.cancelPolicy, 'LATE'); // 8시간 전에 승급된 확정은 예외 아님
    const schedB = await ctx.req('GET', '/api/schedule/mine', { token: b.accessToken });
    assert.equal(schedB.data.items.find((i) => i.matchId === matchId).cancelPolicy, 'LATE');

    const bBefore = userRow('player2');
    const cancelB = await ctx.req('POST', `/api/participations/${part.b.id}/cancel`, { token: b.accessToken });
    assert.equal(cancelB.status, 200);
    assert.equal(cancelB.data.cancelType, 'LATE');
    assert.equal(cancelB.data.cancelled.status, 'LATE_CANCELLED');
    const bAfter = userRow('player2');
    assert.equal(bAfter.manner_temp.toFixed(1), (bBefore.manner_temp - 1.0).toFixed(1));
    assert.equal(bAfter.no_show_count, bBefore.no_show_count);
    const bLogs = (await ctx.req('GET', `/api/matches/${matchId}`)).data.logs;
    assert.ok(bLogs.some((l) => l.action === 'LATE_CANCEL_PARTICIPATION' && l.participationId === part.b.id));

    //    빈 자리는 대기 1순위(member2)가 자동 승급, 8시간 이내 승급이므로 latePromoted true
    assert.equal(cancelB.data.promoted.userId, w2.user.id);
    assert.equal(cancelB.data.promoted.latePromoted, true);

    // 3. 그 승급자(member2)가 시작 6시간 전 취소 -> CANCELLED (불이익 없음)
    await ctx.setNowFromMatch(matchId, -6 * 60);
    const w2View = await myView(w2);
    assert.equal(w2View.myParticipation.latePromoted, true);
    assert.equal(w2View.myParticipation.cancelPolicy, 'NORMAL');

    const w2TempBefore = userRow('member2').manner_temp;
    const cancelW2 = await ctx.req('POST', `/api/participations/${part.w2.id}/cancel`, { token: w2.accessToken });
    assert.equal(cancelW2.status, 200);
    assert.equal(cancelW2.data.cancelType, 'NORMAL');
    assert.equal(cancelW2.data.cancelled.status, 'CANCELLED');
    assert.equal(userRow('member2').manner_temp, w2TempBefore);
    assert.equal(cancelW2.data.promoted.userId, w3.user.id);

    // 4. 대기자(member4)가 시작 1시간 전 취소 -> CANCELLED
    await ctx.setNowFromMatch(matchId, -60);
    assert.equal((await myView(w4)).myParticipation.cancelPolicy, 'NORMAL');
    const w4TempBefore = userRow('member4').manner_temp;
    const cancelW4 = await ctx.req('POST', `/api/participations/${part.w4.id}/cancel`, { token: w4.accessToken });
    assert.equal(cancelW4.status, 200);
    assert.equal(cancelW4.data.cancelType, 'NORMAL');
    assert.equal(cancelW4.data.cancelled.status, 'CANCELLED');
    assert.equal(cancelW4.data.promoted, null);
    assert.equal(userRow('member4').manner_temp, w4TempBefore);

    // 5. 시작 이후 확정자(member1) 취소 -> 409 MATCH_ALREADY_STARTED, 상태 그대로
    await ctx.setNowFromMatch(matchId, 0);
    const startedView = await myView(w1);
    assert.equal(startedView.timeRules.started, true);
    assert.equal(startedView.myParticipation.cancelPolicy, 'NOT_ALLOWED');
    const lateTry = await ctx.req('POST', `/api/participations/${part.w1.id}/cancel`, { token: w1.accessToken });
    assert.equal(lateTry.status, 409);
    assert.equal(lateTry.data.error.code, 'MATCH_ALREADY_STARTED');
    assert.equal(statusOf(part.w1.id), 'CONFIRMED');
    assert.equal(startedView.match.confirmedCount, 2); // member1·member3 확정 유지
  } finally {
    await ctx.close();
  }
});

test('T34: 직전 취소 도중 AUTO_PROMOTE 감사 로그 오류 주입 시 상태·매너 온도·대기열·정원 전체 롤백 검증', async () => {
  const ctx = await startTestServer();
  try {
    const host1 = await ctx.login('host1');
    const p1 = await ctx.login('player1');
    const m1 = await ctx.login('member1');
    const p2 = await ctx.login('player2');

    // 정원 2명 매치: player1·member1 확정, player2 대기
    const created = await ctx.req('POST', '/api/matches', {
      token: host1.accessToken,
      body: {
        title: '직전 취소 롤백 테스트',
        sport: 'FUTSAL',
        location: '전북대 대운동장',
        startTime: '2026-12-28T19:00',
        endTime: '2026-12-28T21:00',
        fee: 5000,
        maxPlayers: 2,
      },
    });
    const matchId = created.data.match.id;
    const p1Join = await ctx.req('POST', `/api/matches/${matchId}/participations`, { token: p1.accessToken });
    await ctx.req('POST', `/api/matches/${matchId}/participations`, { token: m1.accessToken });
    const p2Join = await ctx.req('POST', `/api/matches/${matchId}/participations`, { token: p2.accessToken });
    assert.equal(p1Join.data.participation.status, 'CONFIRMED');
    assert.equal(p2Join.data.participation.status, 'WAITLISTED');

    // 자동 승급 감사 로그 기록 실패 트리거 주입 후, 시작 7시간 전(직전 취소 구간)으로 시계 이동
    ctx.db.exec(`
      CREATE TRIGGER fail_on_late_cancel_promote
      BEFORE INSERT ON match_audit_logs
      WHEN NEW.action = 'AUTO_PROMOTE'
      BEGIN
        SELECT RAISE(ABORT, 'Injected failure during late cancel AUTO_PROMOTE');
      END;
    `);
    await ctx.setNowFromMatch(matchId, -7 * 60);

    const before = (await ctx.req('GET', `/api/matches/${matchId}`, { token: p1.accessToken })).data;
    assert.equal(before.myParticipation.cancelPolicy, 'LATE');
    const p1TempBefore = ctx.db.prepare('SELECT manner_temp FROM users WHERE username = ?').get('player1').manner_temp;

    const failed = await ctx.req('POST', `/api/participations/${p1Join.data.participation.id}/cancel`, {
      token: p1.accessToken,
    });
    assert.equal(failed.status, 500);

    // 롤백 검증: player1 CONFIRMED·매너 온도 불변, player2 WAITLISTED·승급 표시 없음, 정원·로그 수 불변
    const after = (await ctx.req('GET', `/api/matches/${matchId}`)).data;
    assert.equal(after.participations.find((p) => p.username === 'player1').status, 'CONFIRMED');
    assert.equal(ctx.db.prepare('SELECT manner_temp FROM users WHERE username = ?').get('player1').manner_temp, p1TempBefore);
    const p2After = after.participations.find((p) => p.username === 'player2');
    assert.equal(p2After.status, 'WAITLISTED');
    assert.equal(p2After.latePromoted, false);
    assert.equal(after.match.confirmedCount, before.match.confirmedCount);
    assert.equal(after.logs.length, before.logs.length);
    assert.ok(!after.logs.some((l) => l.action === 'LATE_CANCEL_PARTICIPATION'));
  } finally {
    await ctx.close();
  }
});

test('T35: 시드 상대 날짜 — 기준 시각이 달라도 과거(#4·#6·#7)·미래(모집 중·정원 마감) 배치, #1·#2 시간 겹침, 기록 시각 인과 유지', async () => {
  // 서로 다른 두 기준 시각 (두 번째는 자정 직전 경계)
  for (const baseKst of ['2026-12-16T12:00', '2027-02-01T23:50']) {
    const baseMs = kstToEpochMs(baseKst);
    const db = openDb(':memory:', { seed: true, seedBaseTime: new Date(baseMs) });
    try {
      const matches = db.prepare('SELECT id, status, title, description, start_time, end_time FROM matches ORDER BY id').all();
      const byId = new Map(matches.map((m) => [m.id, m]));
      const startMs = (id) => kstToEpochMs(byId.get(id).start_time);

      // 1. 이미 시작했어야 하는 매치(#7 COMPLETED, #6 TEAM_BATTLE CLOSED, #4 CLOSED)는 기준보다 과거
      assert.equal(byId.get(7).status, 'COMPLETED');
      assert.equal(byId.get(6).status, 'CLOSED');
      assert.equal(byId.get(4).status, 'CLOSED');
      for (const id of [4, 6, 7]) {
        assert.ok(startMs(id) < baseMs, `[${baseKst}] #${id}(${byId.get(id).start_time})는 기준보다 과거여야 합니다.`);
      }

      // 2. 모집 중·정원 마감 매치는 모두 기준보다 미래
      const openMatches = matches.filter((m) => m.status === 'RECRUITING' || m.status === 'FULL');
      assert.equal(openMatches.length, 10);
      for (const m of openMatches) {
        assert.ok(kstToEpochMs(m.start_time) > baseMs, `[${baseKst}] #${m.id}(${m.start_time})는 기준보다 미래여야 합니다.`);
      }

      //    채점 지연 대비: 핵심 시연 매치(#1·#2·#5)는 기준 +30~+45일, 미래 매치는 모두 +60일 이내,
      //    홈 날씨 예보(16일)·날짜 레일용으로 +1~+14일 매치 3건 이상
      const dayOffset = (m) =>
        Math.round((Date.parse(m.start_time.slice(0, 10)) - Date.parse(baseKst.slice(0, 10))) / (24 * 60 * 60 * 1000));
      for (const id of [1, 2, 5]) {
        const offset = dayOffset(byId.get(id));
        assert.ok(offset >= 30 && offset <= 45, `[${baseKst}] #${id}는 기준 +30~+45일이어야 합니다 (현재 +${offset}일).`);
      }
      assert.ok(openMatches.every((m) => dayOffset(m) <= 60));
      assert.ok(openMatches.filter((m) => dayOffset(m) >= 1 && dayOffset(m) <= 14).length >= 3);

      // 3. #1과 #2는 같은 날 시간이 겹치고, #6은 #5보다 이전
      const m1 = byId.get(1);
      const m2 = byId.get(2);
      assert.equal(m1.start_time.slice(0, 10), m2.start_time.slice(0, 10));
      assert.ok(m1.start_time < m2.end_time && m2.start_time < m1.end_time);
      assert.ok(startMs(6) < startMs(5));

      // 4. 같은 사람이 같은 시간대 두 활성 매치에 신청된 상태가 없다
      const overlaps = db
        .prepare(`
          SELECT pa.user_id, a.id AS a_id, b.id AS b_id
          FROM participations pa
          JOIN matches a ON a.id = pa.match_id
          JOIN participations pb ON pb.user_id = pa.user_id AND pb.match_id > pa.match_id
          JOIN matches b ON b.id = pb.match_id
          WHERE pa.status IN ('CONFIRMED', 'WAITLISTED') AND pb.status IN ('CONFIRMED', 'WAITLISTED')
            AND a.status IN ('RECRUITING', 'FULL', 'CLOSED') AND b.status IN ('RECRUITING', 'FULL', 'CLOSED')
            AND a.start_time < b.end_time AND b.start_time < a.end_time
        `)
        .all();
      assert.deepEqual(overlaps, []);

      // 5. 기록 시각 인과: 신청·대결 신청 < 경기 시작, 리뷰·POM은 경기 종료 이후·기준 이전, 모든 시드 기록은 기준 이전
      for (const table of ['participations', 'match_challenges']) {
        for (const row of db.prepare(`SELECT match_id, created_at FROM ${table}`).all()) {
          assert.ok(Date.parse(row.created_at) < startMs(row.match_id), `[${baseKst}] ${table} #${row.match_id} 신청 시각`);
        }
      }
      const m7EndMs = kstToEpochMs(byId.get(7).end_time);
      for (const table of ['player_reviews', 'match_pom_votes']) {
        for (const row of db.prepare(`SELECT created_at FROM ${table}`).all()) {
          const at = Date.parse(row.created_at);
          assert.ok(at > m7EndMs && at < baseMs, `[${baseKst}] ${table} 시각 ${row.created_at}`);
        }
      }
      for (const table of ['matches', 'participations', 'match_challenges', 'scout_offers', 'match_audit_logs']) {
        const latest = db.prepare(`SELECT MAX(created_at) AS at FROM ${table}`).get().at;
        assert.ok(Date.parse(latest) < baseMs, `[${baseKst}] ${table} 최신 기록 ${latest}`);
      }

      // 6. 대기열 순서 유지: 매치 #1은 player1·player2 확정, player3 대기
      const queue = db
        .prepare(`
          SELECT u.username, p.status FROM participations p JOIN users u ON u.id = p.user_id
          WHERE p.match_id = 1 ORDER BY p.created_at ASC, p.id ASC
        `)
        .all();
      assert.deepEqual(queue.map((q) => `${q.username}:${q.status}`), ['player1:CONFIRMED', 'player2:CONFIRMED', 'player3:WAITLISTED']);

      // 7. 매치 제목·설명에 요일·공휴일 표현이 없다
      for (const m of matches) {
        assert.doesNotMatch(`${m.title} ${m.description}`, /요일|불금|주말|공휴일|크리스마스|성탄|이브|지난 /, `#${m.id} ${m.title}`);
      }
    } finally {
      db.close();
    }
  }

  // 8. 테스트 서버 시드(고정 기준 시각)에서 기본 테스트 시계는 모든 시드 매치보다 이전
  const ctx = await startTestServer();
  try {
    const earliest = ctx.db.prepare('SELECT MIN(start_time) AS t FROM matches').get().t;
    assert.ok(kstToEpochMs(TEST_DEFAULT_NOW_KST) < kstToEpochMs(earliest), `가장 이른 시드 매치 ${earliest}`);
  } finally {
    await ctx.close();
  }
});

test('T36: 모집 기간 종료 — 시작 시각이 지난 모집 매치는 기본·상태 필터 목록에서 빠지고(mine=true 제외) recruitExpired로 표시, DB 상태 유지·호스트 처리 가능', async () => {
  const ctx = await startTestServer();
  try {
    const host1 = await ctx.login('host1');
    const p2 = await ctx.login('player2');
    const listMatches = async (query = '', token) =>
      (await ctx.req('GET', `/api/matches${query}`, { token })).data.matches;

    // host1 용병 매치 개설 + player2 1명 신청
    const created = await ctx.req('POST', '/api/matches', {
      token: host1.accessToken,
      body: {
        title: '모집 기간 종료 테스트 매치',
        sport: 'FUTSAL',
        location: '전북대 대운동장',
        startTime: '2026-12-29T19:00',
        endTime: '2026-12-29T21:00',
        fee: 5000,
        maxPlayers: 10,
      },
    });
    assert.equal(created.status, 201);
    const matchId = created.data.match.id;
    const joined = await ctx.req('POST', `/api/matches/${matchId}/participations`, { token: p2.accessToken });
    assert.equal(joined.status, 201);

    // 1. 시작 전: 기본 목록에 있고 recruitExpired false
    const before = (await listMatches()).find((m) => m.id === matchId);
    assert.ok(before);
    assert.equal(before.recruitExpired, false);

    // 2. 시계를 그 매치 시작 시각으로 이동
    await ctx.setNowFromMatch(matchId, 0);

    // 3. 기본 목록과 status=RECRUITING 필터 목록에서 모두 빠진다
    const defaultList = await listMatches();
    assert.ok(!defaultList.some((m) => m.id === matchId));
    assert.ok(!(await listMatches('?status=RECRUITING')).some((m) => m.id === matchId));

    // 4. host1의 내 매치(mine=true) 목록에는 남아 있고 recruitExpired true
    const mineItem = (await listMatches('?mine=true', host1.accessToken)).find((m) => m.id === matchId);
    assert.ok(mineItem);
    assert.equal(mineItem.recruitExpired, true);

    // 5. 상세 timeRules와 신청자의 일정(schedule/mine) 항목에 recruitExpired true
    const detail = await ctx.req('GET', `/api/matches/${matchId}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.data.timeRules.recruitExpired, true);
    const sched = await ctx.req('GET', '/api/schedule/mine', { token: p2.accessToken });
    assert.equal(sched.data.items.find((i) => i.matchId === matchId).recruitExpired, true);

    // 6. DB 상태는 그대로 RECRUITING (표시 상태일 뿐 저장하지 않는다)
    assert.equal(ctx.db.prepare('SELECT status FROM matches WHERE id = ?').get(matchId).status, 'RECRUITING');

    // 7. 같은 시각, 과거 CLOSED(#4)·COMPLETED(#7) 매치는 지난 경기(scope=past) 목록에 있고 recruitExpired false
    //    (기본 목록이 다가오는 경기만 보여 주도록 바뀌어, 확인 대상을 기본 목록 → scope=past 목록으로 변경)
    const pastList = await listMatches('?scope=past');
    for (const id of [4, 7]) {
      const item = pastList.find((m) => m.id === id);
      assert.ok(item, `매치 #${id}가 지난 경기(scope=past) 목록에 있어야 합니다.`);
      assert.equal(item.recruitExpired, false);
    }
    //    아직 시작 전인 정원 마감 매치(#1, FULL)도 그대로 있다
    assert.ok(defaultList.some((m) => m.id === 1 && m.status === 'FULL' && m.recruitExpired === false));

    // 8. 만료된 매치도 호스트의 모집 확정(close)은 200 (호스트 처리 경로 유지)
    const closed = await ctx.req('POST', `/api/matches/${matchId}/close`, { token: host1.accessToken });
    assert.equal(closed.status, 200);
    assert.equal(closed.data.match.status, 'CLOSED');
  } finally {
    await ctx.close();
  }
});

test('T37: 표시 상태(displayStatus)와 다가오는/지난 경기 목록 분리 — 경기 시각에 따라 CLOSED→IN_PROGRESS→AWAITING_RESULT, DB 상태 유지, scope=upcoming|past', async () => {
  const ctx = await startTestServer();
  try {
    const host1 = await ctx.login('host1');
    const p1 = await ctx.login('player1');
    const listMatches = async (query = '', token) => {
      const res = await ctx.req('GET', `/api/matches${query}`, { token });
      assert.equal(res.status, 200, JSON.stringify(res.data));
      return res.data.matches;
    };
    const getDetail = async (id) => (await ctx.req('GET', `/api/matches/${id}`)).data;
    const dbStatus = (id) => ctx.db.prepare('SELECT status FROM matches WHERE id = ?').get(id).status;
    const createMatch = async (title, startTime, endTime) => {
      const res = await ctx.req('POST', '/api/matches', {
        token: host1.accessToken,
        body: { title, sport: 'FUTSAL', location: '전북대 대운동장', startTime, endTime, fee: 5000, maxPlayers: 10 },
      });
      assert.equal(res.status, 201, JSON.stringify(res.data));
      return res.data.match.id;
    };

    // 같은 날 세 매치: A(19시, 신청 → 모집 확정), B(10시, 시작 전 취소), C(15시, 모집 중 그대로)
    const aId = await createMatch('표시 상태 테스트 A (모집 확정)', '2026-12-30T19:00', '2026-12-30T21:00');
    const bId = await createMatch('표시 상태 테스트 B (시작 전 취소)', '2026-12-30T10:00', '2026-12-30T12:00');
    const cId = await createMatch('표시 상태 테스트 C (모집 중 방치)', '2026-12-30T15:00', '2026-12-30T17:00');
    const joined = await ctx.req('POST', `/api/matches/${aId}/participations`, { token: p1.accessToken });
    assert.equal(joined.status, 201);
    const closed = await ctx.req('POST', `/api/matches/${aId}/close`, { token: host1.accessToken });
    assert.equal(closed.status, 200);
    const cancelled = await ctx.req('POST', `/api/matches/${bId}/cancel`, {
      token: host1.accessToken,
      body: { reason: '구장 사정으로 경기를 취소합니다' },
    });
    assert.equal(cancelled.status, 200);

    // 1. 시작 전: A는 CLOSED, upcoming(기본·명시) 목록에 있음 / B는 CANCELLED / C는 RECRUITING
    const aBefore = await getDetail(aId);
    assert.equal(aBefore.timeRules.started, false);
    assert.equal(aBefore.timeRules.ended, false);
    assert.equal(aBefore.timeRules.displayStatus, 'CLOSED');
    assert.equal((await listMatches()).find((m) => m.id === aId)?.displayStatus, 'CLOSED');
    assert.ok((await listMatches('?scope=upcoming')).some((m) => m.id === aId));
    assert.ok(!(await listMatches('?scope=past')).some((m) => m.id === aId));
    assert.equal((await getDetail(bId)).timeRules.displayStatus, 'CANCELLED');
    assert.equal((await getDetail(cId)).timeRules.displayStatus, 'RECRUITING');
    assert.equal(dbStatus(aId), 'CLOSED');

    // 2. 시계를 A 시작 + 10분으로: A는 IN_PROGRESS, upcoming에서 빠지고 past에 있음
    await ctx.setNowFromMatch(aId, 10);
    const aStarted = await getDetail(aId);
    assert.equal(aStarted.timeRules.started, true);
    assert.equal(aStarted.timeRules.ended, false);
    assert.equal(aStarted.timeRules.displayStatus, 'IN_PROGRESS');
    assert.ok(!(await listMatches()).some((m) => m.id === aId));
    const pastList = await listMatches('?scope=past');
    assert.equal(pastList.find((m) => m.id === aId)?.displayStatus, 'IN_PROGRESS');
    assert.equal(dbStatus(aId), 'CLOSED');

    //    시작 전에 취소한 B는 CANCELLED, 시작이 지난 모집 중 C는 RECRUIT_EXPIRED
    const bPast = pastList.find((m) => m.id === bId);
    assert.equal(bPast?.displayStatus, 'CANCELLED');
    assert.equal(bPast.recruitExpired, false);
    const cPast = pastList.find((m) => m.id === cId);
    assert.equal(cPast?.displayStatus, 'RECRUIT_EXPIRED');
    assert.equal(cPast.recruitExpired, true);
    assert.equal((await getDetail(cId)).timeRules.displayStatus, 'RECRUIT_EXPIRED');
    assert.equal(dbStatus(cId), 'RECRUITING');

    //    scope=past는 시작 시각 내림차순(최근 것 먼저): A(19시) → C(15시) → B(10시), 전체 목록도 내림차순
    const pastIndex = (id) => pastList.findIndex((m) => m.id === id);
    assert.ok(pastIndex(aId) < pastIndex(cId) && pastIndex(cId) < pastIndex(bId));
    for (let i = 1; i < pastList.length; i += 1) {
      assert.ok(
        kstToEpochMs(pastList[i - 1].startTime) >= kstToEpochMs(pastList[i].startTime),
        `scope=past 정렬 오류: #${pastList[i - 1].id}(${pastList[i - 1].startTime}) 다음 #${pastList[i].id}(${pastList[i].startTime})`,
      );
    }

    //    잘못된 scope는 400 BAD_INPUT, 호스트의 mine=true는 scope와 관계없이 시작한 매치도 포함
    const badScope = await ctx.req('GET', '/api/matches?scope=abc');
    assert.equal(badScope.status, 400);
    assert.equal(badScope.data.error.code, 'BAD_INPUT');
    const mineList = await listMatches('?mine=true', host1.accessToken);
    assert.equal(mineList.find((m) => m.id === aId)?.displayStatus, 'IN_PROGRESS');

    //    일정(schedule/mine)·내 참가(participations/mine) 항목에도 같은 표시 상태
    const sched = await ctx.req('GET', '/api/schedule/mine', { token: p1.accessToken });
    assert.equal(sched.data.items.find((i) => i.matchId === aId)?.displayStatus, 'IN_PROGRESS');
    const myParts = await ctx.req('GET', '/api/participations/mine', { token: p1.accessToken });
    const myPartA = myParts.data.participations.find((p) => p.matchId === aId);
    assert.equal(myPartA?.matchDisplayStatus, 'IN_PROGRESS');
    assert.equal(myPartA.matchRecruitExpired, false);

    //    팀 상세 recentMatches: 지난 팀 대결 #6(모집 확정, 종료 시각 경과)은 AWAITING_RESULT
    const m6 = (await getDetail(6)).match;
    const team = await ctx.req('GET', `/api/teams/${m6.homeTeamId}`);
    assert.equal(team.status, 200);
    assert.ok(team.data.recentMatches.length > 0);
    for (const rm of team.data.recentMatches) {
      assert.equal(typeof rm.displayStatus, 'string');
      assert.equal(typeof rm.recruitExpired, 'boolean');
    }
    assert.equal(team.data.recentMatches.find((m) => m.id === 6)?.displayStatus, 'AWAITING_RESULT');

    // 3. 시계를 A 종료 시각으로: AWAITING_RESULT, DB는 여전히 CLOSED
    ctx.setNow(aStarted.match.endTime);
    const aEnded = await getDetail(aId);
    assert.equal(aEnded.timeRules.ended, true);
    assert.equal(aEnded.timeRules.displayStatus, 'AWAITING_RESULT');
    assert.equal(dbStatus(aId), 'CLOSED');

    // 4. 출석 처리 + 완료 처리 → COMPLETED
    const attendance = await ctx.req('POST', `/api/participations/${myPartA.id}/attendance`, {
      token: host1.accessToken,
      body: { status: 'ATTENDED' },
    });
    assert.equal(attendance.status, 200);
    const completed = await ctx.req('POST', `/api/matches/${aId}/complete`, { token: host1.accessToken });
    assert.equal(completed.status, 200);
    assert.equal((await getDetail(aId)).timeRules.displayStatus, 'COMPLETED');
    assert.equal((await listMatches('?scope=past')).find((m) => m.id === aId)?.displayStatus, 'COMPLETED');
    assert.equal(dbStatus(aId), 'COMPLETED');
  } finally {
    await ctx.close();
  }
});

test('T38: 출석·노쇼 기록이 있는 매치는 취소 금지 — 409 ATTENDANCE_RECORDED, 매치·참가·노쇼 횟수·매너 온도 유지, 기록 없는 CLOSED 매치는 취소 가능', async () => {
  const ctx = await startTestServer();
  try {
    const host1 = await ctx.login('host1');
    const p1 = await ctx.login('player1');
    const p2 = await ctx.login('player2');
    const p3 = await ctx.login('player3');
    const createMatch = async (title, startTime, endTime) => {
      const res = await ctx.req('POST', '/api/matches', {
        token: host1.accessToken,
        body: { title, sport: 'FUTSAL', location: '전북대 대운동장', startTime, endTime, fee: 5000, maxPlayers: 10 },
      });
      assert.equal(res.status, 201, JSON.stringify(res.data));
      return res.data.match.id;
    };
    const join = async (matchId, player) => {
      const res = await ctx.req('POST', `/api/matches/${matchId}/participations`, { token: player.accessToken });
      assert.equal(res.status, 201, JSON.stringify(res.data));
      return res.data.participation.id;
    };
    const snapshot = (matchId) => ({
      match: ctx.db.prepare('SELECT status, confirmed_count FROM matches WHERE id = ?').get(matchId),
      participations: ctx.db
        .prepare(`
          SELECT p.id, p.status, u.username, u.no_show_count, u.manner_temp, u.penalty_active
          FROM participations p JOIN users u ON u.id = p.user_id
          WHERE p.match_id = ? ORDER BY p.id
        `)
        .all(matchId),
    });

    // 1. 용병 매치에 2명 확정 → 모집 확정 → 시작 시각 → 1명 NO_SHOW 기록
    const matchId = await createMatch('출석 기록 후 취소 금지 테스트', '2026-12-30T19:00', '2026-12-30T21:00');
    await join(matchId, p1);
    const p2PartId = await join(matchId, p2);
    const closed = await ctx.req('POST', `/api/matches/${matchId}/close`, { token: host1.accessToken });
    assert.equal(closed.status, 200);
    await ctx.setNowFromMatch(matchId, 0);
    const noShow = await ctx.req('POST', `/api/participations/${p2PartId}/attendance`, {
      token: host1.accessToken,
      body: { status: 'NO_SHOW' },
    });
    assert.equal(noShow.status, 200);
    const before = snapshot(matchId);
    assert.equal(before.match.status, 'CLOSED');
    assert.deepEqual(before.participations.map((p) => [p.username, p.status]), [['player1', 'CONFIRMED'], ['player2', 'NO_SHOW']]);

    // 2. 매치 취소 시도 → 409 ATTENDANCE_RECORDED
    const cancelAttempt = await ctx.req('POST', `/api/matches/${matchId}/cancel`, {
      token: host1.accessToken,
      body: { reason: '노쇼가 나와서 경기를 취소합니다' },
    });
    assert.equal(cancelAttempt.status, 409);
    assert.equal(cancelAttempt.data.error.code, 'ATTENDANCE_RECORDED');
    assert.equal(
      cancelAttempt.data.error.message,
      '출석·노쇼 기록이 있는 매치는 취소할 수 없습니다. 남은 출석 체크 후 완료 처리해주세요.',
    );

    // 3. 매치 CLOSED 유지, 참가 상태·노쇼 횟수·매너 온도·페널티 그대로
    assert.deepEqual(snapshot(matchId), before);

    // 4. 출석 기록이 없는 CLOSED 매치는 지금처럼 취소 200
    const cleanId = await createMatch('출석 기록 없는 확정 매치', '2026-12-31T19:00', '2026-12-31T21:00');
    await join(cleanId, p3);
    assert.equal((await ctx.req('POST', `/api/matches/${cleanId}/close`, { token: host1.accessToken })).status, 200);
    const cancelled = await ctx.req('POST', `/api/matches/${cleanId}/cancel`, {
      token: host1.accessToken,
      body: { reason: '구장 사정으로 경기를 취소합니다' },
    });
    assert.equal(cancelled.status, 200);
    assert.equal(cancelled.data.match.status, 'CANCELLED');
    assert.equal(cancelled.data.affectedParticipants, 1);
  } finally {
    await ctx.close();
  }
});

test('T39: 페널티가 있는 대기자는 자동 승급에서 제외 — 취소 승급·정원 증원 승급 모두 건너뛰고 WAITLISTED 유지, 페널티가 풀리면 다시 승급 대상', async () => {
  const ctx = await startTestServer();
  try {
    const host1 = await ctx.login('host1');
    const order = ['player1', 'host2', 'player2', 'player3']; // A·D 확정, B(player2)가 C(player3)보다 먼저 대기
    const users = {};
    for (const name of order) users[name] = await ctx.login(name);
    const setPenalty = (username, active) =>
      ctx.db.prepare('UPDATE users SET penalty_active = ? WHERE username = ?').run(active ? 1 : 0, username);
    const partStatus = (matchId, username) =>
      ctx.db
        .prepare('SELECT p.status FROM participations p JOIN users u ON u.id = p.user_id WHERE p.match_id = ? AND u.username = ?')
        .get(matchId, username)?.status;
    const matchRow = (matchId) => ({ ...ctx.db.prepare('SELECT status, confirmed_count FROM matches WHERE id = ?').get(matchId) });

    // 준비: 정원 2명(개설 최소 정원) 매치 두 개에 A·D 확정, B·C 순서로 대기 (B가 먼저 대기)
    const setup = async (title, startTime, endTime) => {
      const created = await ctx.req('POST', '/api/matches', {
        token: host1.accessToken,
        body: { title, sport: 'FUTSAL', location: '전북대 대운동장', startTime, endTime, fee: 5000, maxPlayers: 2 },
      });
      assert.equal(created.status, 201, JSON.stringify(created.data));
      const id = created.data.match.id;
      const partIds = {};
      for (const name of order) {
        const joined = await ctx.req('POST', `/api/matches/${id}/participations`, { token: users[name].accessToken });
        assert.equal(joined.status, 201, JSON.stringify(joined.data));
        partIds[name] = joined.data.participation.id;
      }
      assert.deepEqual(order.map((n) => partStatus(id, n)), ['CONFIRMED', 'CONFIRMED', 'WAITLISTED', 'WAITLISTED']);
      return { id, partIds };
    };
    const cancelCase = await setup('페널티 대기자 승급 제외 (취소 승급)', '2026-12-30T19:00', '2026-12-30T21:00');
    const raiseCase = await setup('페널티 대기자 승급 제외 (정원 증원 승급)', '2026-12-31T19:00', '2026-12-31T21:00');

    // B에게 페널티 설정
    setPenalty('player2', true);

    // 1. 취소 승급: A 취소 → C가 승급, B는 WAITLISTED 그대로
    const cancelA = await ctx.req('POST', `/api/participations/${cancelCase.partIds.player1}/cancel`, {
      token: users.player1.accessToken,
    });
    assert.equal(cancelA.status, 200);
    assert.equal(cancelA.data.promoted?.id, cancelCase.partIds.player3);
    assert.equal(partStatus(cancelCase.id, 'player3'), 'CONFIRMED');
    assert.equal(partStatus(cancelCase.id, 'player2'), 'WAITLISTED');
    assert.deepEqual(matchRow(cancelCase.id), { status: 'FULL', confirmed_count: 2 });

    // 2. 정원 증원 승급: 2명 → 4명으로 늘려도 C만 승급, B는 WAITLISTED 그대로 (남은 자리로 RECRUITING)
    const raised = await ctx.req('PATCH', `/api/matches/${raiseCase.id}`, {
      token: host1.accessToken,
      body: { maxPlayers: 4 },
    });
    assert.equal(raised.status, 200, JSON.stringify(raised.data));
    assert.deepEqual(raised.data.promoted.map((p) => p.id), [raiseCase.partIds.player3]);
    assert.equal(partStatus(raiseCase.id, 'player3'), 'CONFIRMED');
    assert.equal(partStatus(raiseCase.id, 'player2'), 'WAITLISTED');
    assert.deepEqual(matchRow(raiseCase.id), { status: 'RECRUITING', confirmed_count: 3 });

    // 3. 페널티가 풀리면 다음 승급 때 다시 대상: 취소 승급 매치에서 D 취소 → B 승급
    setPenalty('player2', false);
    const cancelD = await ctx.req('POST', `/api/participations/${cancelCase.partIds.host2}/cancel`, {
      token: users.host2.accessToken,
    });
    assert.equal(cancelD.status, 200);
    assert.equal(cancelD.data.promoted?.id, cancelCase.partIds.player2);
    assert.equal(partStatus(cancelCase.id, 'player2'), 'CONFIRMED');
  } finally {
    await ctx.close();
  }
});

test('T40: 팀 대결 수락 시 양 팀 페널티 재검사 — 신청 뒤 페널티를 받은 도전 팀·홈 팀 모두 403 TEAM_PENALTY_RESTRICTED, 신청 PENDING·매치 RECRUITING 유지', async () => {
  const ctx = await startTestServer();
  try {
    const host1 = await ctx.login('host1'); // 매치 #5 홈 팀 팀장
    const m5 = await ctx.req('GET', '/api/matches/5');
    assert.equal(m5.status, 200);
    assert.equal(m5.data.match.status, 'RECRUITING');
    const homeTeamId = m5.data.match.homeTeamId;
    const challenge = m5.data.challenges.find((c) => c.status === 'PENDING');
    assert.ok(challenge, '매치 #5에 대기 중인 대결 신청이 있어야 합니다.');
    const challengerTeamId = challenge.challengerTeamId;

    const setTeamPenalty = (teamId, active) =>
      ctx.db.prepare('UPDATE teams SET penalty_active = ? WHERE id = ?').run(active ? 1 : 0, teamId);
    const teamName = (teamId) => ctx.db.prepare('SELECT name FROM teams WHERE id = ?').get(teamId).name;
    const accept = () => ctx.req('POST', `/api/challenges/${challenge.id}/accept`, { token: host1.accessToken });
    const assertUnchanged = () => {
      assert.equal(ctx.db.prepare('SELECT status FROM match_challenges WHERE id = ?').get(challenge.id).status, 'PENDING');
      assert.equal(ctx.db.prepare('SELECT status FROM matches WHERE id = 5').get().status, 'RECRUITING');
    };

    // 1. 신청 뒤 도전 팀에 페널티 → 홈 팀장 수락 → 403, 메시지에 도전 팀 이름
    setTeamPenalty(challengerTeamId, true);
    const blockedByChallenger = await accept();
    assert.equal(blockedByChallenger.status, 403);
    assert.equal(blockedByChallenger.data.error.code, 'TEAM_PENALTY_RESTRICTED');
    assert.ok(blockedByChallenger.data.error.message.includes(`도전 팀 "${teamName(challengerTeamId)}"`));
    assertUnchanged();

    // 2. 홈 팀에 페널티가 있는 경우도 같은 403, 메시지에 홈 팀 이름
    setTeamPenalty(challengerTeamId, false);
    setTeamPenalty(homeTeamId, true);
    const blockedByHome = await accept();
    assert.equal(blockedByHome.status, 403);
    assert.equal(blockedByHome.data.error.code, 'TEAM_PENALTY_RESTRICTED');
    assert.ok(blockedByHome.data.error.message.includes(`홈 팀 "${teamName(homeTeamId)}"`));
    assertUnchanged();

    // 3. 페널티가 풀리면 같은 신청을 정상 수락 (거절 원인이 페널티였음을 확인)
    setTeamPenalty(homeTeamId, false);
    const accepted = await accept();
    assert.equal(accepted.status, 200);
    assert.equal(accepted.data.match.status, 'CLOSED');
    assert.equal(accepted.data.match.awayTeamId, challengerTeamId);
  } finally {
    await ctx.close();
  }
});
