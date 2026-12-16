import { randomBytes } from 'node:crypto';
import { config } from './config.js';
import { badInput, conflict, forbidden, notFound } from './errors.js';
import {
  ALL_POSITIONS_SET,
  SPORT_LABELS_KO,
  getCanonicalPositions,
  getMinTeamMembers,
  isValidPositionForSport,
} from './sports.js';
import {
  BAD_MANNER_TAG_SET,
  MANNER_TAG_SET,
  SKILL_TAG_SET,
  TEMP_DELTAS,
  computeReviewTempDelta,
} from './reviews.js';

const MAX_PARTY_SIZE = 3;
const PARTY_CODE_REGEX = /^P-[A-Z0-9]{4,8}$/;

// 경기 시각 규칙: 매치 시각은 시간대 없는 한국 시간("YYYY-MM-DDTHH:MM")으로 저장되므로
// 서버 시간대(Docker UTC 등)에 의존하지 않도록 +09:00을 붙여 절대 시각(ms)으로 비교한다.
export const LATE_CANCEL_WINDOW_MS = 8 * 60 * 60 * 1000;
export const ATTENDANCE_OPEN_BEFORE_MS = 5 * 60 * 1000;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

export function kstToEpochMs(dateTimeStr) {
  return Date.parse(`${dateTimeStr}:00+09:00`);
}

export function epochMsToKst(ms) {
  return new Date(ms + KST_OFFSET_MS).toISOString().slice(0, 16);
}

// 서비스 검사와 조회 API(timeRules)가 같은 판단을 쓰도록 한 곳에서 계산한다.
export function getMatchTimeRules(match, nowMs) {
  const startMs = kstToEpochMs(match.startTime);
  const started = nowMs >= startMs;
  const ended = nowMs >= kstToEpochMs(match.endTime);
  // 모집 기간 종료: 시작 시각이 지났는데 아직 모집 중·정원 마감인 매치 (DB 상태가 아니라 조회 시점에 계산하는 표시 상태)
  const recruitExpired = (match.status === 'RECRUITING' || match.status === 'FULL') && started;
  // 표시 상태: DB status에 경기 시각을 반영한 값 (저장하지 않는다)
  //  RECRUITING·FULL → 시작 이후 RECRUIT_EXPIRED / CLOSED → 시작 이후 IN_PROGRESS, 종료 이후 AWAITING_RESULT
  let displayStatus = match.status;
  if (recruitExpired) displayStatus = 'RECRUIT_EXPIRED';
  else if (match.status === 'CLOSED' && ended) displayStatus = 'AWAITING_RESULT';
  else if (match.status === 'CLOSED' && started) displayStatus = 'IN_PROGRESS';
  return {
    started,
    ended,
    attendanceOpen: nowMs >= startMs - ATTENDANCE_OPEN_BEFORE_MS,
    noShowOpen: nowMs >= startMs,
    lateCancelFrom: epochMsToKst(startMs - LATE_CANCEL_WINDOW_MS),
    recruitExpired,
    displayStatus,
  };
}

// 자진 취소 정책 (상태 규칙 + 시간 규칙 + 8시간 이내 자동 승급 예외를 이 함수 한 곳에서 판단)
//  - NORMAL: 일반 취소(CANCELLED, 불이익 없음) / LATE: 직전 취소(LATE_CANCELLED, 매너 온도 감소) / NOT_ALLOWED: 취소 불가
export function getCancelPolicy(participation, match, nowMs) {
  if (!participation || !match) return 'NOT_ALLOWED';
  if (participation.status !== 'CONFIRMED' && participation.status !== 'WAITLISTED') return 'NOT_ALLOWED';
  if (match.status !== 'RECRUITING' && match.status !== 'FULL') return 'NOT_ALLOWED';

  const startMs = kstToEpochMs(match.startTime);
  if (nowMs >= startMs) return 'NOT_ALLOWED';
  if (participation.status === 'WAITLISTED') return 'NORMAL';
  if (nowMs <= startMs - LATE_CANCEL_WINDOW_MS) return 'NORMAL';
  // 8시간 이내에 대기열에서 자동 승급된 확정은 본인이 고른 확정이 아니므로 불이익 없이 취소
  if (participation.latePromoted) return 'NORMAL';
  return 'LATE';
}

function generatePartyCode() {
  return `P-${randomBytes(3).toString('hex').slice(0, 4).toUpperCase()}`;
}

const ALLOWED_SPORTS = new Set(['FUTSAL', 'SOCCER', 'BASKETBALL', 'BADMINTON']);
const ALLOWED_MATCH_TYPES = new Set(['MERCENARY', 'TEAM_BATTLE']);
const ALLOWED_SKILL_LEVELS = new Set(['ANY', 'BEGINNER', 'INTERMEDIATE', 'ADVANCED']);
const ALLOWED_TEAM_SKILLS = new Set(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']);
const ALLOWED_FEET = new Set(['RIGHT', 'LEFT', 'BOTH']);
const ALLOWED_PROFILE_STATUS = new Set(['OPEN', 'PAUSED']);
const DATE_TIME_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

function validateDateTimeRange(startTime, endTime) {
  if (typeof startTime !== 'string' || !DATE_TIME_REGEX.test(startTime)) {
    throw badInput('시작 시각은 YYYY-MM-DDTHH:MM 형식이어야 합니다.');
  }
  if (typeof endTime !== 'string' || !DATE_TIME_REGEX.test(endTime)) {
    throw badInput('종료 시각은 YYYY-MM-DDTHH:MM 형식이어야 합니다.');
  }
  const startDate = new Date(startTime);
  const endDate = new Date(endTime);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    throw badInput('유효하지 않은 날짜/시각입니다.');
  }
  if (endTime <= startTime) {
    throw badInput('종료 시각은 시작 시각보다 늦어야 합니다.');
  }
}

function validateMatchPayload(input) {
  const matchType = typeof input.matchType === 'string' ? input.matchType.trim().toUpperCase() : 'MERCENARY';
  const skillLevel = typeof input.skillLevel === 'string' ? input.skillLevel.trim().toUpperCase() : 'ANY';
  const title = typeof input.title === 'string' ? input.title.trim() : '';
  const sport = typeof input.sport === 'string' ? input.sport.trim().toUpperCase() : '';
  const location = typeof input.location === 'string' ? input.location.trim() : '';
  const description = typeof input.description === 'string' ? input.description.trim() : '';
  const startTime = typeof input.startTime === 'string' ? input.startTime.trim() : '';
  const endTime = typeof input.endTime === 'string' ? input.endTime.trim() : '';
  const fee = Number(input.fee ?? 0);
  const maxPlayers = Number(input.maxPlayers);

  if (!ALLOWED_MATCH_TYPES.has(matchType)) {
    throw badInput('매치 유형은 MERCENARY 또는 TEAM_BATTLE이어야 합니다.');
  }
  if (!ALLOWED_SKILL_LEVELS.has(skillLevel)) {
    throw badInput('권장 실력은 ANY, BEGINNER, INTERMEDIATE, ADVANCED 중 하나여야 합니다.');
  }
  if (title.length < 2 || title.length > 80) {
    throw badInput('매치 제목은 2~80자여야 합니다.');
  }
  if (!ALLOWED_SPORTS.has(sport)) {
    throw badInput('종목은 FUTSAL, SOCCER, BASKETBALL, BADMINTON 중 하나여야 합니다.');
  }
  if (location.length < 2 || location.length > 100) {
    throw badInput('경기 장소는 2~100자여야 합니다.');
  }
  if (description.length > 500) {
    throw badInput('매치 설명은 최대 500자까지 입력할 수 있습니다.');
  }
  validateDateTimeRange(startTime, endTime);

  if (!Number.isInteger(fee) || fee < 0 || fee > 100000) {
    throw badInput('참가비는 0원 이상 100,000원 이하의 정수여야 합니다.');
  }
  if (!Number.isInteger(maxPlayers) || maxPlayers < 2 || maxPlayers > 30) {
    throw badInput('모집 정원은 2명 이상 30명 이하의 정수여야 합니다.');
  }

  return { matchType, skillLevel, title, sport, location, description, startTime, endTime, fee, maxPlayers };
}

function validateReason(reason, label = '사유') {
  const clean = typeof reason === 'string' ? reason.trim() : '';
  if (clean.length < 5 || clean.length > 200) {
    throw badInput(`${label}는 공백 제외 5~200자로 입력해주세요.`);
  }
  return clean;
}

function validateScoreValue(value, label) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > 50) {
    throw badInput(`${label}는 0 이상 50 이하의 정수여야 합니다.`);
  }
  return n;
}

function ensureTeamMeetsMinRoster(team, sport, actionLabel) {
  const minRequired = getMinTeamMembers(sport);
  const current = Number(team?.memberCount ?? 0);
  if (current < minRequired) {
    const sportLabel = SPORT_LABELS_KO[sport] || sport;
    throw conflict(
      'INSUFFICIENT_TEAM_MEMBERS',
      `${sportLabel} 팀 대결 ${actionLabel}은(는) 팀원이 최소 ${minRequired}명 이상이어야 가능합니다. ("${team.name}" 현재 ${current}명 · 용병 스카우트에서 팀원을 영입해보세요.)`
    );
  }
}

