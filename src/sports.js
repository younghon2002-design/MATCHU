export const ALL_POSITIONS = [
  'ALL',
  'PIVO', 'ALA', 'FIXO', 'GK',
  'FW', 'MF', 'DF',
  'PG', 'SG', 'SF', 'PF', 'C',
  'FRONT', 'BACK', 'SINGLES',
];

export const ALL_POSITIONS_SET = new Set(ALL_POSITIONS);

export const SPORT_POSITIONS = {
  FUTSAL: ['ALL', 'PIVO', 'ALA', 'FIXO', 'GK'],
  SOCCER: ['ALL', 'FW', 'MF', 'DF', 'GK'],
  BASKETBALL: ['ALL', 'PG', 'SG', 'SF', 'PF', 'C'],
  BADMINTON: ['ALL', 'FRONT', 'BACK', 'SINGLES'],
};

// 풋살은 일반 축구 표기(FW/MF/DF)도 하위 호환으로 허용
const SPORT_ALLOWED_SET = {
  FUTSAL: new Set(['ALL', 'PIVO', 'ALA', 'FIXO', 'GK', 'FW', 'MF', 'DF']),
  SOCCER: new Set(['ALL', 'FW', 'MF', 'DF', 'GK']),
  BASKETBALL: new Set(['ALL', 'PG', 'SG', 'SF', 'PF', 'C']),
  BADMINTON: new Set(['ALL', 'FRONT', 'BACK', 'SINGLES']),
};

export function isValidPositionForSport(sport, position) {
  const allowed = SPORT_ALLOWED_SET[sport];
  if (!allowed) return false;
  return allowed.has(position);
}

export const SPORT_LABELS_KO = {
  FUTSAL: '풋살',
  SOCCER: '축구',
  BASKETBALL: '농구',
  BADMINTON: '배드민턴',
};

export const MIN_TEAM_MEMBERS_BY_SPORT = {
  FUTSAL: 5,
  SOCCER: 9,
  BASKETBALL: 3,
  BADMINTON: 2,
};

export function getMinTeamMembers(sport) {
  return MIN_TEAM_MEMBERS_BY_SPORT[sport] || 5;
}

export function getCanonicalPositions(sport) {
  return SPORT_POSITIONS[sport] || ['ALL'];
}
