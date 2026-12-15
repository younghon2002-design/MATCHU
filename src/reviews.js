export const DEFAULT_MANNER_TEMP = 36.5;
export const MIN_MANNER_TEMP = 0.0;
export const MAX_MANNER_TEMP = 99.9;

export const TEMP_DELTAS = {
  ATTENDED: 0.3,
  NO_SHOW: -3.0,
  LATE_CANCEL: -1.0,
  GOOD_REVIEW_BASE: 0.4,
  GOOD_MANNER_TAG: 0.2,
  BAD_REVIEW: -1.5,
  POM_VOTE: 0.8,
};

export const SKILL_TAGS = [
  { code: 'PASS_SENSE', label: '패스 센스' },
  { code: 'HIGH_WORKRATE', label: '왕성한 활동량' },
  { code: 'FINISHING', label: '결정력 · 슈팅' },
  { code: 'SOLID_DEFENSE', label: '탄탄한 수비' },
  { code: 'GAME_READING', label: '경기 조율' },
];

export const MANNER_TAGS = [
  { code: 'MOOD_MAKER', label: '분위기 메이커' },
  { code: 'FAIR_PLAY', label: '깔끔한 매너' },
  { code: 'PUNCTUAL', label: '시간 약속 엄수' },
  { code: 'GREAT_TEAMWORK', label: '배려 · 팀워크' },
];

export const BAD_MANNER_TAGS = [
  { code: 'ROUGH_PLAY', label: '거친 플레이 · 무리한 태클' },
  { code: 'LATE_ARRIVAL', label: '지각 · 경기 지연' },
  { code: 'UNCOOPERATIVE', label: '소통 부족 · 이기적 플레이' },
  { code: 'BAD_ATTITUDE', label: '언행 · 매너 아쉬움' },
];

export const SKILL_TAG_SET = new Set(SKILL_TAGS.map((t) => t.code));
export const MANNER_TAG_SET = new Set(MANNER_TAGS.map((t) => t.code));
export const BAD_MANNER_TAG_SET = new Set(BAD_MANNER_TAGS.map((t) => t.code));

export const ALL_TAG_LABELS = Object.fromEntries(
  [...SKILL_TAGS, ...MANNER_TAGS, ...BAD_MANNER_TAGS].map((t) => [t.code, t.label])
);

export function clampMannerTemp(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return DEFAULT_MANNER_TEMP;
  const clamped = Math.max(MIN_MANNER_TEMP, Math.min(MAX_MANNER_TEMP, num));
  return Math.round(clamped * 10) / 10;
}

export function getMannerGrade(temp) {
  const t = clampMannerTemp(temp);
  if (t >= 42.0) return { code: 'TOP', label: '최고의 파트너' };
  if (t >= 38.0) return { code: 'HIGH', label: '매너 플레이어' };
  if (t >= 36.0) return { code: 'NORMAL', label: '기본 매너' };
  if (t >= 33.0) return { code: 'CAUTION', label: '주의 필요' };
  return { code: 'WARNING', label: '매너 경고' };
}

export function computeReviewTempDelta(sentiment, mannerTags = []) {
  if (sentiment === 'BAD') return TEMP_DELTAS.BAD_REVIEW;
  const delta = TEMP_DELTAS.GOOD_REVIEW_BASE + mannerTags.length * TEMP_DELTAS.GOOD_MANNER_TAG;
  return Math.round(delta * 10) / 10;
}