export function createMatchService(
  repo,
  { penaltyThreshold = config.penaltyThreshold, nowFn = () => new Date() } = {}
) {
  const db = repo.db;

  function withTransaction(work) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = work();
      db.exec('COMMIT');
      return result;
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {}
      throw err;
    }
  }

  function ensureHostOrAdmin(actor, match) {
    if (actor.role === 'ADMIN') return;
    if (match.matchType === 'TEAM_BATTLE' && match.homeTeamId) {
      const homeTeam = repo.getTeamById(match.homeTeamId);
      if (homeTeam && homeTeam.captainId === actor.id) return;
    }
    if (actor.role !== 'HOST' || match.hostId !== actor.id) {
      throw forbidden('FORBIDDEN', '해당 매치의 담당 호스트(또는 홈 팀장)·관리자만 수행할 수 있습니다.');
    }
  }

  return {
    // =========================================================
    // 1. Teams (크루/팀 창단, 가입, 탈퇴, 페널티 해제)
    // =========================================================
    createTeam(actor, input) {
      if (actor.role === 'ADMIN') {
        throw forbidden('FORBIDDEN', '관리자 계정은 팀을 직접 창단할 수 없습니다.');
      }
      const name = typeof input?.name === 'string' ? input.name.trim() : '';
      const sport = typeof input?.sport === 'string' ? input.sport.trim().toUpperCase() : 'FUTSAL';
      const skillLevel = typeof input?.skillLevel === 'string' ? input.skillLevel.trim().toUpperCase() : 'INTERMEDIATE';
      const color = typeof input?.color === 'string' ? input.color.trim() : '#10b981';
      const description = typeof input?.description === 'string' ? input.description.trim() : '';

      if (name.length < 2 || name.length > 30) {
        throw badInput('팀 이름은 2~30자여야 합니다.');
      }
      if (!ALLOWED_SPORTS.has(sport)) {
        throw badInput('종목은 FUTSAL, SOCCER, BASKETBALL, BADMINTON 중 하나여야 합니다.');
      }
      if (!ALLOWED_TEAM_SKILLS.has(skillLevel)) {
        throw badInput('팀 실력은 BEGINNER, INTERMEDIATE, ADVANCED 중 하나여야 합니다.');
      }
      if (!HEX_COLOR_REGEX.test(color)) {
        throw badInput('팀 컬러는 #RRGGBB 형식이어야 합니다.');
      }
      if (description.length > 300) {
        throw badInput('팀 소개는 300자 이내여야 합니다.');
      }

      return withTransaction(() => {
        if (repo.getTeamByName(name)) {
          throw conflict('TEAM_NAME_TAKEN', '이미 사용 중인 팀 이름입니다.');
        }
        let team;
        try {
          team = repo.insertTeam({ name, sport, skillLevel, color, description, captainId: actor.id });
        } catch (err) {
          if (String(err.message).includes('UNIQUE constraint failed')) {
            throw conflict('TEAM_NAME_TAKEN', '이미 사용 중인 팀 이름입니다.');
          }
          throw err;
        }
        repo.insertTeamMember(team.id, actor.id, 'CAPTAIN');
        repo.insertAuditLog({
          targetTeamId: team.id,
          actorId: actor.id,
          action: 'CREATE_TEAM',
          toStatus: 'ACTIVE',
          reason: `팀 "${team.name}" 창단`,
        });
        return repo.getTeamById(team.id);
      });
    },

    joinTeam(actor, teamId) {
      if (actor.role === 'ADMIN') {
        throw forbidden('FORBIDDEN', '관리자 계정은 팀에 가입할 수 없습니다.');
      }
      return withTransaction(() => {
        const team = repo.getTeamById(teamId);
        if (!team) throw notFound('팀');
        if (repo.findTeamMember(teamId, actor.id)) {
          throw conflict('ALREADY_TEAM_MEMBER', '이미 가입된 팀입니다.');
        }
        repo.insertTeamMember(teamId, actor.id, 'MEMBER');
        return { team: repo.getTeamById(teamId), members: repo.listTeamMembers(teamId) };
      });
    },

    leaveTeam(actor, teamId) {
      return withTransaction(() => {
        const team = repo.getTeamById(teamId);
        if (!team) throw notFound('팀');
        const membership = repo.findTeamMember(teamId, actor.id);
        if (!membership) {
          throw conflict('NOT_TEAM_MEMBER', '소속되어 있지 않은 팀입니다.');
        }
        if (membership.role === 'CAPTAIN') {
          throw conflict('CAPTAIN_CANNOT_LEAVE', '팀장은 팀을 탈퇴할 수 없습니다.');
        }
        repo.deleteTeamMember(teamId, actor.id);
        return { team: repo.getTeamById(teamId), members: repo.listTeamMembers(teamId) };
      });
    },

    resetTeamPenalty(actor, teamId, reason) {
      if (actor.role !== 'ADMIN') {
        throw forbidden('FORBIDDEN', '관리자(ADMIN)만 팀 페널티를 해제할 수 있습니다.');
      }
      const cleanReason = validateReason(reason, '팀 페널티 해제 사유');
      return withTransaction(() => {
        const team = repo.getTeamById(teamId);
        if (!team) throw notFound('팀');
        if (team.noShowCount === 0 && !team.penaltyActive) {
          throw conflict('INVALID_STATE', '노쇼 기록이나 페널티가 없는 팀입니다.');
        }
        const updated = repo.resetTeamPenalty(teamId);
        repo.insertAuditLog({
          targetTeamId: teamId,
          actorId: actor.id,
          action: 'RESET_TEAM_PENALTY',
          fromStatus: team.penaltyActive ? 'RESTRICTED' : 'WARNING',
          toStatus: 'ACTIVE',
          reason: cleanReason,
        });
        return updated;
      });
    },

    // =========================================================
    // 2. Matches (개설, 수정, 마감, 완료, 취소)
    // =========================================================
    createMatch(actor, input) {
      const data = validateMatchPayload(input || {});
      if (kstToEpochMs(data.startTime) <= nowFn().getTime()) {
        throw badInput('경기 시작 시각은 현재 이후여야 합니다.');
      }

      return withTransaction(() => {
        let homeTeamId = null;

        if (data.matchType === 'TEAM_BATTLE') {
          const requestedHomeTeamId = Number(input?.homeTeamId);
          if (!Number.isInteger(requestedHomeTeamId) || requestedHomeTeamId <= 0) {
            throw badInput('팀 대결 매치 개설 시 홈 팀(homeTeamId)을 선택해야 합니다.');
          }
          const homeTeam = repo.getTeamById(requestedHomeTeamId);
          if (!homeTeam) throw notFound('홈 팀');
          if (actor.role !== 'ADMIN' && homeTeam.captainId !== actor.id) {
            throw forbidden('FORBIDDEN', '선택한 홈 팀의 팀장(CAPTAIN)만 팀 대결 매치를 개설할 수 있습니다.');
          }
          if (homeTeam.penaltyActive) {
            throw forbidden(
              'TEAM_PENALTY_RESTRICTED',
              `팀 "${homeTeam.name}"은(는) 노쇼 누적(${homeTeam.noShowCount}회)으로 대결 개설이 제한되어 있습니다.`
            );
          }
          if (homeTeam.sport !== data.sport) {
            throw conflict(
              'SPORT_MISMATCH',
              `홈 팀 "${homeTeam.name}"의 종목(${SPORT_LABELS_KO[homeTeam.sport] || homeTeam.sport})과 매치 종목(${SPORT_LABELS_KO[data.sport] || data.sport})이 달라 팀 대결을 개설할 수 없습니다.`
            );
          }
          ensureTeamMeetsMinRoster(homeTeam, data.sport, '개설');
          const overlap = repo.findOverlappingTeamMatch(homeTeam.id, data.startTime, data.endTime);
          if (overlap) {
            throw conflict(
              'TEAM_TIME_CONFLICT',
              `홈 팀이 같은 시간대 다른 대결("${overlap.title}")에 이미 예정되어 있습니다.`
            );
          }
          homeTeamId = homeTeam.id;
        } else {
          if (actor.role !== 'HOST' && actor.role !== 'ADMIN') {
            throw forbidden('FORBIDDEN', '호스트(HOST) 또는 관리자만 용병 매치를 개설할 수 있습니다.');
          }
        }

        const match = repo.insertMatch({
          hostId: actor.id,
          homeTeamId,
          ...data,
        });

        repo.insertAuditLog({
          matchId: match.id,
          targetTeamId: homeTeamId,
          actorId: actor.id,
          action: 'CREATE_MATCH',
          fromStatus: null,
          toStatus: 'RECRUITING',
        });
        return match;
      });
    },

    updateMatch(actor, matchId, input) {
      return withTransaction(() => {
        const match = repo.getMatchById(matchId);
        if (!match) throw notFound('매치');
        ensureHostOrAdmin(actor, match);

        if (match.status !== 'RECRUITING' && match.status !== 'FULL') {
          throw conflict('INVALID_STATE', '모집 중(RECRUITING) 또는 정원 마감(FULL) 상태에서만 매치를 수정할 수 있습니다.');
        }
        const nowMs = nowFn().getTime();
        if (getMatchTimeRules(match, nowMs).started) {
          throw conflict('MATCH_ALREADY_STARTED', '이미 시작된 매치는 수정할 수 없습니다.');
        }

        const merged = {
          matchType: match.matchType,
          skillLevel: input?.skillLevel ?? match.skillLevel,
          title: input?.title ?? match.title,
          sport: input?.sport ?? match.sport,
          location: input?.location ?? match.location,
          description: input?.description ?? match.description,
          startTime: input?.startTime ?? match.startTime,
          endTime: input?.endTime ?? match.endTime,
          fee: input?.fee ?? match.fee,
          maxPlayers: input?.maxPlayers ?? match.maxPlayers,
        };
        const data = validateMatchPayload(merged);
        if ((data.startTime !== match.startTime || data.endTime !== match.endTime) && kstToEpochMs(data.startTime) <= nowMs) {
          throw badInput('경기 시작 시각은 현재 이후여야 합니다.');
        }

        const activeCount = repo.countActiveParticipants(matchId);
        if (data.sport !== match.sport) {
          if (match.matchType === 'TEAM_BATTLE') {
            throw conflict(
              'SPORT_CHANGE_FORBIDDEN',
              '팀 대결 매치의 종목은 홈 팀 종목에 고정되어 있어 변경할 수 없습니다.'
            );
          }
          if (activeCount > 0) {
            throw conflict(
              'SPORT_CHANGE_FORBIDDEN',
              '이미 참가자나 대기자가 있는 매치는 종목을 변경할 수 없습니다.'
            );
          }
        }
        if (activeCount > 0 && (data.startTime !== match.startTime || data.endTime !== match.endTime)) {
          throw conflict(
            'PARTICIPANTS_EXIST',
            '이미 참가자나 대기자가 있는 매치는 경기 시간을 변경할 수 없습니다.'
          );
        }
        if (match.matchType === 'TEAM_BATTLE' && match.pendingChallengeCount > 0 && (data.startTime !== match.startTime || data.endTime !== match.endTime)) {
          throw conflict('CHALLENGES_EXIST', '이미 대결 신청이 접수된 매치는 경기 시간을 변경할 수 없습니다.');
        }

        if (data.maxPlayers < match.confirmedCount) {
          throw conflict(
            'MAX_PLAYERS_TOO_SMALL',
            `현재 확정 인원(${match.confirmedCount}명)보다 적은 정원으로 줄일 수 없습니다.`
          );
        }

        let confirmedCount = match.confirmedCount;
        let nextStatus =
          match.matchType === 'MERCENARY' && confirmedCount >= data.maxPlayers ? 'FULL' : 'RECRUITING';

        repo.updateMatchFields(matchId, {
          ...data,
          status: nextStatus,
        });

        const updateLogId = repo.insertAuditLog({
          matchId,
          actorId: actor.id,
          action: 'UPDATE_MATCH',
          fromStatus: match.status,
          toStatus: nextStatus,
        });

        const promotedList = [];
        if (match.matchType === 'MERCENARY') {
          while (confirmedCount < data.maxPlayers) {
            const nextWaiter = repo.findNextWaitlisted(matchId);
            if (!nextWaiter) break;
            let promoted = repo.updateParticipationStatus(nextWaiter.id, 'CONFIRMED');
            if (nowMs > kstToEpochMs(match.startTime) - LATE_CANCEL_WINDOW_MS) {
              promoted = repo.markParticipationLatePromoted(promoted.id);
            }
            confirmedCount += 1;
            repo.insertAuditLog({
              matchId,
              participationId: promoted.id,
              targetUserId: promoted.userId,
              actorId: actor.id,
              action: 'AUTO_PROMOTE',
              fromStatus: 'WAITLISTED',
              toStatus: 'CONFIRMED',
              reason: '정원 증원으로 자동 승급',
              causeLogId: updateLogId,
            });
            promotedList.push(promoted);
          }
          nextStatus = confirmedCount >= data.maxPlayers ? 'FULL' : 'RECRUITING';
        }

        const updatedMatch = repo.updateMatchStatusAndCount(matchId, {
          status: nextStatus,
          confirmedCount,
        });

        return { match: updatedMatch, promoted: promotedList };
      });
    },

    // =========================================================
    // 3. Mercenary Participations & A/B Team Assignment
    // =========================================================
    joinMatch(actor, matchId, { position, friendUsernames = [], partyCode } = {}) {
      const explicitPosition = typeof position === 'string' && position.trim() ? position.trim().toUpperCase() : null;
      if (explicitPosition && !ALL_POSITIONS_SET.has(explicitPosition)) {
        throw badInput('유효하지 않은 포지션 값입니다.');
      }

      // 다른 사용자를 본인 동의 없이 확정시키지 못하도록 친구 아이디 직접 등록은 받지 않는다. (빈 배열만 허용)
      if (!Array.isArray(friendUsernames) || friendUsernames.length > 0) {
        throw badInput('친구는 초대 코드(partyCode)로 직접 합류해야 합니다.');
      }

      const requestedPartyCode =
        typeof partyCode === 'string' && partyCode.trim() ? partyCode.trim().toUpperCase() : null;
      if (requestedPartyCode && !PARTY_CODE_REGEX.test(requestedPartyCode)) {
        throw badInput('동반 초대 코드는 P-XXXX 형식이어야 합니다.');
      }

      return withTransaction(() => {
        const match = repo.getMatchById(matchId);
        if (!match) throw notFound('매치');

        if (match.matchType !== 'MERCENARY') {
          throw conflict('INVALID_MATCH_TYPE', '팀 대결 매치에는 개인 용병 신청 대신 팀 대결 신청을 이용해주세요.');
        }

        if (actor.role === 'ADMIN') {
          throw forbidden('FORBIDDEN', '관리자 계정은 용병으로 참가 신청할 수 없습니다.');
        }

        if (match.status !== 'RECRUITING' && match.status !== 'FULL') {
          throw conflict('INVALID_STATE', '모집이 마감되었거나 종료·취소된 매치에는 신청할 수 없습니다.');
        }
        if (getMatchTimeRules(match, nowFn().getTime()).started) {
          throw conflict('MATCH_ALREADY_STARTED', '이미 시작된 매치에는 참가 신청할 수 없습니다.');
        }

        let requestedPosition = explicitPosition;
        if (requestedPosition) {
          if (!isValidPositionForSport(match.sport, requestedPosition)) {
            throw badInput(
              `${match.sport} 매치의 포지션은 ${getCanonicalPositions(match.sport).join(', ')} 중 하나여야 합니다.`
            );
          }
        } else {
          requestedPosition = isValidPositionForSport(match.sport, actor.position) ? actor.position : 'ALL';
        }

        // 초대 코드(partyCode) 합류 검증
        let activePartyCode = requestedPartyCode;
        if (activePartyCode) {
          const partyCount = repo.countActivePartyMembers(matchId, activePartyCode);
          if (partyCount === 0) {
            throw notFound(`동반 초대 코드(${activePartyCode})`);
          }
          if (partyCount + 1 > MAX_PARTY_SIZE) {
            throw conflict(
              'PARTY_FULL',
              `해당 동반 그룹(${activePartyCode})은 이미 최대 인원(${MAX_PARTY_SIZE}명)에 도달했습니다.`
            );
          }
        } else {
          // 1인 신청에도 나중에 친구를 초대할 수 있도록 고유 초대 코드 부여
          activePartyCode = generatePartyCode();
        }

        // 신청자 규칙 검사 (호스트 셀프 참가, 페널티, 중복 신청, 시간 중복)
        const applicant = repo.getUserById(actor.id);
        if (match.hostId === applicant.id) {
          throw forbidden('SELF_JOIN_FORBIDDEN', '본인이 개설한 매치에는 용병으로 신청할 수 없습니다.');
        }
        if (applicant.penaltyActive) {
          throw forbidden(
            'PENALTY_RESTRICTED',
            `노쇼 누적(${applicant.noShowCount}회)으로 신규 매치 참가가 제한된 상태입니다. 관리자에게 해제를 요청하세요.`
          );
        }
        const existing = repo.findParticipationByMatchAndUser(matchId, applicant.id);
        if (existing) {
          throw conflict(
            'ALREADY_JOINED',
            '이미 신청했거나 취소 이력이 있는 매치입니다. 동일 매치 중복·재신청은 허용되지 않습니다.'
          );
        }
        const overlapping = repo.findOverlappingParticipation(applicant.id, match.startTime, match.endTime, matchId);
        if (overlapping) {
          throw conflict(
            'TIME_CONFLICT',
            `시간이 겹치는 다른 매치("${overlapping.title}", ${overlapping.start_time}~${overlapping.end_time})에 이미 신청되어 있습니다.`
          );
        }

        const isConfirmed = match.confirmedCount < match.maxPlayers;
        const nextParticipationStatus = isConfirmed ? 'CONFIRMED' : 'WAITLISTED';

        let participation;
        try {
          participation = repo.insertParticipation({
            matchId,
            userId: applicant.id,
            position: requestedPosition,
            status: nextParticipationStatus,
            partyCode: activePartyCode,
          });
        } catch (err) {
          if (String(err.message).includes('UNIQUE constraint failed')) {
            throw conflict('ALREADY_JOINED', '이미 신청한 매치입니다.');
          }
          throw err;
        }

        let updatedMatch = match;
        if (isConfirmed) {
          const nextConfirmedCount = match.confirmedCount + 1;
          const nextMatchStatus = nextConfirmedCount >= match.maxPlayers ? 'FULL' : 'RECRUITING';
          updatedMatch = repo.updateMatchStatusAndCount(matchId, {
            status: nextMatchStatus,
            confirmedCount: nextConfirmedCount,
          });
        } else {
          updatedMatch = repo.getMatchById(matchId);
        }

        repo.insertAuditLog({
          matchId,
          participationId: participation.id,
          targetUserId: participation.userId,
          actorId: actor.id,
          action: isConfirmed ? 'JOIN_CONFIRMED' : 'JOIN_WAITLISTED',
          fromStatus: null,
          toStatus: nextParticipationStatus,
          reason: requestedPartyCode ? `친구 초대 코드(${activePartyCode}) 합류` : null,
        });

        return {
          participation,
          participations: [participation],
          partyCode: activePartyCode,
          match: updatedMatch,
        };
      });
    },

    cancelParticipation(actor, participationId) {
      return withTransaction(() => {
        const participation = repo.getParticipationById(participationId);
        if (!participation) throw notFound('참가 신청');

        if (participation.userId !== actor.id) {
          throw forbidden('FORBIDDEN', '본인의 참가 신청만 취소할 수 있습니다.');
        }

        if (participation.status !== 'CONFIRMED' && participation.status !== 'WAITLISTED') {
          throw conflict('INVALID_STATE', '이미 취소되었거나 처리 완료된 참가 내역입니다.');
        }

        const match = repo.getMatchById(participation.matchId);
        if (match.status !== 'RECRUITING' && match.status !== 'FULL') {
          throw conflict('INVALID_STATE', '모집이 확정되었거나 종료·취소된 매치는 자진 취소할 수 없습니다.');
        }

        // 위 상태 규칙을 통과했으므로 NOT_ALLOWED는 경기 시작 이후라는 뜻이다.
        const nowMs = nowFn().getTime();
        const cancelPolicy = getCancelPolicy(participation, match, nowMs);
        if (cancelPolicy === 'NOT_ALLOWED') {
          throw conflict(
            'MATCH_ALREADY_STARTED',
            '이미 시작된 매치는 참가를 취소할 수 없습니다. 불참 시 호스트가 노쇼로 처리합니다.'
          );
        }
        const isLateCancel = cancelPolicy === 'LATE';

        const previousStatus = participation.status;
        const nextStatus = isLateCancel ? 'LATE_CANCELLED' : 'CANCELLED';
        const cancelled = repo.updateParticipationStatus(participation.id, nextStatus);
        if (isLateCancel) {
          repo.adjustUserMannerTemp(actor.id, TEMP_DELTAS.LATE_CANCEL);
        }
        const cancelLogId = repo.insertAuditLog({
          matchId: match.id,
          participationId: cancelled.id,
          targetUserId: actor.id,
          actorId: actor.id,
          action: isLateCancel ? 'LATE_CANCEL_PARTICIPATION' : 'CANCEL_PARTICIPATION',
          fromStatus: previousStatus,
          toStatus: nextStatus,
          reason: isLateCancel ? `경기 8시간 이내 직전 취소 (매너 온도 ${TEMP_DELTAS.LATE_CANCEL.toFixed(1)}°C)` : null,
        });

        let promoted = null;
        let updatedMatch = match;

        if (previousStatus === 'CONFIRMED') {
          const nextWaiter = repo.findNextWaitlisted(match.id);
          if (nextWaiter) {
            promoted = repo.updateParticipationStatus(nextWaiter.id, 'CONFIRMED');
            if (nowMs > kstToEpochMs(match.startTime) - LATE_CANCEL_WINDOW_MS) {
              promoted = repo.markParticipationLatePromoted(promoted.id);
            }
            repo.insertAuditLog({
              matchId: match.id,
              participationId: promoted.id,
              targetUserId: promoted.userId,
              actorId: actor.id,
              action: 'AUTO_PROMOTE',
              fromStatus: 'WAITLISTED',
              toStatus: 'CONFIRMED',
              reason: '확정자 취소로 대기열 1순위 자동 승급',
              causeLogId: cancelLogId,
            });
            updatedMatch = repo.getMatchById(match.id);
          } else {
            const nextConfirmedCount = Math.max(0, match.confirmedCount - 1);
            const nextMatchStatus = nextConfirmedCount < match.maxPlayers ? 'RECRUITING' : 'FULL';
            updatedMatch = repo.updateMatchStatusAndCount(match.id, {
              status: nextMatchStatus,
              confirmedCount: nextConfirmedCount,
            });
          }
        } else {
          updatedMatch = repo.getMatchById(match.id);
        }

        return { cancelled, promoted, match: updatedMatch, cancelType: isLateCancel ? 'LATE' : 'NORMAL' };
      });
    },

    assignTeams(actor, matchId) {
      return withTransaction(() => {
        const match = repo.getMatchById(matchId);
        if (!match) throw notFound('매치');
        ensureHostOrAdmin(actor, match);

        if (match.matchType !== 'MERCENARY') {
          throw conflict('INVALID_MATCH_TYPE', '용병 매치에서만 A/B 팀 배정을 사용할 수 있습니다.');
        }
        if (match.status === 'COMPLETED' || match.status === 'CANCELLED') {
          throw conflict('INVALID_STATE', '종료되었거나 취소된 매치는 팀 배정을 변경할 수 없습니다.');
        }

        const activeRoster = repo
          .listParticipationsByMatch(matchId)
          .filter((p) => p.status === 'CONFIRMED' || p.status === 'ATTENDED');

        if (activeRoster.length < 2) {
          throw conflict('NOT_ENOUGH_PLAYERS', '팀 배정을 위해서는 최소 2명 이상의 확정 참가자가 필요합니다.');
        }

        // 플랩풋볼 방식: 동반 친구 그룹(partyCode 2~3인)을 우선 같은 팀에 배정 + 나머지는 포지션 균형 배치
        const order = {
          GK: 1, C: 1, BACK: 1,
          FIXO: 2, DF: 2, PF: 2, FRONT: 2,
          ALA: 3, MF: 3, PG: 3, SG: 3,
          PIVO: 4, FW: 4, SF: 4,
          SINGLES: 5, ALL: 6,
        };

        const partyMap = new Map();
        for (const p of activeRoster) {
          if (p.partyCode) {
            if (!partyMap.has(p.partyCode)) partyMap.set(p.partyCode, []);
            partyMap.get(p.partyCode).push(p);
          }
        }

        const multiParties = [...partyMap.values()]
          .filter((members) => members.length >= 2)
          .sort((a, b) => b.length - a.length);
        const groupedIds = new Set(multiParties.flat().map((p) => p.id));
        const solos = activeRoster
          .filter((p) => !groupedIds.has(p.id))
          .sort((a, b) => (order[a.position] || 9) - (order[b.position] || 9) || a.id - b.id);

        const maxPerTeam = Math.ceil(activeRoster.length / 2);
        let countA = 0;
        let countB = 0;
        const assigned = [];
        let keptParties = 0;

        for (const group of multiParties) {
          // 인원 균형 한도(maxPerTeam)를 넘지 않으면 전원 같은 팀 배정
          if (countA <= countB && countA + group.length <= maxPerTeam) {
            for (const p of group) {
              countA += 1;
              assigned.push(repo.updateParticipationTeam(p.id, 'A'));
            }
            keptParties += 1;
          } else if (countB + group.length <= maxPerTeam) {
            for (const p of group) {
              countB += 1;
              assigned.push(repo.updateParticipationTeam(p.id, 'B'));
            }
            keptParties += 1;
          } else {
            // 소셜 밸런스 유지를 위해 불가피한 경우 분할 배정
            for (const p of group) {
              const target = countA <= countB ? 'A' : 'B';
              if (target === 'A') countA += 1;
              else countB += 1;
              assigned.push(repo.updateParticipationTeam(p.id, target));
            }
          }
        }

        for (const p of solos) {
          const targetTeam = countA <= countB ? 'A' : 'B';
          if (targetTeam === 'A') countA += 1;
          else countB += 1;
          assigned.push(repo.updateParticipationTeam(p.id, targetTeam));
        }

        const partyNote = keptParties > 0 ? ` · 동반 친구 ${keptParties}그룹 같은 팀 우선 배정` : '';
        repo.insertAuditLog({
          matchId,
          actorId: actor.id,
          action: 'ASSIGN_TEAMS',
          reason: `포지션 균형 팀 배정 완료 (RED ${countA}명 vs BLUE ${countB}명${partyNote})`,
        });

        return { participations: assigned, teamACount: countA, teamBCount: countB, keptParties };
      });
    },

    swapParticipationTeam(actor, participationId, targetTeam) {
      if (targetTeam !== 'A' && targetTeam !== 'B') {
        throw badInput('팀은 A 또는 B만 지정할 수 있습니다.');
      }
      return withTransaction(() => {
        const participation = repo.getParticipationById(participationId);
        if (!participation) throw notFound('참가 신청');

        const match = repo.getMatchById(participation.matchId);
        ensureHostOrAdmin(actor, match);

        if (match.matchType !== 'MERCENARY') {
          throw conflict('INVALID_MATCH_TYPE', '용병 매치에서만 참가자 팀을 변경할 수 있습니다.');
        }
        if (match.status === 'COMPLETED' || match.status === 'CANCELLED') {
          throw conflict('INVALID_STATE', '종료되었거나 취소된 매치는 팀을 변경할 수 없습니다.');
        }
        if (participation.status !== 'CONFIRMED' && participation.status !== 'ATTENDED') {
          throw conflict('INVALID_STATE', '확정 또는 출석 상태의 참가자만 팀을 배정할 수 있습니다.');
        }

        const prevTeam = participation.team || '미배정';
        const updated = repo.updateParticipationTeam(participation.id, targetTeam);
        repo.insertAuditLog({
          matchId: match.id,
          participationId: participation.id,
          targetUserId: participation.userId,
          actorId: actor.id,
          action: 'SWAP_TEAM',
          fromStatus: prevTeam,
          toStatus: targetTeam,
        });
        return updated;
      });
    },

    // =========================================================
    // 4. Team Battle Challenges (대결 신청, 철회, 수락, 거절)
    // =========================================================
    sendChallenge(actor, matchId, { challengerTeamId, message } = {}) {
      const teamId = Number(challengerTeamId);
      if (!Number.isInteger(teamId) || teamId <= 0) {
        throw badInput('대결을 신청할 팀(challengerTeamId)을 선택해주세요.');
      }
      const cleanMessage = validateReason(message, '출사표 메시지');

      return withTransaction(() => {
        const match = repo.getMatchById(matchId);
        if (!match) throw notFound('매치');

        if (match.matchType !== 'TEAM_BATTLE') {
          throw conflict('INVALID_MATCH_TYPE', '팀 대결 매치(TEAM_BATTLE)에만 대결을 신청할 수 있습니다.');
        }
        if (match.status !== 'RECRUITING') {
          throw conflict('INVALID_STATE', '이미 대결이 성사되었거나 종료·취소된 매치입니다.');
        }
        if (getMatchTimeRules(match, nowFn().getTime()).started) {
          throw conflict('MATCH_ALREADY_STARTED', '이미 시작된 매치에는 대결을 신청할 수 없습니다.');
        }

        const challengerTeam = repo.getTeamById(teamId);
        if (!challengerTeam) throw notFound('도전 팀');

        if (challengerTeam.captainId !== actor.id) {
          throw forbidden('FORBIDDEN', '해당 팀의 팀장(CAPTAIN)만 대결을 신청할 수 있습니다.');
        }
        if (challengerTeam.id === match.homeTeamId) {
          throw forbidden('SELF_CHALLENGE_FORBIDDEN', '본인 팀이 개설한 매치에는 대결을 신청할 수 없습니다.');
        }
        if (challengerTeam.penaltyActive) {
          throw forbidden(
            'TEAM_PENALTY_RESTRICTED',
            `팀 "${challengerTeam.name}"은(는) 노쇼 누적(${challengerTeam.noShowCount}회)으로 대결 신청이 제한되어 있습니다.`
          );
        }
        if (challengerTeam.sport !== match.sport) {
          throw conflict(
            'SPORT_MISMATCH',
            `도전 팀 "${challengerTeam.name}"의 종목(${SPORT_LABELS_KO[challengerTeam.sport] || challengerTeam.sport})과 매치 종목(${SPORT_LABELS_KO[match.sport] || match.sport})이 달라 대결을 신청할 수 없습니다.`
          );
        }
        ensureTeamMeetsMinRoster(challengerTeam, match.sport, '신청');
        const homeTeam = match.homeTeamId ? repo.getTeamById(match.homeTeamId) : null;
        if (homeTeam) {
          ensureTeamMeetsMinRoster(homeTeam, match.sport, '성사');
        }

        const existing = repo.findChallengeByMatchAndTeam(matchId, challengerTeam.id);
        if (existing) {
          throw conflict('ALREADY_CHALLENGED', '이미 이 매치에 대결을 신청한 이력이 있는 팀입니다.');
        }

        const overlap = repo.findOverlappingTeamMatch(challengerTeam.id, match.startTime, match.endTime, matchId);
        if (overlap) {
          throw conflict(
            'TEAM_TIME_CONFLICT',
            `도전 팀이 같은 시간대 다른 대결("${overlap.title}")에 이미 확정되어 있습니다.`
          );
        }

        let challenge;
        try {
          challenge = repo.insertChallenge({
            matchId,
            challengerTeamId: challengerTeam.id,
            requesterId: actor.id,
            message: cleanMessage,
          });
        } catch (err) {
          if (String(err.message).includes('UNIQUE constraint failed')) {
            throw conflict('ALREADY_CHALLENGED', '이미 이 매치에 대결을 신청한 팀입니다.');
          }
          throw err;
        }

        repo.insertAuditLog({
          matchId,
          targetTeamId: challengerTeam.id,
          actorId: actor.id,
          action: 'SEND_CHALLENGE',
          fromStatus: null,
          toStatus: 'PENDING',
          reason: cleanMessage,
        });

        return challenge;
      });
    },

    withdrawChallenge(actor, challengeId) {
      return withTransaction(() => {
        const challenge = repo.getChallengeById(challengeId);
        if (!challenge) throw notFound('대결 신청');

        const team = repo.getTeamById(challenge.challengerTeamId);
        if (team.captainId !== actor.id) {
          throw forbidden('FORBIDDEN', '신청 팀의 팀장만 대결 신청을 철회할 수 있습니다.');
        }
        if (challenge.status !== 'PENDING') {
          throw conflict('INVALID_STATE', '대기(PENDING) 상태의 대결 신청만 철회할 수 있습니다.');
        }

        const updated = repo.updateChallengeStatus(challengeId, 'WITHDRAWN', '도전 팀장 직접 철회');
        repo.insertAuditLog({
          matchId: challenge.matchId,
          targetTeamId: challenge.challengerTeamId,
          actorId: actor.id,
          action: 'WITHDRAW_CHALLENGE',
          fromStatus: 'PENDING',
          toStatus: 'WITHDRAWN',
        });
        return updated;
      });
    },

    acceptChallenge(actor, challengeId) {
      return withTransaction(() => {
        const challenge = repo.getChallengeById(challengeId);
        if (!challenge) throw notFound('대결 신청');

        const match = repo.getMatchById(challenge.matchId);
        ensureHostOrAdmin(actor, match);

        if (match.matchType !== 'TEAM_BATTLE') {
          throw conflict('INVALID_MATCH_TYPE', '팀 대결 매치가 아닙니다.');
        }
        if (match.status !== 'RECRUITING' || challenge.status !== 'PENDING') {
          throw conflict('INVALID_STATE', '대기 중인 대결 신청만 수락할 수 있습니다.');
        }
        if (getMatchTimeRules(match, nowFn().getTime()).started) {
          throw conflict('MATCH_ALREADY_STARTED', '이미 시작된 매치의 대결 신청은 수락할 수 없습니다.');
        }

        const homeTeam = match.homeTeamId ? repo.getTeamById(match.homeTeamId) : null;
        const challengerTeam = repo.getTeamById(challenge.challengerTeamId);

        // 수락 시점에 양 팀 페널티 재검사 (개설·신청 뒤에 노쇼 누적으로 페널티를 받은 팀과는 대결을 성사시키지 않는다)
        for (const [label, team] of [['홈 팀', homeTeam], ['도전 팀', challengerTeam]]) {
          if (team?.penaltyActive) {
            throw forbidden(
              'TEAM_PENALTY_RESTRICTED',
              `${label} "${team.name}"은(는) 노쇼 누적(${team.noShowCount}회)으로 대결이 제한되어 있어 대결을 수락할 수 없습니다.`
            );
          }
        }

        // 수락 시점에 양 팀 최소 로스터 인원(풋살 5명·축구 9명·농구 3명·배드민턴 2명) 재검사
        if (homeTeam) ensureTeamMeetsMinRoster(homeTeam, match.sport, '성사');
        if (challengerTeam) ensureTeamMeetsMinRoster(challengerTeam, match.sport, '성사');

        // 수락 시점에 원정 팀의 동시간대 확정 매치 충돌 재검사
        const overlap = repo.findOverlappingTeamMatch(
          challenge.challengerTeamId,
          match.startTime,
          match.endTime,
          match.id
        );
        if (overlap) {
          throw conflict(
            'TEAM_TIME_CONFLICT',
            `상대 팀("${challenge.challengerTeamName}")이 그사이 동시간대 다른 대결("${overlap.title}")에 확정되었습니다.`
          );
        }

        const accepted = repo.updateChallengeStatus(challenge.id, 'ACCEPTED');
        const acceptLogId = repo.insertAuditLog({
          matchId: match.id,
          targetTeamId: challenge.challengerTeamId,
          actorId: actor.id,
          action: 'ACCEPT_CHALLENGE',
          fromStatus: 'RECRUITING',
          toStatus: 'CLOSED',
          reason: `${challenge.challengerTeamName} 대결 수락`,
        });

        // 같은 매치의 다른 PENDING 신청들을 단일 트랜잭션으로 자동 거절
        const others = repo.listPendingChallengesForMatch(match.id, challenge.id);
        const autoRejected = [];
        for (const other of others) {
          const rej = repo.updateChallengeStatus(
            other.id,
            'REJECTED',
            `${challenge.challengerTeamName} 팀과 대결이 성사되어 자동 거절되었습니다.`
          );
          repo.insertAuditLog({
            matchId: match.id,
            targetTeamId: other.challengerTeamId,
            actorId: actor.id,
            action: 'AUTO_REJECT_CHALLENGE',
            fromStatus: 'PENDING',
            toStatus: 'REJECTED',
            reason: '타 팀 대결 성사로 자동 거절',
            causeLogId: acceptLogId,
          });
          autoRejected.push(rej);
        }

        const updatedMatch = repo.updateMatchStatusAndCount(match.id, {
          status: 'CLOSED',
          confirmedCount: match.confirmedCount,
          awayTeamId: challenge.challengerTeamId,
        });

        return { match: updatedMatch, accepted, autoRejected };
      });
    },

    rejectChallenge(actor, challengeId, reason) {
      const cleanReason = validateReason(reason, '거절 사유');
      return withTransaction(() => {
        const challenge = repo.getChallengeById(challengeId);
        if (!challenge) throw notFound('대결 신청');

        const match = repo.getMatchById(challenge.matchId);
        ensureHostOrAdmin(actor, match);

        if (match.status !== 'RECRUITING' || challenge.status !== 'PENDING') {
          throw conflict('INVALID_STATE', '대기 중인 대결 신청만 거절할 수 있습니다.');
        }

        const rejected = repo.updateChallengeStatus(challenge.id, 'REJECTED', cleanReason);
        repo.insertAuditLog({
          matchId: match.id,
          targetTeamId: challenge.challengerTeamId,
          actorId: actor.id,
          action: 'REJECT_CHALLENGE',
          fromStatus: 'PENDING',
          toStatus: 'REJECTED',
          reason: cleanReason,
        });
        return rejected;
      });
    },

    // =========================================================
    // 5. Match Lifecycle (Close, Attendance, Complete, Cancel)
    // =========================================================
    closeMatch(actor, matchId) {
      return withTransaction(() => {
        const match = repo.getMatchById(matchId);
        if (!match) throw notFound('매치');
        ensureHostOrAdmin(actor, match);

        if (match.matchType === 'TEAM_BATTLE') {
          throw conflict('INVALID_STATE', '팀 대결 매치는 상대 팀의 대결 신청을 수락하면 자동으로 확정(CLOSED)됩니다.');
        }
        if (match.status !== 'RECRUITING' && match.status !== 'FULL') {
          throw conflict('INVALID_STATE', '모집 중(RECRUITING) 또는 정원 마감(FULL) 상태에서만 모집 확정이 가능합니다.');
        }
        if (match.confirmedCount < 1) {
          throw conflict('NO_PARTICIPANTS', '확정 참가자가 1명 이상 있어야 모집을 확정할 수 있습니다.');
        }

        const updatedMatch = repo.updateMatchStatusAndCount(matchId, {
          status: 'CLOSED',
          confirmedCount: match.confirmedCount,
        });
        repo.insertAuditLog({
          matchId,
          actorId: actor.id,
          action: 'CLOSE_MATCH',
          fromStatus: match.status,
          toStatus: 'CLOSED',
        });
        return updatedMatch;
      });
    },

    recordAttendance(actor, participationId, attendanceStatus) {
      if (attendanceStatus !== 'ATTENDED' && attendanceStatus !== 'NO_SHOW') {
        throw badInput('출석 결과는 ATTENDED 또는 NO_SHOW여야 합니다.');
      }

      return withTransaction(() => {
        const participation = repo.getParticipationById(participationId);
        if (!participation) throw notFound('참가 신청');

        const match = repo.getMatchById(participation.matchId);
        ensureHostOrAdmin(actor, match);

        if (match.status !== 'CLOSED') {
          throw conflict('INVALID_STATE', '모집 확정(CLOSED) 상태의 매치에서만 출석·노쇼를 기록할 수 있습니다.');
        }
        if (participation.status !== 'CONFIRMED') {
          throw conflict('INVALID_STATE', '확정(CONFIRMED) 상태의 참가자만 출석·노쇼 처리할 수 있습니다.');
        }
        const timeRules = getMatchTimeRules(match, nowFn().getTime());
        if (attendanceStatus === 'ATTENDED' && !timeRules.attendanceOpen) {
          throw conflict('ATTENDANCE_NOT_OPEN', '출석 체크는 경기 시작 5분 전부터 할 수 있습니다.');
        }
        if (attendanceStatus === 'NO_SHOW' && !timeRules.noShowOpen) {
          throw conflict('ATTENDANCE_NOT_OPEN', '노쇼 처리는 경기 시작 시각 이후에만 할 수 있습니다.');
        }

        const updatedParticipation = repo.updateParticipationStatus(participation.id, attendanceStatus);
        const markLogId = repo.insertAuditLog({
          matchId: match.id,
          participationId: participation.id,
          targetUserId: participation.userId,
          actorId: actor.id,
          action: attendanceStatus === 'ATTENDED' ? 'MARK_ATTENDED' : 'MARK_NO_SHOW',
          fromStatus: 'CONFIRMED',
          toStatus: attendanceStatus,
        });

        let targetUser = repo.getUserById(participation.userId);
        let penaltyTriggered = false;

        if (attendanceStatus === 'ATTENDED') {
          targetUser = repo.adjustUserMannerTemp(participation.userId, TEMP_DELTAS.ATTENDED);
        } else if (attendanceStatus === 'NO_SHOW') {
          const wasRestricted = targetUser.penaltyActive;
          repo.incrementNoShow(participation.userId, penaltyThreshold);
          targetUser = repo.adjustUserMannerTemp(participation.userId, TEMP_DELTAS.NO_SHOW);
          if (!wasRestricted && targetUser.penaltyActive) {
            penaltyTriggered = true;
            repo.insertAuditLog({
              matchId: match.id,
              participationId: participation.id,
              targetUserId: participation.userId,
              actorId: actor.id,
              action: 'PENALTY_TRIGGERED',
              fromStatus: 'ACTIVE',
              toStatus: 'RESTRICTED',
              reason: `노쇼 ${targetUser.noShowCount}회 누적으로 신규 매치 참가 자동 제한`,
              causeLogId: markLogId,
            });
          }
        }

        return {
          participation: updatedParticipation,
          participant: targetUser,
          penaltyTriggered,
        };
      });
    },

    completeMatch(actor, matchId, payload = {}) {
      return withTransaction(() => {
        const match = repo.getMatchById(matchId);
        if (!match) throw notFound('매치');
        ensureHostOrAdmin(actor, match);

        if (match.status !== 'CLOSED') {
          throw conflict('INVALID_STATE', '모집 확정(CLOSED) 상태의 매치만 완료 처리할 수 있습니다.');
        }
        if (!getMatchTimeRules(match, nowFn().getTime()).started) {
          throw conflict('MATCH_NOT_STARTED', '경기 시작 시각 이후에만 결과를 입력하고 완료 처리할 수 있습니다.');
        }

        // --- TEAM_BATTLE 완료: 스코어 & 양 팀 전적(또는 원정 노쇼 페널티) 원자적 반영 ---
        if (match.matchType === 'TEAM_BATTLE') {
          if (!match.homeTeamId || !match.awayTeamId) {
            throw conflict('INVALID_STATE', '원정 팀이 확정되지 않은 팀 대결은 완료할 수 없습니다.');
          }

          const awayNoShow = Boolean(payload?.awayNoShow);
          let scoreA;
          let scoreB;
          let teamPenaltyTriggered = false;

          if (awayNoShow) {
            scoreA = 3;
            scoreB = 0;
            repo.updateTeamRecord(match.homeTeamId, { winsDelta: 1 });
            repo.updateTeamRecord(match.awayTeamId, { lossesDelta: 1 });

            const awayBefore = repo.getTeamById(match.awayTeamId);
            const awayAfter = repo.incrementTeamNoShow(match.awayTeamId, penaltyThreshold);

            const completeLogId = repo.insertAuditLog({
              matchId,
              targetTeamId: match.awayTeamId,
              actorId: actor.id,
              action: 'COMPLETE_MATCH',
              fromStatus: 'CLOSED',
              toStatus: 'COMPLETED',
              reason: `원정 팀(${awayAfter.name}) 무단 불참(노쇼) — 홈 팀 3:0 부전승`,
            });

            if (!awayBefore.penaltyActive && awayAfter.penaltyActive) {
              teamPenaltyTriggered = true;
              repo.insertAuditLog({
                matchId,
                targetTeamId: match.awayTeamId,
                actorId: actor.id,
                action: 'TEAM_PENALTY_TRIGGERED',
                fromStatus: 'ACTIVE',
                toStatus: 'RESTRICTED',
                reason: `팀 노쇼 ${awayAfter.noShowCount}회 누적으로 대결 신청 자동 제한`,
                causeLogId: completeLogId,
              });
            }
          } else {
            if (payload?.scoreA === undefined || payload?.scoreB === undefined) {
              throw badInput('팀 대결 완료 시 홈/원정 스코어(scoreA, scoreB)를 입력하거나 원정 노쇼를 선택해주세요.');
            }
            scoreA = validateScoreValue(payload.scoreA, '홈 팀 스코어');
            scoreB = validateScoreValue(payload.scoreB, '원정 팀 스코어');

            if (scoreA > scoreB) {
              repo.updateTeamRecord(match.homeTeamId, { winsDelta: 1 });
              repo.updateTeamRecord(match.awayTeamId, { lossesDelta: 1 });
            } else if (scoreA < scoreB) {
              repo.updateTeamRecord(match.homeTeamId, { lossesDelta: 1 });
              repo.updateTeamRecord(match.awayTeamId, { winsDelta: 1 });
            } else {
              repo.updateTeamRecord(match.homeTeamId, { drawsDelta: 1 });
              repo.updateTeamRecord(match.awayTeamId, { drawsDelta: 1 });
            }

            repo.insertAuditLog({
              matchId,
              actorId: actor.id,
              action: 'RECORD_SCORE',
              fromStatus: 'CLOSED',
              toStatus: 'COMPLETED',
              reason: `최종 스코어 ${match.homeTeamName} ${scoreA} : ${scoreB} ${match.awayTeamName}`,
            });
          }

          const updatedMatch = repo.updateMatchStatusAndCount(matchId, {
            status: 'COMPLETED',
            confirmedCount: match.confirmedCount,
            scoreA,
            scoreB,
            awayNoShow,
          });
          return {
            match: updatedMatch,
            homeTeam: repo.getTeamById(match.homeTeamId),
            awayTeam: repo.getTeamById(match.awayTeamId),
            teamPenaltyTriggered,
          };
        }

        // --- MERCENARY 완료 ---
        const unchecked = repo.countUncheckedConfirmed(matchId);
        if (unchecked > 0) {
          throw conflict(
            'UNCHECKED_PARTICIPANTS',
            `아직 출석·노쇼 체크가 되지 않은 확정 참가자가 ${unchecked}명 있습니다.`
          );
        }

        let scoreA = undefined;
        let scoreB = undefined;
        if (payload?.scoreA !== undefined && payload?.scoreA !== '' && payload?.scoreB !== undefined && payload?.scoreB !== '') {
          scoreA = validateScoreValue(payload.scoreA, 'A팀 스코어');
          scoreB = validateScoreValue(payload.scoreB, 'B팀 스코어');
        }

        repo.bulkUpdateMatchParticipations(matchId, ['WAITLISTED'], 'CANCELLED');

        const updatedMatch = repo.updateMatchStatusAndCount(matchId, {
          status: 'COMPLETED',
          confirmedCount: match.confirmedCount,
          scoreA,
          scoreB,
        });
        repo.insertAuditLog({
          matchId,
          actorId: actor.id,
          action: 'COMPLETE_MATCH',
          fromStatus: 'CLOSED',
          toStatus: 'COMPLETED',
          reason: scoreA !== undefined ? `최종 스코어 RED ${scoreA} : ${scoreB} BLUE` : null,
        });
        return { match: updatedMatch };
      });
    },

    cancelMatch(actor, matchId, reason) {
      const cleanReason = validateReason(reason, '매치 취소 사유');

      return withTransaction(() => {
        const match = repo.getMatchById(matchId);
        if (!match) throw notFound('매치');
        ensureHostOrAdmin(actor, match);

        if (match.status === 'COMPLETED' || match.status === 'CANCELLED') {
          throw conflict('INVALID_STATE', '이미 완료되었거나 취소된 매치는 다시 취소할 수 없습니다.');
        }
        // 취소는 CONFIRMED·WAITLISTED만 정리하므로, 출석·노쇼 기록이 있으면 취소된 경기의 노쇼 횟수·페널티가 남는다.
        // 기록이 하나라도 있으면 취소 대신 남은 출석 체크 후 완료 처리하도록 막는다.
        const hasAttendanceRecord = repo
          .listParticipationsByMatch(matchId)
          .some((p) => p.status === 'ATTENDED' || p.status === 'NO_SHOW');
        if (hasAttendanceRecord) {
          throw conflict(
            'ATTENDANCE_RECORDED',
            '출석·노쇼 기록이 있는 매치는 취소할 수 없습니다. 남은 출석 체크 후 완료 처리해주세요.'
          );
        }

        const affectedCount = repo.bulkUpdateMatchParticipations(
          matchId,
          ['CONFIRMED', 'WAITLISTED'],
          'MATCH_CANCELLED'
        );

        if (match.matchType === 'TEAM_BATTLE') {
          const pendingChallenges = repo.listPendingChallengesForMatch(matchId);
          for (const ch of pendingChallenges) {
            repo.updateChallengeStatus(ch.id, 'REJECTED', '매치 취소로 대결 신청이 자동 종료되었습니다.');
          }
        }

        const updatedMatch = repo.updateMatchStatusAndCount(matchId, {
          status: 'CANCELLED',
          confirmedCount: 0,
          cancelReason: cleanReason,
        });

        repo.insertAuditLog({
          matchId,
          actorId: actor.id,
          action: 'CANCEL_MATCH',
          fromStatus: match.status,
          toStatus: 'CANCELLED',
          reason: cleanReason,
        });

        return { match: updatedMatch, affectedParticipants: affectedCount };
      });
    },

    resetUserPenalty(actor, targetUserId, reason) {
      if (actor.role !== 'ADMIN') {
        throw forbidden('FORBIDDEN', '관리자(ADMIN)만 노쇼 페널티를 해제할 수 있습니다.');
      }
      const cleanReason = validateReason(reason, '페널티 해제 사유');

      return withTransaction(() => {
        const user = repo.getUserById(targetUserId);
        if (!user) throw notFound('사용자');
        if (user.noShowCount === 0 && !user.penaltyActive) {
          throw conflict('INVALID_STATE', '노쇼 기록이나 페널티가 없는 사용자입니다.');
        }

        const updatedUser = repo.resetPenalty(targetUserId);
        repo.insertAuditLog({
          targetUserId,
          actorId: actor.id,
          action: 'RESET_PENALTY',
          fromStatus: user.penaltyActive ? 'RESTRICTED' : 'WARNING',
          toStatus: 'ACTIVE',
          reason: cleanReason,
        });
        return updatedUser;
      });
    },

    // =========================================================
    // 6. Mercenary Profiles (용병 이력서) & Scout Offers (스카우트 제안)
    // =========================================================
    upsertMercenaryProfile(actor, input) {
      if (actor.role === 'ADMIN') {
        throw forbidden('FORBIDDEN', '관리자 계정은 용병 이력서를 등록할 수 없습니다.');
      }
      const sport = typeof input?.sport === 'string' ? input.sport.trim().toUpperCase() : 'FUTSAL';
      const position = typeof input?.position === 'string' ? input.position.trim().toUpperCase() : actor.position || 'ALL';
      const skillLevel = typeof input?.skillLevel === 'string' ? input.skillLevel.trim().toUpperCase() : 'INTERMEDIATE';
      const preferredFoot = typeof input?.preferredFoot === 'string' ? input.preferredFoot.trim().toUpperCase() : 'RIGHT';
      const region = typeof input?.region === 'string' ? input.region.trim() : '';
      const availableTime = typeof input?.availableTime === 'string' ? input.availableTime.trim() : '';
      const bio = typeof input?.bio === 'string' ? input.bio.trim() : '';
      const status = typeof input?.status === 'string' ? input.status.trim().toUpperCase() : 'OPEN';

      if (!ALLOWED_SPORTS.has(sport)) throw badInput('종목은 FUTSAL, SOCCER, BASKETBALL, BADMINTON 중 하나여야 합니다.');
      if (!isValidPositionForSport(sport, position)) {
        throw badInput(`${sport} 종목의 포지션은 ${getCanonicalPositions(sport).join(', ')} 중 하나여야 합니다.`);
      }
      if (!ALLOWED_TEAM_SKILLS.has(skillLevel)) throw badInput('실력은 BEGINNER, INTERMEDIATE, ADVANCED 중 하나여야 합니다.');
      if (!ALLOWED_FEET.has(preferredFoot)) throw badInput('주발은 RIGHT, LEFT, BOTH 중 하나여야 합니다.');
      if (region.length < 2 || region.length > 60) throw badInput('활동 지역은 2~60자로 입력해주세요.');
      if (availableTime.length < 2 || availableTime.length > 80) throw badInput('가능 시간대는 2~80자로 입력해주세요.');
      if (bio.length < 10 || bio.length > 300) throw badInput('자기소개·경력은 10~300자로 입력해주세요.');
      if (!ALLOWED_PROFILE_STATUS.has(status)) throw badInput('프로필 상태는 OPEN 또는 PAUSED여야 합니다.');

      return withTransaction(() => {
        const freshUser = repo.getUserById(actor.id);
        if (status === 'OPEN' && freshUser.penaltyActive) {
          throw forbidden('PENALTY_RESTRICTED', '노쇼 페널티 제한 상태에서는 용병 이력서를 공개(OPEN)할 수 없습니다.');
        }

        const before = repo.getProfileByUserId(actor.id);
        const profile = repo.upsertProfile({
          userId: actor.id,
          sport,
          position,
          skillLevel,
          preferredFoot,
          region,
          availableTime,
          bio,
          status,
        });
        repo.insertAuditLog({
          targetUserId: actor.id,
          actorId: actor.id,
          action: 'UPSERT_PROFILE',
          fromStatus: before ? before.status : null,
          toStatus: profile.status,
          reason: `${sport} · ${position} · ${region}`,
        });
        return profile;
      });
    },

    setProfileStatus(actor, status) {
      const cleanStatus = typeof status === 'string' ? status.trim().toUpperCase() : '';
      if (!ALLOWED_PROFILE_STATUS.has(cleanStatus)) {
        throw badInput('프로필 상태는 OPEN 또는 PAUSED여야 합니다.');
      }
      return withTransaction(() => {
        const existing = repo.getProfileByUserId(actor.id);
        if (!existing) throw notFound('용병 이력서');

        const freshUser = repo.getUserById(actor.id);
        if (cleanStatus === 'OPEN' && freshUser.penaltyActive) {
          throw forbidden('PENALTY_RESTRICTED', '노쇼 페널티 제한 상태에서는 이력서를 다시 공개(OPEN)할 수 없습니다.');
        }

        const updated = repo.updateProfileStatus(actor.id, cleanStatus);
        repo.insertAuditLog({
          targetUserId: actor.id,
          actorId: actor.id,
          action: 'UPSERT_PROFILE',
          fromStatus: existing.status,
          toStatus: cleanStatus,
          reason: cleanStatus === 'PAUSED' ? '용병 이력서 일시중지' : '용병 이력서 공개 전환',
        });
        return updated;
      });
    },

    sendScoutOffer(actor, profileId, input) {
      const offerType = typeof input?.offerType === 'string' ? input.offerType.trim().toUpperCase() : '';
      if (offerType !== 'MATCH_INVITE' && offerType !== 'TEAM_INVITE') {
        throw badInput('제안 유형은 MATCH_INVITE 또는 TEAM_INVITE여야 합니다.');
      }
      const cleanMessage = validateReason(input?.message, '스카우트 제안 메시지');

      return withTransaction(() => {
        const profile = repo.getProfileById(profileId);
        if (!profile) throw notFound('용병 이력서');

        if (profile.userId === actor.id) {
          throw forbidden('SELF_SCOUT_FORBIDDEN', '본인의 용병 이력서에는 스카우트 제안을 보낼 수 없습니다.');
        }
        if (profile.status !== 'OPEN') {
          throw conflict('PROFILE_PAUSED', '현재 스카우트를 일시중지(PAUSED)한 선수입니다.');
        }

        const targetUser = repo.getUserById(profile.userId);
        if (targetUser.penaltyActive) {
          throw conflict('TARGET_PENALTY_RESTRICTED', '노쇼 페널티로 제한된 선수에게는 스카우트 제안을 보낼 수 없습니다.');
        }

        let targetMatchId = null;
        let targetTeamId = null;

        if (offerType === 'MATCH_INVITE') {
          const matchId = Number(input?.targetMatchId);
          if (!Number.isInteger(matchId) || matchId <= 0) {
            throw badInput('초대할 매치(targetMatchId)를 선택해주세요.');
          }
          const match = repo.getMatchById(matchId);
          if (!match) throw notFound('매치');
          if (match.matchType !== 'MERCENARY') {
            throw conflict('INVALID_MATCH_TYPE', '용병 모집 매치로만 개인 스카우트 초대가 가능합니다.');
          }
          if (actor.role !== 'ADMIN' && (actor.role !== 'HOST' || match.hostId !== actor.id)) {
            throw forbidden('FORBIDDEN', '해당 매치의 담당 호스트만 용병 초대를 보낼 수 있습니다.');
          }
          if (match.status !== 'RECRUITING') {
            throw conflict('INVALID_STATE', '빈자리가 있는 모집 중(RECRUITING) 매치로만 초대할 수 있습니다.');
          }
          if (getMatchTimeRules(match, nowFn().getTime()).started) {
            throw conflict('MATCH_ALREADY_STARTED', '이미 시작된 매치로는 용병 초대를 보낼 수 없습니다.');
          }
          if (repo.findParticipationByMatchAndUser(matchId, profile.userId)) {
            throw conflict('ALREADY_JOINED', '이미 해당 매치에 신청 이력이 있는 선수입니다.');
          }
          if (repo.findPendingScoutOffer({ targetUserId: profile.userId, offerType, targetMatchId: matchId })) {
            throw conflict('DUPLICATE_OFFER', '이미 해당 매치로 대기 중인 스카우트 제안을 보냈습니다.');
          }
          targetMatchId = matchId;
        } else {
          const teamId = Number(input?.targetTeamId);
          if (!Number.isInteger(teamId) || teamId <= 0) {
            throw badInput('영입할 팀(targetTeamId)을 선택해주세요.');
          }
          const team = repo.getTeamById(teamId);
          if (!team) throw notFound('팀');
          if (actor.role !== 'ADMIN' && team.captainId !== actor.id) {
            throw forbidden('FORBIDDEN', '해당 팀의 팀장(CAPTAIN)만 팀 영입 제안을 보낼 수 있습니다.');
          }
          if (repo.findTeamMember(teamId, profile.userId)) {
            throw conflict('ALREADY_TEAM_MEMBER', '이미 해당 팀에 소속된 선수입니다.');
          }
          if (repo.findPendingScoutOffer({ targetUserId: profile.userId, offerType, targetTeamId: teamId })) {
            throw conflict('DUPLICATE_OFFER', '이미 해당 팀으로 대기 중인 영입 제안을 보냈습니다.');
          }
          targetTeamId = teamId;
        }

        const offer = repo.insertScoutOffer({
          profileId: profile.id,
          targetUserId: profile.userId,
          senderId: actor.id,
          offerType,
          targetMatchId,
          targetTeamId,
          message: cleanMessage,
        });

        repo.insertAuditLog({
          matchId: targetMatchId,
          targetUserId: profile.userId,
          targetTeamId,
          actorId: actor.id,
          action: 'SEND_SCOUT_OFFER',
          fromStatus: null,
          toStatus: 'PENDING',
          reason: cleanMessage,
        });

        return offer;
      });
    },

    acceptScoutOffer(actor, offerId) {
      return withTransaction(() => {
        const offer = repo.getScoutOfferById(offerId);
        if (!offer) throw notFound('스카우트 제안');

        if (offer.targetUserId !== actor.id) {
          throw forbidden('FORBIDDEN', '본인에게 도착한 스카우트 제안만 수락할 수 있습니다.');
        }
        if (offer.status !== 'PENDING') {
          throw conflict('INVALID_STATE', '이미 처리된 스카우트 제안입니다.');
        }

        const freshUser = repo.getUserById(actor.id);
        if (freshUser.penaltyActive) {
          throw forbidden('PENALTY_RESTRICTED', '노쇼 페널티 제한 상태에서는 스카우트 제안을 수락할 수 없습니다.');
        }

        const profile = repo.getProfileById(offer.profileId);

        if (offer.offerType === 'MATCH_INVITE') {
          const match = repo.getMatchById(offer.targetMatchId);
          if (!match) throw notFound('매치');
          if (match.status !== 'RECRUITING' || match.confirmedCount >= match.maxPlayers) {
            throw conflict('CAPACITY_FULL', '그사이 매치 정원이 마감되어 초대를 수락할 수 없습니다.');
          }
          if (getMatchTimeRules(match, nowFn().getTime()).started) {
            throw conflict('MATCH_ALREADY_STARTED', '이미 시작된 매치의 초대는 수락할 수 없습니다.');
          }
          if (repo.findParticipationByMatchAndUser(match.id, actor.id)) {
            throw conflict('ALREADY_JOINED', '이미 해당 매치에 신청 이력이 있습니다.');
          }
          const overlap = repo.findOverlappingParticipation(actor.id, match.startTime, match.endTime, match.id);
          if (overlap) {
            throw conflict(
              'TIME_CONFLICT',
              `시간이 겹치는 다른 매치("${overlap.title}")가 있어 초대를 수락할 수 없습니다.`
            );
          }

          const acceptedOffer = repo.updateScoutOfferStatus(offer.id, 'ACCEPTED');
          const acceptLogId = repo.insertAuditLog({
            matchId: match.id,
            targetUserId: actor.id,
            actorId: actor.id,
            action: 'ACCEPT_SCOUT_OFFER',
            fromStatus: 'PENDING',
            toStatus: 'ACCEPTED',
            reason: '스카우트 매치 초대 수락',
          });

          const preferredPos = profile && isValidPositionForSport(match.sport, profile.position)
            ? profile.position
            : isValidPositionForSport(match.sport, actor.position)
              ? actor.position
              : 'ALL';
          const participation = repo.insertParticipation({
            matchId: match.id,
            userId: actor.id,
            position: preferredPos,
            status: 'CONFIRMED',
          });
          const nextCount = match.confirmedCount + 1;
          const nextMatchStatus = nextCount >= match.maxPlayers ? 'FULL' : 'RECRUITING';
          const updatedMatch = repo.updateMatchStatusAndCount(match.id, {
            status: nextMatchStatus,
            confirmedCount: nextCount,
          });

          repo.insertAuditLog({
            matchId: match.id,
            participationId: participation.id,
            targetUserId: actor.id,
            actorId: actor.id,
            action: 'JOIN_CONFIRMED',
            fromStatus: null,
            toStatus: 'CONFIRMED',
            reason: '스카우트 초대 수락으로 자동 확정',
            causeLogId: acceptLogId,
          });

          return { offer: acceptedOffer, participation, match: updatedMatch };
        }

        // TEAM_INVITE 수락 -> 팀 멤버 자동 합류 (단일 트랜잭션)
        const team = repo.getTeamById(offer.targetTeamId);
        if (!team) throw notFound('팀');
        if (repo.findTeamMember(team.id, actor.id)) {
          throw conflict('ALREADY_TEAM_MEMBER', '이미 해당 팀에 소속되어 있습니다.');
        }

        const acceptedOffer = repo.updateScoutOfferStatus(offer.id, 'ACCEPTED');
        repo.insertTeamMember(team.id, actor.id, 'MEMBER');
        repo.insertAuditLog({
          targetUserId: actor.id,
          targetTeamId: team.id,
          actorId: actor.id,
          action: 'ACCEPT_SCOUT_OFFER',
          fromStatus: 'PENDING',
          toStatus: 'ACCEPTED',
          reason: `팀 "${team.name}" 영입 제안 수락 및 합류`,
        });

        return { offer: acceptedOffer, team: repo.getTeamById(team.id) };
      });
    },

    declineScoutOffer(actor, offerId) {
      return withTransaction(() => {
        const offer = repo.getScoutOfferById(offerId);
        if (!offer) throw notFound('스카우트 제안');
        if (offer.targetUserId !== actor.id) {
          throw forbidden('FORBIDDEN', '본인에게 도착한 제안만 거절할 수 있습니다.');
        }
        if (offer.status !== 'PENDING') {
          throw conflict('INVALID_STATE', '이미 처리된 스카우트 제안입니다.');
        }

        const declined = repo.updateScoutOfferStatus(offer.id, 'DECLINED');
        repo.insertAuditLog({
          matchId: offer.targetMatchId,
          targetUserId: actor.id,
          targetTeamId: offer.targetTeamId,
          actorId: actor.id,
          action: 'DECLINE_SCOUT_OFFER',
          fromStatus: 'PENDING',
          toStatus: 'DECLINED',
        });
        return declined;
      });
    },

    cancelScoutOffer(actor, offerId) {
      return withTransaction(() => {
        const offer = repo.getScoutOfferById(offerId);
        if (!offer) throw notFound('스카우트 제안');
        if (offer.senderId !== actor.id && actor.role !== 'ADMIN') {
          throw forbidden('FORBIDDEN', '제안을 보낸 본인만 철회할 수 있습니다.');
        }
        if (offer.status !== 'PENDING') {
          throw conflict('INVALID_STATE', '대기(PENDING) 중인 제안만 철회할 수 있습니다.');
        }

        const cancelled = repo.updateScoutOfferStatus(offer.id, 'CANCELLED');
        repo.insertAuditLog({
          matchId: offer.targetMatchId,
          targetUserId: offer.targetUserId,
          targetTeamId: offer.targetTeamId,
          actorId: actor.id,
          action: 'CANCEL_SCOUT_OFFER',
          fromStatus: 'PENDING',
          toStatus: 'CANCELLED',
        });
        return cancelled;
      });
    },

    // --- Player Reviews, One-line Comments & POM Votes ---
    submitPlayerReview(actor, matchId, payload = {}) {
      const revieweeId = Number(payload.revieweeId);
      if (!Number.isSafeInteger(revieweeId) || revieweeId <= 0) {
        throw badInput('평가 대상 선수(revieweeId)를 올바르게 선택해주세요.');
      }
      if (revieweeId === actor.id) {
        throw forbidden('SELF_REVIEW_FORBIDDEN', '자기 자신은 평가할 수 없습니다.');
      }

      const sentiment = typeof payload.sentiment === 'string' ? payload.sentiment.trim().toUpperCase() : 'GOOD';
      if (sentiment !== 'GOOD' && sentiment !== 'BAD') {
        throw badInput('평가 구분(sentiment)은 GOOD 또는 BAD여야 합니다.');
      }

      const rawRating = payload.skillRating === undefined ? (sentiment === 'GOOD' ? 5 : 2) : Number(payload.skillRating);
      if (!Number.isInteger(rawRating) || rawRating < 1 || rawRating > 5) {
        throw badInput('실력 평점(skillRating)은 1~5 사이의 정수여야 합니다.');
      }

      const rawSkillTags = Array.isArray(payload.skillTags) ? payload.skillTags : [];
      const rawMannerTags = Array.isArray(payload.mannerTags) ? payload.mannerTags : [];
      const skillTags = [...new Set(rawSkillTags.map((t) => String(t).trim().toUpperCase()).filter(Boolean))];
      const mannerTags = [...new Set(rawMannerTags.map((t) => String(t).trim().toUpperCase()).filter(Boolean))];

      if (skillTags.length > 3 || mannerTags.length > 3) {
        throw badInput('실력 태그와 매너 태그는 각각 최대 3개까지 선택할 수 있습니다.');
      }
      for (const code of skillTags) {
        if (!SKILL_TAG_SET.has(code)) {
          throw badInput(`지원하지 않는 실력 태그입니다: ${code}`);
        }
      }
      if (sentiment === 'GOOD') {
        for (const code of mannerTags) {
          if (!MANNER_TAG_SET.has(code)) {
            throw badInput(`지원하지 않는 매너 칭찬 태그입니다: ${code}`);
          }
        }
        if (skillTags.length === 0 && mannerTags.length === 0) {
          throw badInput('실력 또는 매너 칭찬 태그를 1개 이상 선택해주세요.');
        }
      } else {
        if (skillTags.length > 0) {
          throw badInput('비매너 피드백(BAD)에서는 실력 칭찬 태그를 함께 선택할 수 없습니다.');
        }
        if (mannerTags.length === 0) {
          throw badInput('비매너 피드백 사유 태그를 1개 이상 선택해주세요.');
        }
        for (const code of mannerTags) {
          if (!BAD_MANNER_TAG_SET.has(code)) {
            throw badInput(`지원하지 않는 비매너 사유 태그입니다: ${code}`);
          }
        }
      }

      const comment = typeof payload.comment === 'string' ? payload.comment.trim() : '';
      if (comment.length > 120) {
        throw badInput('한 줄 코멘트는 최대 120자까지 작성할 수 있습니다.');
      }

      return withTransaction(() => {
        const match = repo.getMatchById(matchId);
        if (!match) throw notFound('매치');
        if (match.status !== 'COMPLETED') {
          throw conflict('INVALID_STATE', '경기가 완료된(COMPLETED) 매치에서만 선수 평가를 남길 수 있습니다.');
        }

        if (match.matchType === 'TEAM_BATTLE') {
          if (match.awayNoShow) {
            throw conflict('FORFEIT_NO_REVIEW', '원정 팀 노쇼 부전승 경기에서는 선수 평가를 남길 수 없습니다.');
          }
          const squadIds = new Set([
            ...(match.homeTeamId ? repo.listTeamMembers(match.homeTeamId) : []),
            ...(match.awayTeamId ? repo.listTeamMembers(match.awayTeamId) : []),
          ].map((m) => m.userId));
          const isHost = match.hostId === actor.id;
          if (!isHost && !squadIds.has(actor.id)) {
            throw forbidden('NOT_ELIGIBLE_REVIEWER', '해당 팀 대결의 홈·원정 팀 소속 멤버 또는 호스트만 평가할 수 있습니다.');
          }
          if (!squadIds.has(revieweeId)) {
            throw conflict('REVIEWEE_NOT_ATTENDED', '해당 팀 대결에 출전한 홈·원정 팀 멤버만 평가 대상으로 선택할 수 있습니다.');
          }
        } else {
          const isHost = match.hostId === actor.id;
          const actorParticipation = repo.findParticipationByMatchAndUser(matchId, actor.id);
          if (!isHost && (!actorParticipation || actorParticipation.status !== 'ATTENDED')) {
            throw forbidden('NOT_ELIGIBLE_REVIEWER', '해당 매치에 실제 출석(ATTENDED)한 참가자 또는 호스트만 평가할 수 있습니다.');
          }

          const revieweeParticipation = repo.findParticipationByMatchAndUser(matchId, revieweeId);
          if (!revieweeParticipation || revieweeParticipation.status !== 'ATTENDED') {
            throw conflict('REVIEWEE_NOT_ATTENDED', '실제 출석(ATTENDED) 확인된 참가자만 평가 대상으로 선택할 수 있습니다.');
          }
        }

        const dup = repo.findPlayerReview(matchId, actor.id, revieweeId);
        if (dup) {
          throw conflict('ALREADY_REVIEWED', '이 매치에서 해당 선수를 이미 평가했습니다.');
        }

        const tempDelta = computeReviewTempDelta(sentiment, mannerTags);
        const review = repo.insertPlayerReview({
          matchId,
          reviewerId: actor.id,
          revieweeId,
          sentiment,
          skillRating: rawRating,
          skillTags,
          mannerTags,
          comment,
          tempDelta,
        });

        const updatedReviewee = repo.adjustUserMannerTemp(revieweeId, tempDelta);
        const deltaStr = `${tempDelta >= 0 ? '+' : ''}${tempDelta.toFixed(1)}°C`;
        repo.insertAuditLog({
          matchId,
          targetUserId: revieweeId,
          actorId: actor.id,
          action: 'SUBMIT_REVIEW',
          fromStatus: null,
          toStatus: sentiment,
          reason: `선수 평가 등록 (${deltaStr})${comment ? ` — ${comment.slice(0, 40)}` : ''}`,
        });

        return {
          review,
          reviewee: updatedReviewee,
          tempDelta,
        };
      });
    },

    voteMatchPom(actor, matchId, payload = {}) {
      const nomineeId = Number(payload.nomineeId);
      if (!Number.isSafeInteger(nomineeId) || nomineeId <= 0) {
        throw badInput('오늘의 POM 후보(nomineeId)를 올바르게 선택해주세요.');
      }
      if (nomineeId === actor.id) {
        throw forbidden('SELF_VOTE_FORBIDDEN', '자기 자신에게는 POM 투표를 할 수 없습니다.');
      }

      return withTransaction(() => {
        const match = repo.getMatchById(matchId);
        if (!match) throw notFound('매치');
        if (match.status !== 'COMPLETED') {
          throw conflict('INVALID_STATE', '경기가 완료된(COMPLETED) 매치에서만 POM 투표를 할 수 있습니다.');
        }

        if (match.matchType === 'TEAM_BATTLE') {
          if (match.awayNoShow) {
            throw conflict('FORFEIT_NO_REVIEW', '원정 팀 노쇼 부전승 경기에서는 POM 투표를 진행할 수 없습니다.');
          }
          const squadIds = new Set([
            ...(match.homeTeamId ? repo.listTeamMembers(match.homeTeamId) : []),
            ...(match.awayTeamId ? repo.listTeamMembers(match.awayTeamId) : []),
          ].map((m) => m.userId));
          const isHost = match.hostId === actor.id;
          if (!isHost && !squadIds.has(actor.id)) {
            throw forbidden('NOT_ELIGIBLE_VOTER', '해당 팀 대결의 홈·원정 팀 소속 멤버 또는 호스트만 POM 투표에 참여할 수 있습니다.');
          }
          if (!squadIds.has(nomineeId)) {
            throw conflict('NOMINEE_NOT_ATTENDED', '해당 팀 대결에 출전한 홈·원정 팀 멤버만 POM 후보로 투표할 수 있습니다.');
          }
        } else {
          const isHost = match.hostId === actor.id;
          const actorParticipation = repo.findParticipationByMatchAndUser(matchId, actor.id);
          if (!isHost && (!actorParticipation || actorParticipation.status !== 'ATTENDED')) {
            throw forbidden('NOT_ELIGIBLE_VOTER', '해당 매치에 실제 출석(ATTENDED)한 참가자 또는 호스트만 POM 투표에 참여할 수 있습니다.');
          }

          const nomineeParticipation = repo.findParticipationByMatchAndUser(matchId, nomineeId);
          if (!nomineeParticipation || nomineeParticipation.status !== 'ATTENDED') {
            throw conflict('NOMINEE_NOT_ATTENDED', '실제 출석(ATTENDED) 확인된 참가자만 POM 후보로 투표할 수 있습니다.');
          }
        }

        const existingVote = repo.findPomVote(matchId, actor.id);
        if (existingVote) {
          throw conflict('ALREADY_VOTED_POM', '이 매치의 POM 투표를 이미 완료했습니다.');
        }

        repo.insertPomVote({ matchId, voterId: actor.id, nomineeId });
        const updatedNominee = repo.adjustUserMannerTemp(nomineeId, TEMP_DELTAS.POM_VOTE);
        repo.insertAuditLog({
          matchId,
          targetUserId: nomineeId,
          actorId: actor.id,
          action: 'VOTE_POM',
          fromStatus: null,
          toStatus: 'VOTED',
          reason: `오늘의 POM 투표 (+${TEMP_DELTAS.POM_VOTE.toFixed(1)}°C)`,
        });

        return {
          nominee: updatedNominee,
          pomSummary: repo.getMatchPomSummary(matchId, actor.id),
        };
      });
    },
  };
}
