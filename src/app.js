import express from 'express';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import { createAuth } from './auth.js';
import { createRepository } from './repository.js';
import { createMatchService, getCancelPolicy, getMatchTimeRules, kstToEpochMs } from './match-service.js';
import { AppError, badInput, forbidden, notFound } from './errors.js';
import { getMinTeamMembers } from './sports.js';
import { createExternalApiClient, resolveVenueLocation } from './external-api.js';

const require = createRequire(import.meta.url);
const swaggerDistDir = dirname(require.resolve('swagger-ui-dist/swagger-ui.css'));
const rootDir = resolve(fileURLToPath(new URL('..', import.meta.url)));
const publicDir = resolve(rootDir, 'public');
const openapiPath = resolve(rootDir, 'src/openapi.json');

function parsePositiveInt(value, label = 'ID') {
  if (!/^\d+$/.test(String(value))) {
    throw badInput(`${label}는 양의 정수여야 합니다.`);
  }
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n <= 0) {
    throw badInput(`${label}가 유효 범위를 벗어났습니다.`);
  }
  return n;
}

export function createApp(db, options = {}) {
  const jwtSecret = options.jwtSecret ?? config.jwtSecret;
  const jwtExpiresIn = options.jwtExpiresIn ?? config.jwtExpiresIn;
  const penaltyThreshold = options.penaltyThreshold ?? config.penaltyThreshold;
  const nowFn = options.nowFn ?? (() => new Date());

  const auth = createAuth(db, { jwtSecret, jwtExpiresIn });
  const repo = createRepository(db);
  const service = createMatchService(repo, { penaltyThreshold, nowFn });
  const externalApi = options.externalApi ?? createExternalApiClient(options.externalApiOptions);

  const app = express();
  app.disable('x-powered-by');

  if (config.corsOrigin) {
    const allowedOrigins = config.corsOrigin.split(',').map((s) => s.trim()).filter(Boolean);
    app.use((req, res, next) => {
      const origin = req.get('Origin');
      if (origin && (allowedOrigins.includes('*') || allowedOrigins.includes(origin))) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
      }
      if (req.method === 'OPTIONS') return res.status(204).end();
      return next();
    });
  }

  app.use(express.json({ limit: '100kb' }));

  // Health check
  app.get('/api/health', (req, res) => {
    // demoLogin: 배포(production)에서는 로그인 화면의 테스트 계정 빠른 입력을 숨기기 위한 플래그
    res.json({ ok: true, service: 'MatchU', version: '2.2.0', demoLogin: !config.isProduction, timestamp: new Date().toISOString() });
  });

  // OpenAPI JSON & Swagger UI
  app.get('/api/openapi.json', (req, res) => {
    res.type('application/json').send(readFileSync(openapiPath, 'utf8'));
  });
  app.use('/api-docs/assets', express.static(swaggerDistDir));
  app.get('/api-docs', (req, res) => {
    res.type('text/html').send(`<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <title>MatchU API Docs (Swagger UI)</title>
  <link rel="stylesheet" href="/api-docs/assets/swagger-ui.css" />
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="/api-docs/assets/swagger-ui-bundle.js"></script>
  <script>
    window.ui = SwaggerUIBundle({ url: '/api/openapi.json', dom_id: '#swagger-ui' });
  </script>
</body>
</html>`);
  });

  // Auth routes
  app.post('/api/auth/register', (req, res) => {
    res.status(201).json(auth.register(req.body));
  });

  app.post('/api/auth/login', (req, res) => {
    res.status(200).json(auth.login(req.body));
  });

  app.get('/api/me', auth.requireAuth, (req, res) => {
    const myTeams = repo.listUserTeams(req.user.id);
    const myProfile = repo.getProfileByUserId(req.user.id);
    const myReputation = repo.getUserReputation(req.user.id);
    const pendingOffersCount = repo
      .listReceivedScoutOffers(req.user.id)
      .filter((o) => o.status === 'PENDING').length;
    const notifications = repo.listUserNotifications(req.user.id);
    res.json({
      user: req.user,
      myTeams,
      myProfile,
      myReputation,
      pendingOffersCount,
      notificationsCount: notifications.actionableCount,
    });
  });

  app.get('/api/notifications', auth.requireAuth, (req, res) => {
    res.json(repo.listUserNotifications(req.user.id));
  });

  app.get('/api/venues/search', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const result = await externalApi.searchVenues(q);
    res.json(result);
  });

  app.get('/api/weather/forecast', async (req, res) => {
    const result = await externalApi.getRegionalForecast();
    res.json(result);
  });

  app.get('/api/users/:id/reputation', auth.optionalAuth, (req, res) => {
    const userId = parsePositiveInt(req.params.id, '사용자 ID');
    const reputation = repo.getUserReputation(userId);
    if (!reputation) throw notFound('사용자');
    res.json({ reputation });
  });

  // Admin: users & penalty
  app.get('/api/users', auth.requireAuth, (req, res) => {
    if (req.user.role !== 'ADMIN') {
      throw forbidden('FORBIDDEN', '관리자(ADMIN)만 전체 사용자 목록을 조회할 수 있습니다.');
    }
    res.json({ users: repo.listUsers() });
  });

  app.post('/api/users/:id/reset-penalty', auth.requireAuth, (req, res) => {
    const userId = parsePositiveInt(req.params.id, '사용자 ID');
    res.json({ user: service.resetUserPenalty(req.user, userId, req.body?.reason) });
  });

  // Teams & Leaderboard
  app.get('/api/teams', auth.optionalAuth, (req, res) => {
    const sport = typeof req.query.sport === 'string' && req.query.sport.trim() ? req.query.sport.trim().toUpperCase() : undefined;
    const teams = repo.listTeams({ sport });
    const myTeamIds = req.user ? new Set(repo.listUserTeams(req.user.id).map((t) => t.id)) : new Set();
    res.json({
      teams: teams.map((t) => ({
        ...t,
        isMember: myTeamIds.has(t.id),
        isCaptain: req.user ? t.captainId === req.user.id : false,
      })),
    });
  });

  app.get('/api/teams/:id', auth.optionalAuth, (req, res) => {
    const teamId = parsePositiveInt(req.params.id, '팀 ID');
    const team = repo.getTeamById(teamId);
    if (!team) throw notFound('팀');
    const members = repo.listTeamMembers(teamId);
    const minRosterRequired = getMinTeamMembers(team.sport);
    const nowMs = nowFn().getTime();
    const recentMatches = repo.listTeamMatches(teamId, 6).map((m) => {
      const rules = getMatchTimeRules(m, nowMs);
      return { ...m, recruitExpired: rules.recruitExpired, displayStatus: rules.displayStatus };
    });
    const myTeamIds = req.user ? new Set(repo.listUserTeams(req.user.id).map((t) => t.id)) : new Set();
    res.json({
      team: {
        ...team,
        isMember: myTeamIds.has(team.id),
        isCaptain: req.user ? team.captainId === req.user.id : false,
      },
      members,
      minRosterRequired,
      rosterReady: members.length >= minRosterRequired,
      recentMatches,
    });
  });

  app.post('/api/teams', auth.requireAuth, (req, res) => {
    const team = service.createTeam(req.user, req.body);
    res.status(201).location(`/api/teams/${team.id}`).json({ team });
  });

  app.post('/api/teams/:id/join', auth.requireAuth, (req, res) => {
    const teamId = parsePositiveInt(req.params.id, '팀 ID');
    res.status(201).json(service.joinTeam(req.user, teamId));
  });

  app.post('/api/teams/:id/leave', auth.requireAuth, (req, res) => {
    const teamId = parsePositiveInt(req.params.id, '팀 ID');
    res.json(service.leaveTeam(req.user, teamId));
  });

  app.post('/api/teams/:id/reset-penalty', auth.requireAuth, (req, res) => {
    const teamId = parsePositiveInt(req.params.id, '팀 ID');
    res.json({ team: service.resetTeamPenalty(req.user, teamId, req.body?.reason) });
  });

  // Matches: list & detail
  app.get('/api/matches', auth.optionalAuth, (req, res) => {
    const sport = typeof req.query.sport === 'string' && req.query.sport.trim() ? req.query.sport.trim().toUpperCase() : undefined;
    const status = typeof req.query.status === 'string' && req.query.status.trim() ? req.query.status.trim().toUpperCase() : undefined;
    const matchType = typeof req.query.matchType === 'string' && req.query.matchType.trim() ? req.query.matchType.trim().toUpperCase() : undefined;
    const search = typeof req.query.search === 'string' && req.query.search.trim() ? req.query.search.trim() : undefined;
    const mine = req.query.mine === 'true';
    const scope = typeof req.query.scope === 'string' && req.query.scope.trim() ? req.query.scope.trim() : 'upcoming';
    if (scope !== 'upcoming' && scope !== 'past') {
      throw badInput("scope는 'upcoming'(다가오는 경기) 또는 'past'(지난 경기)만 사용할 수 있습니다.");
    }

    let hostId;
    if (mine) {
      if (!req.user) throw forbidden('FORBIDDEN', '내 매치 조회는 로그인이 필요합니다.');
      hostId = req.user.id;
    }

    // 시작 여부·표시 상태(displayStatus)·모집 기간 종료(recruitExpired)는 상세·서비스와 같은 함수·같은 nowFn으로 조회 시점에 판단한다.
    //  scope=upcoming(기본): 아직 시작하지 않은 매치만 (status 무관, 모집 기간 종료 매치도 여기서 빠진다), 정렬은 기존 그대로
    //  scope=past: 이미 시작한 매치만, 시작 시각 내림차순(최근 것 먼저)
    //  mine=true: 호스트가 모집 확정·출석 처리·완료·취소할 수 있도록 scope와 관계없이 전부 내려준다.
    const nowMs = nowFn().getTime();
    let rows = repo.listMatches({ sport, status, matchType, search, hostId }).map((m) => {
      const rules = getMatchTimeRules(m, nowMs);
      return { started: rules.started, match: { ...m, recruitExpired: rules.recruitExpired, displayStatus: rules.displayStatus } };
    });
    if (!mine) {
      rows = rows.filter((r) => (scope === 'past' ? r.started : !r.started));
      if (scope === 'past') {
        rows.sort((a, b) => kstToEpochMs(b.match.startTime) - kstToEpochMs(a.match.startTime) || b.match.id - a.match.id);
      }
    }
    res.json({ matches: rows.map((r) => r.match) });
  });

  app.get('/api/matches/:id', auth.optionalAuth, (req, res) => {
    const matchId = parsePositiveInt(req.params.id, '매치 ID');
    const match = repo.getMatchById(matchId);
    if (!match) throw notFound('매치');

    const participations = repo.listParticipationsByMatch(matchId);
    const challenges = match.matchType === 'TEAM_BATTLE' ? repo.listChallengesByMatch(matchId) : [];
    const homeTeamMembers = match.homeTeamId ? repo.listTeamMembers(match.homeTeamId) : [];
    const awayTeamMembers = match.awayTeamId ? repo.listTeamMembers(match.awayTeamId) : [];
    const logs = repo.listAuditLogsByMatch(matchId);
    const reviews = repo.listMatchReviews(matchId);
    const pomSummary = repo.getMatchPomSummary(matchId, req.user?.id || null);
    const myReviewedUserIds = req.user
      ? reviews.filter((r) => r.reviewerId === req.user.id).map((r) => r.revieweeId)
      : [];
    // 화면이 서버와 같은 판단을 쓰도록 서비스와 같은 함수·같은 nowFn으로 계산해 내려준다.
    const nowMs = nowFn().getTime();
    const timeRules = getMatchTimeRules(match, nowMs);
    const myRawParticipation = req.user
      ? participations.find((p) => p.userId === req.user.id) || null
      : null;
    const myParticipation = myRawParticipation
      ? { ...myRawParticipation, cancelPolicy: getCancelPolicy(myRawParticipation, match, nowMs) }
      : null;
    const venueGeo = resolveVenueLocation(match.location);

    res.json({
      match,
      timeRules,
      venueGeo,
      participations,
      challenges,
      homeTeamMembers,
      awayTeamMembers,
      myParticipation,
      reviews,
      pomSummary,
      myReviewedUserIds,
      logs,
    });
  });

  app.get('/api/matches/:id/weather', async (req, res) => {
    const matchId = parsePositiveInt(req.params.id, '매치 ID');
    const match = repo.getMatchById(matchId);
    if (!match) throw notFound('매치');
    const weather = await externalApi.getMatchWeather(match);
    res.json(weather);
  });

  app.post('/api/matches', auth.requireAuth, (req, res) => {
    const match = service.createMatch(req.user, req.body);
    res.status(201).location(`/api/matches/${match.id}`).json({ match });
  });

  app.patch('/api/matches/:id', auth.requireAuth, (req, res) => {
    const matchId = parsePositiveInt(req.params.id, '매치 ID');
    res.json(service.updateMatch(req.user, matchId, req.body));
  });

  app.post('/api/matches/:id/assign-teams', auth.requireAuth, (req, res) => {
    const matchId = parsePositiveInt(req.params.id, '매치 ID');
    res.json(service.assignTeams(req.user, matchId));
  });

  app.post('/api/matches/:id/close', auth.requireAuth, (req, res) => {
    const matchId = parsePositiveInt(req.params.id, '매치 ID');
    res.json({ match: service.closeMatch(req.user, matchId) });
  });

  app.post('/api/matches/:id/complete', auth.requireAuth, (req, res) => {
    const matchId = parsePositiveInt(req.params.id, '매치 ID');
    res.json(service.completeMatch(req.user, matchId, req.body || {}));
  });

  app.post('/api/matches/:id/cancel', auth.requireAuth, (req, res) => {
    const matchId = parsePositiveInt(req.params.id, '매치 ID');
    res.json(service.cancelMatch(req.user, matchId, req.body?.reason));
  });

  // Post-match Player Reviews, One-line Comments & POM Votes
  app.get('/api/matches/:id/reviews', auth.optionalAuth, (req, res) => {
    const matchId = parsePositiveInt(req.params.id, '매치 ID');
    const match = repo.getMatchById(matchId);
    if (!match) throw notFound('매치');
    const reviews = repo.listMatchReviews(matchId);
    const pomSummary = repo.getMatchPomSummary(matchId, req.user?.id || null);
    const myReviewedUserIds = req.user
      ? reviews.filter((r) => r.reviewerId === req.user.id).map((r) => r.revieweeId)
      : [];
    res.json({ reviews, pomSummary, myReviewedUserIds });
  });

  app.post('/api/matches/:id/reviews', auth.requireAuth, (req, res) => {
    const matchId = parsePositiveInt(req.params.id, '매치 ID');
    const result = service.submitPlayerReview(req.user, matchId, req.body || {});
    res.status(201).json(result);
  });

  app.post('/api/matches/:id/pom', auth.requireAuth, (req, res) => {
    const matchId = parsePositiveInt(req.params.id, '매치 ID');
    const result = service.voteMatchPom(req.user, matchId, req.body || {});
    res.status(201).json(result);
  });

  // Mercenary Participations
  app.post('/api/matches/:id/participations', auth.requireAuth, (req, res) => {
    const matchId = parsePositiveInt(req.params.id, '매치 ID');
    const result = service.joinMatch(req.user, matchId, req.body || {});
    res.status(201).location(`/api/participations/${result.participation.id}`).json(result);
  });

  app.get('/api/participations/mine', auth.requireAuth, (req, res) => {
    // 참가 항목의 status는 참가 상태이므로 매치 표시 상태는 matchStatus와 같은 match 접두어로 붙인다.
    const nowMs = nowFn().getTime();
    const participations = repo.listParticipationsByUser(req.user.id).map((p) => {
      const rules = getMatchTimeRules(repo.getMatchById(p.matchId), nowMs);
      return { ...p, matchRecruitExpired: rules.recruitExpired, matchDisplayStatus: rules.displayStatus };
    });
    res.json({ participations });
  });

  app.get('/api/schedule/mine', auth.requireAuth, (req, res) => {
    const nowMs = nowFn().getTime();
    const items = repo.listUserSchedule(req.user.id).map((item) => {
      const match = repo.getMatchById(item.matchId);
      const rules = getMatchTimeRules(match, nowMs);
      const withTime = { ...item, recruitExpired: rules.recruitExpired, displayStatus: rules.displayStatus };
      if (item.relation !== 'PARTICIPANT') return withTime;
      const participation = repo.getParticipationById(item.participationId);
      return { ...withTime, cancelPolicy: getCancelPolicy(participation, match, nowMs) };
    });
    res.json({ items });
  });

  app.post('/api/participations/:id/cancel', auth.requireAuth, (req, res) => {
    const participationId = parsePositiveInt(req.params.id, '참가 ID');
    res.json(service.cancelParticipation(req.user, participationId));
  });

  app.patch('/api/participations/:id/team', auth.requireAuth, (req, res) => {
    const participationId = parsePositiveInt(req.params.id, '참가 ID');
    res.json({ participation: service.swapParticipationTeam(req.user, participationId, req.body?.team) });
  });

  app.post('/api/participations/:id/attendance', auth.requireAuth, (req, res) => {
    const participationId = parsePositiveInt(req.params.id, '참가 ID');
    res.json(service.recordAttendance(req.user, participationId, req.body?.status));
  });

  // Team Battle Challenges
  app.post('/api/matches/:id/challenges', auth.requireAuth, (req, res) => {
    const matchId = parsePositiveInt(req.params.id, '매치 ID');
    const challenge = service.sendChallenge(req.user, matchId, req.body || {});
    res.status(201).location(`/api/challenges/${challenge.id}`).json({ challenge });
  });

  app.post('/api/challenges/:id/withdraw', auth.requireAuth, (req, res) => {
    const challengeId = parsePositiveInt(req.params.id, '대결 신청 ID');
    res.json({ challenge: service.withdrawChallenge(req.user, challengeId) });
  });

  app.post('/api/challenges/:id/accept', auth.requireAuth, (req, res) => {
    const challengeId = parsePositiveInt(req.params.id, '대결 신청 ID');
    res.json(service.acceptChallenge(req.user, challengeId));
  });

  app.post('/api/challenges/:id/reject', auth.requireAuth, (req, res) => {
    const challengeId = parsePositiveInt(req.params.id, '대결 신청 ID');
    res.json({ challenge: service.rejectChallenge(req.user, challengeId, req.body?.reason) });
  });

  // Mercenary Profiles (FA Resume) & Scout Offers
  app.get('/api/profiles', auth.optionalAuth, (req, res) => {
    const sport = typeof req.query.sport === 'string' && req.query.sport.trim() ? req.query.sport.trim().toUpperCase() : undefined;
    const position = typeof req.query.position === 'string' && req.query.position.trim() ? req.query.position.trim().toUpperCase() : undefined;
    const search = typeof req.query.search === 'string' && req.query.search.trim() ? req.query.search.trim() : undefined;
    const profiles = repo.listProfiles({ sport, position, search });
    const myProfile = req.user ? repo.getProfileByUserId(req.user.id) : null;
    res.json({ profiles, myProfile });
  });

  app.put('/api/profiles/me', auth.requireAuth, (req, res) => {
    const profile = service.upsertMercenaryProfile(req.user, req.body || {});
    res.status(200).json({ profile });
  });

  app.patch('/api/profiles/me/status', auth.requireAuth, (req, res) => {
    const profile = service.setProfileStatus(req.user, req.body?.status);
    res.json({ profile });
  });

  app.post('/api/profiles/:id/offers', auth.requireAuth, (req, res) => {
    const profileId = parsePositiveInt(req.params.id, '프로필 ID');
    const offer = service.sendScoutOffer(req.user, profileId, req.body || {});
    res.status(201).location(`/api/scout-offers/${offer.id}`).json({ offer });
  });

  app.get('/api/scout-offers/received', auth.requireAuth, (req, res) => {
    res.json({ offers: repo.listReceivedScoutOffers(req.user.id) });
  });

  app.get('/api/scout-offers/sent', auth.requireAuth, (req, res) => {
    res.json({ offers: repo.listSentScoutOffers(req.user.id) });
  });

  app.post('/api/scout-offers/:id/accept', auth.requireAuth, (req, res) => {
    const offerId = parsePositiveInt(req.params.id, '스카우트 제안 ID');
    res.json(service.acceptScoutOffer(req.user, offerId));
  });

  app.post('/api/scout-offers/:id/decline', auth.requireAuth, (req, res) => {
    const offerId = parsePositiveInt(req.params.id, '스카우트 제안 ID');
    res.json({ offer: service.declineScoutOffer(req.user, offerId) });
  });

  app.post('/api/scout-offers/:id/cancel', auth.requireAuth, (req, res) => {
    const offerId = parsePositiveInt(req.params.id, '스카우트 제안 ID');
    res.json({ offer: service.cancelScoutOffer(req.user, offerId) });
  });

  // Audit logs (admin recent feed)
  app.get('/api/audit-logs', auth.requireAuth, (req, res) => {
    if (req.user.role !== 'ADMIN') {
      throw forbidden('FORBIDDEN', '관리자(ADMIN)만 전체 감사 로그를 조회할 수 있습니다.');
    }
    res.json({ logs: repo.listRecentAuditLogs(50) });
  });

  // Static frontend
  app.use(express.static(publicDir));
  app.get('/', (req, res) => {
    res.sendFile(resolve(publicDir, 'index.html'));
  });

  // API 404 handler
  app.use('/api', (req, res, next) => {
    next(notFound('API 경로'));
  });

  // Global error handler
  app.use((err, req, res, next) => {
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({
        error: { code: 'BAD_JSON', message: '유효한 JSON 요청 본문이 아닙니다.' },
      });
    }
    if (err instanceof AppError) {
      return res.status(err.status).json({
        error: {
          code: err.code,
          message: err.message,
          ...(err.details ? { details: err.details } : {}),
        },
      });
    }
    console.error('[Unexpected Error]', err);
    return res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: '서버 내부 오류가 발생했습니다. 잠시 후 다시 시도해주세요.',
      },
    });
  });

  return { app, repo, service, auth };
}
