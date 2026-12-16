import { toPublicUser } from './auth.js';
import { ALL_TAG_LABELS, clampMannerTemp, getMannerGrade } from './reviews.js';

function parseTagList(raw) {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function mapPlayerReview(row) {
  if (!row) return null;
  const skillTags = parseTagList(row.skill_tags);
  const mannerTags = parseTagList(row.manner_tags);
  return {
    id: row.id,
    matchId: row.match_id,
    matchTitle: row.match_title ?? undefined,
    matchSport: row.match_sport ?? undefined,
    matchStartTime: row.match_start_time ?? undefined,
    reviewerId: row.reviewer_id,
    reviewerName: row.reviewer_name ?? undefined,
    reviewerUsername: row.reviewer_username ?? undefined,
    revieweeId: row.reviewee_id,
    revieweeName: row.reviewee_name ?? undefined,
    revieweeUsername: row.reviewee_username ?? undefined,
    sentiment: row.sentiment,
    skillRating: row.skill_rating,
    skillTags,
    mannerTags,
    comment: row.comment || '',
    tempDelta: Number(row.temp_delta ?? 0),
    createdAt: row.created_at,
  };
}

function mapTeam(row) {
  if (!row) return null;
  const totalGames = (row.wins || 0) + (row.draws || 0) + (row.losses || 0);
  const points = (row.wins || 0) * 3 + (row.draws || 0);
  const winRate = totalGames > 0 ? Math.round(((row.wins || 0) / totalGames) * 100) : 0;
  return {
    id: row.id,
    name: row.name,
    sport: row.sport,
    skillLevel: row.skill_level,
    color: row.color,
    description: row.description,
    captainId: row.captain_id,
    captainName: row.captain_name ?? undefined,
    captainUsername: row.captain_username ?? undefined,
    memberCount: row.member_count ?? undefined,
    wins: row.wins,
    draws: row.draws,
    losses: row.losses,
    points,
    winRate,
    noShowCount: row.no_show_count,
    penaltyActive: Boolean(row.penalty_active),
    createdAt: row.created_at,
  };
}

function mapTeamMember(row) {
  if (!row) return null;
  const mannerTemp = clampMannerTemp(row.user_manner_temp ?? 36.5);
  return {
    id: row.id,
    teamId: row.team_id,
    userId: row.user_id,
    username: row.username,
    userName: row.user_name,
    position: row.user_position,
    role: row.role,
    mannerTemp,
    mannerGrade: getMannerGrade(mannerTemp),
    noShowCount: row.user_no_show_count,
    penaltyActive: Boolean(row.user_penalty_active),
    joinedAt: row.joined_at,
  };
}

function mapMatch(row) {
  if (!row) return null;
  return {
    id: row.id,
    hostId: row.host_id,
    hostName: row.host_name ?? undefined,
    hostUsername: row.host_username ?? undefined,
    matchType: row.match_type || 'MERCENARY',
    skillLevel: row.skill_level || 'ANY',
    homeTeamId: row.home_team_id ?? null,
    homeTeamName: row.home_team_name ?? null,
    homeTeamColor: row.home_team_color ?? null,
    homeTeamRecord: row.home_team_id
      ? { wins: row.home_wins ?? 0, draws: row.home_draws ?? 0, losses: row.home_losses ?? 0 }
      : null,
    awayTeamId: row.away_team_id ?? null,
    awayTeamName: row.away_team_name ?? null,
    awayTeamColor: row.away_team_color ?? null,
    awayTeamRecord: row.away_team_id
      ? { wins: row.away_wins ?? 0, draws: row.away_draws ?? 0, losses: row.away_losses ?? 0 }
      : null,
    title: row.title,
    sport: row.sport,
    location: row.location,
    description: row.description,
    startTime: row.start_time,
    endTime: row.end_time,
    fee: row.fee,
    maxPlayers: row.max_players,
    confirmedCount: row.confirmed_count,
    waitlistCount: row.waitlist_count ?? 0,
    pendingChallengeCount: row.pending_challenge_count ?? 0,
    reviewCount: row.review_count ?? 0,
    status: row.status,
    scoreA: row.score_a ?? null,
    scoreB: row.score_b ?? null,
    awayNoShow: Boolean(row.away_no_show),
    cancelReason: row.cancel_reason,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapParticipation(row) {
  if (!row) return null;
  return {
    id: row.id,
    matchId: row.match_id,
    userId: row.user_id,
    username: row.username ?? undefined,
    userName: row.user_name ?? undefined,
    userNoShowCount: row.user_no_show_count ?? undefined,
    userPenaltyActive: row.user_penalty_active !== undefined ? Boolean(row.user_penalty_active) : undefined,
    userMannerTemp: row.user_manner_temp !== undefined ? clampMannerTemp(row.user_manner_temp) : undefined,
    matchTitle: row.match_title ?? undefined,
    matchSport: row.match_sport ?? undefined,
    matchLocation: row.match_location ?? undefined,
    matchStartTime: row.match_start_time ?? undefined,
    matchEndTime: row.match_end_time ?? undefined,
    matchStatus: row.match_status ?? undefined,
    position: row.position,
    team: row.team ?? null,
    partyCode: row.party_code ?? null,
    status: row.status,
    latePromoted: row.late_promoted !== undefined ? Boolean(row.late_promoted) : undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapChallenge(row) {
  if (!row) return null;
  return {
    id: row.id,
    matchId: row.match_id,
    challengerTeamId: row.challenger_team_id,
    challengerTeamName: row.challenger_team_name,
    challengerTeamColor: row.challenger_team_color,
    challengerTeamSkill: row.challenger_team_skill,
    challengerTeamRecord: {
      wins: row.challenger_wins ?? 0,
      draws: row.challenger_draws ?? 0,
      losses: row.challenger_losses ?? 0,
    },
    challengerMemberCount: row.challenger_member_count ?? 0,
    requesterId: row.requester_id,
    requesterName: row.requester_name,
    message: row.message,
    status: row.status,
    rejectReason: row.reject_reason,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapAuditLog(row) {
  if (!row) return null;
  return {
    id: row.id,
    matchId: row.match_id,
    participationId: row.participation_id,
    targetUserId: row.target_user_id,
    targetUserName: row.target_user_name ?? undefined,
    targetTeamId: row.target_team_id,
    targetTeamName: row.target_team_name ?? undefined,
    actorId: row.actor_id,
    actorName: row.actor_name ?? undefined,
    actorRole: row.actor_role ?? undefined,
    action: row.action,
    fromStatus: row.from_status,
    toStatus: row.to_status,
    reason: row.reason,
    causeLogId: row.cause_log_id,
    createdAt: row.created_at,
  };
}

function mapProfile(row) {
  if (!row) return null;
  const mannerTemp = clampMannerTemp(row.manner_temp ?? 36.5);
  return {
    id: row.id,
    userId: row.user_id,
    username: row.username,
    userName: row.user_name,
    userRole: row.user_role,
    noShowCount: row.no_show_count,
    penaltyActive: Boolean(row.penalty_active),
    mannerTemp,
    mannerGrade: getMannerGrade(mannerTemp),
    attendedCount: row.attended_count ?? 0,
    reviewCount: row.review_count ?? 0,
    pomCount: row.pom_count ?? 0,
    avgSkillRating: row.avg_skill_rating != null ? Math.round(Number(row.avg_skill_rating) * 10) / 10 : null,
    topTags: row.topTags ?? [],
    sport: row.sport,
    position: row.position,
    skillLevel: row.skill_level,
    preferredFoot: row.preferred_foot,
    region: row.region,
    availableTime: row.available_time,
    bio: row.bio,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapScoutOffer(row) {
  if (!row) return null;
  return {
    id: row.id,
    profileId: row.profile_id,
    targetUserId: row.target_user_id,
    targetUserName: row.target_user_name,
    senderId: row.sender_id,
    senderName: row.sender_name,
    offerType: row.offer_type,
    targetMatchId: row.target_match_id ?? null,
    targetMatchTitle: row.target_match_title ?? null,
    targetMatchStartTime: row.target_match_start_time ?? null,
    targetMatchLocation: row.target_match_location ?? null,
    targetTeamId: row.target_team_id ?? null,
    targetTeamName: row.target_team_name ?? null,
    targetTeamColor: row.target_team_color ?? null,
    message: row.message,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const MATCH_SELECT_SQL = `
  SELECT m.*,
         u.name AS host_name, u.username AS host_username,
         ht.name AS home_team_name, ht.color AS home_team_color,
         ht.wins AS home_wins, ht.draws AS home_draws, ht.losses AS home_losses,
         at.name AS away_team_name, at.color AS away_team_color,
         at.wins AS away_wins, at.draws AS away_draws, at.losses AS away_losses,
         (SELECT COUNT(*) FROM participations p WHERE p.match_id = m.id AND p.status = 'WAITLISTED') AS waitlist_count,
         (SELECT COUNT(*) FROM match_challenges c WHERE c.match_id = m.id AND c.status = 'PENDING') AS pending_challenge_count,
         (SELECT COUNT(*) FROM player_reviews r WHERE r.match_id = m.id) AS review_count
  FROM matches m
  JOIN users u ON u.id = m.host_id
  LEFT JOIN teams ht ON ht.id = m.home_team_id
  LEFT JOIN teams at ON at.id = m.away_team_id
`;

export function createRepository(db) {
  return {
    db,

    // --- Users ---
    getUserById(userId) {
      const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
      return toPublicUser(row);
    },

    getUserByUsername(username) {
      const row = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
      return toPublicUser(row);
    },

    listUsers() {
      return db.prepare('SELECT * FROM users ORDER BY id ASC').all().map(toPublicUser);
    },

    incrementNoShow(userId, penaltyThreshold) {
      db.prepare(`
        UPDATE users
        SET no_show_count = no_show_count + 1,
            penalty_active = CASE WHEN no_show_count + 1 >= ? THEN 1 ELSE penalty_active END
        WHERE id = ?
      `).run(penaltyThreshold, userId);
      return this.getUserById(userId);
    },

    resetPenalty(userId) {
      db.prepare('UPDATE users SET no_show_count = 0, penalty_active = 0 WHERE id = ?').run(userId);
      return this.getUserById(userId);
    },

    adjustUserMannerTemp(userId, delta) {
      const row = db.prepare('SELECT manner_temp FROM users WHERE id = ?').get(userId);
      if (!row) return null;
      const nextTemp = clampMannerTemp(Number(row.manner_temp ?? 36.5) + Number(delta || 0));
      db.prepare('UPDATE users SET manner_temp = ? WHERE id = ?').run(nextTemp, userId);
      return this.getUserById(userId);
    },

    // --- Teams ---
    listTeams({ sport, captainId } = {}) {
      const clauses = [];
      const params = [];
      if (sport) {
        clauses.push('t.sport = ?');
        params.push(sport);
      }
      if (captainId) {
        clauses.push('t.captain_id = ?');
        params.push(captainId);
      }
      const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
      const rows = db
        .prepare(`
          SELECT t.*, u.name AS captain_name, u.username AS captain_username,
                 (SELECT COUNT(*) FROM team_members tm WHERE tm.team_id = t.id) AS member_count
          FROM teams t
          JOIN users u ON u.id = t.captain_id
          ${where}
          ORDER BY (t.wins * 3 + t.draws) DESC, t.wins DESC, t.id ASC
        `)
        .all(...params);
      return rows.map(mapTeam);
    },

    getTeamById(teamId) {
      const row = db
        .prepare(`
          SELECT t.*, u.name AS captain_name, u.username AS captain_username,
                 (SELECT COUNT(*) FROM team_members tm WHERE tm.team_id = t.id) AS member_count
          FROM teams t
          JOIN users u ON u.id = t.captain_id
          WHERE t.id = ?
        `)
        .get(teamId);
      return mapTeam(row);
    },

    getTeamByName(name) {
      const row = db.prepare('SELECT * FROM teams WHERE lower(name) = lower(?)').get(name);
      return mapTeam(row);
    },

    insertTeam({ name, sport, skillLevel, color, description, captainId }) {
      const info = db
        .prepare(`
          INSERT INTO teams (name, sport, skill_level, color, description, captain_id)
          VALUES (?, ?, ?, ?, ?, ?)
        `)
        .run(name, sport, skillLevel, color, description, captainId);
      return this.getTeamById(Number(info.lastInsertRowid));
    },

    listTeamMembers(teamId) {
      const rows = db
        .prepare(`
          SELECT tm.*, u.username, u.name AS user_name, u.position AS user_position,
                 u.manner_temp AS user_manner_temp,
                 u.no_show_count AS user_no_show_count, u.penalty_active AS user_penalty_active
          FROM team_members tm
          JOIN users u ON u.id = tm.user_id
          WHERE tm.team_id = ?
          ORDER BY CASE tm.role WHEN 'CAPTAIN' THEN 1 ELSE 2 END, tm.id ASC
        `)
        .all(teamId);
      return rows.map(mapTeamMember);
    },

    listTeamMatches(teamId, limit = 6) {
      const rows = db
        .prepare(`
          ${MATCH_SELECT_SQL}
          WHERE m.match_type = 'TEAM_BATTLE' AND (m.home_team_id = ? OR m.away_team_id = ?)
          ORDER BY m.start_time DESC, m.id DESC
          LIMIT ?
        `)
        .all(teamId, teamId, limit);
      return rows.map(mapMatch);
    },

    findTeamMember(teamId, userId) {
      return db
        .prepare('SELECT * FROM team_members WHERE team_id = ? AND user_id = ?')
        .get(teamId, userId) || null;
    },

    listUserTeams(userId) {
      const rows = db
        .prepare(`
          SELECT t.*, u.name AS captain_name, u.username AS captain_username, tm.role AS my_team_role,
                 (SELECT COUNT(*) FROM team_members tm2 WHERE tm2.team_id = t.id) AS member_count
          FROM team_members tm
          JOIN teams t ON t.id = tm.team_id
          JOIN users u ON u.id = t.captain_id
          WHERE tm.user_id = ?
          ORDER BY CASE tm.role WHEN 'CAPTAIN' THEN 1 ELSE 2 END, t.id ASC
        `)
        .all(userId);
      return rows.map((r) => ({ ...mapTeam(r), myTeamRole: r.my_team_role }));
    },

    insertTeamMember(teamId, userId, role = 'MEMBER') {
      db.prepare('INSERT INTO team_members (team_id, user_id, role) VALUES (?, ?, ?)').run(teamId, userId, role);
      return this.findTeamMember(teamId, userId);
    },

    deleteTeamMember(teamId, userId) {
      return db.prepare('DELETE FROM team_members WHERE team_id = ? AND user_id = ?').run(teamId, userId).changes;
    },

    updateTeamRecord(teamId, { winsDelta = 0, drawsDelta = 0, lossesDelta = 0 }) {
      db.prepare(`
        UPDATE teams
        SET wins = wins + ?, draws = draws + ?, losses = losses + ?
        WHERE id = ?
      `).run(winsDelta, drawsDelta, lossesDelta, teamId);
      return this.getTeamById(teamId);
    },

    incrementTeamNoShow(teamId, penaltyThreshold) {
      db.prepare(`
        UPDATE teams
        SET no_show_count = no_show_count + 1,
            penalty_active = CASE WHEN no_show_count + 1 >= ? THEN 1 ELSE penalty_active END
        WHERE id = ?
      `).run(penaltyThreshold, teamId);
      return this.getTeamById(teamId);
    },

    resetTeamPenalty(teamId) {
      db.prepare('UPDATE teams SET no_show_count = 0, penalty_active = 0 WHERE id = ?').run(teamId);
      return this.getTeamById(teamId);
    },

    // --- Matches ---
    listMatches({ sport, status, search, hostId, matchType } = {}) {
      const clauses = [];
      const params = [];
      if (sport) {
        clauses.push('m.sport = ?');
        params.push(sport);
      }
      if (status) {
        clauses.push('m.status = ?');
        params.push(status);
      }
      if (matchType) {
        clauses.push('m.match_type = ?');
        params.push(matchType);
      }
      if (hostId) {
        clauses.push('m.host_id = ?');
        params.push(hostId);
      }
      if (search) {
        clauses.push('(m.title LIKE ? OR m.location LIKE ? OR m.description LIKE ? OR ht.name LIKE ? OR at.name LIKE ?)');
        const q = `%${search}%`;
        params.push(q, q, q, q, q);
      }

      const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
      const rows = db
        .prepare(`
          ${MATCH_SELECT_SQL}
          ${where}
          ORDER BY
            CASE m.status
              WHEN 'RECRUITING' THEN 1
              WHEN 'FULL' THEN 2
              WHEN 'CLOSED' THEN 3
              WHEN 'COMPLETED' THEN 4
              ELSE 5
            END,
            m.start_time ASC,
            m.id ASC
        `)
        .all(...params);
      return rows.map(mapMatch);
    },

    getMatchById(matchId) {
      const row = db.prepare(`${MATCH_SELECT_SQL} WHERE m.id = ?`).get(matchId);
      return mapMatch(row);
    },

    insertMatch({
      hostId, matchType = 'MERCENARY', skillLevel = 'ANY',
      homeTeamId = null, title, sport, location, description,
      startTime, endTime, fee, maxPlayers,
    }) {
      const info = db
        .prepare(`
          INSERT INTO matches (
            host_id, match_type, skill_level, home_team_id,
            title, sport, location, description, start_time, end_time,
            fee, max_players, confirmed_count, status
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'RECRUITING')
        `)
        .run(
          hostId, matchType, skillLevel, homeTeamId,
          title, sport, location, description, startTime, endTime, fee, maxPlayers
        );
      return this.getMatchById(Number(info.lastInsertRowid));
    },

    updateMatchFields(matchId, { title, sport, skillLevel, location, description, startTime, endTime, fee, maxPlayers, status }) {
      db.prepare(`
        UPDATE matches
        SET title = ?, sport = ?, skill_level = ?, location = ?, description = ?,
            start_time = ?, end_time = ?, fee = ?, max_players = ?, status = ?,
            updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
        WHERE id = ?
      `).run(title, sport, skillLevel, location, description, startTime, endTime, fee, maxPlayers, status, matchId);
      return this.getMatchById(matchId);
    },

    updateMatchStatusAndCount(matchId, { status, confirmedCount, cancelReason = undefined, awayTeamId = undefined, scoreA = undefined, scoreB = undefined, awayNoShow = undefined }) {
      const sets = ['status = ?', 'confirmed_count = ?', "updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')"];
      const params = [status, confirmedCount];
      if (cancelReason !== undefined) {
        sets.push('cancel_reason = ?');
        params.push(cancelReason);
      }
      if (awayTeamId !== undefined) {
        sets.push('away_team_id = ?');
        params.push(awayTeamId);
      }
      if (scoreA !== undefined) {
        sets.push('score_a = ?');
        params.push(scoreA);
      }
      if (scoreB !== undefined) {
        sets.push('score_b = ?');
        params.push(scoreB);
      }
      if (awayNoShow !== undefined) {
        sets.push('away_no_show = ?');
        params.push(awayNoShow ? 1 : 0);
      }
      params.push(matchId);
      db.prepare(`UPDATE matches SET ${sets.join(', ')} WHERE id = ?`).run(...params);
      return this.getMatchById(matchId);
    },

    findOverlappingTeamMatch(teamId, startTime, endTime, excludeMatchId = -1) {
      return db
        .prepare(`
          SELECT id, title, start_time, end_time, status
          FROM matches
          WHERE match_type = 'TEAM_BATTLE'
            AND id != ?
            AND status IN ('RECRUITING', 'FULL', 'CLOSED')
            AND (home_team_id = ? OR away_team_id = ?)
            AND start_time < ?
            AND ? < end_time
          LIMIT 1
        `)
        .get(excludeMatchId, teamId, teamId, endTime, startTime) || null;
    },

    // --- Participations ---
    findParticipationByMatchAndUser(matchId, userId) {
      const row = db
        .prepare(`
          SELECT p.*, u.username, u.name AS user_name, u.no_show_count AS user_no_show_count,
                 u.penalty_active AS user_penalty_active
          FROM participations p
          JOIN users u ON u.id = p.user_id
          WHERE p.match_id = ? AND p.user_id = ?
        `)
        .get(matchId, userId);
      return mapParticipation(row);
    },

    getParticipationById(participationId) {
      const row = db
        .prepare(`
          SELECT p.*, u.username, u.name AS user_name, u.no_show_count AS user_no_show_count,
                 u.penalty_active AS user_penalty_active,
                 m.title AS match_title, m.sport AS match_sport, m.location AS match_location,
                 m.start_time AS match_start_time, m.end_time AS match_end_time, m.status AS match_status
          FROM participations p
          JOIN users u ON u.id = p.user_id
          JOIN matches m ON m.id = p.match_id
          WHERE p.id = ?
        `)
        .get(participationId);
      return mapParticipation(row);
    },

    listParticipationsByMatch(matchId) {
      const rows = db
        .prepare(`
          SELECT p.*, u.username, u.name AS user_name, u.no_show_count AS user_no_show_count,
                 u.penalty_active AS user_penalty_active, u.manner_temp AS user_manner_temp
          FROM participations p
          JOIN users u ON u.id = p.user_id
          WHERE p.match_id = ?
          ORDER BY
            CASE p.status
              WHEN 'CONFIRMED' THEN 1
              WHEN 'ATTENDED' THEN 2
              WHEN 'NO_SHOW' THEN 3
              WHEN 'WAITLISTED' THEN 4
              ELSE 5
            END,
            p.created_at ASC,
            p.id ASC
        `)
        .all(matchId);
      return rows.map(mapParticipation);
    },

    listParticipationsByUser(userId) {
      const rows = db
        .prepare(`
          SELECT p.*, u.username, u.name AS user_name, u.no_show_count AS user_no_show_count,
                 u.penalty_active AS user_penalty_active,
                 m.title AS match_title, m.sport AS match_sport, m.location AS match_location,
                 m.start_time AS match_start_time, m.end_time AS match_end_time, m.status AS match_status
          FROM participations p
          JOIN users u ON u.id = p.user_id
          JOIN matches m ON m.id = p.match_id
          WHERE p.user_id = ?
          ORDER BY m.start_time ASC, p.id DESC
        `)
        .all(userId);
      return rows.map(mapParticipation);
    },

    countActiveParticipants(matchId) {
      return db
        .prepare(`
          SELECT COUNT(*) AS n
          FROM participations
          WHERE match_id = ? AND status IN ('CONFIRMED', 'WAITLISTED')
        `)
        .get(matchId).n;
    },

    countUncheckedConfirmed(matchId) {
      return db
        .prepare(`
          SELECT COUNT(*) AS n
          FROM participations
          WHERE match_id = ? AND status = 'CONFIRMED'
        `)
        .get(matchId).n;
    },

    findOverlappingParticipation(userId, startTime, endTime, excludeMatchId = -1) {
      return db
        .prepare(`
          SELECT p.id, m.id AS match_id, m.title, m.start_time, m.end_time, p.status
          FROM participations p
          JOIN matches m ON m.id = p.match_id
          WHERE p.user_id = ?
            AND p.match_id != ?
            AND p.status IN ('CONFIRMED', 'WAITLISTED')
            AND m.status IN ('RECRUITING', 'FULL', 'CLOSED')
            AND m.start_time < ?
            AND ? < m.end_time
          LIMIT 1
        `)
        .get(userId, excludeMatchId, endTime, startTime) || null;
    },

    // 자동 승급 대상: 페널티가 없는 대기자 중 가장 먼저 신청한 사람 (신규 신청과 같은 페널티 규칙)
    // 건너뛴 페널티 대기자는 WAITLISTED 그대로 두고, 페널티가 풀리면 다음 승급 때 다시 대상이 된다.
    findNextWaitlisted(matchId) {
      const row = db
        .prepare(`
          SELECT p.*, u.username, u.name AS user_name, u.no_show_count AS user_no_show_count,
                 u.penalty_active AS user_penalty_active
          FROM participations p
          JOIN users u ON u.id = p.user_id
          WHERE p.match_id = ? AND p.status = 'WAITLISTED' AND u.penalty_active = 0
          ORDER BY p.created_at ASC, p.id ASC
          LIMIT 1
        `)
        .get(matchId);
      return mapParticipation(row);
    },

    insertParticipation({ matchId, userId, position, status, team = null, partyCode = null }) {
      const info = db
        .prepare(`
          INSERT INTO participations (match_id, user_id, position, team, party_code, status)
          VALUES (?, ?, ?, ?, ?, ?)
        `)
        .run(matchId, userId, position, team, partyCode, status);
      return this.getParticipationById(Number(info.lastInsertRowid));
    },

    countActivePartyMembers(matchId, partyCode) {
      return db
        .prepare(`
          SELECT COUNT(*) AS n
          FROM participations
          WHERE match_id = ? AND party_code = ? AND status IN ('CONFIRMED', 'WAITLISTED', 'ATTENDED')
        `)
        .get(matchId, partyCode).n;
    },

    updateParticipationStatus(participationId, status) {
      db.prepare(`
        UPDATE participations
        SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
        WHERE id = ?
      `).run(status, participationId);
      return this.getParticipationById(participationId);
    },

    // 경기 시작 8시간 이내에 대기열에서 자동 승급된 참가자 표시 (직전 취소 불이익 예외 판단용)
    markParticipationLatePromoted(participationId) {
      db.prepare(`
        UPDATE participations
        SET late_promoted = 1, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
        WHERE id = ?
      `).run(participationId);
      return this.getParticipationById(participationId);
    },

    updateParticipationTeam(participationId, team) {
      db.prepare(`
        UPDATE participations
        SET team = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
        WHERE id = ?
      `).run(team, participationId);
      return this.getParticipationById(participationId);
    },

    bulkUpdateMatchParticipations(matchId, fromStatuses, toStatus) {
      const placeholders = fromStatuses.map(() => '?').join(', ');
      return db
        .prepare(`
          UPDATE participations
          SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
          WHERE match_id = ? AND status IN (${placeholders})
        `)
        .run(toStatus, matchId, ...fromStatuses).changes;
    },

    // --- Challenges (Team Battles) ---
    listChallengesByMatch(matchId) {
      const rows = db
        .prepare(`
          SELECT c.*, t.name AS challenger_team_name, t.color AS challenger_team_color,
                 t.skill_level AS challenger_team_skill,
                 t.wins AS challenger_wins, t.draws AS challenger_draws, t.losses AS challenger_losses,
                 (SELECT COUNT(*) FROM team_members tm WHERE tm.team_id = t.id) AS challenger_member_count,
                 u.name AS requester_name
          FROM match_challenges c
          JOIN teams t ON t.id = c.challenger_team_id
          JOIN users u ON u.id = c.requester_id
          WHERE c.match_id = ?
          ORDER BY
            CASE c.status WHEN 'ACCEPTED' THEN 1 WHEN 'PENDING' THEN 2 ELSE 3 END,
            c.created_at ASC, c.id ASC
        `)
        .all(matchId);
      return rows.map(mapChallenge);
    },

    getChallengeById(challengeId) {
      const row = db
        .prepare(`
          SELECT c.*, t.name AS challenger_team_name, t.color AS challenger_team_color,
                 t.skill_level AS challenger_team_skill,
                 t.wins AS challenger_wins, t.draws AS challenger_draws, t.losses AS challenger_losses,
                 (SELECT COUNT(*) FROM team_members tm WHERE tm.team_id = t.id) AS challenger_member_count,
                 u.name AS requester_name
          FROM match_challenges c
          JOIN teams t ON t.id = c.challenger_team_id
          JOIN users u ON u.id = c.requester_id
          WHERE c.id = ?
        `)
        .get(challengeId);
      return mapChallenge(row);
    },

    findChallengeByMatchAndTeam(matchId, teamId) {
      const row = db
        .prepare(`
          SELECT c.*, t.name AS challenger_team_name, t.color AS challenger_team_color,
                 t.skill_level AS challenger_team_skill,
                 t.wins AS challenger_wins, t.draws AS challenger_draws, t.losses AS challenger_losses,
                 u.name AS requester_name
          FROM match_challenges c
          JOIN teams t ON t.id = c.challenger_team_id
          JOIN users u ON u.id = c.requester_id
          WHERE c.match_id = ? AND c.challenger_team_id = ?
        `)
        .get(matchId, teamId);
      return mapChallenge(row);
    },

    insertChallenge({ matchId, challengerTeamId, requesterId, message }) {
      const info = db
        .prepare(`
          INSERT INTO match_challenges (match_id, challenger_team_id, requester_id, message, status)
          VALUES (?, ?, ?, ?, 'PENDING')
        `)
        .run(matchId, challengerTeamId, requesterId, message);
      return this.getChallengeById(Number(info.lastInsertRowid));
    },

    updateChallengeStatus(challengeId, status, rejectReason = null) {
      db.prepare(`
        UPDATE match_challenges
        SET status = ?, reject_reason = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
        WHERE id = ?
      `).run(status, rejectReason, challengeId);
      return this.getChallengeById(challengeId);
    },

    listPendingChallengesForMatch(matchId, excludeChallengeId = -1) {
      const rows = db
        .prepare(`
          SELECT c.*, t.name AS challenger_team_name, t.color AS challenger_team_color,
                 t.skill_level AS challenger_team_skill,
                 t.wins AS challenger_wins, t.draws AS challenger_draws, t.losses AS challenger_losses,
                 u.name AS requester_name
          FROM match_challenges c
          JOIN teams t ON t.id = c.challenger_team_id
          JOIN users u ON u.id = c.requester_id
          WHERE c.match_id = ? AND c.status = 'PENDING' AND c.id != ?
          ORDER BY c.id ASC
        `)
        .all(matchId, excludeChallengeId);
      return rows.map(mapChallenge);
    },

    // --- Audit Logs ---
    insertAuditLog({
      matchId = null,
      participationId = null,
      targetUserId = null,
      targetTeamId = null,
      actorId,
      action,
      fromStatus = null,
      toStatus = null,
      reason = null,
      causeLogId = null,
    }) {
      const info = db
        .prepare(`
          INSERT INTO match_audit_logs (
            match_id, participation_id, target_user_id, target_team_id, actor_id,
            action, from_status, to_status, reason, cause_log_id
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          matchId,
          participationId,
          targetUserId,
          targetTeamId,
          actorId,
          action,
          fromStatus,
          toStatus,
          reason,
          causeLogId
        );
      return Number(info.lastInsertRowid);
    },

    listAuditLogsByMatch(matchId) {
      const rows = db
        .prepare(`
          SELECT l.*, a.name AS actor_name, a.role AS actor_role,
                 t.name AS target_user_name, tm.name AS target_team_name
          FROM match_audit_logs l
          JOIN users a ON a.id = l.actor_id
          LEFT JOIN users t ON t.id = l.target_user_id
          LEFT JOIN teams tm ON tm.id = l.target_team_id
          WHERE l.match_id = ?
          ORDER BY l.id DESC
        `)
        .all(matchId);
      return rows.map(mapAuditLog);
    },

    listRecentAuditLogs(limit = 40) {
      const rows = db
        .prepare(`
          SELECT l.*, a.name AS actor_name, a.role AS actor_role,
                 t.name AS target_user_name, tm.name AS target_team_name
          FROM match_audit_logs l
          JOIN users a ON a.id = l.actor_id
          LEFT JOIN users t ON t.id = l.target_user_id
          LEFT JOIN teams tm ON tm.id = l.target_team_id
          ORDER BY l.id DESC
          LIMIT ?
        `)
        .all(limit);
      return rows.map(mapAuditLog);
    },

    // --- Mercenary Profiles (FA Resume) & Scout Offers ---
    getUserTopPraiseTags(userId, limit = 4) {
      const rows = db
        .prepare(`
          SELECT skill_tags, manner_tags
          FROM player_reviews
          WHERE reviewee_id = ? AND sentiment = 'GOOD'
        `)
        .all(userId);
      const counts = new Map();
      for (const row of rows) {
        for (const code of parseTagList(row.skill_tags)) {
          const prev = counts.get(code) || { code, label: ALL_TAG_LABELS[code] || code, category: 'SKILL', count: 0 };
          prev.count += 1;
          counts.set(code, prev);
        }
        for (const code of parseTagList(row.manner_tags)) {
          const prev = counts.get(code) || { code, label: ALL_TAG_LABELS[code] || code, category: 'MANNER', count: 0 };
          prev.count += 1;
          counts.set(code, prev);
        }
      }
      return Array.from(counts.values())
        .sort((a, b) => b.count - a.count || a.code.localeCompare(b.code))
        .slice(0, limit);
    },

    listProfiles({ sport, position, search, includePaused = false } = {}) {
      const clauses = [];
      const params = [];
      if (!includePaused) {
        clauses.push("mp.status = 'OPEN'");
      }
      if (sport) {
        clauses.push('mp.sport = ?');
        params.push(sport);
      }
      if (position) {
        clauses.push('mp.position = ?');
        params.push(position);
      }
      if (search) {
        clauses.push('(mp.region LIKE ? OR mp.available_time LIKE ? OR mp.bio LIKE ? OR u.name LIKE ?)');
        const q = `%${search}%`;
        params.push(q, q, q, q);
      }
      const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
      const rows = db
        .prepare(`
          SELECT mp.*, u.username, u.name AS user_name, u.role AS user_role,
                 u.no_show_count, u.penalty_active, u.manner_temp,
                 (SELECT COUNT(*) FROM participations p WHERE p.user_id = mp.user_id AND p.status = 'ATTENDED') AS attended_count,
                 (SELECT COUNT(*) FROM player_reviews r WHERE r.reviewee_id = mp.user_id) AS review_count,
                 (SELECT COUNT(*) FROM match_pom_votes v WHERE v.nominee_id = mp.user_id) AS pom_count,
                 (SELECT AVG(r.skill_rating) FROM player_reviews r WHERE r.reviewee_id = mp.user_id) AS avg_skill_rating
          FROM mercenary_profiles mp
          JOIN users u ON u.id = mp.user_id
          ${where}
          ORDER BY u.penalty_active ASC, u.manner_temp DESC, u.no_show_count ASC, mp.updated_at DESC, mp.id DESC
        `)
        .all(...params);
      return rows.map((r) => mapProfile({ ...r, topTags: this.getUserTopPraiseTags(r.user_id, 3) }));
    },

    getProfileById(profileId) {
      const row = db
        .prepare(`
          SELECT mp.*, u.username, u.name AS user_name, u.role AS user_role,
                 u.no_show_count, u.penalty_active, u.manner_temp,
                 (SELECT COUNT(*) FROM participations p WHERE p.user_id = mp.user_id AND p.status = 'ATTENDED') AS attended_count,
                 (SELECT COUNT(*) FROM player_reviews r WHERE r.reviewee_id = mp.user_id) AS review_count,
                 (SELECT COUNT(*) FROM match_pom_votes v WHERE v.nominee_id = mp.user_id) AS pom_count,
                 (SELECT AVG(r.skill_rating) FROM player_reviews r WHERE r.reviewee_id = mp.user_id) AS avg_skill_rating
          FROM mercenary_profiles mp
          JOIN users u ON u.id = mp.user_id
          WHERE mp.id = ?
        `)
        .get(profileId);
      return row ? mapProfile({ ...row, topTags: this.getUserTopPraiseTags(row.user_id, 3) }) : null;
    },

    getProfileByUserId(userId) {
      const row = db
        .prepare(`
          SELECT mp.*, u.username, u.name AS user_name, u.role AS user_role,
                 u.no_show_count, u.penalty_active, u.manner_temp,
                 (SELECT COUNT(*) FROM participations p WHERE p.user_id = mp.user_id AND p.status = 'ATTENDED') AS attended_count,
                 (SELECT COUNT(*) FROM player_reviews r WHERE r.reviewee_id = mp.user_id) AS review_count,
                 (SELECT COUNT(*) FROM match_pom_votes v WHERE v.nominee_id = mp.user_id) AS pom_count,
                 (SELECT AVG(r.skill_rating) FROM player_reviews r WHERE r.reviewee_id = mp.user_id) AS avg_skill_rating
          FROM mercenary_profiles mp
          JOIN users u ON u.id = mp.user_id
          WHERE mp.user_id = ?
        `)
        .get(userId);
      return row ? mapProfile({ ...row, topTags: this.getUserTopPraiseTags(row.user_id, 3) }) : null;
    },

    upsertProfile({ userId, sport, position, skillLevel, preferredFoot, region, availableTime, bio, status = 'OPEN' }) {
      const existing = this.getProfileByUserId(userId);
      if (existing) {
        db.prepare(`
          UPDATE mercenary_profiles
          SET sport = ?, position = ?, skill_level = ?, preferred_foot = ?,
              region = ?, available_time = ?, bio = ?, status = ?,
              updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
          WHERE user_id = ?
        `).run(sport, position, skillLevel, preferredFoot, region, availableTime, bio, status, userId);
        return this.getProfileByUserId(userId);
      }
      const info = db
        .prepare(`
          INSERT INTO mercenary_profiles (user_id, sport, position, skill_level, preferred_foot, region, available_time, bio, status)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(userId, sport, position, skillLevel, preferredFoot, region, availableTime, bio, status);
      return this.getProfileById(Number(info.lastInsertRowid));
    },

    updateProfileStatus(userId, status) {
      db.prepare(`
        UPDATE mercenary_profiles
        SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
        WHERE user_id = ?
      `).run(status, userId);
      return this.getProfileByUserId(userId);
    },

    getScoutOfferById(offerId) {
      const row = db
        .prepare(`
          SELECT o.*, tu.name AS target_user_name, su.name AS sender_name,
                 m.title AS target_match_title, m.start_time AS target_match_start_time, m.location AS target_match_location,
                 t.name AS target_team_name, t.color AS target_team_color
          FROM scout_offers o
          JOIN users tu ON tu.id = o.target_user_id
          JOIN users su ON su.id = o.sender_id
          LEFT JOIN matches m ON m.id = o.target_match_id
          LEFT JOIN teams t ON t.id = o.target_team_id
          WHERE o.id = ?
        `)
        .get(offerId);
      return mapScoutOffer(row);
    },

    findPendingScoutOffer({ targetUserId, offerType, targetMatchId = null, targetTeamId = null }) {
      if (offerType === 'MATCH_INVITE') {
        return db
          .prepare(`
            SELECT * FROM scout_offers
            WHERE target_user_id = ? AND offer_type = 'MATCH_INVITE' AND target_match_id = ? AND status = 'PENDING'
            LIMIT 1
          `)
          .get(targetUserId, targetMatchId) || null;
      }
      return db
        .prepare(`
          SELECT * FROM scout_offers
          WHERE target_user_id = ? AND offer_type = 'TEAM_INVITE' AND target_team_id = ? AND status = 'PENDING'
          LIMIT 1
        `)
        .get(targetUserId, targetTeamId) || null;
    },

    listReceivedScoutOffers(userId) {
      const rows = db
        .prepare(`
          SELECT o.*, tu.name AS target_user_name, su.name AS sender_name,
                 m.title AS target_match_title, m.start_time AS target_match_start_time, m.location AS target_match_location,
                 t.name AS target_team_name, t.color AS target_team_color
          FROM scout_offers o
          JOIN users tu ON tu.id = o.target_user_id
          JOIN users su ON su.id = o.sender_id
          LEFT JOIN matches m ON m.id = o.target_match_id
          LEFT JOIN teams t ON t.id = o.target_team_id
          WHERE o.target_user_id = ?
          ORDER BY CASE o.status WHEN 'PENDING' THEN 1 ELSE 2 END, o.id DESC
        `)
        .all(userId);
      return rows.map(mapScoutOffer);
    },

    listSentScoutOffers(senderId) {
      const rows = db
        .prepare(`
          SELECT o.*, tu.name AS target_user_name, su.name AS sender_name,
                 m.title AS target_match_title, m.start_time AS target_match_start_time, m.location AS target_match_location,
                 t.name AS target_team_name, t.color AS target_team_color
          FROM scout_offers o
          JOIN users tu ON tu.id = o.target_user_id
          JOIN users su ON su.id = o.sender_id
          LEFT JOIN matches m ON m.id = o.target_match_id
          LEFT JOIN teams t ON t.id = o.target_team_id
          WHERE o.sender_id = ?
          ORDER BY o.id DESC
        `)
        .all(senderId);
      return rows.map(mapScoutOffer);
    },

    insertScoutOffer({ profileId, targetUserId, senderId, offerType, targetMatchId = null, targetTeamId = null, message }) {
      const info = db
        .prepare(`
          INSERT INTO scout_offers (profile_id, target_user_id, sender_id, offer_type, target_match_id, target_team_id, message, status)
          VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING')
        `)
        .run(profileId, targetUserId, senderId, offerType, targetMatchId, targetTeamId, message);
      return this.getScoutOfferById(Number(info.lastInsertRowid));
    },

    updateScoutOfferStatus(offerId, status) {
      db.prepare(`
        UPDATE scout_offers
        SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
        WHERE id = ?
      `).run(status, offerId);
      return this.getScoutOfferById(offerId);
    },

    // --- Player Reviews, POM Votes & Manner Reputation ---
    findPlayerReview(matchId, reviewerId, revieweeId) {
      const row = db
        .prepare(`
          SELECT r.*, ru.name AS reviewer_name, ru.username AS reviewer_username,
                 eu.name AS reviewee_name, eu.username AS reviewee_username
          FROM player_reviews r
          JOIN users ru ON ru.id = r.reviewer_id
          JOIN users eu ON eu.id = r.reviewee_id
          WHERE r.match_id = ? AND r.reviewer_id = ? AND r.reviewee_id = ?
        `)
        .get(matchId, reviewerId, revieweeId);
      return mapPlayerReview(row);
    },

    insertPlayerReview({ matchId, reviewerId, revieweeId, sentiment, skillRating, skillTags, mannerTags, comment, tempDelta }) {
      const info = db
        .prepare(`
          INSERT INTO player_reviews (match_id, reviewer_id, reviewee_id, sentiment, skill_rating, skill_tags, manner_tags, comment, temp_delta)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          matchId,
          reviewerId,
          revieweeId,
          sentiment,
          skillRating,
          JSON.stringify(skillTags || []),
          JSON.stringify(mannerTags || []),
          comment || '',
          tempDelta
        );
      const row = db
        .prepare(`
          SELECT r.*, ru.name AS reviewer_name, ru.username AS reviewer_username,
                 eu.name AS reviewee_name, eu.username AS reviewee_username
          FROM player_reviews r
          JOIN users ru ON ru.id = r.reviewer_id
          JOIN users eu ON eu.id = r.reviewee_id
          WHERE r.id = ?
        `)
        .get(Number(info.lastInsertRowid));
      return mapPlayerReview(row);
    },

    listMatchReviews(matchId) {
      const rows = db
        .prepare(`
          SELECT r.*, ru.name AS reviewer_name, ru.username AS reviewer_username,
                 eu.name AS reviewee_name, eu.username AS reviewee_username
          FROM player_reviews r
          JOIN users ru ON ru.id = r.reviewer_id
          JOIN users eu ON eu.id = r.reviewee_id
          WHERE r.match_id = ?
          ORDER BY r.id DESC
        `)
        .all(matchId);
      return rows.map(mapPlayerReview);
    },

    findPomVote(matchId, voterId) {
      return db
        .prepare('SELECT * FROM match_pom_votes WHERE match_id = ? AND voter_id = ?')
        .get(matchId, voterId) || null;
    },

    insertPomVote({ matchId, voterId, nomineeId }) {
      const info = db
        .prepare('INSERT INTO match_pom_votes (match_id, voter_id, nominee_id) VALUES (?, ?, ?)')
        .run(matchId, voterId, nomineeId);
      return db.prepare('SELECT * FROM match_pom_votes WHERE id = ?').get(Number(info.lastInsertRowid));
    },

    getMatchPomSummary(matchId, viewerUserId = null) {
      const tallyRows = db
        .prepare(`
          SELECT v.nominee_id AS user_id, u.name AS user_name, u.username,
                 p.position, COUNT(*) AS votes
          FROM match_pom_votes v
          JOIN users u ON u.id = v.nominee_id
          LEFT JOIN participations p ON p.match_id = v.match_id AND p.user_id = v.nominee_id
          WHERE v.match_id = ?
          GROUP BY v.nominee_id
          ORDER BY votes DESC, v.nominee_id ASC
        `)
        .all(matchId);
      const tally = tallyRows.map((r) => ({
        userId: r.user_id,
        userName: r.user_name,
        username: r.username,
        position: r.position || 'ALL',
        votes: r.votes,
      }));
      const totalVotes = tally.reduce((acc, item) => acc + item.votes, 0);
      const maxVotes = tally.length > 0 ? tally[0].votes : 0;
      const leaders = maxVotes > 0 ? tally.filter((item) => item.votes === maxVotes) : [];
      const myVote = viewerUserId ? this.findPomVote(matchId, viewerUserId) : null;
      return {
        totalVotes,
        leaders,
        tally,
        myVoteNomineeId: myVote ? myVote.nominee_id : null,
      };
    },

    getUserReputation(userId) {
      const user = this.getUserById(userId);
      if (!user) return null;

      const attendedCount = db
        .prepare("SELECT COUNT(*) AS n FROM participations WHERE user_id = ? AND status = 'ATTENDED'")
        .get(userId).n;
      const recordedTotal = attendedCount + user.noShowCount;
      const attendanceRate = recordedTotal > 0 ? Math.round((attendedCount / recordedTotal) * 100) : 100;

      const reviewStats = db
        .prepare(`
          SELECT COUNT(*) AS total,
                 SUM(CASE WHEN sentiment = 'GOOD' THEN 1 ELSE 0 END) AS good_count,
                 SUM(CASE WHEN sentiment = 'BAD' THEN 1 ELSE 0 END) AS bad_count,
                 AVG(skill_rating) AS avg_skill
          FROM player_reviews
          WHERE reviewee_id = ?
        `)
        .get(userId);
      const pomCount = db
        .prepare('SELECT COUNT(*) AS n FROM match_pom_votes WHERE nominee_id = ?')
        .get(userId).n;

      const recentReviewRows = db
        .prepare(`
          SELECT r.*, ru.name AS reviewer_name, ru.username AS reviewer_username,
                 eu.name AS reviewee_name, eu.username AS reviewee_username,
                 m.title AS match_title, m.sport AS match_sport, m.start_time AS match_start_time
          FROM player_reviews r
          JOIN users ru ON ru.id = r.reviewer_id
          JOIN users eu ON eu.id = r.reviewee_id
          JOIN matches m ON m.id = r.match_id
          WHERE r.reviewee_id = ?
          ORDER BY r.id DESC
          LIMIT 6
        `)
        .all(userId);

      return {
        userId: user.id,
        name: user.name,
        username: user.username,
        role: user.role,
        position: user.position,
        penaltyActive: user.penaltyActive,
        mannerTemp: user.mannerTemp,
        mannerGrade: user.mannerGrade,
        attendedCount,
        noShowCount: user.noShowCount,
        attendanceRate,
        reviewCount: reviewStats.total || 0,
        goodReviewCount: reviewStats.good_count || 0,
        badReviewCount: reviewStats.bad_count || 0,
        avgSkillRating: reviewStats.avg_skill != null ? Math.round(Number(reviewStats.avg_skill) * 10) / 10 : null,
        pomCount,
        topTags: this.getUserTopPraiseTags(userId, 5),
        recentReviews: recentReviewRows.map(mapPlayerReview),
      };
    },

    listUserSchedule(userId) {
      const itemsByMatchId = new Map();

      // 1. 내 용병 참가 매치
      const parts = this.listParticipationsByUser(userId);
      for (const p of parts) {
        const match = this.getMatchById(p.matchId);
        if (!match) continue;
        itemsByMatchId.set(match.id, {
          matchId: match.id,
          relation: 'PARTICIPANT',
          matchType: match.matchType,
          title: match.title,
          sport: match.sport,
          location: match.location,
          startTime: match.startTime,
          endTime: match.endTime,
          matchStatus: match.status,
          fee: match.fee,
          scoreA: match.scoreA,
          scoreB: match.scoreB,
          participationId: p.id,
          participationStatus: p.status,
          position: p.position,
          team: p.team,
          partyCode: p.partyCode,
          homeTeamName: match.homeTeamName,
          awayTeamName: match.awayTeamName,
        });
      }

      // 2. 내가 개설한 호스트 매치
      const hostedRows = db
        .prepare(`${MATCH_SELECT_SQL} WHERE m.host_id = ? ORDER BY m.start_time ASC, m.id ASC`)
        .all(userId);
      for (const row of hostedRows) {
        const match = mapMatch(row);
        if (itemsByMatchId.has(match.id)) continue;
        itemsByMatchId.set(match.id, {
          matchId: match.id,
          relation: 'HOST',
          matchType: match.matchType,
          title: match.title,
          sport: match.sport,
          location: match.location,
          startTime: match.startTime,
          endTime: match.endTime,
          matchStatus: match.status,
          fee: match.fee,
          scoreA: match.scoreA,
          scoreB: match.scoreB,
          confirmedCount: match.confirmedCount,
          maxPlayers: match.maxPlayers,
          homeTeamName: match.homeTeamName,
          awayTeamName: match.awayTeamName,
        });
      }

      // 3. 내 소속 팀이 홈·원정·도전 대기 중인 팀 대결 매치
      const myTeams = this.listUserTeams(userId);
      const myTeamIds = new Set(myTeams.map((t) => t.id));
      if (myTeamIds.size > 0) {
        const battleRows = db
          .prepare(`${MATCH_SELECT_SQL} WHERE m.match_type = 'TEAM_BATTLE' ORDER BY m.start_time ASC, m.id ASC`)
          .all();
        for (const row of battleRows) {
          const match = mapMatch(row);
          if (itemsByMatchId.has(match.id)) continue;
          const isHome = match.homeTeamId && myTeamIds.has(match.homeTeamId);
          const isAway = match.awayTeamId && myTeamIds.has(match.awayTeamId);
          let pendingChallenge = null;
          if (!isHome && !isAway) {
            const challenges = this.listChallengesByMatch(match.id);
            pendingChallenge = challenges.find((c) => c.status === 'PENDING' && myTeamIds.has(c.challengerTeamId)) || null;
          }
          if (!isHome && !isAway && !pendingChallenge) continue;

          itemsByMatchId.set(match.id, {
            matchId: match.id,
            relation: 'TEAM_BATTLE',
            matchType: match.matchType,
            title: match.title,
            sport: match.sport,
            location: match.location,
            startTime: match.startTime,
            endTime: match.endTime,
            matchStatus: match.status,
            fee: match.fee,
            scoreA: match.scoreA,
            scoreB: match.scoreB,
            homeTeamName: match.homeTeamName,
            awayTeamName: match.awayTeamName,
            teamRoleLabel: isHome
              ? `${match.homeTeamName} (홈)`
              : isAway
                ? `${match.awayTeamName} (원정 확정)`
                : `${pendingChallenge.challengerTeamName} (대결 신청 대기)`,
            challengePending: Boolean(pendingChallenge),
          });
        }
      }

      // 완료된 용병·팀 대결 매치의 미완료 평가 여부 계산
      const results = [...itemsByMatchId.values()].map((item) => {
        let canReview = false;
        let unreviewedCount = 0;
        if (item.matchStatus === 'COMPLETED') {
          if (
            item.matchType === 'MERCENARY' &&
            (item.relation === 'HOST' || item.participationStatus === 'ATTENDED')
          ) {
            canReview = true;
            const attended = db
              .prepare("SELECT user_id FROM participations WHERE match_id = ? AND status = 'ATTENDED' AND user_id != ?")
              .all(item.matchId, userId);
            const reviewed = new Set(
              db
                .prepare('SELECT reviewee_id FROM player_reviews WHERE match_id = ? AND reviewer_id = ?')
                .all(item.matchId, userId)
                .map((r) => r.reviewee_id)
            );
            unreviewedCount = attended.filter((a) => !reviewed.has(a.user_id)).length;
          } else if (item.matchType === 'TEAM_BATTLE' && !item.challengePending) {
            const match = this.getMatchById(item.matchId);
            if (match && !match.awayNoShow && match.homeTeamId && match.awayTeamId) {
              const squadIds = new Set(
                [...this.listTeamMembers(match.homeTeamId), ...this.listTeamMembers(match.awayTeamId)].map((m) => m.userId)
              );
              if (match.hostId === userId || squadIds.has(userId)) {
                canReview = true;
                const reviewed = new Set(
                  db
                    .prepare('SELECT reviewee_id FROM player_reviews WHERE match_id = ? AND reviewer_id = ?')
                    .all(item.matchId, userId)
                    .map((r) => r.reviewee_id)
                );
                unreviewedCount = [...squadIds].filter((uid) => uid !== userId && !reviewed.has(uid)).length;
              }
            }
          }
        }
        return { ...item, canReview, unreviewedCount };
      });

      results.sort((a, b) => (a.startTime || '').localeCompare(b.startTime || '') || a.matchId - b.matchId);
      return results;
    },

    listUserNotifications(userId) {
      const items = [];

      // 1. 내가 호스트인 팀 대결 매치에 도착한 대기 중(PENDING) 대결 신청
      const pendingChallenges = db
        .prepare(`
          SELECT c.id, c.match_id, c.message, c.created_at,
                 m.title AS match_title, m.start_time AS match_start_time,
                 ct.name AS challenger_team_name
          FROM match_challenges c
          JOIN matches m ON m.id = c.match_id
          JOIN teams ct ON ct.id = c.challenger_team_id
          WHERE m.host_id = ? AND c.status = 'PENDING' AND m.status = 'RECRUITING'
          ORDER BY c.id DESC
          LIMIT 8
        `)
        .all(userId);
      for (const c of pendingChallenges) {
        items.push({
          id: `challenge-${c.id}`,
          type: 'PENDING_CHALLENGE',
          badge: '대결 신청',
          priority: 1,
          title: `${c.challenger_team_name} 팀이 대결을 신청했습니다`,
          body: `${c.match_title} · "${String(c.message || '').slice(0, 48)}"`,
          createdAt: c.created_at,
          matchId: c.match_id,
          targetTab: 'challenges',
          action: 'OPEN_MATCH',
        });
      }

      // 2. 나에게 도착한 대기 중(PENDING) FA 스카우트 제안
      const pendingOffers = this.listReceivedScoutOffers(userId).filter((o) => o.status === 'PENDING');
      for (const o of pendingOffers.slice(0, 8)) {
        const isMatchInvite = o.offerType === 'MATCH_INVITE';
        items.push({
          id: `offer-${o.id}`,
          type: 'SCOUT_OFFER',
          badge: isMatchInvite ? '매치 초대' : '팀 영입',
          priority: 1,
          title: `${o.senderName}님의 ${isMatchInvite ? '매치 용병 초대' : '크루 영입 제안'}`,
          body: isMatchInvite
            ? `${o.targetMatchTitle || '매치 초대'} · 제안함에서 수락/거절`
            : `${o.targetTeamName || '크루 영입'} · 제안함에서 수락/거절`,
          createdAt: o.createdAt,
          matchId: o.targetMatchId,
          teamId: o.targetTeamId,
          action: 'OPEN_OFFERS',
        });
      }

      // 3. 완료되었는데 아직 평가할 동료가 남은 매치
      const scheduleItems = this.listUserSchedule(userId).filter((s) => s.canReview && s.unreviewedCount > 0);
      for (const s of scheduleItems.slice(0, 5)) {
        items.push({
          id: `review-${s.matchId}`,
          type: 'UNREVIEWED_MATCH',
          badge: '평가 대기',
          priority: 2,
          title: `${s.title} 동료 평가를 남겨주세요`,
          body: `아직 평가하지 않은 동료 ${s.unreviewedCount}명 · 매너 온도 & POM 반영`,
          createdAt: s.endTime || s.startTime,
          matchId: s.matchId,
          targetTab: 'reviews',
          action: 'OPEN_MATCH',
        });
      }

      // 4. 최근 대기열 자동 승급 (AUTO_PROMOTE)
      const promotions = db
        .prepare(`
          SELECT l.id, l.match_id, l.reason, l.created_at, m.title AS match_title
          FROM match_audit_logs l
          LEFT JOIN matches m ON m.id = l.match_id
          WHERE l.target_user_id = ? AND l.action = 'AUTO_PROMOTE'
          ORDER BY l.id DESC
          LIMIT 3
        `)
        .all(userId);
      for (const p of promotions) {
        items.push({
          id: `promo-${p.id}`,
          type: 'AUTO_PROMOTED',
          badge: '자동 승급',
          priority: 3,
          title: `${p.match_title || '매치'} 참가 확정 승급!`,
          body: p.reason || '대기열 1순위에서 참가 확정으로 자동 승급되었습니다.',
          createdAt: p.created_at,
          matchId: p.match_id,
          action: 'OPEN_MATCH',
        });
      }

      // 5. 내가 팀장인 팀의 대결 수락/거절 결과
      const myCaptainTeams = this.listUserTeams(userId).filter((t) => t.captainId === userId);
      if (myCaptainTeams.length > 0) {
        const teamIds = myCaptainTeams.map((t) => t.id);
        const placeholders = teamIds.map(() => '?').join(',');
        const challengeLogs = db
          .prepare(`
            SELECT l.id, l.match_id, l.action, l.reason, l.created_at, m.title AS match_title
            FROM match_audit_logs l
            LEFT JOIN matches m ON m.id = l.match_id
            WHERE l.target_team_id IN (${placeholders})
              AND l.action IN ('ACCEPT_CHALLENGE', 'REJECT_CHALLENGE', 'AUTO_REJECT_CHALLENGE')
            ORDER BY l.id DESC
            LIMIT 3
          `)
          .all(...teamIds);
        for (const cl of challengeLogs) {
          const accepted = cl.action === 'ACCEPT_CHALLENGE';
          items.push({
            id: `chal-log-${cl.id}`,
            type: 'CHALLENGE_UPDATE',
            badge: accepted ? '대결 성사' : '대결 안내',
            priority: 3,
            title: accepted
              ? `${cl.match_title || '팀 대결'}이 성사되었습니다!`
              : `${cl.match_title || '팀 대결'} 신청 결과 안내`,
            body: cl.reason || (accepted ? '상대 팀과 대결이 확정되었습니다.' : '대결 신청이 종료되었습니다.'),
            createdAt: cl.created_at,
            matchId: cl.match_id,
            action: 'OPEN_MATCH',
          });
        }
      }

      items.sort((a, b) => a.priority - b.priority || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
      const actionableCount = items.filter((i) => i.priority <= 2).length;
      return {
        totalCount: items.length,
        actionableCount,
        items,
      };
    },
  };
}
