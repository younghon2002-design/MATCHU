const ICONS = {
  clock: `<svg class="ic ic-sm muted-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
  pin: `<svg class="ic ic-sm muted-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`,
  user: `<svg class="ic ic-sm muted-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 1 0-16 0"/></svg>`,
  arrowRight: `<svg class="ic ic-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>`,
  shield: `<svg class="ic ic-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
  users: `<svg class="ic ic-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
};

const SPORT_LABELS = { FUTSAL: '풋살', SOCCER: '축구', BASKETBALL: '농구', BADMINTON: '배드민턴' };
const MIN_TEAM_MEMBERS = { FUTSAL: 5, SOCCER: 9, BASKETBALL: 3, BADMINTON: 2 };
const SPORT_POSITION_OPTIONS = {
  FUTSAL: [
    { value: 'ALL', short: 'ALL', label: '올라운드 (ALL)' },
    { value: 'PIVO', short: 'PIVO', label: '피보 · 공격 (PIVO)' },
    { value: 'ALA', short: 'ALA', label: '아라 · 측면 (ALA)' },
    { value: 'FIXO', short: 'FIXO', label: '픽소 · 수비 (FIXO)' },
    { value: 'GK', short: 'GK', label: '골키퍼 (GK)' },
  ],
  SOCCER: [
    { value: 'ALL', short: 'ALL', label: '올라운드 (ALL)' },
    { value: 'FW', short: 'FW', label: '공격수 (FW)' },
    { value: 'MF', short: 'MF', label: '미드필더 (MF)' },
    { value: 'DF', short: 'DF', label: '수비수 (DF)' },
    { value: 'GK', short: 'GK', label: '골키퍼 (GK)' },
  ],
  BASKETBALL: [
    { value: 'ALL', short: 'ALL', label: '올라운드 (ALL)' },
    { value: 'PG', short: 'PG', label: '포인트가드 (PG)' },
    { value: 'SG', short: 'SG', label: '슈팅가드 (SG)' },
    { value: 'SF', short: 'SF', label: '스몰포워드 (SF)' },
    { value: 'PF', short: 'PF', label: '파워포워드 (PF)' },
    { value: 'C', short: 'C', label: '센터 (C)' },
  ],
  BADMINTON: [
    { value: 'ALL', short: 'ALL', label: '올라운드 (ALL)' },
    { value: 'FRONT', short: '전위', label: '전위 · 네트 (FRONT)' },
    { value: 'BACK', short: '후위', label: '후위 · 스매시 (BACK)' },
    { value: 'SINGLES', short: '단식', label: '단식 전문 (SINGLES)' },
  ],
};

const POSITION_SHORT_LABELS = {
  ALL: 'ALL', PIVO: 'PIVO', ALA: 'ALA', FIXO: 'FIXO', GK: 'GK',
  FW: 'FW', MF: 'MF', DF: 'DF',
  PG: 'PG', SG: 'SG', SF: 'SF', PF: 'PF', C: 'C',
  FRONT: '전위', BACK: '후위', SINGLES: '단식',
};

const POSITION_KO_LABELS = {
  ALL: '올라운드', PIVO: '피보', ALA: '아라', FIXO: '픽소', GK: '골키퍼',
  FW: '공격수', MF: '미드필더', DF: '수비수',
  PG: '포인트가드', SG: '슈팅가드', SF: '스몰포워드', PF: '파워포워드', C: '센터',
  FRONT: '전위', BACK: '후위', SINGLES: '단식',
};

const POSITION_FULL_LABELS = {
  ALL: '올라운드', PIVO: '피보(PIVO)', ALA: '아라(ALA)', FIXO: '픽소(FIXO)', GK: '골키퍼(GK)',
  FW: '공격수(FW)', MF: '미드필더(MF)', DF: '수비수(DF)',
  PG: '포인트가드(PG)', SG: '슈팅가드(SG)', SF: '스몰포워드(SF)', PF: '파워포워드(PF)', C: '센터(C)',
  FRONT: '전위(FRONT)', BACK: '후위(BACK)', SINGLES: '단식(SINGLES)',
};

function renderPositionSelectOptions(selectEl, sport, selectedValue = 'ALL') {
  if (!selectEl) return;
  const options = SPORT_POSITION_OPTIONS[sport] || SPORT_POSITION_OPTIONS.FUTSAL;
  const hasSelected = options.some((o) => o.value === selectedValue);
  const chosen = hasSelected ? selectedValue : 'ALL';
  selectEl.innerHTML = options
    .map((o) => `<option value="${o.value}" ${o.value === chosen ? 'selected' : ''}>${o.label}</option>`)
    .join('');
}

function syncProfileFootBySport(sport, selectedFoot = 'RIGHT') {
  const label = document.getElementById('profileFootLabel');
  const select = document.getElementById('profileFootSelect');
  if (!label || !select) return;
  const isHandSport = sport === 'BASKETBALL' || sport === 'BADMINTON';
  label.textContent = isHandSport ? '주손' : '주발';
  const unit = isHandSport ? '손' : '발';
  select.innerHTML = [
    ['RIGHT', `오른${unit}`],
    ['LEFT', `왼${unit}`],
    ['BOTH', `양${unit}`],
  ]
    .map(([val, txt]) => `<option value="${val}" ${val === selectedFoot ? 'selected' : ''}>${txt}</option>`)
    .join('');
}

function formatFootForSport(sport, foot) {
  const isHandSport = sport === 'BASKETBALL' || sport === 'BADMINTON';
  const unit = isHandSport ? '손' : '발';
  if (foot === 'LEFT') return `왼${unit}`;
  if (foot === 'BOTH') return `양${unit}`;
  return `오른${unit}`;
}

function renderScoutPositionPills() {
  const wrap = document.getElementById('scoutPositionFilter');
  if (!wrap) return;
  const sport = state.scoutFilters.sport;
  const options = sport
    ? (SPORT_POSITION_OPTIONS[sport] || []).map((o) => ({
        value: o.value,
        koLabel: POSITION_KO_LABELS[o.value] || o.short,
      }))
    : [
        { value: 'PIVO', koLabel: POSITION_KO_LABELS.PIVO },
        { value: 'ALA', koLabel: POSITION_KO_LABELS.ALA },
        { value: 'GK', koLabel: POSITION_KO_LABELS.GK },
        { value: 'PG', koLabel: POSITION_KO_LABELS.PG },
        { value: 'C', koLabel: POSITION_KO_LABELS.C },
        { value: 'FRONT', koLabel: POSITION_KO_LABELS.FRONT },
      ];

  if (state.scoutFilters.position && !options.some((o) => o.value === state.scoutFilters.position)) {
    state.scoutFilters.position = '';
  }

  wrap.innerHTML = [
    `<button class="mode-pill ${state.scoutFilters.position === '' ? 'active' : ''}" data-pos="">전체 포지션</button>`,
    ...options.map(
      (o) =>
        `<button class="mode-pill ${state.scoutFilters.position === o.value ? 'active' : ''}" data-pos="${o.value}">${o.koLabel}</button>`
    ),
  ].join('');

  wrap.querySelectorAll('.mode-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.scoutFilters.position = btn.dataset.pos;
      wrap.querySelectorAll('.mode-pill').forEach((b) => b.classList.toggle('active', b === btn));
      loadScoutView();
    });
  });
}
const SKILL_LABELS = { ANY: '실력 무관', BEGINNER: '입문', INTERMEDIATE: '초중급', ADVANCED: '상급' };
const DISPLAY_STATUS_LABELS = {
  RECRUITING: '모집 중',
  FULL: '정원 마감',
  CLOSED: '매치 확정',
  RECRUIT_EXPIRED: '모집 기간 종료',
  IN_PROGRESS: '경기 중',
  AWAITING_RESULT: '결과 대기',
  COMPLETED: '경기 종료',
  CANCELLED: '경기 취소',
};
const MATCH_STATUS_LABELS = {
  RECRUITING: '모집 중',
  FULL: '정원 마감',
  CLOSED: '매치 확정',
  COMPLETED: '경기 종료',
  CANCELLED: '경기 취소',
};

function resolveDisplayStatus(status, { displayStatus = '', recruitExpired = false } = {}) {
  if (displayStatus && DISPLAY_STATUS_LABELS[displayStatus]) return displayStatus;
  if (recruitExpired) return 'RECRUIT_EXPIRED';
  return status || '';
}

function getDisplayStatusLabel(status, opts = {}) {
  const code = resolveDisplayStatus(status, opts);
  return DISPLAY_STATUS_LABELS[code] || MATCH_STATUS_LABELS[code] || code;
}

function renderMatchStatusBadge(status, { displayStatus = '', recruitExpired = false, dot = false } = {}) {
  const code = resolveDisplayStatus(status, { displayStatus, recruitExpired });
  const label = DISPLAY_STATUS_LABELS[code] || MATCH_STATUS_LABELS[code] || code;
  const tagClass = code === 'RECRUIT_EXPIRED' ? 'tag-EXPIRED' : `tag-${code}`;
  const prefix = dot && (code === 'RECRUITING' || code === 'IN_PROGRESS') ? '● ' : '';
  return `<span class="tag ${tagClass}">${prefix}${label}</span>`;
}
const ROLE_LABELS = { HOST: '호스트', PLAYER: '플레이어', ADMIN: '관리자' };
const PART_STATUS_LABELS = { CONFIRMED: '참가 확정', WAITLISTED: '대기열', CANCELLED: '본인 취소', LATE_CANCELLED: '직전 취소', ATTENDED: '출석 완료', NO_SHOW: '노쇼', MATCH_CANCELLED: '매치 취소됨' };
const CHALLENGE_STATUS_LABELS = { PENDING: '수락 대기', ACCEPTED: '대결 성사', REJECTED: '거절됨', WITHDRAWN: '철회됨' };
const AUDIT_EXTRA_STATUS_LABELS = {
  ACTIVE: '정상',
  WARNING: '경고',
  RESTRICTED: '제한',
  OPEN: '공개',
  PAUSED: '일시중지',
  GOOD: '좋았어요',
  BAD: '아쉬웠어요',
  VOTED: '투표 완료',
  A: 'RED 팀',
  B: 'BLUE 팀',
};
const DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'];
const LATE_CANCEL_CONFIRM_MSG =
  "경기 시작 8시간 이내 취소는 '직전 취소'로 기록되고 매너 온도가 1.0°C 내려가요. 노쇼 횟수에는 포함되지 않아요. 취소할까요?";

function formatAuditStatus(status, action = '') {
  if (!status) return '';
  if (action.includes('SCOUT_OFFER')) {
    return OFFER_STATUS_LABELS[status] || PART_STATUS_LABELS[status] || AUDIT_EXTRA_STATUS_LABELS[status] || status;
  }
  if (action.includes('CHALLENGE')) {
    return CHALLENGE_STATUS_LABELS[status] || MATCH_STATUS_LABELS[status] || AUDIT_EXTRA_STATUS_LABELS[status] || status;
  }
  if (action === 'CANCEL_MATCH' || action.endsWith('_MATCH')) {
    return MATCH_STATUS_LABELS[status] || PART_STATUS_LABELS[status] || AUDIT_EXTRA_STATUS_LABELS[status] || status;
  }
  return (
    PART_STATUS_LABELS[status] ||
    MATCH_STATUS_LABELS[status] ||
    CHALLENGE_STATUS_LABELS[status] ||
    OFFER_STATUS_LABELS[status] ||
    AUDIT_EXTRA_STATUS_LABELS[status] ||
    status
  );
}

function formatAuditTransition(fromStatus, toStatus, action = '') {
  if (!fromStatus && !toStatus) return '';
  const fromLabel = fromStatus ? formatAuditStatus(fromStatus, action) : '';
  const toLabel = toStatus ? formatAuditStatus(toStatus, action) : '';
  if (fromLabel && toLabel) return ` · ${fromLabel} → ${toLabel}`;
  if (toLabel) return ` · → ${toLabel}`;
  return ` · ${fromLabel}`;
}

function formatAuditTargetUser(log) {
  if (!log?.targetUserName) return '';
  if (log.targetUserId && log.actorId && log.targetUserId === log.actorId) return '';
  if (log.targetUserName === log.actorName) return '';
  return ` · 대상 ${escapeHtml(log.targetUserName)}`;
}

function confirmParticipationCancel(cancelPolicy, partStatus) {
  if (cancelPolicy === 'LATE') {
    return openConfirmDialog({
      title: '직전 취소 확인',
      message: LATE_CANCEL_CONFIRM_MSG,
      confirmText: '직전 취소',
      tone: 'warn',
    });
  }
  if (partStatus === 'WAITLISTED') {
    return openConfirmDialog({
      title: '대기 취소 확인',
      message: '대기를 취소하면 이 매치에는 다시 신청할 수 없어요. 취소할까요?',
      confirmText: '대기 취소',
      cancelText: '돌아가기',
      tone: 'danger',
    });
  }
  return openConfirmDialog({
    title: '참가 취소 확인',
    message: '취소하면 이 매치에는 다시 신청할 수 없어요. 대기자가 있으면 내 자리로 자동 승급돼요. 취소할까요?',
    confirmText: '참가 취소',
    cancelText: '돌아가기',
    tone: 'danger',
  });
}

function formatCancelSuccessToast(res) {
  const base =
    res?.cancelType === 'LATE'
      ? '직전 취소로 처리됐어요 (매너 온도 -1.0°C)'
      : '참가 신청이 취소되었습니다.';
  return res?.promoted
    ? `${base} — 대기자 ${res.promoted.userName}님이 자동 승급되었습니다.`
    : base;
}

function formatMonthDayTime(value) {
  if (!value) return '';
  const formatted = formatDateTime(value);
  return `${formatted.slice(5, 7)}/${formatted.slice(8, 10)} ${formatted.slice(11, 16)}`;
}

function toLocalDateTimeInputValue(date = new Date()) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

function syncCreateMatchMinDateTime() {
  const form = document.getElementById('createMatchForm');
  if (!form) return;
  const minVal = toLocalDateTimeInputValue(new Date());
  if (form.startTime) form.startTime.min = minVal;
  if (form.endTime) form.endTime.min = minVal;
}

const ACTION_LABELS = {
  CREATE_MATCH: '매치 개설', UPDATE_MATCH: '매치 수정', CLOSE_MATCH: '모집 확정', COMPLETE_MATCH: '경기 완료',
  CANCEL_MATCH: '매치 취소', JOIN_CONFIRMED: '용병 참가 확정', JOIN_WAITLISTED: '대기열 등록',
  CANCEL_PARTICIPATION: '참가/대기 취소', LATE_CANCEL_PARTICIPATION: '직전 취소 (매너 -1.0°C)', AUTO_PROMOTE: '대기열 자동 승급', MARK_ATTENDED: '출석 체크',
  MARK_NO_SHOW: '노쇼 기록', PENALTY_TRIGGERED: '개인 노쇼 페널티 발동', RESET_PENALTY: '관리자 개인 페널티 해제',
  ASSIGN_TEAMS: 'A/B 팀 균형 배정', SWAP_TEAM: '참가자 팀 변경', RECORD_SCORE: '스코어·팀 전적 반영',
  CREATE_TEAM: '팀 창단', SEND_CHALLENGE: '팀 대결 신청', WITHDRAW_CHALLENGE: '대결 신청 철회',
  ACCEPT_CHALLENGE: '팀 대결 수락·성사', REJECT_CHALLENGE: '팀 대결 거절', AUTO_REJECT_CHALLENGE: '타 팀 성사로 자동 거절',
  TEAM_PENALTY_TRIGGERED: '팀 노쇼 페널티 발동', RESET_TEAM_PENALTY: '관리자 팀 페널티 해제',
  UPSERT_PROFILE: '용병 이력서 등록/수정', SEND_SCOUT_OFFER: '스카우트 제안 발송',
  ACCEPT_SCOUT_OFFER: '스카우트 제안 수락', DECLINE_SCOUT_OFFER: '스카우트 제안 거절', CANCEL_SCOUT_OFFER: '스카우트 제안 철회',
  SUBMIT_REVIEW: '선수 평가 · 매너 온도 반영', VOTE_POM: '오늘의 POM 투표',
};

const REVIEW_SKILL_TAGS = [
  { code: 'PASS_SENSE', label: '패스 센스' },
  { code: 'HIGH_WORKRATE', label: '왕성한 활동량' },
  { code: 'FINISHING', label: '결정력 · 슈팅' },
  { code: 'SOLID_DEFENSE', label: '탄탄한 수비' },
  { code: 'GAME_READING', label: '경기 조율' },
];
const REVIEW_MANNER_TAGS = [
  { code: 'MOOD_MAKER', label: '분위기 메이커' },
  { code: 'FAIR_PLAY', label: '깔끔한 매너' },
  { code: 'PUNCTUAL', label: '시간 약속 엄수' },
  { code: 'GREAT_TEAMWORK', label: '배려 · 팀워크' },
];
const REVIEW_BAD_TAGS = [
  { code: 'ROUGH_PLAY', label: '거친 플레이 · 무리한 태클' },
  { code: 'LATE_ARRIVAL', label: '지각 · 경기 지연' },
  { code: 'UNCOOPERATIVE', label: '소통 부족 · 이기적 플레이' },
  { code: 'BAD_ATTITUDE', label: '언행 · 매너 아쉬움' },
];
const REVIEW_TAG_LABELS = Object.fromEntries(
  [...REVIEW_SKILL_TAGS, ...REVIEW_MANNER_TAGS, ...REVIEW_BAD_TAGS].map((t) => [t.code, t.label])
);

function mannerToneClass(temp) {
  const t = Number(temp ?? 36.5);
  if (t >= 42.0) return 'manner-top';
  if (t >= 38.0) return 'manner-high';
  if (t >= 36.0) return 'manner-normal';
  if (t >= 33.0) return 'manner-caution';
  return 'manner-warning';
}

function renderMannerBadge(temp) {
  const val = Number(temp ?? 36.5).toFixed(1);
  return `<span class="manner-pill ${mannerToneClass(temp)} num">🌡 ${val}°C</span>`;
}

function renderStarsHtml(rating) {
  const n = Math.max(1, Math.min(5, Number(rating || 5)));
  return `<span class="review-stars" aria-label="별점 ${n}점">${'★'.repeat(n)}${'☆'.repeat(5 - n)}</span>`;
}

const FOOT_LABELS = { RIGHT: '오른발(손)', LEFT: '왼발(손)', BOTH: '양발(손)' };
const OFFER_STATUS_LABELS = { PENDING: '응답 대기', ACCEPTED: '수락됨', DECLINED: '거절됨', CANCELLED: '철회됨' };

const state = {
  token: localStorage.getItem('matchup_token') || '',
  user: null,
  myTeams: [],
  myParticipations: [],
  myScheduleItems: [],
  myProfile: null,
  myReputation: null,
  pendingOffersCount: 0,
  notificationsCount: 0,
  notifications: [],
  activeLeafletMap: null,
  view: 'matches',
  mineSubTab: 'schedule',
  mineMode: 'calendar',
  mineFilter: 'all',
  calYear: null,
  calMonth: null,
  calSelectedDate: '',
  homeCalYear: 2026,
  homeCalMonth: 11,
  homeRangeStep: 'start',
  homeWeather: null,
  filters: { matchType: '', sport: '', status: '', search: '', dateFrom: '', dateTo: '', indoorOnly: false, sort: 'soon' },
  scoutFilters: { sport: '', position: '', search: '' },
  offerTab: 'received',
  allMatches: [],
  matches: [],
  showPastMatches: false,
  pastMatches: [],
  teams: [],
  profiles: [],
  activeMatchId: null,
  detailTab: 'overview',
  pitchFormation: null,
  activePitchContext: null,
  heroCompact: false,
  heroManuallyToggled: false,
  highlightTeamId: null,
  pendingAuthAction: null,
  pendingInviteMatchId: null,
  pendingInvitePartyCode: '',
};

function syncModalScrollLock() {
  const anyOpen = [
    'authModal',
    'detailModal',
    'scoutModal',
    'createTeamModal',
    'myProfileModal',
    'offersInboxModal',
    'teamDetailModal',
    'playerRepModal',
    'appDialogModal',
  ].some((id) => !document.getElementById(id)?.classList.contains('hidden'));
  document.body.classList.toggle('modal-open', anyOpen);
}

let activeAppDialog = null;

function finishAppDialog(result) {
  const current = activeAppDialog;
  if (!current) return;
  activeAppDialog = null;
  document.getElementById('appDialogModal')?.classList.add('hidden');
  document.getElementById('appDialogError')?.classList.add('hidden');
  syncModalScrollLock();
  current.resolve(result);
}

function cancelActiveAppDialog() {
  if (!activeAppDialog) return;
  finishAppDialog(activeAppDialog.cancelValue);
}

function openAppDialog({
  mode = 'confirm',
  title = '확인',
  message = '',
  confirmText = '확인',
  cancelText = '취소',
  tone = 'dark',
  placeholder = '',
  defaultValue = '',
  minLength = 5,
  maxLength = 200,
  copyUrl = '',
} = {}) {
  if (activeAppDialog) {
    return Promise.resolve(mode === 'reason' ? null : false);
  }
  const modal = document.getElementById('appDialogModal');
  const titleEl = document.getElementById('appDialogTitle');
  const msgEl = document.getElementById('appDialogMessage');
  const inputWrap = document.getElementById('appDialogInputWrap');
  const inputEl = document.getElementById('appDialogInput');
  const copyWrap = document.getElementById('appDialogCopyWrap');
  const copyInput = document.getElementById('appDialogCopyInput');
  const errEl = document.getElementById('appDialogError');
  const cancelBtn = document.getElementById('appDialogCancelBtn');
  const confirmBtn = document.getElementById('appDialogConfirmBtn');
  if (!modal || !titleEl || !msgEl || !confirmBtn) {
    return Promise.resolve(mode === 'reason' ? null : false);
  }

  closeAllPopovers();
  titleEl.textContent = title;
  msgEl.textContent = message;
  msgEl.classList.toggle('hidden', !message);
  errEl.textContent = '';
  errEl.classList.add('hidden');

  inputWrap.classList.toggle('hidden', mode !== 'reason');
  copyWrap.classList.toggle('hidden', mode !== 'copy');
  cancelBtn.classList.toggle('hidden', mode === 'copy');

  if (mode === 'reason') {
    inputEl.value = defaultValue;
    inputEl.placeholder = placeholder;
    inputEl.maxLength = maxLength;
  } else if (mode === 'copy') {
    copyInput.value = copyUrl;
  }

  const toneClass = tone === 'danger' ? 'btn-danger' : tone === 'warn' ? 'btn-warn' : 'btn-dark';
  confirmBtn.className = `btn ${toneClass}`;
  confirmBtn.textContent = confirmText;
  cancelBtn.textContent = cancelText;

  modal.classList.remove('hidden');
  syncModalScrollLock();

  return new Promise((resolve) => {
    activeAppDialog = {
      mode,
      minLength,
      maxLength,
      cancelValue: mode === 'reason' ? null : false,
      resolve,
    };
    setTimeout(() => {
      if (mode === 'reason') {
        inputEl.focus();
        inputEl.select();
      } else if (mode === 'copy') {
        copyInput.focus();
        copyInput.select();
      } else {
        confirmBtn.focus();
      }
    }, 30);
  });
}

function openConfirmDialog({ title = '확인', message = '', confirmText = '확인', cancelText = '취소', tone = 'dark' } = {}) {
  return openAppDialog({ mode: 'confirm', title, message, confirmText, cancelText, tone });
}

function openReasonDialog({
  title = '사유 입력',
  message = '',
  placeholder = '',
  defaultValue = '',
  confirmText = '확인',
  cancelText = '취소',
  tone = 'dark',
  minLength = 5,
  maxLength = 200,
} = {}) {
  return openAppDialog({
    mode: 'reason',
    title,
    message,
    placeholder,
    defaultValue,
    confirmText,
    cancelText,
    tone,
    minLength,
    maxLength,
  });
}

function openLinkCopyDialog({
  title = '초대 링크 공유',
  message = '친구에게 아래 초대 링크를 복사해 공유해 주세요.',
  url = '',
} = {}) {
  return openAppDialog({ mode: 'copy', title, message, confirmText: '닫기', tone: 'dark', copyUrl: url });
}

function closeAllPopovers() {
  document.getElementById('filterPopover')?.classList.add('hidden');
  document.getElementById('filterPopoverBtn')?.setAttribute('aria-expanded', 'false');
  document.getElementById('profilePopover')?.classList.add('hidden');
  document.getElementById('profileMenuBtn')?.setAttribute('aria-expanded', 'false');
  document.getElementById('notifPopover')?.classList.add('hidden');
  document.getElementById('notifBellBtn')?.setAttribute('aria-expanded', 'false');
  document.getElementById('dateRangePopover')?.classList.add('hidden');
  document.getElementById('dateRangeBtn')?.setAttribute('aria-expanded', 'false');
  document.getElementById('homeWeatherPopover')?.classList.add('hidden');
  document.getElementById('homeWeatherBtn')?.setAttribute('aria-expanded', 'false');
}

function isIndoorLocation(loc) {
  const text = String(loc || '');
  if (/실내/.test(text)) return true;
  if (/야외|인조잔디|대운동장|노천/.test(text)) return false;
  if (/배드민턴장|실내체육관|돔/.test(text)) return true;
  return false;
}

function getCardWeatherChipHtml(m) {
  if (isIndoorLocation(m.location)) {
    return `<span class="card-wx-chip indoor">🏟️ 실내</span>`;
  }
  const dayKey = (m.startTime || '').slice(0, 10);
  const wx = state.homeWeather?.daily?.[dayKey];
  if (!wx) return '';
  if (wx.rainy) {
    return `<span class="card-wx-chip rain num">${wx.icon} 우천 ${wx.rainProb}%</span>`;
  }
  return `<span class="card-wx-chip num">${wx.icon} ${wx.maxC}°C</span>`;
}

function destroyActiveLeafletMap() {
  if (state.activeLeafletMap) {
    try { state.activeLeafletMap.remove(); } catch { /* ignore */ }
    state.activeLeafletMap = null;
  }
}

function syncFilterCountDot() {
  const count =
    (state.filters.sport ? 1 : 0) +
    (state.filters.status ? 1 : 0) +
    (state.filters.indoorOnly ? 1 : 0) +
    (state.filters.sort && state.filters.sort !== 'soon' ? 1 : 0);
  const dot = document.getElementById('filterCountDot');
  const btn = document.getElementById('filterPopoverBtn');
  if (dot) {
    dot.textContent = String(count);
    dot.classList.toggle('hidden', count === 0);
  }
  btn?.classList.toggle('has-filters', count > 0);
}

function syncHeroCompact() {
  const banner = document.getElementById('heroBanner');
  if (!banner) return;
  banner.classList.remove('hero-compact');
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function teamInitials(name) {
  const clean = String(name || 'TM').trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

const KST_DATETIME_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

function formatDateTime(value) {
  if (!value) return '-';
  const str = String(value).trim();
  if (/(?:Z|[+-]\d{2}:\d{2})$/i.test(str)) {
    const date = new Date(str);
    if (!Number.isNaN(date.getTime())) {
      const parts = Object.fromEntries(
        KST_DATETIME_FORMATTER.formatToParts(date).map((p) => [p.type, p.value])
      );
      const hour = parts.hour === '24' ? '00' : parts.hour;
      return `${parts.year}-${parts.month}-${parts.day} ${hour}:${parts.minute}`;
    }
  }
  return str.replace('T', ' ').slice(0, 16);
}

function formatWon(fee) {
  return fee === 0 ? '무료' : `${Number(fee).toLocaleString('ko-KR')}원`;
}

function getVenueCoverImage(match) {
  if (match.sport === 'BASKETBALL') return '/images/venue-basketball.jpg';
  if (match.sport === 'BADMINTON') return '/images/venue-badminton.jpg';
  const loc = `${match.location || ''} ${match.title || ''}`;
  if (loc.includes('실내') || loc.includes('파크') || loc.includes('아레나')) {
    return '/images/venue-futsal-indoor.jpg';
  }
  return '/images/hero-futsal.jpg';
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  const el = document.createElement('div');
  el.className = `toast ${type === 'error' ? 'error' : ''}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 4200);
}

async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (state.token) headers['Authorization'] = `Bearer ${state.token}`;
  const res = await fetch(path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const code = data?.error?.code || `HTTP_${res.status}`;
    const message = data?.error?.message || '요청 처리 중 오류가 발생했습니다.';
    const err = new Error(`[${code}] ${message}`);
    err.status = res.status;
    err.code = code;
    throw err;
  }
  return data;
}

async function syncCurrentUser() {
  if (!state.token) {
    state.user = null;
    state.myTeams = [];
    state.myParticipations = [];
    state.myProfile = null;
    state.myReputation = null;
    state.pendingOffersCount = 0;
    state.notificationsCount = 0;
    state.notifications = [];
    if (!state.heroManuallyToggled) state.heroCompact = false;
    renderHeaderAndNav();
    syncHeroCompact();
    return;
  }
  try {
    const { user, myTeams, myProfile, myReputation, pendingOffersCount, notificationsCount } = await api('/api/me');
    state.user = user;
    state.myTeams = myTeams || [];
    state.myProfile = myProfile || null;
    state.myReputation = myReputation || null;
    state.pendingOffersCount = pendingOffersCount || 0;
    state.notificationsCount = notificationsCount || 0;
    if (user.role !== 'ADMIN') {
      try {
        const { participations } = await api('/api/participations/mine');
        state.myParticipations = participations || [];
      } catch {
        state.myParticipations = [];
      }
    } else {
      state.myParticipations = [];
    }
    if (!state.heroManuallyToggled) state.heroCompact = false;
  } catch {
    state.token = '';
    state.user = null;
    state.myTeams = [];
    state.myParticipations = [];
    state.myProfile = null;
    state.myReputation = null;
    state.pendingOffersCount = 0;
    state.notificationsCount = 0;
    state.notifications = [];
    if (!state.heroManuallyToggled) state.heroCompact = false;
    localStorage.removeItem('matchup_token');
  }
  renderHeaderAndNav();
  syncHeroCompact();
}

function getCaptainTeams() {
  return state.myTeams.filter((t) => t.myTeamRole === 'CAPTAIN');
}

function renderHeaderAndNav() {
  const authArea = document.getElementById('authArea');
  const tabMine = document.getElementById('tabMine');
  const tabCreate = document.getElementById('tabCreate');
  const tabAdmin = document.getElementById('tabAdmin');

  if (!state.user) {
    authArea.innerHTML = `<button class="btn btn-login-nav" id="openAuthBtn">로그인</button>`;
    document.getElementById('openAuthBtn').addEventListener('click', openAuthModal);
    tabMine.classList.add('hidden');
    tabCreate.classList.add('hidden');
    tabAdmin.classList.add('hidden');
    document.getElementById('navOfferBadge')?.classList.add('hidden');
    document.getElementById('scoutOffersBtnBadge')?.classList.add('hidden');
    if (['mine', 'create', 'admin'].includes(state.view)) switchView('matches');
    return;
  }

  const u = state.user;
  const captainTeams = getCaptainTeams();
  const canCreateMatch = u.role === 'HOST' || u.role === 'ADMIN' || captainTeams.length > 0;
  const tempVal = Number(u.mannerTemp ?? 36.5).toFixed(1);

  const notifBadgeHtml =
    state.notificationsCount > 0
      ? `<span class="notif-count-badge num" id="notifCountBadge">${state.notificationsCount > 9 ? '9+' : state.notificationsCount}</span>`
      : '';

  authArea.innerHTML = `
    <div class="topbar-auth-group">
      <div class="popover-anchor">
        <button type="button" class="notif-bell-btn" id="notifBellBtn" aria-label="알림 센터" title="알림 센터" aria-expanded="false" aria-controls="notifPopover">
          <svg class="ic ic-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
          ${notifBadgeHtml}
        </button>
        <div id="notifPopover" class="popover-panel notif-popover hidden" role="region" aria-label="알림 센터">
          <div class="notif-head">
            <strong>알림 센터</strong>
            <span class="muted num" id="notifMetaCount" style="font-size:0.76rem;">불러오는 중...</span>
          </div>
          <div id="notifListBody" class="notif-list">
            <div class="notif-empty">알림을 불러오는 중...</div>
          </div>
        </div>
      </div>

      <div class="popover-anchor">
        <button type="button" class="profile-trigger-btn" id="profileMenuBtn" aria-expanded="false" aria-controls="profilePopover">
          <span>${escapeHtml(u.name)}</span>
          <span class="profile-temp-mini num">${tempVal}°C</span>
          <span class="muted" style="font-size:0.72rem;">▾</span>
        </button>
        <div id="profilePopover" class="popover-panel profile-popover hidden" role="menu">
          <div class="profile-menu-head">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <strong>${escapeHtml(u.name)}</strong>
              ${renderMannerBadge(u.mannerTemp)}
            </div>
            <div class="muted" style="margin-top:3px;">@${escapeHtml(u.username)} · ${escapeHtml(ROLE_LABELS[u.role] || u.role)}${u.penaltyActive ? ' · 참가 제한 중' : ''}</div>
          </div>
          ${u.role !== 'ADMIN' ? `<button type="button" class="profile-menu-item" data-menu-action="mine-schedule"><span>내 일정 캘린더</span><span class="muted">↗</span></button>` : ''}
          ${u.role !== 'ADMIN' ? `<button type="button" class="profile-menu-item" data-menu-action="mine-report"><span>매너 리포트 · 내 크루</span><span class="muted">↗</span></button>` : ''}
          <button type="button" class="profile-menu-item" data-menu-action="offers">
            <span>스카우트 제안함</span>
            ${state.pendingOffersCount > 0 ? `<span class="nav-badge">${state.pendingOffersCount}</span>` : `<span class="muted">↗</span>`}
          </button>
          ${canCreateMatch ? `<button type="button" class="profile-menu-item" data-menu-action="create"><span>새 매치 개설</span><span class="muted">↗</span></button>` : ''}
          ${u.role === 'ADMIN' ? `<button type="button" class="profile-menu-item" data-menu-action="admin"><span>관리자 패널</span><span class="muted">↗</span></button>` : ''}
          <div class="profile-menu-divider"></div>
          <button type="button" class="profile-menu-item danger" id="logoutBtn"><span>로그아웃</span></button>
        </div>
      </div>
    </div>
  `;

  const notifBtn = document.getElementById('notifBellBtn');
  const notifPop = document.getElementById('notifPopover');
  notifBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = notifPop.classList.contains('hidden');
    closeAllPopovers();
    if (isHidden) {
      notifPop.classList.remove('hidden');
      notifBtn.setAttribute('aria-expanded', 'true');
      loadNotificationsPopover();
    }
  });
  notifPop?.addEventListener('click', (e) => e.stopPropagation());

  const menuBtn = document.getElementById('profileMenuBtn');
  const menuPop = document.getElementById('profilePopover');
  menuBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = menuPop.classList.contains('hidden');
    closeAllPopovers();
    if (isHidden) {
      menuPop.classList.remove('hidden');
      menuBtn.setAttribute('aria-expanded', 'true');
    }
  });
  menuPop?.querySelectorAll('[data-menu-action]').forEach((item) => {
    item.addEventListener('click', () => {
      const act = item.dataset.menuAction;
      closeAllPopovers();
      if (act === 'offers') {
        switchView('scout');
        openOffersInboxModal();
      } else if (act === 'mine-schedule') {
        setMineSubTab('schedule');
        switchView('mine');
      } else if (act === 'mine-report') {
        setMineSubTab('report');
        switchView('mine');
      } else {
        switchView(act);
      }
    });
  });

  document.getElementById('logoutBtn')?.addEventListener('click', () => {
    closeAllPopovers();
    state.token = '';
    state.user = null;
    state.myTeams = [];
    state.myParticipations = [];
    state.myProfile = null;
    state.myReputation = null;
    state.notificationsCount = 0;
    state.notifications = [];
    state.heroManuallyToggled = false;
    state.heroCompact = false;
    localStorage.removeItem('matchup_token');
    showToast('로그아웃되었습니다.');
    renderHeaderAndNav();
    syncHeroCompact();
    switchView('matches');
    loadAllOverview();
  });

  tabMine.classList.toggle('hidden', u.role === 'ADMIN');
  tabCreate.classList.toggle('hidden', !canCreateMatch);
  tabAdmin.classList.toggle('hidden', u.role !== 'ADMIN');
  for (const badgeId of ['navOfferBadge', 'scoutOffersBtnBadge']) {
    const el = document.getElementById(badgeId);
    if (el) {
      el.textContent = String(state.pendingOffersCount);
      el.classList.toggle('hidden', state.pendingOffersCount <= 0);
    }
  }
  populateCreateMatchOptions();
}

function populateCreateMatchOptions() {
  syncCreateMatchMinDateTime();
  const select = document.getElementById('homeTeamSelect');
  if (!select) return;
  const sport = document.querySelector('#createMatchForm select[name="sport"]')?.value || 'FUTSAL';
  const minReq = MIN_TEAM_MEMBERS[sport] || 5;
  const captainTeams = getCaptainTeams().filter((t) => t.sport === sport);
  select.innerHTML =
    captainTeams.length === 0
      ? `<option value="">이 종목의 팀장인 팀이 없습니다</option>`
      : captainTeams
          .map((t) => {
            const cnt = t.memberCount ?? 1;
            const readyText = cnt >= minReq ? `멤버 ${cnt}명 · 대결 가능` : `멤버 ${cnt}/${minReq}명 · ${minReq - cnt}명 부족`;
            return `<option value="${t.id}">${escapeHtml(t.name)} (${readyText}${t.penaltyActive ? ' · 페널티 제한' : ''})</option>`;
          })
          .join('');
}

function switchView(viewName) {
  state.view = viewName;
  document.querySelectorAll('.nav-item[data-view]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === viewName);
  });
  document.querySelectorAll('.view').forEach((sec) => {
    sec.classList.toggle('hidden', sec.id !== `view-${viewName}`);
  });
  document.getElementById('heroBanner').classList.toggle('hidden', viewName !== 'matches');

  if (viewName === 'matches') loadMatches();
  if (viewName === 'teams') loadTeams();
  if (viewName === 'scout') loadScoutView();
  if (viewName === 'mine') loadMyParticipations();
  if (viewName === 'create') populateCreateMatchOptions();
  if (viewName === 'admin') loadAdminPanel();
}

async function loadAllOverview() {
  try {
    const [{ matches }, { teams }] = await Promise.all([api('/api/matches'), api('/api/teams')]);
    state.allMatches = matches;
    state.teams = teams;
    const statTeamsEl = document.getElementById('statTeams');
    const statMercEl = document.getElementById('statMercenary');
    const statBattleEl = document.getElementById('statBattle');
    if (statTeamsEl) statTeamsEl.textContent = `${teams.length}`;
    if (statMercEl) statMercEl.textContent = `${matches.filter((m) => m.matchType === 'MERCENARY' && m.status === 'RECRUITING').length}`;
    if (statBattleEl) statBattleEl.textContent = `${matches.filter((m) => m.matchType === 'TEAM_BATTLE' && m.status === 'RECRUITING').length}`;
    renderHeroSpotlight(matches);
    if (matches.length > 0 && state.homeCalYear === 2026 && state.homeCalMonth === 11) {
      const firstDate = (matches[0].startTime || '').slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(firstDate)) {
        state.homeCalYear = Number(firstDate.slice(0, 4));
        state.homeCalMonth = Number(firstDate.slice(5, 7)) - 1;
      }
    }
    renderDateRail(matches);
    syncDateRangeButtonLabel();
    renderHomeRangeCalendar();
  } catch {}
  await loadMatches();
  loadHomeWeatherForecast();
}

async function loadHomeWeatherForecast() {
  try {
    const data = await api('/api/weather/forecast');
    state.homeWeather = data;
    renderHomeWeatherUi();
    if (state.allMatches.length > 0) {
      renderDateRail(state.allMatches);
      renderHomeRangeCalendar();
      renderMatches(applyClientDateAndSort(state.matches.length ? state.matches : state.allMatches));
    }
  } catch {
    // Graceful fallback: keep home usable even if weather endpoint fails
  }
}

function renderHomeWeatherUi() {
  const data = state.homeWeather;
  const pillBtn = document.getElementById('homeWeatherBtn');
  const pillIcon = document.getElementById('homeWeatherPillIcon');
  const pillText = document.getElementById('homeWeatherPillText');
  const heroSep = document.getElementById('heroWeatherSep');
  const heroInline = document.getElementById('heroWeatherInline');
  const pop = document.getElementById('homeWeatherPopover');

  if (!data || !data.current) {
    if (pillText) pillText.textContent = '전주 날씨';
    if (pop) {
      pop.innerHTML = `
        <div class="muted" style="font-size:0.82rem;line-height:1.45;">
          실시간 기상 정보를 잠시 불러오지 못했습니다. 실내 구장 필터는 바로 이용하실 수 있습니다.
        </div>
        <div class="hw-foot">
          <span class="muted" style="font-size:0.74rem;">Open-Meteo</span>
          <button type="button" class="btn btn-emerald btn-sm" id="hwIndoorToggleBtn">
            ${state.filters.indoorOnly ? '✓ 실내 구장만 보는 중' : '🏟️ 실내 구장만 보기'}
          </button>
        </div>`;
      pop.querySelector('#hwIndoorToggleBtn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleIndoorOnlyFilter();
      });
    }
    return;
  }

  const cur = data.current;
  const tempStr = cur.tempC != null ? `${Math.round(cur.tempC)}°C` : '-';
  if (pillIcon) pillIcon.textContent = cur.icon || '🌤️';
  if (pillText) pillText.textContent = `전주 ${tempStr}`;
  pillBtn?.classList.toggle('is-rainy', cur.advisory?.level === 'warn');

  if (heroSep && heroInline) {
    const dustStr = cur.dust ? ` · 초미세 ${cur.dust.grade}` : '';
    heroInline.textContent = `전주 현재 ${cur.icon || '🌤️'} ${tempStr}${dustStr}`;
    heroSep.classList.remove('hidden');
    heroInline.classList.remove('hidden');
  }

  if (!pop) return;
  const upcomingDays = (data.dailyList || []).slice(0, 10);
  const daysHtml = upcomingDays
    .map((d) => {
      const rainHigh = d.rainProb >= 60;
      return `
        <button type="button" class="hw-day-row" data-wx-date="${d.date}">
          <strong class="num">${formatShortKoreanDate(d.date)}</strong>
          <span>${d.icon} ${escapeHtml(d.condition)}</span>
          <span class="hw-day-rain num ${rainHigh ? 'high' : ''}">💧 ${d.rainProb}%</span>
          <span class="num" style="font-weight:700;">${d.minC}° / ${d.maxC}°</span>
        </button>`;
    })
    .join('');

  pop.innerHTML = `
    <div class="hw-current-card">
      <div class="hw-current-left">
        <span class="hw-current-icon" aria-hidden="true">${cur.icon || '🌤️'}</span>
        <div>
          <div class="hw-current-temp num">${cur.tempC != null ? `${cur.tempC}°C` : '-'} · ${escapeHtml(cur.condition)}</div>
          <div class="muted" style="font-size:0.76rem;margin-top:2px;">
            ${escapeHtml(data.region || '전주 · 전북대')}${cur.dust ? ` · 초미세 ${cur.dust.grade}(${cur.dust.value})` : ''}
          </div>
        </div>
      </div>
      <span class="weather-advisory-pill">${escapeHtml(cur.advisory?.badge || '기상 안내')}</span>
    </div>

    <div style="font-size:0.78rem;font-weight:800;color:var(--ink-secondary);margin-bottom:6px;">
      향후 구장 주간 예보 (날짜 클릭 시 해당 일자 필터)
    </div>
    <div class="hw-day-list">${daysHtml}</div>

    <div class="hw-foot">
      <span class="muted" style="font-size:0.73rem;">Open-Meteo${data.cached ? ' · 캐시' : ''}</span>
      <button type="button" class="btn ${state.filters.indoorOnly ? 'btn-dark' : 'btn-emerald'} btn-sm" id="hwIndoorToggleBtn">
        ${state.filters.indoorOnly ? '✓ 실내만 보기 해제' : '🏟️ 실내 구장만 보기'}
      </button>
    </div>
  `;

  pop.querySelectorAll('.hw-day-row[data-wx-date]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const d = btn.dataset.wxDate;
      state.filters.dateFrom = d;
      state.filters.dateTo = d;
      state.homeRangeStep = 'start';
      applyDateRangeAndRender();
      closeAllPopovers();
    });
  });

  pop.querySelector('#hwIndoorToggleBtn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleIndoorOnlyFilter();
    closeAllPopovers();
  });
}

function toggleIndoorOnlyFilter(forceVal = null) {
  state.filters.indoorOnly = forceVal !== null ? Boolean(forceVal) : !state.filters.indoorOnly;
  const chk = document.getElementById('indoorOnlyFilter');
  if (chk) chk.checked = state.filters.indoorOnly;
  renderHomeWeatherUi();
  applyDateRangeAndRender();
}

function formatShortKoreanDate(isoDate) {
  if (!isoDate) return '';
  const dt = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return isoDate;
  return `${dt.getMonth() + 1}.${String(dt.getDate()).padStart(2, '0')}(${DAY_NAMES[dt.getDay()]})`;
}

function syncDateRangeButtonLabel() {
  const btn = document.getElementById('dateRangeBtn');
  const label = document.getElementById('dateRangeLabel');
  if (!btn || !label) return;
  const { dateFrom, dateTo } = state.filters;
  const hasRange = Boolean(dateFrom || dateTo);
  btn.classList.toggle('has-range', hasRange);
  if (!dateFrom && !dateTo) {
    label.textContent = '기간 선택 · 전체';
  } else if (dateFrom && dateTo && dateFrom !== dateTo) {
    label.textContent = `${formatShortKoreanDate(dateFrom)} ~ ${formatShortKoreanDate(dateTo)}`;
  } else {
    label.textContent = `${formatShortKoreanDate(dateFrom || dateTo)}`;
  }
}

function syncDateRailHighlights() {
  const { dateFrom, dateTo } = state.filters;
  const hasRange = Boolean(dateFrom || dateTo);
  const start = dateFrom || dateTo;
  const end = dateTo || dateFrom;
  document.querySelectorAll('#dateRail .date-pill').forEach((btn) => {
    const d = btn.dataset.date;
    if (!d) {
      btn.classList.toggle('active', !hasRange);
      btn.classList.remove('in-range');
      return;
    }
    const isEndpoint = hasRange && (d === start || d === end);
    const isInside = hasRange && start !== end && d > start && d < end;
    btn.classList.toggle('active', isEndpoint);
    btn.classList.toggle('in-range', isInside);
  });
}

function applyDateRangeAndRender() {
  syncDateRangeButtonLabel();
  syncDateRailHighlights();
  renderHomeRangeCalendar();
  renderActiveFilterBar();
  renderMatches(applyClientDateAndSort(state.matches));
}

function renderDateRail(allMatches) {
  const rail = document.getElementById('dateRail');
  const counts = new Map();
  for (const m of allMatches) {
    const dayKey = (m.startTime || '').slice(0, 10);
    if (!dayKey) continue;
    counts.set(dayKey, (counts.get(dayKey) || 0) + 1);
  }
  const sortedDates = [...counts.keys()].sort();

  const pills = [
    `<button class="date-pill" data-date="">
      <span class="date-day">전체</span>
      <span class="date-sub">${allMatches.length}개 매치</span>
    </button>`,
    ...sortedDates.map((d) => {
      const dt = new Date(`${d}T00:00:00`);
      const mmdd = `${dt.getMonth() + 1}.${String(dt.getDate()).padStart(2, '0')} (${DAY_NAMES[dt.getDay()]})`;
      const wx = state.homeWeather?.daily?.[d];
      const wxMini = wx
        ? `<span class="date-weather-mini num">${wx.icon} ${wx.rainy ? `${wx.rainProb}%` : `${wx.maxC}°`}</span>`
        : '';
      return `
        <button class="date-pill" data-date="${d}">
          <span class="date-day">${mmdd}</span>
          <span class="date-sub">${counts.get(d)}개 매치${wxMini}</span>
        </button>
      `;
    }),
  ];

  rail.innerHTML = pills.join('');
  syncDateRailHighlights();
  rail.querySelectorAll('.date-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const d = btn.dataset.date;
      state.filters.dateFrom = d;
      state.filters.dateTo = d;
      state.homeRangeStep = 'start';
      applyDateRangeAndRender();
    });
  });
}

function renderHomeRangeCalendar() {
  const pop = document.getElementById('dateRangePopover');
  if (!pop) return;

  const year = state.homeCalYear;
  const month = state.homeCalMonth;
  const firstDow = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const counts = new Map();
  for (const m of state.matches.length ? state.matches : state.allMatches) {
    const dayKey = (m.startTime || '').slice(0, 10);
    if (!dayKey) continue;
    counts.set(dayKey, (counts.get(dayKey) || 0) + 1);
  }

  const { dateFrom, dateTo } = state.filters;
  const matchedCount = applyClientDateAndSort(state.matches.length ? state.matches : state.allMatches).length;

  let cellsHtml = '';
  for (let i = 0; i < firstDow; i += 1) {
    cellsHtml += `<div class="rcal-pad"></div>`;
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const dow = (firstDow + day - 1) % 7;
    const cnt = counts.get(iso) || 0;
    const classes = ['rcal-day'];
    if (dow === 0) classes.push('is-sun');
    if (dow === 6) classes.push('is-sat');
    if (cnt > 0) classes.push('has-matches');

    if (dateFrom && dateTo) {
      if (dateFrom === dateTo && iso === dateFrom) classes.push('is-single-day');
      else if (iso === dateFrom) classes.push('is-range-start');
      else if (iso === dateTo) classes.push('is-range-end');
      else if (iso > dateFrom && iso < dateTo) classes.push('is-in-range');
    } else if (dateFrom && iso === dateFrom) {
      classes.push('is-single-day');
    }

    const wx = state.homeWeather?.daily?.[iso];
    cellsHtml += `
      <button type="button" class="${classes.join(' ')}" data-rcal-date="${iso}" ${wx ? `title="${escapeHtml(wx.condition)} ${wx.minC}°~${wx.maxC}° (강수 ${wx.rainProb}%)"` : ''}>
        <span class="rcal-day-num num">${day}</span>
        ${cnt > 0 || wx ? `<span class="rcal-day-meta">${wx ? `<span class="rcal-day-wx">${wx.icon}</span>` : ''}${cnt > 0 ? `<span class="rcal-day-cnt num">${cnt}건</span>` : ''}</span>` : ''}
      </button>`;
  }

  const hintText =
    state.homeRangeStep === 'end' && dateFrom
      ? `시작일(${formatShortKoreanDate(dateFrom)}) 선택됨 · 종료일을 클릭해 기간을 지정하세요.`
      : '시작일과 종료일을 차례로 클릭해 원하는 기간의 매치만 모아보세요.';

  pop.innerHTML = `
    <div class="rcal-endpoints">
      <div class="rcal-end-box ${state.homeRangeStep === 'start' ? 'active' : ''}">
        <span class="rcal-end-label">시작일</span>
        <span class="rcal-end-val num">${dateFrom ? formatShortKoreanDate(dateFrom) : '전체'}</span>
      </div>
      <span class="rcal-arrow">→</span>
      <div class="rcal-end-box ${state.homeRangeStep === 'end' ? 'active' : ''}">
        <span class="rcal-end-label">종료일</span>
        <span class="rcal-end-val num">${dateTo ? formatShortKoreanDate(dateTo) : '전체'}</span>
      </div>
    </div>

    <div class="rcal-presets">
      <button type="button" class="rcal-preset-btn" data-preset="all">전체 기간</button>
      <button type="button" class="rcal-preset-btn" data-preset="week1">12/12 ~ 12/18</button>
      <button type="button" class="rcal-preset-btn" data-preset="week2">12/19 ~ 12/23</button>
      <button type="button" class="rcal-preset-btn" data-preset="xmas">성탄 연휴 (24~25)</button>
    </div>

    <div class="rcal-month-bar">
      <button type="button" class="rcal-nav-btn" id="rcalPrevBtn" aria-label="이전 달">‹</button>
      <span class="rcal-month-title num">${year}년 ${month + 1}월</span>
      <button type="button" class="rcal-nav-btn" id="rcalNextBtn" aria-label="다음 달">›</button>
    </div>

    <div class="rcal-weekdays">
      <span>일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span>토</span>
    </div>
    <div class="rcal-grid">${cellsHtml}</div>
    <div class="rcal-hint">${escapeHtml(hintText)}</div>

    <div class="rcal-foot">
      <button type="button" class="btn btn-outline btn-sm" id="rcalResetBtn">초기화</button>
      <button type="button" class="btn btn-dark btn-sm" id="rcalApplyBtn">선택 기간 매치 ${matchedCount}건 보기</button>
    </div>
  `;

  pop.querySelector('#rcalPrevBtn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (state.homeCalMonth === 0) { state.homeCalYear -= 1; state.homeCalMonth = 11; }
    else state.homeCalMonth -= 1;
    renderHomeRangeCalendar();
  });
  pop.querySelector('#rcalNextBtn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (state.homeCalMonth === 11) { state.homeCalYear += 1; state.homeCalMonth = 0; }
    else state.homeCalMonth += 1;
    renderHomeRangeCalendar();
  });

  pop.querySelectorAll('.rcal-day[data-rcal-date]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const clicked = btn.dataset.rcalDate;
      if (state.homeRangeStep === 'start' || !state.filters.dateFrom) {
        state.filters.dateFrom = clicked;
        state.filters.dateTo = clicked;
        state.homeRangeStep = 'end';
      } else {
        if (clicked < state.filters.dateFrom) {
          state.filters.dateTo = state.filters.dateFrom;
          state.filters.dateFrom = clicked;
        } else {
          state.filters.dateTo = clicked;
        }
        state.homeRangeStep = 'start';
      }
      applyDateRangeAndRender();
    });
  });

  pop.querySelectorAll('.rcal-preset-btn[data-preset]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const p = btn.dataset.preset;
      if (p === 'all') {
        state.filters.dateFrom = '';
        state.filters.dateTo = '';
      } else if (p === 'week1') {
        state.filters.dateFrom = '2026-12-12';
        state.filters.dateTo = '2026-12-18';
        state.homeCalYear = 2026;
        state.homeCalMonth = 11;
      } else if (p === 'week2') {
        state.filters.dateFrom = '2026-12-19';
        state.filters.dateTo = '2026-12-23';
        state.homeCalYear = 2026;
        state.homeCalMonth = 11;
      } else if (p === 'xmas') {
        state.filters.dateFrom = '2026-12-24';
        state.filters.dateTo = '2026-12-25';
        state.homeCalYear = 2026;
        state.homeCalMonth = 11;
      }
      state.homeRangeStep = 'start';
      applyDateRangeAndRender();
    });
  });

  pop.querySelector('#rcalResetBtn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    state.filters.dateFrom = '';
    state.filters.dateTo = '';
    state.homeRangeStep = 'start';
    applyDateRangeAndRender();
  });
  pop.querySelector('#rcalApplyBtn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    closeAllPopovers();
  });
}

function renderSidebarRankings(teams) {
  const wrap = document.getElementById('sideRankings');
  if (!wrap) return;
  const top = teams.slice(0, 4);
  wrap.innerHTML = top
    .map(
      (t, i) => `
      <div class="side-rank-row ${i === 0 ? 'is-first' : ''}" data-team-id="${t.id}" role="button" tabindex="0" title="${escapeHtml(t.name)} 상세 보기">
        <div class="side-rank-left">
          <div class="side-rank-num ${i === 0 ? 'is-first' : ''}">${String(i + 1).padStart(2, '0')}</div>
          <div class="crest crest-xs" style="--team-color:${escapeHtml(t.color)}">${escapeHtml(teamInitials(t.name))}</div>
          <div class="side-team-meta">
            <div class="side-team-name">${escapeHtml(t.name)}</div>
            <div class="side-team-rec num">${t.wins}승 ${t.draws}무 ${t.losses}패</div>
          </div>
        </div>
        <div class="side-pts ${i === 0 ? 'is-first' : ''}">${t.points}P</div>
      </div>
    `
    )
    .join('');

  wrap.querySelectorAll('.side-rank-row[data-team-id]').forEach((row) => {
    const goTeam = () => {
      state.highlightTeamId = Number(row.dataset.teamId);
      switchView('teams');
    };
    row.addEventListener('click', goTeam);
    row.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goTeam(); } });
  });
}

function renderHeroSpotlight(allMatches) {
  const box = document.getElementById('heroSpotlight');
  const featured =
    allMatches.find((m) => m.matchType === 'TEAM_BATTLE' && m.status === 'RECRUITING') ||
    allMatches.find((m) => m.matchType === 'TEAM_BATTLE' && m.status === 'CLOSED') ||
    allMatches[0];

  if (!featured) {
    box.innerHTML = '';
    return;
  }

  if (featured.matchType === 'TEAM_BATTLE') {
    const awayBlock = featured.awayTeamId
      ? `
        <div class="spot-side">
          <div class="crest" style="--team-color:${escapeHtml(featured.awayTeamColor)}">${escapeHtml(teamInitials(featured.awayTeamName))}</div>
          <div class="spot-name">${escapeHtml(featured.awayTeamName)}</div>
          <div class="spot-record num">${featured.awayTeamRecord.wins}승 ${featured.awayTeamRecord.draws}무 ${featured.awayTeamRecord.losses}패</div>
        </div>
      `
      : `
        <div class="spot-side">
          <div class="crest crest-open">?</div>
          <div class="spot-name">도전자 모집 중</div>
          <span class="tag tag-amber">신청 ${featured.pendingChallengeCount}팀</span>
        </div>
      `;

    box.innerHTML = `
      <div class="spotlight-card" data-spot-id="${featured.id}">
        <div class="spotlight-head">
          <span class="spotlight-kicker">FEATURED TEAM BATTLE</span>
          ${renderMatchStatusBadge(featured.status, { displayStatus: featured.displayStatus, recruitExpired: Boolean(featured.recruitExpired), dot: true })}
        </div>
        <div class="spotlight-vs">
          <div class="spot-side">
            <div class="crest" style="--team-color:${escapeHtml(featured.homeTeamColor)}">${escapeHtml(teamInitials(featured.homeTeamName))}</div>
            <div class="spot-name">${escapeHtml(featured.homeTeamName)}</div>
            <div class="spot-record num">${featured.homeTeamRecord.wins}승 ${featured.homeTeamRecord.draws}무 ${featured.homeTeamRecord.losses}패</div>
          </div>
          <div class="vs-mark-display">VS</div>
          ${awayBlock}
        </div>
        <div class="spotlight-foot">
          <div class="spot-foot-meta">
            <div class="spot-foot-time num">${formatDateTime(featured.startTime)}</div>
            <div class="spot-foot-loc">${escapeHtml(featured.location)}</div>
          </div>
          <span class="spot-link">자세히 ↗</span>
        </div>
      </div>
    `;
  } else {
    box.innerHTML = `
      <div class="spotlight-card" data-spot-id="${featured.id}">
        <div class="spotlight-head">
          <span class="spotlight-kicker">Featured Match</span>
          ${renderMatchStatusBadge(featured.status, { displayStatus: featured.displayStatus, recruitExpired: Boolean(featured.recruitExpired) })}
        </div>
        <h3 style="margin:0;color:var(--ink);">${escapeHtml(featured.title)}</h3>
        <div class="spotlight-foot">
          <span class="num">${formatDateTime(featured.startTime)} · ${escapeHtml(featured.location)}</span>
          <span class="spot-link">참가하기 ${ICONS.arrowRight}</span>
        </div>
      </div>
    `;
  }

  box.querySelector('.spotlight-card')?.addEventListener('click', () => openMatchDetail(featured.id));
}

function applyClientDateAndSort(list) {
  const { dateFrom, dateTo, indoorOnly } = state.filters;
  let filtered = [...list];
  if (dateFrom && dateTo) {
    filtered = filtered.filter((m) => {
      const day = (m.startTime || '').slice(0, 10);
      return day && day >= dateFrom && day <= dateTo;
    });
  } else if (dateFrom) {
    filtered = filtered.filter((m) => (m.startTime || '').startsWith(dateFrom));
  }
  if (indoorOnly) {
    filtered = filtered.filter((m) => isIndoorLocation(m.location));
  }

  if (state.filters.sort === 'seats') {
    filtered.sort((a, b) => {
      const remA = a.matchType === 'MERCENARY' && a.status === 'RECRUITING' ? (a.maxPlayers - a.confirmedCount) : -1;
      const remB = b.matchType === 'MERCENARY' && b.status === 'RECRUITING' ? (b.maxPlayers - b.confirmedCount) : -1;
      return remB - remA || (a.startTime || '').localeCompare(b.startTime || '');
    });
  } else if (state.filters.sort === 'feeAsc') {
    filtered.sort((a, b) => (a.fee ?? 0) - (b.fee ?? 0) || (a.startTime || '').localeCompare(b.startTime || ''));
  } else {
    filtered.sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
  }
  return filtered;
}

function resetMatchFilters() {
  state.filters = { matchType: '', sport: '', status: '', search: '', dateFrom: '', dateTo: '', indoorOnly: false, sort: 'soon' };
  state.homeRangeStep = 'start';
  document.querySelectorAll('#modeSegment .mode-pill').forEach((b) => b.classList.toggle('active', b.dataset.matchType === ''));
  document.querySelectorAll('#sportChips .cat-tab').forEach((c) => c.classList.toggle('active', c.dataset.sport === ''));
  syncDateRailHighlights();
  syncDateRangeButtonLabel();
  renderHomeRangeCalendar();
  renderHomeWeatherUi();
  const statusEl = document.getElementById('statusFilter');
  const sortEl = document.getElementById('sortFilter');
  const searchEl = document.getElementById('searchInput');
  const indoorEl = document.getElementById('indoorOnlyFilter');
  if (statusEl) statusEl.value = '';
  if (sortEl) sortEl.value = 'soon';
  if (searchEl) searchEl.value = '';
  if (indoorEl) indoorEl.checked = false;
  syncFilterCountDot();
  loadMatches();
}

function renderActiveFilterBar() {
  syncFilterCountDot();
  const bar = document.getElementById('activeFilterBar');
  if (!bar) return;
  const chips = [];
  if (state.filters.dateFrom || state.filters.dateTo) {
    const f = state.filters.dateFrom || state.filters.dateTo;
    const t = state.filters.dateTo || state.filters.dateFrom;
    const rangeLabel = f === t
      ? `날짜: ${formatShortKoreanDate(f)}`
      : `기간: ${formatShortKoreanDate(f)} ~ ${formatShortKoreanDate(t)}`;
    chips.push({ key: 'dateRange', label: rangeLabel });
  }
  if (state.filters.matchType) chips.push({ key: 'matchType', label: `유형: ${state.filters.matchType === 'MERCENARY' ? '용병 모집' : '팀 대결'}` });
  if (state.filters.sport) chips.push({ key: 'sport', label: `종목: ${SPORT_LABELS[state.filters.sport] || state.filters.sport}` });
  if (state.filters.status) chips.push({ key: 'status', label: `상태: ${MATCH_STATUS_LABELS[state.filters.status] || state.filters.status}` });
  if (state.filters.indoorOnly) chips.push({ key: 'indoorOnly', label: '구장: 🏟️ 실내만' });
  if (state.filters.search) chips.push({ key: 'search', label: `검색: "${state.filters.search}"` });
  if (state.filters.sort && state.filters.sort !== 'soon') {
    chips.push({ key: 'sort', label: `정렬: ${state.filters.sort === 'seats' ? '잔여석 많은순' : '참가비 낮은순'}` });
  }

  if (chips.length === 0) {
    bar.classList.add('hidden');
    bar.innerHTML = '';
    return;
  }

  bar.classList.remove('hidden');
  bar.innerHTML = `
    <div class="active-filter-chips">
      ${chips.map((c) => `<button type="button" class="filter-chip" data-clear-key="${c.key}">${escapeHtml(c.label)} ×</button>`).join('')}
    </div>
    <button type="button" class="filter-reset-btn" id="resetAllFiltersBtn">필터 초기화</button>
  `;

  bar.querySelectorAll('.filter-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.clearKey;
      if (k === 'dateRange') {
        state.filters.dateFrom = '';
        state.filters.dateTo = '';
        state.homeRangeStep = 'start';
        applyDateRangeAndRender();
        return;
      }
      if (k === 'indoorOnly') {
        toggleIndoorOnlyFilter(false);
        return;
      }
      state.filters[k] = k === 'sort' ? 'soon' : '';
      if (k === 'matchType') document.querySelectorAll('#modeSegment .mode-pill').forEach((b) => b.classList.toggle('active', b.dataset.matchType === ''));
      if (k === 'sport') document.querySelectorAll('#sportChips .cat-tab').forEach((c) => c.classList.toggle('active', c.dataset.sport === ''));
      if (k === 'status') document.getElementById('statusFilter').value = '';
      if (k === 'search') document.getElementById('searchInput').value = '';
      if (k === 'sort') document.getElementById('sortFilter').value = 'soon';
      loadMatches();
    });
  });
  document.getElementById('resetAllFiltersBtn')?.addEventListener('click', resetMatchFilters);
}

function getCardUserBadgesHtml(m) {
  const badges = [];
  const effectiveStatus = resolveDisplayStatus(m.status, { displayStatus: m.displayStatus, recruitExpired: Boolean(m.recruitExpired) });
  const isUpcomingRecruitable = effectiveStatus === 'RECRUITING' || effectiveStatus === 'FULL';
  if (state.user) {
    const mine = state.myParticipations.find((p) => p.matchId === m.id && ['CONFIRMED', 'WAITLISTED', 'ATTENDED'].includes(p.status));
    if (mine) {
      if (mine.status === 'WAITLISTED') {
        badges.push(`<span class="tag badge-my-waitlist">대기 중</span>`);
      } else if (mine.status === 'ATTENDED') {
        badges.push(`<span class="tag badge-my-joined">✓ 출석 완료</span>`);
      } else {
        badges.push(`<span class="tag badge-my-joined">✓ 내 참가 확정</span>`);
      }
    } else if (m.matchType === 'MERCENARY' && isUpcomingRecruitable && m.hostId !== state.user.id) {
      const hasOverlap = state.myParticipations.some(
        (p) =>
          p.status === 'CONFIRMED' &&
          !['COMPLETED', 'CANCELLED', 'RECRUIT_EXPIRED'].includes(p.matchDisplayStatus || p.matchStatus) &&
          p.matchStartTime &&
          p.matchEndTime &&
          m.startTime < p.matchEndTime &&
          p.matchStartTime < m.endTime
      );
      if (hasOverlap) {
        badges.push(`<span class="tag badge-time-warn">⚠ 내 일정과 겹침</span>`);
      }
    }
  }
  if (m.matchType === 'MERCENARY' && effectiveStatus === 'RECRUITING') {
    const rem = m.maxPlayers - m.confirmedCount;
    if (rem > 0 && rem <= 2) {
      badges.push(`<span class="tag badge-urgent">마감 임박</span>`);
    }
  }
  return badges.length ? `<div class="card-user-badges">${badges.join('')}</div>` : '';
}

function buildMatchCardHtml(m) {
  const coverSrc = getVenueCoverImage(m);
  const effectiveStatus = resolveDisplayStatus(m.status, { displayStatus: m.displayStatus, recruitExpired: Boolean(m.recruitExpired) });
  const badgeHtml = renderMatchStatusBadge(m.status, { displayStatus: m.displayStatus, recruitExpired: Boolean(m.recruitExpired) });

  if (m.matchType === 'TEAM_BATTLE') {
    const centerHtml =
      m.status === 'COMPLETED' && m.scoreA !== null
        ? `<div class="score-badge">${m.scoreA} : ${m.scoreB}</div>`
        : `<div class="vs-mark-display vs-card">VS</div>`;

    const awayHtml = m.awayTeamId
      ? `
        <div class="cvs-side">
          <div class="crest crest-sm" style="--team-color:${escapeHtml(m.awayTeamColor)}">${escapeHtml(teamInitials(m.awayTeamName))}</div>
          <div class="cvs-name">${escapeHtml(m.awayTeamName)}</div>
          <div class="cvs-sub num">${m.awayTeamRecord.wins}승 ${m.awayTeamRecord.draws}무 ${m.awayTeamRecord.losses}패</div>
        </div>
      `
      : `
        <div class="cvs-side">
          <div class="crest crest-sm crest-open">?</div>
          <div class="cvs-name">도전자 모집 중</div>
          <div class="cvs-sub cvs-sub-amber">신청 ${m.pendingChallengeCount}팀</div>
        </div>
      `;

    return `
      <article class="match-card match-card-battle" data-match-id="${m.id}">
        <div class="card-cover card-cover-battle">
          <img class="card-cover-img" src="${coverSrc}" alt="${escapeHtml(m.location)}" loading="lazy" />
          <div class="card-cover-scrim"></div>
          <div class="cover-top">
            <span class="cover-pill cover-pill-battle">팀 대결 · ${SPORT_LABELS[m.sport] || m.sport}</span>
            ${badgeHtml}
          </div>
          <div class="cover-vs-overlay">
            <div class="cvs-side">
              <div class="crest crest-sm" style="--team-color:${escapeHtml(m.homeTeamColor)}">${escapeHtml(teamInitials(m.homeTeamName))}</div>
              <div class="cvs-name">${escapeHtml(m.homeTeamName)}</div>
              <div class="cvs-sub num">${m.homeTeamRecord.wins}승 ${m.homeTeamRecord.draws}무 ${m.homeTeamRecord.losses}패</div>
            </div>
            ${centerHtml}
            ${awayHtml}
          </div>
        </div>
        <div class="card-body">
          ${getCardUserBadgesHtml(m)}
          <h3>${escapeHtml(m.title)}</h3>
          <div class="meta-stack">
            <div class="meta-row"><span class="num">${formatDateTime(m.startTime)} ~ ${m.endTime.slice(11, 16)}</span></div>
            <div class="meta-row"><span>${escapeHtml(m.location)}</span>${getCardWeatherChipHtml(m)}</div>
          </div>
          <div class="battle-card-foot">
            <strong class="card-price-main num">팀당 ${formatWon(m.fee)}</strong>
            <span class="card-cta-link card-cta-link-battle">대결 보기 ↗</span>
          </div>
        </div>
      </article>
    `;
  }

  const pct = Math.min(100, Math.round((m.confirmedCount / m.maxPlayers) * 100));
  const fillClass = m.confirmedCount >= m.maxPlayers ? 'full' : '';
  const capRightClass = m.waitlistCount > 0 && effectiveStatus === 'FULL' ? 'cap-amber' : 'cap-mint';
  const capRightText =
    effectiveStatus === 'COMPLETED'
      ? `★ 선수 평가 ${m.reviewCount || 0}건`
      : ['IN_PROGRESS', 'AWAITING_RESULT', 'RECRUIT_EXPIRED', 'CANCELLED'].includes(effectiveStatus)
        ? DISPLAY_STATUS_LABELS[effectiveStatus]
        : m.waitlistCount > 0
          ? `대기열 ${m.waitlistCount}명`
          : effectiveStatus === 'RECRUITING'
            ? `${m.maxPlayers - m.confirmedCount}자리 남음`
            : getDisplayStatusLabel(m.status, { displayStatus: m.displayStatus, recruitExpired: Boolean(m.recruitExpired) });

  return `
    <article class="match-card" data-match-id="${m.id}">
      <div class="card-cover">
        <img class="card-cover-img" src="${coverSrc}" alt="${escapeHtml(m.location)}" loading="lazy" />
        <div class="card-cover-scrim"></div>
        <div class="cover-top" style="justify-content:flex-end;">
          ${badgeHtml}
        </div>
        <div class="cover-bottom-bar">
          <span class="cover-time num">${formatDateTime(m.startTime)} ~ ${m.endTime.slice(11, 16)}</span>
        </div>
      </div>
      <div class="card-body">
        ${getCardUserBadgesHtml(m)}
        <h3>${escapeHtml(m.title)}</h3>
        <div class="card-meta-clean">${SPORT_LABELS[m.sport] || m.sport} · ${SKILL_LABELS[m.skillLevel] || m.skillLevel} · ${escapeHtml(m.location)}${getCardWeatherChipHtml(m)}</div>
        <div class="muted" style="font-size:0.8rem;">호스트 ${escapeHtml(m.hostName)}${m.scoreA !== null ? ` · 최종 ${m.scoreA}:${m.scoreB}` : ''}</div>
        <div class="card-price-main num">${formatWon(m.fee)}</div>
        <div class="capacity-block">
          <div class="capacity-head">
            <span class="num">확정 <strong>${m.confirmedCount}</strong> / ${m.maxPlayers}명</span>
            <span class="${capRightClass}">${capRightText}</span>
          </div>
          <div class="capacity-track">
            <div class="capacity-fill ${fillClass}" style="width: ${pct}%"></div>
          </div>
        </div>
      </div>
    </article>
  `;
}

async function loadMatches() {
  const params = new URLSearchParams();
  if (state.filters.matchType) params.set('matchType', state.filters.matchType);
  if (state.filters.sport) params.set('sport', state.filters.sport);
  if (state.filters.status) params.set('status', state.filters.status);
  if (state.filters.search) params.set('search', state.filters.search);

  const query = params.toString() ? `?${params.toString()}` : '';
  try {
    const { matches } = await api(`/api/matches${query}`);
    state.matches = matches;
    renderHomeRangeCalendar();
    renderActiveFilterBar();
    renderMatches(applyClientDateAndSort(matches));
    if (state.showPastMatches) {
      await loadPastMatches();
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function loadPastMatches() {
  const params = new URLSearchParams();
  params.set('scope', 'past');
  if (state.filters.matchType) params.set('matchType', state.filters.matchType);
  if (state.filters.sport) params.set('sport', state.filters.sport);
  if (state.filters.search) params.set('search', state.filters.search);

  try {
    const { matches } = await api(`/api/matches?${params.toString()}`);
    state.pastMatches = matches || [];
    renderPastMatches(state.pastMatches);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function renderPastMatches(matches) {
  const section = document.getElementById('pastMatchesSection');
  const grid = document.getElementById('pastMatchesGrid');
  const countLabel = document.getElementById('pastMatchesCountLabel');
  if (!section || !grid) return;

  if (countLabel) countLabel.textContent = `${matches.length}개`;
  if (matches.length === 0) {
    grid.innerHTML = `<div class="empty-state">조건에 맞는 지난 경기가 없습니다.</div>`;
    return;
  }

  grid.innerHTML = matches.map((m) => buildMatchCardHtml(m)).join('');
  grid.querySelectorAll('.match-card').forEach((card) => {
    card.addEventListener('click', () => openMatchDetail(Number(card.dataset.matchId)));
  });
}

function renderMatches(matches) {
  const grid = document.getElementById('matchesGrid');
  const countLabel = document.getElementById('matchesCountLabel');
  if (countLabel) countLabel.textContent = `다가오는 경기 ${matches.length}개`;

  if (matches.length === 0) {
    grid.innerHTML = `<div class="empty-state">조건에 맞는 다가오는 매치가 없습니다. 날짜나 필터를 변경해보세요.</div>`;
    return;
  }

  grid.innerHTML = matches.map((m) => buildMatchCardHtml(m)).join('');
  grid.querySelectorAll('.match-card').forEach((card) => {
    card.addEventListener('click', () => openMatchDetail(Number(card.dataset.matchId)));
  });
}

/* =================================================
   FOTMOB-STYLE BROADCAST PITCH BOARD & FORMATIONS
================================================= */
const FORMATION_OPTIONS_BY_SPORT = {
  FUTSAL: [
    { id: '1-2-1', label: '1-2-1 다이아몬드' },
    { id: '2-2', label: '2-2 박스' },
    { id: '3-1', label: '3-1 수비형' },
    { id: 'auto', label: '포지션 자동' },
  ],
  SOCCER: [
    { id: 'auto', label: '포지션 자동' },
    { id: '3-3-2', label: '3-3-2 (9인)' },
    { id: '4-3-3', label: '4-3-3' },
  ],
};

// Left-half normalized slots (0..50 on X, 0..100 on Y); right-half mirrors X -> 100 - X
const FORMATION_SLOTS = {
  '1-2-1': [
    { tier: 0, x: 9, y: 50 },
    { tier: 1, x: 21.5, y: 50 },
    { tier: 2, x: 32.5, y: 22 },
    { tier: 2, x: 32.5, y: 78 },
    { tier: 3, x: 43, y: 50 },
  ],
  '2-2': [
    { tier: 0, x: 9, y: 50 },
    { tier: 1, x: 23, y: 28 },
    { tier: 1, x: 23, y: 72 },
    { tier: 3, x: 40, y: 28 },
    { tier: 3, x: 40, y: 72 },
  ],
  '3-1': [
    { tier: 0, x: 9, y: 50 },
    { tier: 1, x: 24, y: 20 },
    { tier: 1, x: 20.5, y: 50 },
    { tier: 1, x: 24, y: 80 },
    { tier: 3, x: 41.5, y: 50 },
  ],
  '3-3-2': [
    { tier: 0, x: 8.5, y: 50 },
    { tier: 1, x: 19.5, y: 20 },
    { tier: 1, x: 18.5, y: 50 },
    { tier: 1, x: 19.5, y: 80 },
    { tier: 2, x: 31.5, y: 20 },
    { tier: 2, x: 31, y: 50 },
    { tier: 2, x: 31.5, y: 80 },
    { tier: 3, x: 43, y: 31 },
    { tier: 3, x: 43, y: 69 },
  ],
  '4-3-3': [
    { tier: 0, x: 8, y: 50 },
    { tier: 1, x: 19, y: 16 },
    { tier: 1, x: 17.5, y: 39 },
    { tier: 1, x: 17.5, y: 61 },
    { tier: 1, x: 19, y: 84 },
    { tier: 2, x: 31, y: 22 },
    { tier: 2, x: 30, y: 50 },
    { tier: 2, x: 31, y: 78 },
    { tier: 3, x: 43, y: 20 },
    { tier: 3, x: 44, y: 50 },
    { tier: 3, x: 43, y: 80 },
  ],
};

function getPositionTier(position, sport) {
  if (sport === 'BASKETBALL') {
    if (position === 'C' || position === 'PF') return 1;
    if (position === 'SG' || position === 'SF') return 2;
    return 3; // PG, ALL
  }
  if (sport === 'BADMINTON') {
    if (position === 'BACK') return 1;
    if (position === 'FRONT') return 3;
    return 2; // SINGLES, ALL
  }
  if (position === 'GK') return 0;
  if (position === 'FIXO' || position === 'DF') return 1;
  if (position === 'PIVO' || position === 'FW') return 3;
  return 2; // ALA, MF, ALL
}

function getSymmetricYPositions(count) {
  if (count <= 1) return [50];
  if (count === 2) return [28, 72];
  if (count === 3) return [21, 50, 79];
  if (count === 4) return [16, 39, 61, 84];
  return Array.from({ length: count }, (_, i) => Math.round(15 + (i / (count - 1)) * 70));
}

function getDefaultFormation(sport) {
  if (sport === 'FUTSAL') return '1-2-1';
  return 'auto';
}

function computeFormationLayout(players, side, sport, formationId = 'auto') {
  if (!players || players.length === 0) return { starters: [], bench: [] };

  const mirrorX = (x) => (side === 'left' ? x : Math.round((100 - x) * 10) / 10);
  const presetSlots = FORMATION_SLOTS[formationId];

  // Preset slot-based placement (1-2-1, 2-2, 3-1, 3-3-2, 4-3-3)
  if (presetSlots) {
    const remainingPlayers = players.map((p, idx) => ({
      ...p,
      _tier: getPositionTier(p.position, sport),
      _origIdx: idx,
    }));
    const slots = presetSlots.map((s, idx) => ({ ...s, _slotIdx: idx, assigned: null }));

    // Pass 1: exact tier match (e.g. GK -> GK slot, FIXO -> DEF, ALA -> MID, PIVO -> FWD)
    for (const slot of slots) {
      const matchIdx = remainingPlayers.findIndex((p) => p._tier === slot.tier);
      if (matchIdx !== -1) {
        slot.assigned = remainingPlayers.splice(matchIdx, 1)[0];
      }
    }

    // Pass 2: assign remaining players by closest tactical tier
    for (const slot of slots) {
      if (slot.assigned || remainingPlayers.length === 0) continue;
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < remainingPlayers.length; i += 1) {
        const dist = Math.abs(remainingPlayers[i]._tier - slot.tier);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
      slot.assigned = remainingPlayers.splice(bestIdx, 1)[0];
    }

    const starters = slots
      .filter((s) => s.assigned)
      .map((s) => ({
        ...s.assigned,
        x: mirrorX(s.x),
        y: s.y,
        isGkSlot: s.tier === 0 || s.assigned.position === 'GK',
      }));
    return { starters, bench: remainingPlayers };
  }

  // Auto line-by-line centered symmetry (FotMob / SofaScore style)
  const lineXByTier =
    sport === 'BASKETBALL'
      ? { 1: 15, 2: 29, 3: 41.5 }
      : sport === 'BADMINTON'
        ? { 1: 17.5, 2: 28, 3: 39 }
        : { 0: 9, 1: 21, 2: 32.5, 3: 43 };

  const grouped = new Map();
  players.forEach((p, idx) => {
    const tier = getPositionTier(p.position, sport);
    if (!grouped.has(tier)) grouped.set(tier, []);
    grouped.get(tier).push({ ...p, _origIdx: idx });
  });

  const starters = [];
  for (const tier of [...grouped.keys()].sort((a, b) => a - b)) {
    const list = grouped.get(tier);
    const ys = getSymmetricYPositions(list.length);
    const baseX = lineXByTier[tier] ?? 32;
    list.forEach((p, i) => {
      starters.push({
        ...p,
        x: mirrorX(baseX),
        y: ys[i],
        isGkSlot: tier === 0 || p.position === 'GK',
      });
    });
  }
  return { starters, bench: [] };
}

function buildPitchBoardHtml({ match, participations, homeTeamMembers, awayTeamMembers }) {
  let leftName, leftColor, leftPlayers;
  let rightName, rightColor, rightPlayers;

  if (match.matchType === 'TEAM_BATTLE') {
    leftName = match.homeTeamName || 'HOME';
    leftColor = match.homeTeamColor || '#e11d48';
    leftPlayers = (homeTeamMembers || []).map((m, i) => ({
      key: `L-${m.userId || i}`,
      userId: m.userId || null,
      name: m.userName,
      position: m.position || 'ALL',
    }));
    rightName = match.awayTeamName || '도전자 모집 중';
    rightColor = match.awayTeamColor || '#2563eb';
    rightPlayers = (awayTeamMembers || []).map((m, i) => ({
      key: `R-${m.userId || i}`,
      userId: m.userId || null,
      name: m.userName,
      position: m.position || 'ALL',
    }));
  } else {
    const active = (participations || []).filter((p) => ['CONFIRMED', 'ATTENDED'].includes(p.status));
    leftName = 'RED 팀 (A)';
    leftColor = '#e11d48';
    rightName = 'BLUE 팀 (B)';
    rightColor = '#2563eb';
    leftPlayers = active
      .filter((p) => p.team === 'A')
      .map((p, i) => ({ key: `L-${p.userId || i}`, userId: p.userId || null, name: p.userName, position: p.position }));
    rightPlayers = active
      .filter((p) => p.team === 'B')
      .map((p, i) => ({ key: `R-${p.userId || i}`, userId: p.userId || null, name: p.userName, position: p.position }));
  }

  const formOptions = FORMATION_OPTIONS_BY_SPORT[match.sport] || null;
  const activeFormation =
    formOptions && formOptions.some((f) => f.id === state.pitchFormation)
      ? state.pitchFormation
      : getDefaultFormation(match.sport);
  state.pitchFormation = activeFormation;
  state.activePitchContext = {
    sport: match.sport,
    leftName,
    leftColor,
    leftPlayers,
    rightName,
    rightColor,
    rightPlayers,
  };

  const leftLayout = computeFormationLayout(leftPlayers, 'left', match.sport, activeFormation);
  const rightLayout = computeFormationLayout(rightPlayers, 'right', match.sport, activeFormation);

  const centerScore =
    match.scoreA !== null && match.scoreB !== null
      ? `<div class="ph-score">${match.scoreA} : ${match.scoreB}</div>`
      : `<div class="vs-mark">VS</div>`;

  const renderTokens = (tokens, kitColor) =>
    tokens
      .map(
        (t) => `
        <div class="player-token ${t.userId ? 'clickable' : ''}" data-token-key="${escapeHtml(t.key)}" ${t.userId ? `data-user-id="${t.userId}" title="${escapeHtml(t.name)} 매너 프로필 보기"` : ''} style="left:${t.x}%; top:${t.y}%;">
          <div class="token-disc ${t.isGkSlot ? 'is-gk' : ''}" style="--kit:${escapeHtml(kitColor)}">${escapeHtml(POSITION_SHORT_LABELS[t.position] || t.position)}</div>
          <div class="token-name">${escapeHtml(t.name.split(' ')[0])}</div>
        </div>`
      )
      .join('');

  const renderBenchHtml = (lBench, rBench) => {
    if (lBench.length === 0 && rBench.length === 0) return '';
    const chips = (arr) =>
      arr
        .map((p) => `<span class="bench-chip">${escapeHtml(POSITION_SHORT_LABELS[p.position] || p.position)} ${escapeHtml(p.name.split(' ')[0])}</span>`)
        .join('');
    return `
      <div class="pitch-bench" id="pitchBenchBar">
        <div class="pitch-bench-side">
          <strong>교체 벤치</strong>
          ${lBench.length ? chips(lBench) : '<span class="muted">-</span>'}
        </div>
        ${rBench.length ? `<div class="pitch-bench-side">${chips(rBench)}</div>` : ''}
      </div>`;
  };

  const formationBarHtml = formOptions
    ? `
      <div class="pitch-formation-bar" id="pitchFormationBar">
        <span class="pitch-form-label">포메이션 전환</span>
        <div class="pitch-form-pills" role="tablist">
          ${formOptions
            .map(
              (f) =>
                `<button type="button" class="pitch-form-btn ${f.id === activeFormation ? 'active' : ''}" data-formation="${f.id}">${f.label}</button>`
            )
            .join('')}
        </div>
      </div>`
    : '';

  const emptyOverlay =
    leftLayout.starters.length === 0 && rightLayout.starters.length === 0
      ? `<div class="pitch-empty">아직 팀 배정 전입니다. 호스트가 포지션 균형 A/B 팀 배정을 실행하면 코트에 라인업이 표시됩니다.</div>`
      : '';

  return `
    <div class="pitch-card">
      <div class="pitch-header">
        <div class="ph-side ${match.matchType === 'TEAM_BATTLE' && match.homeTeamId ? 'clickable' : ''}" ${match.matchType === 'TEAM_BATTLE' && match.homeTeamId ? `data-open-team-id="${match.homeTeamId}" title="${escapeHtml(leftName)} 로스터 보기"` : ''}>
          <div class="crest crest-sm" style="--team-color:${escapeHtml(leftColor)}">${escapeHtml(teamInitials(leftName))}</div>
          <div>
            <strong>${escapeHtml(leftName)}</strong>
            <div class="muted">${leftPlayers.length}명 라인업</div>
          </div>
        </div>
        ${centerScore}
        <div class="ph-side right ${match.matchType === 'TEAM_BATTLE' && match.awayTeamId ? 'clickable' : ''}" ${match.matchType === 'TEAM_BATTLE' && match.awayTeamId ? `data-open-team-id="${match.awayTeamId}" title="${escapeHtml(rightName)} 로스터 보기"` : ''}>
          <div>
            <strong>${escapeHtml(rightName)}</strong>
            <div class="muted">${match.matchType === 'TEAM_BATTLE' && !match.awayTeamId ? '출사표 대기 중' : `${rightPlayers.length}명 라인업`}</div>
          </div>
          <div class="crest crest-sm ${match.matchType === 'TEAM_BATTLE' && !match.awayTeamId ? 'crest-open' : ''}" style="${match.matchType === 'TEAM_BATTLE' && !match.awayTeamId ? 'color:var(--ink-muted);border-color:var(--border-strong);' : `--team-color:${escapeHtml(rightColor)}`}">
            ${match.matchType === 'TEAM_BATTLE' && !match.awayTeamId ? '?' : escapeHtml(teamInitials(rightName))}
          </div>
        </div>
      </div>
      ${formationBarHtml}
      <div class="pitch-stage">
        <svg class="pitch-svg" viewBox="0 0 800 450" preserveAspectRatio="none" aria-hidden="true">
          <rect width="800" height="450" fill="#187243"/>
          <rect x="0" y="0" width="80" height="450" fill="rgba(255,255,255,0.045)"/>
          <rect x="160" y="0" width="80" height="450" fill="rgba(255,255,255,0.045)"/>
          <rect x="320" y="0" width="80" height="450" fill="rgba(255,255,255,0.045)"/>
          <rect x="480" y="0" width="80" height="450" fill="rgba(255,255,255,0.045)"/>
          <rect x="640" y="0" width="80" height="450" fill="rgba(255,255,255,0.045)"/>
          <rect x="28" y="24" width="744" height="402" fill="none" stroke="rgba(255,255,255,0.72)" stroke-width="2.2" rx="3"/>
          <line x1="400" y1="24" x2="400" y2="426" stroke="rgba(255,255,255,0.72)" stroke-width="2"/>
          <circle cx="400" cy="225" r="62" fill="none" stroke="rgba(255,255,255,0.72)" stroke-width="2"/>
          <circle cx="400" cy="225" r="4" fill="#ffffff"/>
          <rect x="28" y="115" width="110" height="220" fill="none" stroke="rgba(255,255,255,0.72)" stroke-width="2"/>
          <path d="M 138 175 A 54 54 0 0 1 138 275" fill="none" stroke="rgba(255,255,255,0.62)" stroke-width="2"/>
          <rect x="14" y="182" width="14" height="86" fill="rgba(255,255,255,0.16)" stroke="#ffffff" stroke-width="2"/>
          <rect x="662" y="115" width="110" height="220" fill="none" stroke="rgba(255,255,255,0.72)" stroke-width="2"/>
          <path d="M 662 175 A 54 54 0 0 0 662 275" fill="none" stroke="rgba(255,255,255,0.62)" stroke-width="2"/>
          <rect x="772" y="182" width="14" height="86" fill="rgba(255,255,255,0.16)" stroke="#ffffff" stroke-width="2"/>
        </svg>
        <div class="pitch-tokens" id="pitchTokensLayer">
          ${renderTokens(leftLayout.starters, leftColor)}
          ${renderTokens(rightLayout.starters, rightColor)}
        </div>
        ${emptyOverlay}
      </div>
      <div id="pitchBenchContainer">${renderBenchHtml(leftLayout.bench, rightLayout.bench)}</div>
    </div>
  `;
}

function applyPitchFormation(formationId) {
  const ctx = state.activePitchContext;
  const layer = document.getElementById('pitchTokensLayer');
  if (!ctx || !layer) return;

  state.pitchFormation = formationId;
  document.querySelectorAll('#pitchFormationBar .pitch-form-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.formation === formationId);
  });

  const leftLayout = computeFormationLayout(ctx.leftPlayers, 'left', ctx.sport, formationId);
  const rightLayout = computeFormationLayout(ctx.rightPlayers, 'right', ctx.sport, formationId);
  const allStarters = [
    ...leftLayout.starters.map((t) => ({ ...t, kitColor: ctx.leftColor })),
    ...rightLayout.starters.map((t) => ({ ...t, kitColor: ctx.rightColor })),
  ];

  // Smoothly glide existing tokens in-place; recreate only if starter membership changed
  const existingMap = new Map();
  layer.querySelectorAll('.player-token[data-token-key]').forEach((el) => {
    existingMap.set(el.dataset.tokenKey, el);
  });
  const canGlideInPlace =
    existingMap.size === allStarters.length && allStarters.every((t) => existingMap.has(t.key));

  if (canGlideInPlace) {
    for (const t of allStarters) {
      const el = existingMap.get(t.key);
      el.style.left = `${t.x}%`;
      el.style.top = `${t.y}%`;
      el.querySelector('.token-disc')?.classList.toggle('is-gk', Boolean(t.isGkSlot));
    }
  } else {
    layer.innerHTML = allStarters
      .map(
        (t) => `
        <div class="player-token ${t.userId ? 'clickable' : ''}" data-token-key="${escapeHtml(t.key)}" ${t.userId ? `data-user-id="${t.userId}" title="${escapeHtml(t.name)} 매너 프로필 보기"` : ''} style="left:${t.x}%; top:${t.y}%;">
          <div class="token-disc ${t.isGkSlot ? 'is-gk' : ''}" style="--kit:${escapeHtml(t.kitColor)}">${escapeHtml(POSITION_SHORT_LABELS[t.position] || t.position)}</div>
          <div class="token-name">${escapeHtml(t.name.split(' ')[0])}</div>
        </div>`
      )
      .join('');
  }

  const benchHost = document.getElementById('pitchBenchContainer');
  if (benchHost) {
    if (leftLayout.bench.length === 0 && rightLayout.bench.length === 0) {
      benchHost.innerHTML = '';
    } else {
      const chips = (arr) =>
        arr
          .map((p) => `<span class="bench-chip">${escapeHtml(POSITION_SHORT_LABELS[p.position] || p.position)} ${escapeHtml(p.name.split(' ')[0])}</span>`)
          .join('');
      benchHost.innerHTML = `
        <div class="pitch-bench" id="pitchBenchBar">
          <div class="pitch-bench-side">
            <strong>교체 벤치</strong>
            ${leftLayout.bench.length ? chips(leftLayout.bench) : '<span class="muted">-</span>'}
          </div>
          ${rightLayout.bench.length ? `<div class="pitch-bench-side">${chips(rightLayout.bench)}</div>` : ''}
        </div>`;
    }
  }
}

/* =================================================
   MATCH DETAIL MODAL
================================================= */
async function openMatchDetail(matchId, preferredTab = null, { skipUserSync = false } = {}) {
  const isNewMatch = state.activeMatchId !== matchId;
  if (isNewMatch) {
    state.pitchFormation = null;
  }
  if (preferredTab) {
    state.detailTab = preferredTab;
  } else if (isNewMatch) {
    state.detailTab = null;
  }
  state.activeMatchId = matchId;
  document.getElementById('detailModal').classList.remove('hidden');
  syncModalScrollLock();
  document.getElementById('detailBody').innerHTML = `<p class="muted">매치 정보를 불러오는 중...</p>`;
  try {
    const [, data] = await Promise.all([
      state.token && !skipUserSync ? syncCurrentUser() : Promise.resolve(),
      api(`/api/matches/${matchId}`),
    ]);
    if (!state.detailTab) {
      const canDefaultReviews =
        data.match.status === 'COMPLETED' && !(data.match.matchType === 'TEAM_BATTLE' && data.match.awayNoShow);
      state.detailTab = canDefaultReviews ? 'reviews' : 'overview';
    }
    renderMatchDetail(data);
  } catch (err) {
    document.getElementById('detailBody').innerHTML = `<div class="alert-error">${escapeHtml(err.message)}</div>`;
  }
}

function buildReviewsTabHtml({ match, participations, homeTeamMembers = [], awayTeamMembers = [], reviews = [], pomSummary, myReviewedUserIds = [] }) {
  const isBattle = match.matchType === 'TEAM_BATTLE';
  let eligiblePlayers = [];
  if (isBattle) {
    const seen = new Set();
    const combined = [
      ...homeTeamMembers.map((m) => ({
        userId: m.userId,
        userName: m.userName,
        username: m.username,
        position: m.position || 'ALL',
        userMannerTemp: m.mannerTemp ?? 36.5,
        teamTag: match.homeTeamName || '홈',
      })),
      ...awayTeamMembers.map((m) => ({
        userId: m.userId,
        userName: m.userName,
        username: m.username,
        position: m.position || 'ALL',
        userMannerTemp: m.mannerTemp ?? 36.5,
        teamTag: match.awayTeamName || '원정',
      })),
    ];
    for (const p of combined) {
      if (!seen.has(p.userId)) {
        seen.add(p.userId);
        eligiblePlayers.push(p);
      }
    }
  } else {
    eligiblePlayers = participations.filter((p) => p.status === 'ATTENDED');
  }

  const isHost = state.user && match.hostId === state.user.id;
  const isAttendedParticipant = state.user && eligiblePlayers.some((p) => p.userId === state.user.id);
  const canInteract = match.status === 'COMPLETED' && !(isBattle && match.awayNoShow) && (isHost || isAttendedParticipant);

  const reviewableTargets = canInteract
    ? eligiblePlayers.filter((p) => p.userId !== state.user.id && !myReviewedUserIds.includes(p.userId))
    : [];
  const pomCandidates = canInteract ? eligiblePlayers.filter((p) => p.userId !== state.user.id) : [];

  const leadersHtml =
    pomSummary && pomSummary.leaders.length > 0
      ? pomSummary.leaders
          .map((l) => `<span class="pom-leader-pill">🏆 ${escapeHtml(l.userName)} <span class="num">(${l.votes}표)</span></span>`)
          .join('')
      : `<span class="muted">아직 POM 투표가 집계되지 않았습니다. 첫 투표를 남겨보세요!</span>`;

  let pomActionHtml = '';
  if (match.status === 'COMPLETED') {
    if (!state.user) {
      pomActionHtml = `<div class="muted">출석한 참가자 또는 호스트 계정으로 로그인하면 오늘의 POM에 투표할 수 있습니다.</div>`;
    } else if (!canInteract) {
      pomActionHtml = `<div class="muted">이 경기에 실제 출석한 참가자 또는 호스트만 POM 투표에 참여할 수 있어요.</div>`;
    } else if (pomSummary?.myVoteNomineeId) {
      const myChoice = eligiblePlayers.find((p) => p.userId === pomSummary.myVoteNomineeId);
      pomActionHtml = `<div class="tag tag-green">✓ 오늘의 POM 투표 완료${myChoice ? ` — ${escapeHtml(myChoice.userName)}` : ''}</div>`;
    } else if (pomCandidates.length > 0) {
      pomActionHtml = `
        <div>
          <div class="muted" style="margin-bottom:8px;">오늘 가장 매너 있고 팀플레이가 좋았던 동료 1명에게 투표하세요 (+0.8°C)</div>
          <div class="pom-vote-grid">
            ${pomCandidates
              .map(
                (p) =>
                  `<button type="button" class="pom-vote-btn pom-vote-action" data-nominee-id="${p.userId}">🏆 ${escapeHtml(p.userName)} (${escapeHtml(POSITION_SHORT_LABELS[p.position] || p.position)})</button>`
              )
              .join('')}
          </div>
        </div>`;
    }
  }

  let reviewFormHtml = '';
  if (match.status !== 'COMPLETED') {
    reviewFormHtml = `<div class="detail-panel"><p class="subtext" style="margin:0;">경기가 <strong>종료</strong> 처리되면 출석한 참가자끼리 매너·실력 태그 평가와 한 줄 코멘트, POM 투표를 남길 수 있어요.</p></div>`;
  } else if (!state.user) {
    reviewFormHtml = `
      <div class="detail-panel">
        <h4>동료 평가 &amp; 한 줄 코멘트 남기기</h4>
        <p class="subtext" style="margin:0 0 12px;">출석한 참가자 또는 호스트로 로그인하면 함께 뛴 선수를 평가할 수 있습니다.</p>
        <button type="button" class="btn btn-dark btn-sm" id="reviewLoginBtn">로그인하기</button>
      </div>`;
  } else if (!canInteract) {
    reviewFormHtml = `<div class="detail-panel"><p class="subtext" style="margin:0;">이 매치에 실제 출석 확인된 참가자 또는 호스트만 선수 평가를 등록할 수 있어요.</p></div>`;
  } else if (reviewableTargets.length === 0) {
    reviewFormHtml = `<div class="detail-panel"><p class="subtext" style="margin:0;">✓ 함께 뛴 출석 동료에 대한 평가를 모두 완료했습니다! 아래 피드에서 등록된 리뷰를 확인해보세요.</p></div>`;
  } else {
    reviewFormHtml = `
      <form id="playerReviewForm" class="review-form-card">
        <div class="surface-head" style="margin-bottom:0;">
          <h4 style="margin:0;">동료 선수 평가 &amp; 한 줄 코멘트</h4>
          <span class="tag tag-green">매너 온도 즉시 반영</span>
        </div>
        <div id="reviewFormError" class="alert-error hidden"></div>

        <label class="field">
          <span>평가할 동료 선택 (출석 확인된 선수)</span>
          <select name="revieweeId" id="revieweeSelect" class="input" required>
            ${reviewableTargets
              .map(
                (p) =>
                  `<option value="${p.userId}">${escapeHtml(p.userName)}${p.teamTag ? ` [${escapeHtml(p.teamTag)}]` : ''} (@${escapeHtml(p.username)} · ${escapeHtml(POSITION_SHORT_LABELS[p.position] || p.position)} · 🌡 ${Number(p.userMannerTemp ?? 36.5).toFixed(1)}°C)</option>`
              )
              .join('')}
          </select>
        </label>

        <div class="field">
          <span>경기 매너 인상</span>
          <div class="sentiment-toggle" id="sentimentToggle">
            <button type="button" class="sentiment-btn active" data-sentiment="GOOD">😊 좋았어요 (매너 칭찬 · 온도 상승)</button>
            <button type="button" class="sentiment-btn" data-sentiment="BAD">⚠️ 아쉬웠어요 (비매너 피드백 · -1.5°C)</button>
          </div>
        </div>

        <div class="field">
          <span>실력 · 플레이 평점</span>
          <div class="action-row">
            <div class="star-picker" id="reviewStarPicker">
              ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star-btn active" data-star="${n}" aria-label="${n}점">★</button>`).join('')}
            </div>
            <span class="muted num" id="reviewStarLabel">5 / 5점</span>
          </div>
        </div>

        <div class="field" id="skillTagsSection">
          <span>실력 · 플레이 칭찬 태그 (최대 3개)</span>
          <div class="tag-picker" id="skillTagPicker">
            ${REVIEW_SKILL_TAGS.map((t) => `<button type="button" class="tag-pick-chip skill" data-tag-group="skill" data-tag="${t.code}">${t.label}</button>`).join('')}
          </div>
        </div>

        <div class="field" id="mannerTagsSection">
          <span>매너 · 태도 칭찬 태그 (최대 3개 · 태그당 +0.2°C)</span>
          <div class="tag-picker" id="mannerTagPicker">
            ${REVIEW_MANNER_TAGS.map((t) => `<button type="button" class="tag-pick-chip manner" data-tag-group="manner" data-tag="${t.code}">${t.label}</button>`).join('')}
          </div>
        </div>

        <div class="field hidden" id="badTagsSection">
          <span>아쉬웠던 비매너 사유 (1~3개 필수 선택)</span>
          <div class="tag-picker" id="badTagPicker">
            ${REVIEW_BAD_TAGS.map((t) => `<button type="button" class="tag-pick-chip bad" data-tag-group="bad" data-tag="${t.code}">${t.label}</button>`).join('')}
          </div>
        </div>

        <label class="field">
          <div class="comment-head">
            <span>한 줄 코멘트 (선택 · 최대 120자)</span>
            <span class="muted num" id="reviewCommentCount">0 / 120</span>
          </div>
          <input name="comment" id="reviewCommentInput" class="input" maxlength="120" placeholder="예: 패스 타이밍이 정말 좋았고 끝까지 밝게 뛰어주셔서 즐거웠어요!" />
        </label>

        <div class="action-row" style="justify-content:flex-end;">
          <button type="submit" class="btn btn-green">선수 평가 · 코멘트 등록</button>
        </div>
      </form>`;
  }

  const feedHtml =
    reviews.length === 0
      ? `<p class="subtext" style="margin:0;">아직 등록된 선수 평가가 없습니다. 첫 번째 칭찬과 한 줄 코멘트를 남겨보세요!</p>`
      : `<div class="review-feed">${reviews
          .map((r) => {
            const isBad = r.sentiment === 'BAD';
            const deltaText = `${r.tempDelta >= 0 ? '+' : ''}${Number(r.tempDelta).toFixed(1)}°C`;
            const skillChips = (r.skillTags || [])
              .map((code) => `<span class="praise-chip skill">${escapeHtml(REVIEW_TAG_LABELS[code] || code)}</span>`)
              .join('');
            const mannerChips = (r.mannerTags || [])
              .map((code) => `<span class="praise-chip ${isBad ? 'bad' : ''}">${escapeHtml(REVIEW_TAG_LABELS[code] || code)}</span>`)
              .join('');
            return `
              <div class="review-card ${isBad ? 'bad' : ''}">
                <div class="review-card-top">
                  <div class="action-row">
                    <button type="button" class="player-link-btn" data-user-id="${r.revieweeId}">${escapeHtml(r.revieweeName)}</button>
                    <span class="muted">← ${escapeHtml(r.reviewerName)}</span>
                    ${renderStarsHtml(r.skillRating)}
                  </div>
                  <div class="action-row">
                    <span class="tag ${isBad ? 'tag-rose' : 'tag-green'} num">${deltaText}</span>
                    <span class="muted num">${formatDateTime(r.createdAt)}</span>
                  </div>
                </div>
                <div class="tag-row">${skillChips}${mannerChips}</div>
                ${r.comment ? `<div class="review-comment-bubble">“${escapeHtml(r.comment)}”</div>` : ''}
              </div>`;
          })
          .join('')}</div>`;

  const canWriteReview = match.status === 'COMPLETED' && canInteract && reviewableTargets.length > 0;
  const reviewToggleBtnHtml = canWriteReview
    ? `<button type="button" class="btn btn-green btn-sm" id="toggleReviewFormBtn">+ 동료 평가 남기기</button>`
    : match.status === 'COMPLETED' && !state.user
      ? `<button type="button" class="btn btn-dark btn-sm" id="reviewLoginBtn">로그인하고 평가하기</button>`
      : '';

  return `
    <div class="pom-banner">
      <div class="pom-head">
        <div class="pom-title">🏆 오늘의 플레이어 (POM)</div>
        <span class="muted num" style="font-weight:700;">총 ${pomSummary?.totalVotes || 0}표</span>
      </div>
      <div class="pom-leader-row">${leadersHtml}</div>
      <div id="pomActionError" class="alert-error hidden"></div>
      ${pomActionHtml}
    </div>
    <div class="detail-panel">
      <div class="review-section-head">
        <h4>경기 선수 평가 &amp; 한 줄 코멘트 (${reviews.length}건)</h4>
        ${reviewToggleBtnHtml}
      </div>
      ${canWriteReview ? `<div id="reviewFormWrapper" class="hidden" style="margin-bottom:16px;">${reviewFormHtml}</div>` : reviewableTargets.length === 0 && canInteract ? `<p class="muted" style="margin:0 0 12px;">✓ 함께 뛴 출석 동료에 대한 평가를 모두 완료했습니다.</p>` : ''}
      ${feedHtml}
    </div>
  `;
}

function renderMatchDetail(data) {
  destroyActiveLeafletMap();
  const { match, timeRules = {}, venueGeo, participations, challenges, homeTeamMembers, awayTeamMembers, myParticipation, reviews = [], pomSummary, myReviewedUserIds = [], logs } = data;
  const isBattle = match.matchType === 'TEAM_BATTLE';
  const matchStarted = Boolean(timeRules.started);
  const attendanceOpen = Boolean(timeRules.attendanceOpen);
  const noShowOpen = Boolean(timeRules.noShowOpen);
  const recruitExpired = Boolean(timeRules.recruitExpired);
  const displayStatus = resolveDisplayStatus(match.status, { displayStatus: timeRules.displayStatus, recruitExpired });
  const hostStatusNoticeText =
    displayStatus === 'RECRUIT_EXPIRED'
      ? '모집 기간이 끝났어요. 모집 확정 후 출석을 처리하거나, 매치를 취소할 수 있어요.'
      : displayStatus === 'IN_PROGRESS'
        ? '경기가 진행 중이에요. 출석 체크를 할 수 있어요.'
        : displayStatus === 'AWAITING_RESULT'
          ? isBattle
            ? '경기가 끝났어요. 스코어를 입력하거나 원정 노쇼를 처리해 주세요.'
            : '경기가 끝났어요. 출석과 결과를 입력해 주세요.'
          : '';
  const hostStatusNoticeHtml = hostStatusNoticeText
    ? `<p class="lock-notice" style="margin:0 0 12px;">${hostStatusNoticeText}</p>`
    : '';

  document.getElementById('detailBadges').innerHTML = `
    <span class="tag ${isBattle ? 'tag-dark' : 'tag-MERCENARY'}">${isBattle ? '팀 대결' : '용병 매치'}</span>
    ${renderMatchStatusBadge(match.status, { displayStatus, recruitExpired })}
  `;
  document.getElementById('detailTitle').textContent = match.title;

  const myCaptainTeams = getCaptainTeams();
  const isHomeCaptain = isBattle && myCaptainTeams.some((t) => t.id === match.homeTeamId);
  const isHostOrAdmin =
    state.user &&
    (state.user.role === 'ADMIN' || isHomeCaptain || (state.user.role === 'HOST' && state.user.id === match.hostId));
  const isOpenForJoin = match.status === 'RECRUITING' || match.status === 'FULL';

  const steps = isBattle ? ['RECRUITING', 'CLOSED', 'COMPLETED'] : ['RECRUITING', 'FULL', 'CLOSED', 'COMPLETED'];
  const flowHtml = `
    <div class="flow-rail">
      ${steps.map((s) => `<span class="flow-node ${match.status === s ? 'current' : ''}">${MATCH_STATUS_LABELS[s]}</span>`).join('<span>→</span>')}
      ${match.status === 'CANCELLED' ? `<span class="flow-node cancelled">경기 취소</span>` : ''}
    </div>
  `;

  const pitchHtml = buildPitchBoardHtml({ match, participations, homeTeamMembers, awayTeamMembers });
  let interactiveSections = '';

  if (isBattle) {
    const eligibleTeams = myCaptainTeams.filter((t) => t.id !== match.homeTeamId && t.sport === match.sport);
    let challengeActionHtml = '';
    if (!state.user && match.status === 'RECRUITING') {
      challengeActionHtml = `
        <div class="detail-panel">
          <h4>대결 신청</h4>
          <p class="subtext" style="margin:0 0 12px;">팀장 계정으로 로그인하면 다른 팀의 매치에 출사표를 보낼 수 있습니다.</p>
          <button class="btn btn-dark btn-sm" id="detailLoginBtn">로그인하기</button>
        </div>`;
    } else if (state.user && !isHomeCaptain && match.status === 'RECRUITING') {
      const minReq = MIN_TEAM_MEMBERS[match.sport] || 5;
      const myEligibleIds = new Set(eligibleTeams.map((t) => t.id));
      const myChallenges = (challenges || []).filter((c) => myEligibleIds.has(c.challengerTeamId));
      const challengedTeamIds = new Set(myChallenges.map((c) => c.challengerTeamId));
      const availableTeams = eligibleTeams.filter((t) => !challengedTeamIds.has(t.id));
      const hasUnderStrength = availableTeams.some((t) => (t.memberCount ?? 1) < minReq);

      const myChallengesHtml =
        myChallenges.length > 0
          ? `<div class="stack" style="gap:8px;${availableTeams.length > 0 ? 'margin-bottom:12px;' : ''}">
              <div class="muted" style="font-size:0.8rem;font-weight:700;">우리 팀 신청 현황</div>
              ${myChallenges
                .map((c) => {
                  const statusText = CHALLENGE_STATUS_LABELS[c.status] || c.status;
                  const canWithdrawMine = c.status === 'PENDING' && c.requesterId === state.user.id;
                  return `<div class="action-row" style="justify-content:space-between;padding:8px 12px;border:1px solid var(--border);border-radius:10px;background:var(--surface-soft);">
                    <div class="action-row" style="gap:8px;">
                      <strong>${escapeHtml(c.challengerTeamName)}</strong>
                      <span class="tag tag-${c.status}">${statusText}</span>
                    </div>
                    ${canWithdrawMine ? `<button type="button" class="btn btn-outline btn-sm withdraw-ch-btn" data-ch-id="${c.id}">신청 철회</button>` : ''}
                  </div>`;
                })
                .join('')}
            </div>`
          : '';

      challengeActionHtml = `
        <div class="detail-panel">
          <h4>우리 팀으로 대결 신청</h4>
          ${availableTeams.length > 0 ? `<p class="muted" style="margin:0 0 10px;">${SPORT_LABELS[match.sport] || match.sport} 팀 대결은 양 팀 모두 <strong>최소 ${minReq}명 이상</strong>이어야 성사됩니다.${hasUnderStrength ? ` <button type="button" class="link-btn" id="detailGoScoutBtn" style="font-size:0.8rem;">용병 스카우트에서 팀원 영입 ↗</button>` : ''}</p>` : ''}
          <div id="detailActionError" class="alert-error hidden" style="margin-bottom:10px;"></div>
          ${myChallengesHtml}
          ${
            eligibleTeams.length === 0
              ? `<p class="subtext" style="margin:0;">이 매치 종목의 팀장인 팀이 없습니다. <strong>팀 &amp; 랭킹</strong> 탭에서 팀을 창단해보세요.</p>`
              : availableTeams.length === 0
                ? ''
                : `
                  <form id="sendChallengeForm" class="stack">
                    <select name="challengerTeamId" class="input" style="max-width:360px;">
                      ${availableTeams
                        .map((t) => {
                          const cnt = t.memberCount ?? 1;
                          const readyStr = cnt >= minReq ? `멤버 ${cnt}명 · 가능` : `멤버 ${cnt}/${minReq}명 · ${minReq - cnt}명 부족`;
                          return `<option value="${t.id}">${escapeHtml(t.name)} (${readyStr}${t.penaltyActive ? ' · 제한됨' : ''})</option>`;
                        })
                        .join('')}
                    </select>
                    <div class="action-row">
                      <input name="message" class="input" style="flex:1; min-width:240px;" required minlength="5" maxlength="200" placeholder="홈 팀에게 전할 출사표 메시지를 입력하세요 (5~200자)" ${matchStarted || recruitExpired ? 'disabled' : ''} />
                      <button type="submit" class="btn btn-dark" ${matchStarted || recruitExpired ? 'disabled' : ''}>대결 신청 보내기</button>
                      ${recruitExpired ? `<span class="muted lock-reason">모집 기간이 끝난 경기예요</span>` : matchStarted ? `<span class="muted lock-reason">이미 시작된 경기예요</span>` : ''}
                    </div>
                  </form>`
          }
        </div>`;
    }

    let battleHostHtml = '';
    if (isHostOrAdmin) {
      battleHostHtml = `
        <div class="detail-panel">
          <h4>홈 팀장 · 관리자 매치 운영</h4>
          ${hostStatusNoticeHtml}
          <div id="hostActionError" class="alert-error hidden" style="margin-bottom:10px;"></div>
          ${
            match.status === 'CLOSED'
              ? `
                <form id="battleCompleteForm" class="action-row" style="margin-bottom:${!matchStarted ? '6px' : '12px'};">
                  <strong>${escapeHtml(match.homeTeamName)}</strong>
                  <input name="scoreA" type="number" class="input num" style="width:72px; text-align:center;" min="0" max="50" value="3" required ${!matchStarted ? 'disabled' : ''} />
                  <strong>:</strong>
                  <input name="scoreB" type="number" class="input num" style="width:72px; text-align:center;" min="0" max="50" value="2" required ${!matchStarted ? 'disabled' : ''} />
                  <strong>${escapeHtml(match.awayTeamName)}</strong>
                  <button type="submit" class="btn btn-green btn-sm" ${!matchStarted ? 'disabled' : ''}>스코어 확정 · 경기 완료</button>
                  <button type="button" class="btn btn-danger btn-sm" id="awayNoShowBtn" ${!matchStarted ? 'disabled' : ''}>원정 팀 무단 불참 (3:0)</button>
                </form>
                ${!matchStarted ? `<p class="muted lock-reason" style="margin:0 0 12px;">경기 시작 이후에 완료 처리할 수 있어요</p>` : ''}`
              : ''
          }
          ${
            ['RECRUITING', 'CLOSED'].includes(match.status)
              ? `
                <form id="cancelMatchForm" class="action-row">
                  <input name="reason" class="input" style="flex:1; min-width:220px;" required minlength="5" maxlength="200" placeholder="매치 취소 사유 입력 (5자 이상)" />
                  <button type="submit" class="btn btn-danger btn-sm">매치 취소</button>
                </form>`
              : `<p class="subtext" style="margin:0;">종료된 매치(${MATCH_STATUS_LABELS[match.status] || match.status})는 전적 및 감사 기록으로 보존됩니다.</p>`
          }
        </div>`;
    }

    const teamById = new Map((state.teams || []).map((t) => [t.id, t]));
    const homeTeamPenalized = Boolean(teamById.get(match.homeTeamId)?.penaltyActive);

    const challengesHtml =
      challenges.length === 0
        ? `<p class="subtext" style="margin:0;">아직 접수된 대결 신청이 없습니다.</p>`
        : `<div class="stack">${challenges
            .map((c) => {
              const canAcceptReject = isHostOrAdmin && match.status === 'RECRUITING' && c.status === 'PENDING';
              const canWithdraw = state.user && c.requesterId === state.user.id && c.status === 'PENDING';
              const challengerPenalized = Boolean(teamById.get(c.challengerTeamId)?.penaltyActive);
              const acceptBlockedReason = recruitExpired
                ? '모집 기간이 끝난 경기예요'
                : matchStarted
                  ? '이미 시작된 경기예요'
                  : homeTeamPenalized
                    ? '홈 팀이 페널티 제한 중이라 수락할 수 없어요'
                    : challengerPenalized
                      ? '도전 팀이 페널티 제한 중이라 수락할 수 없어요'
                      : '';
              const acceptDisabled = Boolean(acceptBlockedReason);
              return `
                <div class="challenge-item ${c.status === 'ACCEPTED' ? 'accepted' : ''}">
                  <div class="challenge-top">
                    <div class="action-row">
                      <div class="crest crest-sm" style="--team-color:${escapeHtml(c.challengerTeamColor)}">${escapeHtml(teamInitials(c.challengerTeamName))}</div>
                      <div>
                        <strong>${escapeHtml(c.challengerTeamName)}</strong>
                        <div class="muted">${SKILL_LABELS[c.challengerTeamSkill] || c.challengerTeamSkill} · ${c.challengerTeamRecord.wins}승 ${c.challengerTeamRecord.draws}무 ${c.challengerTeamRecord.losses}패 · 멤버 ${c.challengerMemberCount}명 · 팀장 ${escapeHtml(c.requesterName)}</div>
                      </div>
                    </div>
                    <span class="tag tag-${c.status}">${CHALLENGE_STATUS_LABELS[c.status] || c.status}</span>
                  </div>
                  <div class="challenge-quote">“${escapeHtml(c.message)}”</div>
                  ${c.rejectReason ? `<div class="muted">사유: ${escapeHtml(c.rejectReason)}</div>` : ''}
                  ${
                    canAcceptReject || canWithdraw
                      ? `<div class="action-row">
                          ${
                            canAcceptReject
                              ? `<button class="btn btn-green btn-sm accept-ch-btn" data-ch-id="${c.id}" ${acceptDisabled ? 'disabled' : ''}>대결 수락 (타 신청 자동 거절)</button>
                                 <button class="btn btn-danger btn-sm reject-ch-btn" data-ch-id="${c.id}" data-team-name="${escapeHtml(c.challengerTeamName)}">거절</button>
                                 ${acceptBlockedReason ? `<span class="muted lock-reason">${acceptBlockedReason}</span>` : ''}`
                              : ''
                          }
                          ${canWithdraw ? `<button class="btn btn-outline btn-sm withdraw-ch-btn" data-ch-id="${c.id}">신청 철회</button>` : ''}
                        </div>`
                      : ''
                  }
                </div>`;
            })
            .join('')}</div>`;

    interactiveSections = {
      overviewAction: challengeActionHtml,
      rosterTitle: `대결 신청함 (${challenges.length}건)`,
      rosterBody: `<div class="detail-panel"><h4>대결 신청함 (${challenges.length}건)</h4><div id="challengeActionError" class="alert-error hidden" style="margin-bottom:10px;"></div>${challengesHtml}</div>`,
      manageBody: battleHostHtml,
    };
  } else {
    let playerSectionHtml = '';
    if (!state.user) {
      playerSectionHtml = `
        <div class="detail-panel">
          <h4>용병 참가 신청</h4>
          ${recruitExpired ? `<p class="lock-notice" style="margin:0 0 12px;">모집 기간이 끝난 경기예요</p>` : ''}
          <p class="subtext" style="margin:0 0 12px;">용병으로 참가하려면 먼저 로그인해주세요.</p>
          <button class="btn btn-dark btn-sm" id="detailLoginBtn">로그인하기</button>
        </div>`;
    } else if (state.user.role !== 'ADMIN' && state.user.id !== match.hostId) {
      const cancelPolicy = myParticipation?.cancelPolicy || 'NOT_ALLOWED';
      const canCancelMine = Boolean(myParticipation && cancelPolicy !== 'NOT_ALLOWED');
      const isActiveParticipation = Boolean(myParticipation && ['CONFIRMED', 'WAITLISTED'].includes(myParticipation.status));
      const presetParty = state.pendingInvitePartyCode || '';
      const defaultJoinMode = presetParty ? 'code' : 'solo';

      let cancelControlHtml = '';
      if (canCancelMine) {
        if (cancelPolicy === 'LATE') {
          cancelControlHtml = `<button class="btn btn-warn btn-sm" id="cancelMyPartBtn" data-part-id="${myParticipation.id}" data-cancel-policy="LATE" data-part-status="${myParticipation.status}">직전 취소</button>`;
        } else {
          const freeCancelNotice =
            myParticipation.status === 'CONFIRMED'
              ? myParticipation.latePromoted
                ? `<span class="muted cancel-policy-note">대기열 자동 승급으로 불이익 없이 취소할 수 있어요</span>`
                : timeRules.lateCancelFrom
                  ? `<span class="muted cancel-policy-note">${formatMonthDayTime(timeRules.lateCancelFrom)}까지 불이익 없이 취소할 수 있어요</span>`
                  : ''
              : '';
          const cancelBtnLabel = myParticipation.status === 'WAITLISTED' ? '대기 취소' : '참가 취소';
          cancelControlHtml = `<button class="btn btn-danger btn-sm" id="cancelMyPartBtn" data-part-id="${myParticipation.id}" data-cancel-policy="NORMAL" data-part-status="${myParticipation.status}">${cancelBtnLabel}</button>${freeCancelNotice}`;
        }
      } else if (isActiveParticipation) {
        const blockedReason = matchStarted
          ? '경기가 시작되어 취소할 수 없어요. 불참하면 호스트가 노쇼로 기록해요.'
          : match.status === 'CLOSED'
            ? '모집 확정 이후에는 자진 취소할 수 없습니다.'
            : '';
        if (blockedReason) cancelControlHtml = `<span class="muted cancel-policy-note">${blockedReason}</span>`;
      }

      const joinDisabled = !isOpenForJoin || matchStarted || recruitExpired;
      const joinBlockedReason = recruitExpired
        ? '모집 기간이 끝난 경기예요'
        : matchStarted
          ? '이미 시작된 경기예요'
          : !isOpenForJoin
            ? `${MATCH_STATUS_LABELS[match.status] || match.status} 상태라 신청할 수 없어요`
            : '';

      const penaltyWaitlistNoticeHtml =
        myParticipation && state.user.penaltyActive && myParticipation.status === 'WAITLISTED'
          ? `<p class="lock-notice" style="margin:10px 0 0;">노쇼 페널티가 풀리기 전까지 자동 승급 대상에서 제외돼요.</p>`
          : '';

      playerSectionHtml = `
        <div class="detail-panel">
          <h4>내 참가 신청 · 초대 코드 합류</h4>
          ${myParticipation && recruitExpired ? `<p class="lock-notice" style="margin:0 0 10px;">모집 기간이 끝난 경기예요</p>` : ''}
          <div id="detailActionError" class="alert-error hidden" style="margin-bottom:10px;"></div>
          ${
            myParticipation
              ? `<div class="action-row">
                  <span class="tag tag-${myParticipation.status}">${PART_STATUS_LABELS[myParticipation.status] || myParticipation.status}</span>
                  ${myParticipation.team ? `<span class="tag tag-team-${myParticipation.team}">${myParticipation.team === 'A' ? 'RED 팀' : 'BLUE 팀'}</span>` : ''}
                  ${myParticipation.partyCode ? `<span class="tag tag-party">동반 ${escapeHtml(myParticipation.partyCode)}</span>` : ''}
                  <span class="muted">포지션 ${escapeHtml(POSITION_FULL_LABELS[myParticipation.position] || myParticipation.position)}</span>
                  ${cancelControlHtml}
                </div>
                ${penaltyWaitlistNoticeHtml}
                ${
                  myParticipation.partyCode && isActiveParticipation && isOpenForJoin && !matchStarted
                    ? `<div class="invite-banner">
                        <div style="font-size:0.83rem;">
                          <strong>친구 초대 코드: <span class="num">${escapeHtml(myParticipation.partyCode)}</span></strong>
                          <div class="muted">친구에게 링크를 공유하면 최대 3인까지 같은 팀으로 우선 배정됩니다.</div>
                        </div>
                        <button type="button" class="btn btn-outline btn-sm" id="copyInviteLinkBtn" data-match-id="${match.id}" data-party-code="${escapeHtml(myParticipation.partyCode)}">초대 링크 복사</button>
                      </div>`
                    : ''
                }`
              : `<div class="join-mode-tabs" id="joinModeTabs">
                  <button type="button" class="join-mode-btn ${defaultJoinMode === 'solo' ? 'active' : ''}" data-join-mode="solo">혼자 신청</button>
                  <button type="button" class="join-mode-btn ${defaultJoinMode === 'code' ? 'active' : ''}" data-join-mode="code">초대 코드 합류</button>
                </div>

                <div class="stack" style="gap:10px;">
                  <div class="action-row">
                    <select id="joinPositionSelect" class="input" style="max-width:210px;" ${joinDisabled ? 'disabled' : ''}>
                      ${(SPORT_POSITION_OPTIONS[match.sport] || SPORT_POSITION_OPTIONS.FUTSAL)
                        .map((o) => `<option value="${o.value}" ${o.value === state.user.position ? 'selected' : ''}>${o.label}</option>`)
                        .join('')}
                    </select>
                    <button class="btn btn-dark" id="joinMatchBtn" ${joinDisabled ? 'disabled' : ''}>${match.confirmedCount >= match.maxPlayers ? '대기열 신청' : '참가 신청하기'}</button>
                    ${joinBlockedReason ? `<span class="muted lock-reason">${joinBlockedReason}</span>` : ''}
                    ${state.user.penaltyActive ? `<span class="tag tag-rose">노쇼 페널티로 참가 신청이 제한된 상태예요</span>` : ''}
                  </div>

                  <div id="joinCodeBox" class="${defaultJoinMode === 'code' ? '' : 'hidden'}">
                    <input id="joinPartyCodeInput" class="input num" style="max-width:260px;" value="${escapeHtml(presetParty)}" placeholder="친구에게 받은 초대 코드 (예: P-A3F9)" ${joinDisabled ? 'disabled' : ''} />
                    <div class="muted" style="font-size:0.78rem;margin-top:4px;">먼저 신청한 친구의 초대 코드를 입력하면 같은 동반 그룹(최대 3인)으로 합류합니다.</div>
                  </div>
                </div>`
          }
        </div>`;
    }

    const hasAttendanceRecord = (participations || []).some((p) => p.status === 'ATTENDED' || p.status === 'NO_SHOW');
    let hostSectionHtml = '';
    if (isHostOrAdmin) {
      hostSectionHtml = `
        <div class="detail-panel">
          <h4>호스트 · 관리자 운영</h4>
          ${hostStatusNoticeHtml}
          <div id="hostActionError" class="alert-error hidden" style="margin-bottom:10px;"></div>
          <div class="action-row" style="margin-bottom:12px;">
            ${['RECRUITING', 'FULL', 'CLOSED'].includes(match.status) ? `<button class="btn btn-outline btn-sm" id="assignTeamsBtn">포지션 균형 A/B 팀 배정</button>` : ''}
            ${isOpenForJoin ? `<button class="btn btn-dark btn-sm" id="closeMatchBtn">모집 확정</button>` : ''}
          </div>
          ${
            match.status === 'CLOSED'
              ? `<form id="completeMercForm" class="action-row" style="margin-bottom:${!matchStarted ? '6px' : '12px'};">
                  <span class="muted">최종 스코어(선택) RED</span>
                  <input name="scoreA" type="number" class="input num" style="width:68px; text-align:center;" min="0" max="50" placeholder="-" ${!matchStarted ? 'disabled' : ''} />
                  <span>:</span>
                  <input name="scoreB" type="number" class="input num" style="width:68px; text-align:center;" min="0" max="50" placeholder="-" ${!matchStarted ? 'disabled' : ''} />
                  <span class="muted">BLUE</span>
                  <button type="submit" class="btn btn-green btn-sm" ${!matchStarted ? 'disabled' : ''}>경기 완료 처리</button>
                </form>
                ${!matchStarted ? `<p class="muted lock-reason" style="margin:0 0 12px;">경기 시작 이후에 완료 처리할 수 있어요</p>` : ''}`
              : ''
          }
          ${
            isOpenForJoin
              ? `<form id="editMatchForm" class="edit-match-form" style="margin-bottom:12px;">
                  <label class="field edit-field-title">
                    <span>제목</span>
                    <input name="title" class="input" value="${escapeHtml(match.title)}" />
                  </label>
                  <label class="field edit-field-num">
                    <span>모집 정원</span>
                    <input name="maxPlayers" type="number" class="input num" min="2" max="30" value="${match.maxPlayers}" />
                  </label>
                  <label class="field edit-field-fee">
                    <span>참가비(원)</span>
                    <input name="fee" type="number" class="input num" min="0" max="100000" value="${match.fee}" />
                  </label>
                  <button type="submit" class="btn btn-outline btn-sm">정보·정원 수정</button>
                </form>`
              : ''
          }
          ${
            ['RECRUITING', 'FULL', 'CLOSED'].includes(match.status)
              ? hasAttendanceRecord
                ? `<p class="lock-notice" style="margin:0;">출석·노쇼 기록이 있어서 매치를 취소할 수 없어요. 남은 출석 체크 후 완료 처리해 주세요.</p>`
                : `<form id="cancelMatchForm" class="action-row">
                    <input name="reason" class="input" style="flex:1; min-width:220px;" required minlength="5" maxlength="200" placeholder="매치 취소 사유 입력 (5자 이상)" />
                    <button type="submit" class="btn btn-danger btn-sm">매치 취소</button>
                  </form>`
              : `<p class="subtext" style="margin:0;">종료된 매치(${MATCH_STATUS_LABELS[match.status] || match.status})는 감사 기록으로 보존됩니다.</p>`
          }
        </div>`;
    }

    const partyCounts = new Map();
    for (const p of participations) {
      if (p.partyCode && ['CONFIRMED', 'WAITLISTED', 'ATTENDED'].includes(p.status)) {
        partyCounts.set(p.partyCode, (partyCounts.get(p.partyCode) || 0) + 1);
      }
    }

    const participantsRows =
      participations.length === 0
        ? `<tr><td colspan="6" class="muted" style="text-align:center;">아직 신청한 용병이 없습니다.</td></tr>`
        : participations
            .map((p) => {
              const canSwap = isHostOrAdmin && ['RECRUITING', 'FULL', 'CLOSED'].includes(match.status) && ['CONFIRMED', 'ATTENDED'].includes(p.status);
              const nextTeam = p.team === 'A' ? 'B' : 'A';
              const teamCell = p.team ? `<span class="tag tag-team-${p.team}">${p.team === 'A' ? 'RED (A)' : 'BLUE (B)'}</span>` : `<span class="muted">미배정</span>`;
              const partyBadge = p.partyCode && (partyCounts.get(p.partyCode) || 0) >= 2
                ? ` <span class="tag tag-party">동반 ${escapeHtml(p.partyCode)}</span>`
                : '';
              const attendanceBtns =
                isHostOrAdmin && match.status === 'CLOSED' && p.status === 'CONFIRMED'
                  ? `<button class="btn btn-green btn-sm att-btn" data-part-id="${p.id}" data-status="ATTENDED" ${!attendanceOpen ? 'disabled title="출석 체크는 경기 시작 5분 전부터 할 수 있어요"' : ''}>출석</button>
                     <button class="btn btn-danger btn-sm att-btn" data-part-id="${p.id}" data-status="NO_SHOW" ${!noShowOpen ? 'disabled title="노쇼 기록은 경기 시작 이후에 할 수 있어요"' : ''}>노쇼</button>`
                  : '';
              const swapBtn = canSwap ? `<button class="btn btn-outline btn-sm swap-btn" data-part-id="${p.id}" data-next-team="${nextTeam}">→ ${nextTeam === 'A' ? 'RED' : 'BLUE'}</button>` : '';
              return `
                <tr>
                  <td><button type="button" class="player-link-btn" data-user-id="${p.userId}">${escapeHtml(p.userName)}</button> <span class="muted">@${escapeHtml(p.username)}</span> ${renderMannerBadge(p.userMannerTemp)}${partyBadge}</td>
                  <td>${escapeHtml(POSITION_FULL_LABELS[p.position] || p.position)}</td>
                  <td>${teamCell}</td>
                  <td><span class="tag tag-${p.status}">${PART_STATUS_LABELS[p.status] || p.status}</span></td>
                  <td class="num">${p.userNoShowCount}회 ${p.userPenaltyActive ? '<span class="tag tag-rose">제한</span>' : ''}</td>
                  <td><div class="action-row">${swapBtn}${attendanceBtns || (!swapBtn ? '<span class="muted">-</span>' : '')}</div></td>
                </tr>`;
            })
            .join('');

    const attendanceRuleNoticeHtml =
      isHostOrAdmin && !['COMPLETED', 'CANCELLED'].includes(match.status)
        ? `<p class="lock-notice" style="margin:0 0 10px;">출석 체크는 경기 시작 5분 전부터, 노쇼 기록은 경기 시작 이후에 할 수 있어요. 첫 출석·노쇼 기록부터는 매치를 취소할 수 없어요.</p>`
        : '';

    interactiveSections = {
      overviewAction: playerSectionHtml,
      rosterTitle: `참가자 명단 (${participations.length}명)`,
      rosterBody: `<div class="detail-panel"><h4>참가자 · 팀 배정 명단 (${participations.length}명)</h4>${attendanceRuleNoticeHtml}<div class="table-wrap detail-table-wrap"><table><thead><tr><th>플레이어</th><th>포지션</th><th>팀</th><th>상태</th><th>누적 노쇼</th><th>관리</th></tr></thead><tbody>${participantsRows}</tbody></table></div></div>`,
      manageBody: hostSectionHtml,
    };
  }

  const logsHtml =
    logs.length === 0
      ? `<p class="subtext" style="margin:0;">기록된 감사 로그가 없습니다.</p>`
      : logs
          .map(
            (l) => `
              <div class="audit-row">
                <div class="audit-head">
                  <span>#${l.id} · ${ACTION_LABELS[l.action] || l.action}</span>
                  <span class="muted num">${formatDateTime(l.createdAt)}</span>
                </div>
                <div class="muted">
                  수행: ${escapeHtml(l.actorName)} (${ROLE_LABELS[l.actorRole] || l.actorRole})${formatAuditTargetUser(l)}${l.targetTeamName ? ` · 팀 ${escapeHtml(l.targetTeamName)}` : ''}${formatAuditTransition(l.fromStatus, l.toStatus, l.action)}${l.causeLogId ? ` · 원인 #${l.causeLogId}` : ''}
                </div>
                ${l.reason ? `<div style="margin-top:3px;">${escapeHtml(l.reason)}</div>` : ''}
              </div>`
          )
          .join('');

  const showReviewsTab =
    (match.status === 'COMPLETED' && !(isBattle && match.awayNoShow)) || reviews.length > 0;
  const reviewsTabHtml = showReviewsTab
    ? buildReviewsTabHtml({ match, participations, homeTeamMembers, awayTeamMembers, reviews, pomSummary, myReviewedUserIds })
    : '';

  const tabs = [
    { id: 'overview', label: isBattle ? '신청 · 전술 보드' : '참가 · 전술 보드' },
    ...(showReviewsTab ? [{ id: 'reviews', label: `★ 선수 평가 · POM (${reviews.length})`, highlight: true }] : []),
    { id: 'roster', label: interactiveSections.rosterTitle },
    ...(isHostOrAdmin ? [{ id: 'manage', label: '호스트 관리' }] : []),
    { id: 'logs', label: `감사 로그 (${logs.length})` },
  ];
  if (!tabs.some((t) => t.id === state.detailTab)) state.detailTab = 'overview';

  const geo = venueGeo || {
    name: match.location,
    lat: 35.8468,
    lng: 127.1294,
    indoor: /실내/.test(match.location || ''),
    address: match.location,
    kakaoMapUrl: `https://map.kakao.com/link/search/${encodeURIComponent(match.location || '')}`,
    naverMapUrl: `https://map.naver.com/p/search/${encodeURIComponent(match.location || '')}`,
    osmUrl: 'https://www.openstreetmap.org/',
  };

  document.getElementById('detailBody').innerHTML = `
    <div class="detail-summary-strip">
      <div class="meta-row">${ICONS.clock}<strong class="num">${formatDateTime(match.startTime)} ~ ${formatDateTime(match.endTime).slice(11, 16)}</strong></div>
      <div class="venue-loc-row">
        <div class="meta-row">${ICONS.pin}<strong>${escapeHtml(match.location)}</strong>${geo.indoor ? `<span class="tag tag-green">실내</span>` : ''}</div>
        <button type="button" class="venue-map-toggle-btn" id="toggleVenueMapBtn" aria-expanded="false">🗺 지도 · 길찾기 ▾</button>
      </div>
      <div class="meta-row">${ICONS.user}<span>호스트 ${escapeHtml(match.hostName)} · ${isBattle ? '팀당 구장비' : '참가비'} ${formatWon(match.fee)}</span></div>
    </div>

    ${
      match.description
        ? `<div class="detail-panel detail-desc-box">
            <h4>매치 안내</h4>
            <p style="margin:0; color:var(--ink-secondary); line-height:1.55;">${escapeHtml(match.description)}</p>
          </div>`
        : ''
    }

    <div class="detail-env-stack">
      <div id="detailVenueMapPanel" class="venue-map-panel hidden">
        <div id="detailLeafletMap" class="venue-leaflet-map"></div>
        <div class="venue-map-foot">
          <div class="venue-map-addr">
            <strong>${escapeHtml(match.location)}</strong><br/>
            <span>${escapeHtml(geo.address)}</span>
          </div>
          <div class="venue-map-links">
            <a class="venue-map-link kakao" href="${escapeHtml(geo.kakaoMapUrl)}" target="_blank" rel="noopener noreferrer">카카오맵 길찾기 ↗</a>
            <a class="venue-map-link naver" href="${escapeHtml(geo.naverMapUrl)}" target="_blank" rel="noopener noreferrer">네이버지도 ↗</a>
          </div>
        </div>
      </div>

      <div id="detailWeatherSlot" class="weather-card">
        <div class="weather-left">
          <span class="weather-icon">🌤️</span>
          <div>
            <div class="weather-headline">경기 시간대 실시간 날씨 확인 중...</div>
            <div class="weather-sub">Open-Meteo 기상 예보를 불러오고 있습니다.</div>
          </div>
        </div>
      </div>
    </div>

    ${match.cancelReason ? `<div class="alert-error">매치 취소 사유: ${escapeHtml(match.cancelReason)}</div>` : ''}

    <div class="detail-tabs" id="detailTabs" role="tablist">
      ${tabs.map((t) => `<button type="button" class="detail-tab ${t.highlight ? 'detail-tab-highlight' : ''} ${state.detailTab === t.id ? 'active' : ''}" data-detail-tab="${t.id}">${t.label}</button>`).join('')}
    </div>

    <div class="detail-tab-pane ${state.detailTab === 'overview' ? '' : 'hidden'}" data-detail-pane="overview">
      ${interactiveSections.overviewAction || ''}
      ${pitchHtml}
      <div class="detail-panel">
        <h4>매치 상태 흐름</h4>
        ${flowHtml}
      </div>
    </div>

    ${
      showReviewsTab
        ? `<div class="detail-tab-pane ${state.detailTab === 'reviews' ? '' : 'hidden'}" data-detail-pane="reviews">
            ${reviewsTabHtml}
          </div>`
        : ''
    }

    <div class="detail-tab-pane ${state.detailTab === 'roster' ? '' : 'hidden'}" data-detail-pane="roster">
      ${interactiveSections.rosterBody}
    </div>

    ${
      isHostOrAdmin
        ? `<div class="detail-tab-pane ${state.detailTab === 'manage' ? '' : 'hidden'}" data-detail-pane="manage">
            ${interactiveSections.manageBody}
          </div>`
        : ''
    }

    <div class="detail-tab-pane ${state.detailTab === 'logs' ? '' : 'hidden'}" data-detail-pane="logs">
      <div class="detail-panel">
        <h4>상태 변경 감사 로그 (${logs.length}건)</h4>
        <div class="audit-list">${logsHtml}</div>
      </div>
    </div>
  `;

  document.querySelectorAll('#detailTabs .detail-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.detailTab = btn.dataset.detailTab;
      document.querySelectorAll('#detailTabs .detail-tab').forEach((b) => b.classList.toggle('active', b === btn));
      document.querySelectorAll('#detailBody .detail-tab-pane').forEach((p) => {
        p.classList.toggle('hidden', p.dataset.detailPane !== state.detailTab);
      });
    });
  });

  bindDetailEvents(match, geo);
  loadMatchWeatherWidget(match.id);
}

function bindDetailEvents(match, geo) {
  document.getElementById('detailLoginBtn')?.addEventListener('click', () => { closeDetailModal(); openAuthModal(); });
  document.getElementById('detailGoScoutBtn')?.addEventListener('click', () => { closeDetailModal(); switchView('scout'); });
  document.querySelectorAll('#pitchFormationBar .pitch-form-btn').forEach((btn) => {
    btn.addEventListener('click', () => applyPitchFormation(btn.dataset.formation));
  });

  // Pitch team crest click -> Team Detail Modal
  document.querySelectorAll('.ph-side[data-open-team-id]').forEach((el) => {
    el.addEventListener('click', () => {
      const teamId = Number(el.dataset.openTeamId);
      if (teamId) openTeamDetailModal(teamId);
    });
  });

  // Pitch player token click -> Player Reputation Modal (delegated so formation swaps stay interactive)
  document.getElementById('pitchTokensLayer')?.addEventListener('click', (e) => {
    const token = e.target.closest('.player-token[data-user-id]');
    if (!token) return;
    const uid = Number(token.dataset.userId);
    if (uid) openPlayerReputationModal(uid);
  });

  // Collapsible Venue Leaflet Mini Map
  const mapToggleBtn = document.getElementById('toggleVenueMapBtn');
  const mapPanel = document.getElementById('detailVenueMapPanel');
  mapToggleBtn?.addEventListener('click', () => {
    if (!mapPanel) return;
    const willOpen = mapPanel.classList.contains('hidden');
    mapPanel.classList.toggle('hidden', !willOpen);
    mapToggleBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    mapToggleBtn.textContent = willOpen ? '🗺 지도 접기 ▴' : '🗺 지도 · 길찾기 ▾';
    if (willOpen) {
      initDetailVenueMap(geo, match.location);
    }
  });

  let currentJoinMode = document.querySelector('#joinModeTabs .join-mode-btn.active')?.dataset.joinMode || 'solo';
  document.querySelectorAll('#joinModeTabs .join-mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentJoinMode = btn.dataset.joinMode;
      document.querySelectorAll('#joinModeTabs .join-mode-btn').forEach((b) => b.classList.toggle('active', b === btn));
      document.getElementById('joinCodeBox')?.classList.toggle('hidden', currentJoinMode !== 'code');
    });
  });

  document.getElementById('copyInviteLinkBtn')?.addEventListener('click', async (e) => {
    const { matchId, partyCode } = e.currentTarget.dataset;
    const inviteUrl = `${window.location.origin}/?match=${matchId}&party=${partyCode}`;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      showToast(`초대 링크가 복사되었습니다! (코드: ${partyCode})`);
    } catch {
      await openLinkCopyDialog({
        title: '초대 링크 공유',
        message: '친구에게 아래 초대 링크를 복사해 공유해 주세요.',
        url: inviteUrl,
      });
    }
  });

  document.getElementById('joinMatchBtn')?.addEventListener('click', async () => {
    const position = document.getElementById('joinPositionSelect')?.value || 'ALL';
    const errBox = document.getElementById('detailActionError');
    errBox.classList.add('hidden');
    const body = { position };
    if (currentJoinMode === 'code') {
      const code = document.getElementById('joinPartyCodeInput')?.value.trim();
      if (!code) {
        errBox.textContent = '친구에게 받은 초대 코드(예: P-A3F9)를 입력해주세요.';
        errBox.classList.remove('hidden');
        return;
      }
      body.partyCode = code;
    }

    try {
      const res = await api(`/api/matches/${match.id}/participations`, { method: 'POST', body });
      state.pendingInvitePartyCode = '';
      const msg =
        res.participation.status === 'CONFIRMED'
          ? `매치 참가가 확정되었습니다. (초대 코드: ${res.partyCode})`
          : '정원이 마감되어 대기열에 등록되었습니다.';
      showToast(msg);
      await syncCurrentUser();
      await loadAllOverview();
      await openMatchDetail(match.id, null, { skipUserSync: true });
    } catch (err) { errBox.textContent = err.message; errBox.classList.remove('hidden'); showToast(err.message, 'error'); }
  });

  document.getElementById('cancelMyPartBtn')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const partId = Number(btn.dataset.partId);
    const confirmed = await confirmParticipationCancel(btn.dataset.cancelPolicy, btn.dataset.partStatus);
    if (!confirmed) return;
    const errBox = document.getElementById('detailActionError');
    errBox.classList.add('hidden');
    try {
      const res = await api(`/api/participations/${partId}/cancel`, { method: 'POST' });
      showToast(formatCancelSuccessToast(res));
      await syncCurrentUser();
      await loadAllOverview();
      await openMatchDetail(match.id, null, { skipUserSync: true });
    } catch (err) { errBox.textContent = err.message; errBox.classList.remove('hidden'); showToast(err.message, 'error'); }
  });

  document.getElementById('assignTeamsBtn')?.addEventListener('click', async () => {
    const errBox = document.getElementById('hostActionError');
    errBox.classList.add('hidden');
    try {
      const res = await api(`/api/matches/${match.id}/assign-teams`, { method: 'POST' });
      showToast(`포지션 균형 팀 배정 완료 (RED ${res.teamACount}명 vs BLUE ${res.teamBCount}명)`);
      await openMatchDetail(match.id);
    } catch (err) { errBox.textContent = err.message; errBox.classList.remove('hidden'); showToast(err.message, 'error'); }
  });

  document.querySelectorAll('.swap-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/api/participations/${btn.dataset.partId}/team`, { method: 'PATCH', body: { team: btn.dataset.nextTeam } });
        showToast(`${btn.dataset.nextTeam === 'A' ? 'RED(A)' : 'BLUE(B)'} 팀으로 이동했습니다.`);
        await openMatchDetail(match.id);
      } catch (err) { showToast(err.message, 'error'); }
    });
  });

  document.getElementById('closeMatchBtn')?.addEventListener('click', async () => {
    const errBox = document.getElementById('hostActionError');
    errBox.classList.add('hidden');
    try {
      await api(`/api/matches/${match.id}/close`, { method: 'POST' });
      showToast('모집이 확정되었습니다.');
      await loadAllOverview();
      await openMatchDetail(match.id);
    } catch (err) { errBox.textContent = err.message; errBox.classList.remove('hidden'); showToast(err.message, 'error'); }
  });

  document.getElementById('completeMercForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const errBox = document.getElementById('hostActionError');
    errBox.classList.add('hidden');
    const scoreA = fd.get('scoreA');
    const scoreB = fd.get('scoreB');
    const body = scoreA !== '' && scoreB !== '' ? { scoreA: Number(scoreA), scoreB: Number(scoreB) } : {};
    try {
      await api(`/api/matches/${match.id}/complete`, { method: 'POST', body });
      showToast('경기가 완료 처리되었습니다.');
      await loadAllOverview();
      await openMatchDetail(match.id);
    } catch (err) { errBox.textContent = err.message; errBox.classList.remove('hidden'); showToast(err.message, 'error'); }
  });

  document.querySelectorAll('.att-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const errBox = document.getElementById('hostActionError');
      errBox.classList.add('hidden');
      try {
        const res = await api(`/api/participations/${btn.dataset.partId}/attendance`, { method: 'POST', body: { status: btn.dataset.status } });
        showToast(res.penaltyTriggered ? `${res.participant.name}님 노쇼 ${res.participant.noShowCount}회 누적 — 참가 제한 발동` : `${res.participant.name}님 기록 완료`);
        await syncCurrentUser();
        await openMatchDetail(match.id, null, { skipUserSync: true });
      } catch (err) { errBox.textContent = err.message; errBox.classList.remove('hidden'); showToast(err.message, 'error'); }
    });
  });

  document.getElementById('editMatchForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const errBox = document.getElementById('hostActionError');
    errBox.classList.add('hidden');
    try {
      const res = await api(`/api/matches/${match.id}`, {
        method: 'PATCH',
        body: { title: fd.get('title'), maxPlayers: Number(fd.get('maxPlayers')), fee: Number(fd.get('fee')) },
      });
      showToast(`매치 수정 완료${res.promoted?.length ? ` (대기자 ${res.promoted.length}명 자동 승급)` : ''}`);
      await loadAllOverview();
      await openMatchDetail(match.id);
    } catch (err) { errBox.textContent = err.message; errBox.classList.remove('hidden'); showToast(err.message, 'error'); }
  });

  document.getElementById('cancelMatchForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const reason = String(fd.get('reason') || '').trim();
    const errBox = document.getElementById('hostActionError');
    errBox.classList.add('hidden');
    const confirmed = await openConfirmDialog({
      title: '매치 취소 확인',
      message: '매치를 취소하면 참가자와 대기자가 모두 취소 처리되고 되돌릴 수 없어요. 취소할까요?',
      confirmText: '매치 취소',
      tone: 'danger',
    });
    if (!confirmed) return;
    try {
      await api(`/api/matches/${match.id}/cancel`, { method: 'POST', body: { reason } });
      showToast('매치가 취소되었습니다.');
      await loadAllOverview();
      await openMatchDetail(match.id);
    } catch (err) { errBox.textContent = err.message; errBox.classList.remove('hidden'); showToast(err.message, 'error'); }
  });

  document.getElementById('sendChallengeForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const errBox = document.getElementById('detailActionError');
    errBox.classList.add('hidden');
    try {
      await api(`/api/matches/${match.id}/challenges`, { method: 'POST', body: { challengerTeamId: Number(fd.get('challengerTeamId')), message: fd.get('message') } });
      showToast('대결 신청을 보냈습니다.');
      await loadAllOverview();
      await openMatchDetail(match.id);
    } catch (err) { errBox.textContent = err.message; errBox.classList.remove('hidden'); showToast(err.message, 'error'); }
  });

  document.querySelectorAll('.accept-ch-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const errBox = document.getElementById('challengeActionError') || document.getElementById('hostActionError');
      errBox?.classList.add('hidden');
      try {
        const res = await api(`/api/challenges/${btn.dataset.chId}/accept`, { method: 'POST' });
        showToast(`${res.accepted.challengerTeamName} 팀과 대결 성사!${res.autoRejected.length ? ` (타 ${res.autoRejected.length}팀 자동 거절)` : ''}`);
        await loadAllOverview();
        await openMatchDetail(match.id);
      } catch (err) { if (errBox) { errBox.textContent = err.message; errBox.classList.remove('hidden'); } showToast(err.message, 'error'); }
    });
  });

  document.querySelectorAll('.reject-ch-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const reason = await openReasonDialog({
        title: '대결 신청 거절',
        message: `${btn.dataset.teamName} 팀의 대결 신청을 거절할 사유를 입력해 주세요.`,
        placeholder: '거절 사유를 입력해 주세요 (5자 이상)',
        defaultValue: '일정 및 실력 수준이 맞지 않아 거절합니다.',
        confirmText: '거절하기',
        tone: 'danger',
        minLength: 5,
        maxLength: 200,
      });
      if (!reason) return;
      try {
        await api(`/api/challenges/${btn.dataset.chId}/reject`, { method: 'POST', body: { reason } });
        showToast('대결 신청을 거절했습니다.');
        await loadAllOverview();
        await openMatchDetail(match.id);
      } catch (err) { showToast(err.message, 'error'); }
    });
  });

  document.querySelectorAll('.withdraw-ch-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/api/challenges/${btn.dataset.chId}/withdraw`, { method: 'POST' });
        showToast('대결 신청을 철회했습니다.');
        await loadAllOverview();
        await openMatchDetail(match.id);
      } catch (err) { showToast(err.message, 'error'); }
    });
  });

  document.getElementById('battleCompleteForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const errBox = document.getElementById('hostActionError');
    errBox.classList.add('hidden');
    try {
      const res = await api(`/api/matches/${match.id}/complete`, { method: 'POST', body: { scoreA: Number(fd.get('scoreA')), scoreB: Number(fd.get('scoreB')) } });
      showToast(`경기 완료 — ${res.match.scoreA}:${res.match.scoreB} 결과가 팀 전적에 반영되었습니다.`);
      await loadAllOverview();
      await openMatchDetail(match.id);
    } catch (err) { errBox.textContent = err.message; errBox.classList.remove('hidden'); showToast(err.message, 'error'); }
  });

  document.getElementById('awayNoShowBtn')?.addEventListener('click', async () => {
    const errBox = document.getElementById('hostActionError');
    errBox.classList.add('hidden');
    try {
      const res = await api(`/api/matches/${match.id}/complete`, { method: 'POST', body: { awayNoShow: true } });
      showToast(res.teamPenaltyTriggered ? '원정 팀 노쇼 누적 2회 — 팀 페널티 발동' : '원정 팀 노쇼(3:0 부전승) 처리 완료');
      await loadAllOverview();
      await openMatchDetail(match.id);
    } catch (err) { errBox.textContent = err.message; errBox.classList.remove('hidden'); showToast(err.message, 'error'); }
  });

  // --- Post-match Player Review & POM Events ---
  document.getElementById('reviewLoginBtn')?.addEventListener('click', () => { closeDetailModal(); openAuthModal(); });

  const toggleReviewBtn = document.getElementById('toggleReviewFormBtn');
  const reviewFormWrap = document.getElementById('reviewFormWrapper');
  toggleReviewBtn?.addEventListener('click', () => {
    if (!reviewFormWrap) return;
    const willOpen = reviewFormWrap.classList.contains('hidden');
    reviewFormWrap.classList.toggle('hidden', !willOpen);
    toggleReviewBtn.textContent = willOpen ? '작성 접기 ▴' : '+ 동료 평가 남기기';
    if (willOpen) reviewFormWrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  document.querySelectorAll('.pom-vote-action').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const errBox = document.getElementById('pomActionError');
      errBox?.classList.add('hidden');
      try {
        const res = await api(`/api/matches/${match.id}/pom`, {
          method: 'POST',
          body: { nomineeId: Number(btn.dataset.nomineeId) },
        });
        showToast(`🏆 ${res.nominee.name}님에게 오늘의 POM 투표 완료! (매너 온도 ${Number(res.nominee.mannerTemp).toFixed(1)}°C)`);
        await syncCurrentUser();
        await loadAllOverview();
        await openMatchDetail(match.id, 'reviews', { skipUserSync: true });
      } catch (err) {
        if (errBox) { errBox.textContent = err.message; errBox.classList.remove('hidden'); }
        showToast(err.message, 'error');
      }
    });
  });

  const reviewForm = document.getElementById('playerReviewForm');
  if (reviewForm) {
    let sentiment = 'GOOD';
    let skillRating = 5;
    const selectedSkill = new Set();
    const selectedManner = new Set();
    const selectedBad = new Set();

    const syncStars = () => {
      reviewForm.querySelectorAll('#reviewStarPicker .star-btn').forEach((b) => {
        b.classList.toggle('active', Number(b.dataset.star) <= skillRating);
      });
      const lbl = document.getElementById('reviewStarLabel');
      if (lbl) lbl.textContent = `${skillRating} / 5점`;
    };

    reviewForm.querySelectorAll('#reviewStarPicker .star-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        skillRating = Number(btn.dataset.star);
        syncStars();
      });
    });

    reviewForm.querySelectorAll('#sentimentToggle .sentiment-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        sentiment = btn.dataset.sentiment;
        reviewForm.querySelectorAll('#sentimentToggle .sentiment-btn').forEach((b) => b.classList.toggle('active', b === btn));
        document.getElementById('skillTagsSection')?.classList.toggle('hidden', sentiment === 'BAD');
        document.getElementById('mannerTagsSection')?.classList.toggle('hidden', sentiment === 'BAD');
        document.getElementById('badTagsSection')?.classList.toggle('hidden', sentiment !== 'BAD');
        skillRating = sentiment === 'GOOD' ? 5 : 2;
        syncStars();
      });
    });

    reviewForm.querySelectorAll('.tag-pick-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const group = chip.dataset.tagGroup;
        const code = chip.dataset.tag;
        const targetSet = group === 'skill' ? selectedSkill : group === 'manner' ? selectedManner : selectedBad;
        if (targetSet.has(code)) {
          targetSet.delete(code);
          chip.classList.remove('selected');
        } else {
          if (targetSet.size >= 3) {
            showToast('각 항목당 최대 3개까지 선택할 수 있습니다.', 'error');
            return;
          }
          targetSet.add(code);
          chip.classList.add('selected');
        }
      });
    });

    const commentInput = document.getElementById('reviewCommentInput');
    const commentCount = document.getElementById('reviewCommentCount');
    commentInput?.addEventListener('input', () => {
      if (commentCount) commentCount.textContent = `${commentInput.value.length} / 120`;
    });

    reviewForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('reviewFormError');
      errBox?.classList.add('hidden');
      const revieweeId = Number(document.getElementById('revieweeSelect')?.value);
      const comment = commentInput ? commentInput.value.trim() : '';
      const body = {
        revieweeId,
        sentiment,
        skillRating,
        skillTags: sentiment === 'GOOD' ? Array.from(selectedSkill) : [],
        mannerTags: sentiment === 'GOOD' ? Array.from(selectedManner) : Array.from(selectedBad),
        comment,
      };
      try {
        const res = await api(`/api/matches/${match.id}/reviews`, { method: 'POST', body });
        const deltaStr = `${res.tempDelta >= 0 ? '+' : ''}${Number(res.tempDelta).toFixed(1)}°C`;
        showToast(`${res.reviewee.name}님 평가 등록 완료! (매너 온도 ${deltaStr} → ${Number(res.reviewee.mannerTemp).toFixed(1)}°C)`);
        await syncCurrentUser();
        await loadAllOverview();
        if (state.view === 'mine') await loadMyParticipations();
        await openMatchDetail(match.id, 'reviews');
      } catch (err) {
        if (errBox) { errBox.textContent = err.message; errBox.classList.remove('hidden'); }
        showToast(err.message, 'error');
      }
    });
  }
}

function closeDetailModal() {
  destroyActiveLeafletMap();
  document.getElementById('detailModal').classList.add('hidden');
  state.activeMatchId = null;
  syncModalScrollLock();
}

function initDetailVenueMap(geo, titleText) {
  const container = document.getElementById('detailLeafletMap');
  if (!container || !geo) return;

  if (state.activeLeafletMap) {
    setTimeout(() => state.activeLeafletMap?.invalidateSize(), 60);
    return;
  }

  if (typeof window.L === 'undefined') {
    container.className = 'venue-map-fallback';
    container.innerHTML = `<strong>${escapeHtml(titleText || geo.name)}</strong><div class="muted num" style="margin-top:4px;">위도 ${geo.lat}, 경도 ${geo.lng} · 아래 카카오맵/네이버지도 버튼으로 바로 길찾기를 열 수 있습니다.</div>`;
    return;
  }

  try {
    const map = window.L.map(container, { scrollWheelZoom: false }).setView([geo.lat, geo.lng], 16);
    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);
    window.L.marker([geo.lat, geo.lng])
      .addTo(map)
      .bindPopup(`<strong>${escapeHtml(titleText || geo.name)}</strong><br/>${escapeHtml(geo.address || '')}`)
      .openPopup();
    state.activeLeafletMap = map;
    setTimeout(() => map.invalidateSize(), 80);
  } catch {
    container.className = 'venue-map-fallback';
    container.innerHTML = `<strong>${escapeHtml(titleText || geo.name)}</strong><div class="muted" style="margin-top:4px;">지도 타일을 불러오지 못했습니다. 아래 길찾기 버튼을 이용해주세요.</div>`;
  }
}

async function loadMatchWeatherWidget(matchId) {
  const slot = document.getElementById('detailWeatherSlot');
  if (!slot) return;
  try {
    const data = await api(`/api/matches/${matchId}/weather`);
    if (state.activeMatchId !== matchId) return;
    const currentSlot = document.getElementById('detailWeatherSlot');
    if (!currentSlot) return;

    const adv = data.advisory || { level: 'neutral', badge: '기상 안내', message: '' };
    const fc = data.forecast;
    currentSlot.className = `weather-card level-${adv.level || 'neutral'}`;

    if (fc) {
      const rainText = fc.rainProb != null ? `강수 ${fc.rainProb}%` : '';
      const windText = fc.windKmh != null ? `바람 ${fc.windKmh}km/h` : '';
      const dustText = fc.dust ? `초미세 ${fc.dust.grade}(${fc.dust.value})` : '';
      const chips = [rainText, windText, dustText]
        .filter(Boolean)
        .map((txt) => `<span class="weather-metric-chip num">${escapeHtml(txt)}</span>`)
        .join('');
      const tempStr = fc.tempC != null ? `${fc.tempC}°C` : '-';
      const feelStr = fc.apparentTempC != null ? ` (체감 ${fc.apparentTempC}°C)` : '';

      currentSlot.innerHTML = `
        <div class="weather-left">
          <span class="weather-icon" aria-hidden="true">${escapeHtml(fc.icon || '🌤️')}</span>
          <div>
            <div class="weather-headline">
              <span class="num">${escapeHtml(tempStr)} · ${escapeHtml(fc.condition)}</span>
              <span class="weather-advisory-pill">${escapeHtml(adv.badge)}</span>
            </div>
            <div class="weather-sub">${escapeHtml(adv.message)}${escapeHtml(feelStr)} · Open-Meteo${data.cached ? ' (캐시)' : ''}</div>
          </div>
        </div>
        <div class="weather-metrics">${chips}</div>
      `;
    } else {
      const icon = data.venue?.indoor ? '🏟️' : '🗓️';
      currentSlot.innerHTML = `
        <div class="weather-left">
          <span class="weather-icon" aria-hidden="true">${icon}</span>
          <div>
            <div class="weather-headline">
              <span>${data.venue?.indoor ? '실내 구장' : '기상 예보 안내'}</span>
              <span class="weather-advisory-pill">${escapeHtml(adv.badge)}</span>
            </div>
            <div class="weather-sub">${escapeHtml(adv.message)}</div>
          </div>
        </div>
      `;
    }
  } catch {
    if (state.activeMatchId !== matchId) return;
    const currentSlot = document.getElementById('detailWeatherSlot');
    if (!currentSlot) return;
    currentSlot.className = 'weather-card';
    currentSlot.innerHTML = `
      <div class="weather-left">
        <span class="weather-icon">🌤️</span>
        <div>
          <div class="weather-headline">기상 정보를 잠시 불러오지 못했습니다</div>
          <div class="weather-sub">외부 기상 연동이 지연되어도 매치 신청·운영은 정상 이용 가능합니다.</div>
        </div>
      </div>`;
  }
}

async function loadNotificationsPopover() {
  const listEl = document.getElementById('notifListBody');
  const countEl = document.getElementById('notifMetaCount');
  if (!listEl || !state.user) return;
  listEl.innerHTML = `<div class="notif-empty">알림을 불러오는 중...</div>`;
  try {
    const data = await api('/api/notifications');
    state.notifications = data.items || [];
    state.notificationsCount = data.actionableCount || 0;
    const badge = document.getElementById('notifCountBadge');
    if (badge) {
      if (state.notificationsCount > 0) {
        badge.textContent = state.notificationsCount > 9 ? '9+' : String(state.notificationsCount);
        badge.classList.remove('hidden');
      } else {
        badge.classList.add('hidden');
      }
    }
    if (countEl) countEl.textContent = `확인 필요 ${state.notificationsCount}건`;

    if (!state.notifications.length) {
      listEl.innerHTML = `<div class="notif-empty">새로운 알림이 없습니다. 매치에 참여하고 동료 평가를 남겨보세요!</div>`;
      return;
    }

    listEl.innerHTML = state.notifications
      .map((n, idx) => {
        const pillTone =
          n.type === 'UNREVIEWED_MATCH' ? 'warn' : n.type === 'AUTO_PROMOTED' || n.type === 'CHALLENGE_UPDATE' ? 'info' : '';
        return `
          <button type="button" class="notif-item" data-notif-idx="${idx}">
            <div class="notif-item-top">
              <span class="notif-type-pill ${pillTone}">${escapeHtml(n.badge || '알림')}</span>
              <span class="muted num" style="font-size:0.72rem;">${n.createdAt ? formatDateTime(n.createdAt) : ''}</span>
            </div>
            <div class="notif-item-title">${escapeHtml(n.title)}</div>
            <div class="notif-item-body">${escapeHtml(n.body)}</div>
          </button>`;
      })
      .join('');

    listEl.querySelectorAll('.notif-item[data-notif-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = state.notifications[Number(btn.dataset.notifIdx)];
        closeAllPopovers();
        if (!item) return;
        if (item.action === 'OPEN_OFFERS') {
          switchView('scout');
          openOffersInboxModal();
        } else if (item.action === 'OPEN_MATCH' && item.matchId) {
          const targetTab = item.targetTab === 'challenges' ? 'roster' : item.targetTab || null;
          openMatchDetail(item.matchId, targetTab);
        }
      });
    });
  } catch (err) {
    if (countEl) countEl.textContent = '오류';
    listEl.innerHTML = `<div class="notif-empty">${escapeHtml(err.message)}</div>`;
  }
}

async function openTeamDetailModal(teamId) {
  closeAllPopovers();
  const modal = document.getElementById('teamDetailModal');
  const body = document.getElementById('teamDetailBody');
  const titleEl = document.getElementById('teamDetailTitle');
  if (!modal || !body) return;

  titleEl.textContent = '크루 상세 불러오는 중...';
  body.innerHTML = `<p class="muted">로스터와 전적을 불러오는 중...</p>`;
  modal.classList.remove('hidden');
  syncModalScrollLock();

  try {
    const { team, members = [], minRosterRequired = 5, rosterReady = false, recentMatches = [] } = await api(`/api/teams/${teamId}`);
    titleEl.textContent = team.name;

    let actionBtn = '';
    if (state.user && state.user.role !== 'ADMIN') {
      if (team.isCaptain) actionBtn = `<span class="tag tag-dark">내가 팀장</span>`;
      else if (team.isMember) actionBtn = `<button type="button" class="btn btn-outline btn-sm" id="modalLeaveTeamBtn" data-team-id="${team.id}">크루 탈퇴</button>`;
      else actionBtn = `<button type="button" class="btn btn-dark btn-sm" id="modalJoinTeamBtn" data-team-id="${team.id}">크루 가입</button>`;
    }

    const rosterRows = members
      .map(
        (m) => `
        <div class="roster-member-row">
          <div class="roster-member-left">
            <span class="roster-pos-badge">${escapeHtml(POSITION_SHORT_LABELS[m.position] || m.position)}</span>
            <div>
              <div class="action-row" style="gap:6px;">
                <button type="button" class="player-link-btn" data-user-id="${m.userId}">${escapeHtml(m.userName)}</button>
                ${m.role === 'CAPTAIN' ? `<span class="tag tag-dark">팀장</span>` : ''}
                ${m.penaltyActive ? `<span class="tag tag-rose">제한</span>` : ''}
              </div>
              <div class="muted" style="font-size:0.76rem;">@${escapeHtml(m.username)} · ${escapeHtml(POSITION_FULL_LABELS[m.position] || m.position)}</div>
            </div>
          </div>
          <div>${renderMannerBadge(m.mannerTemp)}</div>
        </div>`
      )
      .join('');

    const recentHtml =
      recentMatches.length === 0
        ? `<p class="muted" style="margin:0;">아직 기록된 팀 대결 일정이 없습니다.</p>`
        : `<div class="stack" style="gap:8px;">${recentMatches
            .map(
              (m) => `
              <button type="button" class="roster-member-row" data-jump-match-id="${m.id}" style="width:100%;text-align:left;cursor:pointer;">
                <div>
                  <div style="font-weight:700;font-size:0.84rem;">${escapeHtml(m.title)}</div>
                  <div class="muted num" style="font-size:0.75rem;">${formatDateTime(m.startTime)} · ${escapeHtml(m.location)}</div>
                </div>
                <div class="action-row" style="gap:6px;">
                  ${m.scoreA !== null && m.scoreB !== null ? `<strong class="num">${m.scoreA} : ${m.scoreB}</strong>` : ''}
                  ${renderMatchStatusBadge(m.status, { displayStatus: m.displayStatus, recruitExpired: Boolean(m.recruitExpired) })}
                </div>
              </button>`
            )
            .join('')}</div>`;

    body.innerHTML = `
      <div class="team-modal-banner">
        <div class="action-row" style="gap:12px;">
          <div class="crest" style="--team-color:${escapeHtml(team.color)}">${escapeHtml(teamInitials(team.name))}</div>
          <div>
            <div class="action-row" style="gap:6px;">
              <strong>${escapeHtml(team.name)}</strong>
              <span class="tag tag-neutral">${SPORT_LABELS[team.sport] || team.sport} · ${SKILL_LABELS[team.skillLevel] || team.skillLevel}</span>
              ${team.penaltyActive ? `<span class="tag tag-rose">팀 페널티</span>` : ''}
            </div>
            <div class="muted num" style="margin-top:4px;font-size:0.82rem;">승점 ${team.points} PTS · ${team.wins}승 ${team.draws}무 ${team.losses}패 (승률 ${team.winRate}%)</div>
          </div>
        </div>
        <div>${actionBtn}</div>
      </div>

      ${team.description ? `<p class="subtext" style="margin:0;">${escapeHtml(team.description)}</p>` : ''}

      <div class="roster-status-bar ${rosterReady ? 'ready' : 'short'}">
        <span>${rosterReady ? '✓ 팀 대결 출전 가능 로스터 충족' : `팀 대결 최소 인원 ${minRosterRequired - members.length}명 부족`}</span>
        <span class="num">${members.length} / ${minRosterRequired}명</span>
      </div>

      <div>
        <div style="font-weight:800;font-size:0.88rem;margin-bottom:8px;">소속 로스터 (${members.length}명 · 이름 클릭 시 매너 카드)</div>
        <div class="roster-list">${rosterRows || '<p class="muted">등록된 멤버가 없습니다.</p>'}</div>
      </div>

      <div>
        <div style="font-weight:800;font-size:0.88rem;margin-bottom:8px;">최근 · 예정 팀 대결 (${recentMatches.length}건)</div>
        ${recentHtml}
      </div>
    `;

    document.getElementById('modalJoinTeamBtn')?.addEventListener('click', async () => {
      try {
        await api(`/api/teams/${team.id}/join`, { method: 'POST' });
        showToast('크루에 가입되었습니다.');
        await syncCurrentUser();
        await loadTeams();
        await openTeamDetailModal(team.id);
      } catch (err) { showToast(err.message, 'error'); }
    });
    document.getElementById('modalLeaveTeamBtn')?.addEventListener('click', async () => {
      try {
        await api(`/api/teams/${team.id}/leave`, { method: 'POST' });
        showToast('팀에서 탈퇴했습니다.');
        await syncCurrentUser();
        await loadTeams();
        await openTeamDetailModal(team.id);
      } catch (err) { showToast(err.message, 'error'); }
    });
    body.querySelectorAll('[data-jump-match-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mid = Number(btn.dataset.jumpMatchId);
        closeTeamDetailModal();
        if (mid) openMatchDetail(mid);
      });
    });
  } catch (err) {
    body.innerHTML = `<div class="alert-error">${escapeHtml(err.message)}</div>`;
  }
}

function closeTeamDetailModal() {
  document.getElementById('teamDetailModal')?.classList.add('hidden');
  syncModalScrollLock();
}

async function openPlayerReputationModal(userId) {
  const modal = document.getElementById('playerRepModal');
  const body = document.getElementById('playerRepBody');
  const titleEl = document.getElementById('playerRepTitle');
  if (!modal || !body) return;

  titleEl.textContent = '선수 매너 프로필';
  body.innerHTML = `<p class="muted">매너 평판 리포트를 불러오는 중...</p>`;
  modal.classList.remove('hidden');
  syncModalScrollLock();

  try {
    const { reputation: rep } = await api(`/api/users/${userId}/reputation`);
    titleEl.textContent = `${rep.name} 선수 매너 카드`;

    const pct = Math.max(0, Math.min(100, ((Number(rep.mannerTemp) - 25) / 25) * 100));
    const tagsHtml =
      rep.topTags && rep.topTags.length > 0
        ? `<div class="tag-row">${rep.topTags
            .map((t) => `<span class="praise-chip ${t.category === 'SKILL' ? 'skill' : ''}">${escapeHtml(t.label)} <strong class="num">${t.count}</strong></span>`)
            .join('')}</div>`
        : `<p class="muted" style="margin:0;">아직 집계된 칭찬 태그가 없습니다.</p>`;

    const commentsHtml =
      rep.recentReviews && rep.recentReviews.length > 0
        ? `<div class="stack" style="gap:8px;">${rep.recentReviews
            .slice(0, 4)
            .map(
              (r) => `
              <div class="review-card ${r.sentiment === 'BAD' ? 'bad' : ''}" style="padding:11px 13px;">
                <div class="review-card-top" style="margin-bottom:4px;">
                  <span class="muted" style="font-size:0.76rem;">${escapeHtml(r.matchTitle || '완료 매치')} · ${escapeHtml(r.reviewerName)}</span>
                  ${renderStarsHtml(r.skillRating)}
                </div>
                <div style="font-size:0.84rem;color:var(--ink);">${r.comment ? `“${escapeHtml(r.comment)}”` : (r.mannerTags || []).concat(r.skillTags || []).map((c) => REVIEW_TAG_LABELS[c] || c).join(' · ')}</div>
              </div>`
            )
            .join('')}</div>`
        : `<p class="muted" style="margin:0;">아직 받은 한 줄 코멘트가 없습니다.</p>`;

    body.innerHTML = `
      <div class="rep-modal-hero">
        <div>
          <div class="action-row" style="gap:8px;">
            <strong style="font-size:1.12rem;">${escapeHtml(rep.name)}</strong>
            <span class="muted">@${escapeHtml(rep.username)}</span>
            ${rep.penaltyActive ? `<span class="tag tag-rose">페널티 제한</span>` : ''}
          </div>
          <div class="muted" style="margin-top:4px;font-size:0.82rem;">
            ${escapeHtml(rep.role || 'PLAYER')} · 주 포지션 ${escapeHtml(POSITION_FULL_LABELS[rep.position] || rep.position || '전체')}
          </div>
        </div>
        <div class="rep-modal-temp">
          <div class="rep-modal-temp-val num">${Number(rep.mannerTemp).toFixed(1)}°C</div>
          <div style="margin-top:2px;">${renderMannerBadge(rep.mannerTemp)}</div>
        </div>
      </div>

      <div class="temp-gauge-track" aria-label="매너 온도 게이지">
        <div class="temp-gauge-fill" style="width:${pct.toFixed(1)}%"></div>
      </div>

      <div class="rep-mini-stats">
        <div class="rep-mini-stat">
          <span>출석률</span>
          <strong class="num">${rep.attendanceRate != null ? `${rep.attendanceRate}%` : '-'}</strong>
        </div>
        <div class="rep-mini-stat">
          <span>POM 수상</span>
          <strong class="num">🏆 ${rep.pomCount || 0}회</strong>
        </div>
        <div class="rep-mini-stat">
          <span>평균 실력</span>
          <strong class="num">${rep.avgSkillRating != null ? `★ ${rep.avgSkillRating}` : '-'}</strong>
        </div>
        <div class="rep-mini-stat">
          <span>노쇼 이력</span>
          <strong class="num">${rep.noShowCount || 0}회</strong>
        </div>
      </div>

      <div>
        <div style="font-weight:800;font-size:0.86rem;margin-bottom:8px;">많이 받은 칭찬 태그</div>
        ${tagsHtml}
      </div>

      <div>
        <div style="font-weight:800;font-size:0.86rem;margin-bottom:8px;">최근 동료 한 줄 코멘트 (${rep.reviewCount || 0}건)</div>
        ${commentsHtml}
      </div>
    `;
  } catch (err) {
    body.innerHTML = `<div class="alert-error">${escapeHtml(err.message)}</div>`;
  }
}

function closePlayerRepModal() {
  document.getElementById('playerRepModal')?.classList.add('hidden');
  syncModalScrollLock();
}

/* =================================================
   FA MERCENARY SCOUT MARKET & OFFERS
================================================= */
async function loadScoutView() {
  const params = new URLSearchParams();
  if (state.scoutFilters.sport) params.set('sport', state.scoutFilters.sport);
  if (state.scoutFilters.position) params.set('position', state.scoutFilters.position);
  if (state.scoutFilters.search) params.set('search', state.scoutFilters.search);
  const query = params.toString() ? `?${params.toString()}` : '';

  try {
    const { profiles, myProfile } = await api(`/api/profiles${query}`);
    state.profiles = profiles;
    if (state.user) state.myProfile = myProfile;
    renderScoutProfiles(profiles);
    populateMyProfileForm();
    await loadScoutOffers();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function renderScoutProfiles(profiles) {
  const grid = document.getElementById('scoutProfilesGrid');
  if (!profiles.length) {
    grid.innerHTML = `<div class="empty-state">조건에 맞는 공개 용병 이력서가 없습니다.</div>`;
    return;
  }

  const canScoutAny =
    state.user && (state.user.role === 'HOST' || state.user.role === 'ADMIN' || getCaptainTeams().length > 0);

  grid.innerHTML = profiles
    .map((p) => {
      const isMine = state.user && state.user.id === p.userId;
      const mannerTag = p.penaltyActive
        ? `<span class="tag tag-rose">페널티 제한</span>`
        : renderMannerBadge(p.mannerTemp);
      const topTagsHtml =
        p.topTags && p.topTags.length > 0
          ? `<div class="profile-tags-mini">${p.topTags
              .slice(0, 2)
              .map((t) => `<span class="praise-chip ${t.category === 'SKILL' ? 'skill' : ''}">${escapeHtml(t.label)}</span>`)
              .join('')}</div>`
          : '';

      let footerAction = `<span class="muted">호스트·팀장 로그인 시 제안 가능</span>`;
      if (isMine) {
        footerAction = `<span class="muted" style="font-weight:700;">내 공개 이력서</span>`;
      } else if (canScoutAny && !p.penaltyActive) {
        footerAction = `<button class="btn btn-dark btn-sm open-scout-btn" data-profile-id="${p.id}">스카우트 제안</button>`;
      }

      return `
        <article class="profile-card">
          <div class="profile-card-top">
            <div class="profile-ident">
              <div class="pos-badge pos-${escapeHtml(p.position)}">${escapeHtml(POSITION_SHORT_LABELS[p.position] || p.position)}</div>
              <div>
                <div style="font-weight:800;font-size:1.02rem;"><button type="button" class="player-link-btn" data-user-id="${p.userId}">${escapeHtml(p.userName)}</button> <span class="muted" style="font-weight:500;font-size:0.82rem;">@${escapeHtml(p.username)}</span></div>
                <div class="card-meta-clean">${SPORT_LABELS[p.sport] || p.sport} · ${POSITION_FULL_LABELS[p.position] || p.position} · ${SKILL_LABELS[p.skillLevel] || p.skillLevel} · ${formatFootForSport(p.sport, p.preferredFoot)}</div>
              </div>
            </div>
            ${mannerTag}
          </div>

          <div class="muted num" style="font-size:0.82rem;">
            출석 ${p.attendedCount}회${p.avgSkillRating ? ` · ★ ${p.avgSkillRating}` : ''}${p.pomCount > 0 ? ` · 🏆 POM ${p.pomCount}회` : ''} · ${escapeHtml(p.region)} · ${escapeHtml(p.availableTime)}
          </div>

          <p class="profile-bio">${escapeHtml(p.bio)}</p>
          ${topTagsHtml}

          <div class="profile-foot">
            <span class="muted num">업데이트 ${formatDateTime(p.updatedAt)}</span>
            ${footerAction}
          </div>
        </article>
      `;
    })
    .join('');

  grid.querySelectorAll('.open-scout-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const profile = state.profiles.find((x) => x.id === Number(btn.dataset.profileId));
      if (profile) openScoutModal(profile);
    });
  });
}

function populateMyProfileForm() {
  const form = document.getElementById('profileForm');
  const statusTag = document.getElementById('myProfileStatusTag');
  const toggleBtn = document.getElementById('toggleProfileStatusBtn');
  if (!form) return;

  const p = state.myProfile;
  if (!state.user) {
    form.reset();
    renderPositionSelectOptions(form.position, form.sport.value, 'ALL');
    syncProfileFootBySport(form.sport.value, 'RIGHT');
    statusTag.className = 'tag tag-neutral';
    statusTag.textContent = '로그인 필요';
    toggleBtn.classList.add('hidden');
    return;
  }

  if (!p) {
    form.reset();
    renderPositionSelectOptions(form.position, form.sport.value, 'ALL');
    syncProfileFootBySport(form.sport.value, 'RIGHT');
    statusTag.className = 'tag tag-neutral';
    statusTag.textContent = '미등록';
    toggleBtn.classList.add('hidden');
    return;
  }

  statusTag.className = p.status === 'OPEN' ? 'tag tag-green' : 'tag tag-amber';
  statusTag.textContent = p.status === 'OPEN' ? '공개 중 (OPEN)' : '일시중지 (PAUSED)';
  toggleBtn.classList.remove('hidden');
  toggleBtn.textContent = p.status === 'OPEN' ? '일시중지' : '다시 공개';
  toggleBtn.dataset.nextStatus = p.status === 'OPEN' ? 'PAUSED' : 'OPEN';

  form.sport.value = p.sport;
  renderPositionSelectOptions(form.position, p.sport, p.position);
  syncProfileFootBySport(p.sport, p.preferredFoot);
  form.skillLevel.value = p.skillLevel;
  form.region.value = p.region;
  form.availableTime.value = p.availableTime;
  form.bio.value = p.bio;
}

async function loadScoutOffers() {
  const wrap = document.getElementById('scoutOffersList');
  if (!wrap) return;
  if (!state.user) {
    wrap.innerHTML = `<p class="subtext" style="margin:0;">로그인하면 받은 스카우트 제안과 보낸 제안을 확인할 수 있습니다.</p>`;
    return;
  }

  const endpoint = state.offerTab === 'received' ? '/api/scout-offers/received' : '/api/scout-offers/sent';
  try {
    const { offers } = await api(endpoint);
    if (!offers.length) {
      wrap.innerHTML = `<p class="subtext" style="margin:0;">${state.offerTab === 'received' ? '도착한 스카우트 제안이 없습니다.' : '보낸 스카우트 제안이 없습니다.'}</p>`;
      return;
    }

    wrap.innerHTML = offers
      .map((o) => {
        const isMatch = o.offerType === 'MATCH_INVITE';
        const targetLabel = isMatch
          ? `매치 초대: ${escapeHtml(o.targetMatchTitle)} (${formatDateTime(o.targetMatchStartTime)})`
          : `팀 영입: ${escapeHtml(o.targetTeamName)}`;

        const actionBtns =
          state.offerTab === 'received' && o.status === 'PENDING'
            ? `<div class="action-row">
                <button class="btn btn-green btn-sm accept-offer-btn" data-offer-id="${o.id}">수락 (${isMatch ? '매치 자동 확정' : '팀 자동 합류'})</button>
                <button class="btn btn-danger btn-sm decline-offer-btn" data-offer-id="${o.id}">거절</button>
              </div>`
            : state.offerTab === 'sent' && o.status === 'PENDING'
              ? `<div class="action-row"><button class="btn btn-outline btn-sm cancel-offer-btn" data-offer-id="${o.id}">제안 철회</button></div>`
              : '';

        return `
          <div class="offer-item ${o.status === 'PENDING' ? 'pending' : ''}">
            <div class="meta-split">
              <span class="tag ${isMatch ? 'tag-blue' : 'tag-dark'}">${isMatch ? '용병 매치 초대' : '팀 영입 제안'}</span>
              <span class="tag tag-${o.status === 'DECLINED' ? 'REJECTED' : o.status}">${OFFER_STATUS_LABELS[o.status] || o.status}</span>
            </div>
            <div><strong>${targetLabel}</strong></div>
            <div class="muted">${state.offerTab === 'received' ? `보낸 사람: ${escapeHtml(o.senderName)}` : `대상 선수: ${escapeHtml(o.targetUserName)}`}</div>
            <div style="color:var(--ink);">“${escapeHtml(o.message)}”</div>
            ${actionBtns}
          </div>
        `;
      })
      .join('');

    wrap.querySelectorAll('.accept-offer-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const res = await api(`/api/scout-offers/${btn.dataset.offerId}/accept`, { method: 'POST' });
          showToast(
            res.participation
              ? `초대 수락 완료! "${res.match.title}" 매치에 자동 확정되었습니다.`
              : `영입 제안 수락 완료! "${res.team.name}" 팀 멤버로 합류했습니다.`
          );
          await syncCurrentUser();
          await loadAllOverview();
          await loadScoutView();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });

    wrap.querySelectorAll('.decline-offer-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await api(`/api/scout-offers/${btn.dataset.offerId}/decline`, { method: 'POST' });
          showToast('스카우트 제안을 거절했습니다.');
          await syncCurrentUser();
          await loadScoutOffers();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });

    wrap.querySelectorAll('.cancel-offer-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await api(`/api/scout-offers/${btn.dataset.offerId}/cancel`, { method: 'POST' });
          showToast('보낸 스카우트 제안을 철회했습니다.');
          await loadScoutOffers();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });
  } catch (err) {
    wrap.innerHTML = `<div class="alert-error">${escapeHtml(err.message)}</div>`;
  }
}

function setScoutOfferType(type) {
  document.getElementById('scoutOfferTypeInput').value = type;
  document.querySelectorAll('#scoutTypeSwitch .seg-item').forEach((b) => {
    b.classList.toggle('active', b.dataset.offerType === type);
  });
  document.getElementById('scoutMatchField').classList.toggle('hidden', type !== 'MATCH_INVITE');
  document.getElementById('scoutTeamField').classList.toggle('hidden', type !== 'TEAM_INVITE');
}

function openScoutModal(profile) {
  document.getElementById('scoutProfileIdInput').value = profile.id;
  document.getElementById('scoutTargetSummary').innerHTML =
    `대상 선수: <strong>${escapeHtml(profile.userName)}</strong> (${SPORT_LABELS[profile.sport]} · ${profile.position} · ${escapeHtml(profile.region)})`;
  document.getElementById('scoutOfferError').classList.add('hidden');

  const myOpenMatches = state.allMatches.filter(
    (m) => m.matchType === 'MERCENARY' && m.status === 'RECRUITING' && !m.recruitExpired && (state.user.role === 'ADMIN' || m.hostId === state.user.id)
  );
  const myCapTeams = getCaptainTeams();

  document.getElementById('scoutMatchSelect').innerHTML =
    myOpenMatches.length === 0
      ? `<option value="">모집 중인 내 용병 매치가 없습니다</option>`
      : myOpenMatches.map((m) => `<option value="${m.id}">${escapeHtml(m.title)} (${formatDateTime(m.startTime)})</option>`).join('');

  document.getElementById('scoutTeamSelect').innerHTML =
    myCapTeams.length === 0
      ? `<option value="">내가 팀장인 팀이 없습니다</option>`
      : myCapTeams.map((t) => `<option value="${t.id}">${escapeHtml(t.name)} (${t.wins}승 ${t.draws}무 ${t.losses}패)</option>`).join('');

  setScoutOfferType(myOpenMatches.length > 0 ? 'MATCH_INVITE' : 'TEAM_INVITE');
  document.getElementById('scoutModal').classList.remove('hidden');
  syncModalScrollLock();
}

function closeScoutModal() {
  document.getElementById('scoutModal').classList.add('hidden');
  syncModalScrollLock();
}

/* =================================================
   TEAMS, MY SCHEDULE & ADMIN
================================================= */
async function loadTeams() {
  const wrap = document.getElementById('teamsLeaderboard');
  wrap.innerHTML = `<p class="muted">순위를 불러오는 중...</p>`;
  try {
    const { teams } = await api('/api/teams');
    state.teams = teams;
    const statTeamsEl = document.getElementById('statTeams');
    if (statTeamsEl) statTeamsEl.textContent = `${teams.length}`;

    wrap.innerHTML =
      teams.length === 0
        ? `<div class="empty-state">등록된 팀이 없습니다.</div>`
        : teams
            .map((t, idx) => {
              const rank = idx + 1;
              let actionBtn = '';
              if (!state.user) actionBtn = `<span class="muted">로그인 필요</span>`;
              else if (state.user.role === 'ADMIN') actionBtn = `<span class="muted">관리자</span>`;
              else if (t.isCaptain) actionBtn = `<span class="tag tag-dark">내 팀장</span>`;
              else if (t.isMember) actionBtn = `<button class="btn btn-outline btn-sm leave-team-btn" data-team-id="${t.id}">탈퇴</button>`;
              else actionBtn = `<button class="btn btn-dark btn-sm join-team-btn" data-team-id="${t.id}">가입</button>`;

              const minReq = MIN_TEAM_MEMBERS[t.sport] || 5;
              const rosterNote = t.memberCount >= minReq
                ? `멤버 ${t.memberCount}명 · 대결 가능`
                : `멤버 ${t.memberCount}/${minReq}명 · ${minReq - t.memberCount}명 부족`;
              return `
                <div class="team-row clickable ${state.highlightTeamId === t.id ? 'team-highlight' : ''}" data-team-row-id="${t.id}" title="${escapeHtml(t.name)} 로스터 상세 보기">
                  <div class="team-row-left">
                    <div class="rank-num ${rank === 1 ? 'rank-1' : ''}">${rank}</div>
                    <div class="crest" style="--team-color:${escapeHtml(t.color)}">${escapeHtml(teamInitials(t.name))}</div>
                    <div>
                      <div class="action-row" style="gap:8px;">
                        <strong>${escapeHtml(t.name)}</strong>
                        ${t.penaltyActive ? `<span class="tag tag-rose">페널티 (노쇼 ${t.noShowCount})</span>` : ''}
                      </div>
                      <div class="muted" style="margin-top:3px;">${SPORT_LABELS[t.sport] || t.sport} · ${SKILL_LABELS[t.skillLevel] || t.skillLevel} · 팀장 ${escapeHtml(t.captainName)} · ${rosterNote}${t.description ? ` · ${escapeHtml(t.description)}` : ''}</div>
                    </div>
                  </div>
                  <div class="team-right">
                    <div class="pts-wrap">
                      <div class="pts-val">${t.points} PTS</div>
                      <div class="muted num">${t.wins}승 ${t.draws}무 ${t.losses}패 (${t.winRate}%)</div>
                    </div>
                    <div>${actionBtn}</div>
                  </div>
                </div>`;
            })
            .join('');

    wrap.querySelectorAll('.team-row[data-team-row-id]').forEach((row) => {
      row.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        const tid = Number(row.dataset.teamRowId);
        if (tid) openTeamDetailModal(tid);
      });
    });

    wrap.querySelectorAll('.join-team-btn').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        try { await api(`/api/teams/${btn.dataset.teamId}/join`, { method: 'POST' }); showToast('크루에 가입되었습니다.'); await syncCurrentUser(); await loadTeams(); } catch (err) { showToast(err.message, 'error'); }
      });
    });
    wrap.querySelectorAll('.leave-team-btn').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        try { await api(`/api/teams/${btn.dataset.teamId}/leave`, { method: 'POST' }); showToast('팀에서 탈퇴했습니다.'); await syncCurrentUser(); await loadTeams(); } catch (err) { showToast(err.message, 'error'); }
      });
    });

    if (state.highlightTeamId) {
      const targetRow = wrap.querySelector(`.team-row[data-team-row-id="${state.highlightTeamId}"]`);
      if (targetRow) targetRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => { state.highlightTeamId = null; }, 2500);
    }
  } catch (err) {
    wrap.innerHTML = `<div class="alert-error">${escapeHtml(err.message)}</div>`;
  }
}

function renderMyReputationCard() {
  const host = document.getElementById('myReputationCard');
  if (!host) return;
  const rep = state.myReputation;
  if (!state.user || !rep) {
    host.innerHTML = '';
    return;
  }
  const tone = mannerToneClass(rep.mannerTemp);
  const pct = Math.max(4, Math.min(100, Number(rep.mannerTemp)));
  const tagsHtml =
    rep.topTags && rep.topTags.length > 0
      ? `<div class="tag-row">${rep.topTags
          .map(
            (t) =>
              `<span class="praise-chip ${t.category === 'SKILL' ? 'skill' : ''}">${escapeHtml(t.label)} <strong class="num">×${t.count}</strong></span>`
          )
          .join('')}</div>`
      : `<p class="muted" style="margin:0;">완료된 경기에 출석하고 동료 평가를 받으면 대표 칭찬 태그가 쌓입니다.</p>`;

  const commentsHtml =
    rep.recentReviews && rep.recentReviews.length > 0
      ? `<div class="stack">${rep.recentReviews
          .slice(0, 3)
          .map(
            (r) => `
              <div class="review-comment-bubble" style="${r.sentiment === 'BAD' ? 'border-left-color:var(--rose);background:#fff1f2;' : ''}">
                <div style="font-weight:700;font-size:0.8rem;margin-bottom:3px;color:var(--ink-secondary);">
                  ${escapeHtml(r.matchTitle || '완료된 매치')} · ${escapeHtml(r.reviewerName)} · ${renderStarsHtml(r.skillRating)}
                </div>
                <div>${r.comment ? `“${escapeHtml(r.comment)}”` : (r.mannerTags || []).concat(r.skillTags || []).map((c) => REVIEW_TAG_LABELS[c] || c).join(' · ')}</div>
              </div>`
          )
          .join('')}</div>`
      : `<p class="muted" style="margin:0;">아직 받은 한 줄 코멘트가 없습니다. 완료된 매치에서 동료들과 서로 평가를 주고받아보세요!</p>`;

  host.innerHTML = `
    <div class="reputation-card">
      <div class="rep-top">
        <div class="rep-temp-block">
          <div class="rep-temp-head">
            <span class="rep-temp-value ${tone} num">${Number(rep.mannerTemp).toFixed(1)}°C</span>
            <span class="manner-pill ${tone}">${escapeHtml(rep.mannerGrade?.label || '기본 매너')}</span>
            <span class="muted">시작 온도 36.5°C</span>
          </div>
          <div class="rep-temp-bar-wrap" title="매너 온도 ${Number(rep.mannerTemp).toFixed(1)}°C">
            <div class="rep-temp-fill ${tone}" style="width:${pct}%"></div>
            <div class="rep-temp-base" title="기본 온도 36.5°C"></div>
          </div>
          <div class="rep-temp-scale num"><span>0°C</span><span>기본 36.5°C</span><span>99.9°C</span></div>
        </div>
        <div class="rep-stats-grid">
          <div class="rep-stat-box"><span class="rep-stat-label">출석 완료</span><span class="rep-stat-num num">${rep.attendedCount}경기</span></div>
          <div class="rep-stat-box"><span class="rep-stat-label">출석률</span><span class="rep-stat-num num">${rep.attendanceRate}%</span></div>
          <div class="rep-stat-box"><span class="rep-stat-label">🏆 POM 득표</span><span class="rep-stat-num num">${rep.pomCount}표</span></div>
          <div class="rep-stat-box"><span class="rep-stat-label">실력 평점</span><span class="rep-stat-num num">${rep.avgSkillRating ? `★ ${rep.avgSkillRating}` : '-'}</span></div>
        </div>
      </div>
      <div class="rep-body-grid">
        <div class="rep-subbox">
          <h4>받은 실력 · 매너 칭찬 태그 TOP</h4>
          ${tagsHtml}
        </div>
        <div class="rep-subbox">
          <h4>최근 받은 한 줄 코멘트 (${rep.reviewCount}건)</h4>
          ${commentsHtml}
        </div>
      </div>
    </div>
  `;
}

function setMineSubTab(tabName) {
  state.mineSubTab = tabName === 'report' ? 'report' : 'schedule';
  document.querySelectorAll('#mineSubTabs .mode-pill').forEach((b) => {
    b.classList.toggle('active', b.dataset.mineTab === state.mineSubTab);
  });
  document.getElementById('mineSchedulePane')?.classList.toggle('hidden', state.mineSubTab !== 'schedule');
  document.getElementById('mineReportPane')?.classList.toggle('hidden', state.mineSubTab !== 'report');
}

function classifyScheduleItem(item) {
  const cancelled =
    item.matchStatus === 'CANCELLED' ||
    ['CANCELLED', 'LATE_CANCELLED', 'MATCH_CANCELLED', 'NO_SHOW'].includes(item.participationStatus);
  if (cancelled) {
    const label =
      item.participationStatus === 'NO_SHOW'
        ? '노쇼'
        : item.participationStatus === 'LATE_CANCELLED'
          ? '직전 취소'
          : item.participationStatus === 'CANCELLED'
            ? '본인 취소'
            : '경기 취소';
    const badgeClass =
      item.participationStatus === 'LATE_CANCELLED' ? 'tag-LATE_CANCELLED' : 'tag-CANCELLED';
    return { tone: 'muted', badgeText: label, badgeClass, isUpcoming: false, isCompleted: false };
  }
  if (item.matchStatus === 'COMPLETED') {
    const label =
      item.relation === 'HOST'
        ? '호스트 완료'
        : item.relation === 'TEAM_BATTLE'
          ? '팀 대결 완료'
          : '출석 완료';
    return { tone: 'done', badgeText: label, badgeClass: 'tag-COMPLETED', isUpcoming: false, isCompleted: true };
  }
  if (item.relation === 'TEAM_BATTLE') {
    return {
      tone: 'battle',
      badgeText: item.challengePending ? '대결 신청 대기' : '팀 대결',
      badgeClass: item.challengePending ? 'tag-amber' : 'tag-dark',
      isUpcoming: true,
      isCompleted: false,
    };
  }
  if (item.relation === 'HOST') {
    return { tone: 'battle', badgeText: '호스트 운영', badgeClass: 'tag-blue', isUpcoming: true, isCompleted: false };
  }
  if (item.participationStatus === 'WAITLISTED') {
    return { tone: 'waitlist', badgeText: '대기열', badgeClass: 'tag-WAITLISTED', isUpcoming: true, isCompleted: false };
  }
  return { tone: 'confirmed', badgeText: '참가 확정', badgeClass: 'tag-CONFIRMED', isUpcoming: true, isCompleted: false };
}

function getFilteredScheduleItems() {
  return (state.myScheduleItems || []).filter((item) => {
    const info = classifyScheduleItem(item);
    if (state.mineFilter === 'upcoming') return info.isUpcoming;
    if (state.mineFilter === 'completed') return info.isCompleted;
    return true;
  });
}

function pickInitialCalendarMonth(items) {
  const upcoming = items.find((i) => classifyScheduleItem(i).isUpcoming && i.startTime);
  const anchor = upcoming || items.find((i) => i.startTime);
  if (anchor) {
    const [y, m] = anchor.startTime.slice(0, 7).split('-').map(Number);
    if (y && m) return { year: y, month: m - 1 };
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() };
}

function formatScheduleSubtitle(item, { omitStatus = false } = {}) {
  const sport = SPORT_LABELS[item.sport] || item.sport;
  const statusText = getDisplayStatusLabel(item.matchStatus, {
    displayStatus: item.displayStatus,
    recruitExpired: Boolean(item.recruitExpired),
  });
  const suffix = omitStatus ? '' : ` · ${statusText}`;
  if (item.relation === 'HOST') {
    const extra = item.matchType === 'TEAM_BATTLE' ? '홈 팀 대결 운영' : `확정 ${item.confirmedCount ?? 0}/${item.maxPlayers ?? '-'}명`;
    return `${sport} · ${extra}${suffix}`;
  }
  if (item.relation === 'TEAM_BATTLE') {
    return `${sport} · ${item.teamRoleLabel || '팀 대결'}${suffix}`;
  }
  const teamTxt = item.team ? ` · ${item.team === 'A' ? 'RED 팀' : 'BLUE 팀'}` : '';
  return `${sport}${teamTxt} · 포지션 ${POSITION_SHORT_LABELS[item.position] || item.position || 'ALL'}${suffix}`;
}

function renderScheduleCardHtml(item, compact = false) {
  const info = classifyScheduleItem(item);
  const itemDisplayStatus = resolveDisplayStatus(item.matchStatus, {
    displayStatus: item.displayStatus,
    recruitExpired: Boolean(item.recruitExpired),
  });
  const showMatchSubBadge = ['RECRUIT_EXPIRED', 'IN_PROGRESS', 'AWAITING_RESULT'].includes(itemDisplayStatus);
  const matchSubBadgeHtml = showMatchSubBadge
    ? renderMatchStatusBadge(item.matchStatus, { displayStatus: itemDisplayStatus })
    : '';
  const statusLabel = getDisplayStatusLabel(item.matchStatus, {
    displayStatus: itemDisplayStatus,
    recruitExpired: Boolean(item.recruitExpired),
  });
  const omitSubtitleStatus = showMatchSubBadge || statusLabel === info.badgeText;
  const subtitleText = formatScheduleSubtitle(item, { omitStatus: omitSubtitleStatus });

  const cancelPolicy = item.cancelPolicy || 'NOT_ALLOWED';
  const canCancel = item.relation === 'PARTICIPANT' && cancelPolicy !== 'NOT_ALLOWED';
  const cancelBtnHtml = canCancel
    ? `<button class="btn ${cancelPolicy === 'LATE' ? 'btn-warn' : 'btn-danger'} btn-sm mine-cancel-btn" data-part-id="${item.participationId}" data-cancel-policy="${cancelPolicy}" data-part-status="${item.participationStatus}">${cancelPolicy === 'LATE' ? '직전 취소' : '취소'}</button>`
    : '';
  const reviewBtnLabel = item.unreviewedCount > 0 ? `★ 평가 남기기 (${item.unreviewedCount})` : '★ 평가 · POM';
  const timeStr = `${formatDateTime(item.startTime)} ~ ${(item.endTime || '').slice(11, 16)}`;

  if (compact) {
    return `
      <div class="agenda-item">
        <div class="agenda-top">
          <div class="tag-row">
            <span class="tag ${info.badgeClass}">${info.badgeText}</span>
            ${matchSubBadgeHtml}
          </div>
          <span class="muted num" style="font-size:0.78rem;">${(item.startTime || '').slice(5, 10)} · ${(item.startTime || '').slice(11, 16)}~${(item.endTime || '').slice(11, 16)}</span>
        </div>
        <div class="agenda-title">${escapeHtml(item.title)}</div>
        <div class="agenda-meta">${escapeHtml(subtitleText)}</div>
        <div class="agenda-meta">${escapeHtml(item.location)}${item.scoreA !== null && item.scoreA !== undefined ? ` · 최종 ${item.scoreA}:${item.scoreB}` : ''}</div>
        <div class="action-row" style="margin-top:2px;">
          ${item.canReview ? `<button class="btn btn-green btn-sm open-review-btn" data-match-id="${item.matchId}">${reviewBtnLabel}</button>` : ''}
          <button class="btn btn-outline btn-sm open-detail-btn" data-match-id="${item.matchId}">상세 보기</button>
          ${cancelBtnHtml}
        </div>
      </div>`;
  }

  return `
    <div class="mine-item">
      <div>
        <div class="action-row" style="gap:8px;margin-bottom:5px;">
          <span class="tag ${info.badgeClass}">${info.badgeText}</span>
          ${matchSubBadgeHtml}
          <span class="muted">${escapeHtml(subtitleText)}</span>
        </div>
        <strong>${escapeHtml(item.title)}</strong>
        <div class="muted num">${timeStr} · ${escapeHtml(item.location)}${item.scoreA !== null && item.scoreA !== undefined ? ` · 최종 ${item.scoreA}:${item.scoreB}` : ''}</div>
      </div>
      <div class="action-row">
        ${item.canReview ? `<button class="btn btn-green btn-sm open-review-btn" data-match-id="${item.matchId}">${reviewBtnLabel}</button>` : ''}
        <button class="btn btn-outline btn-sm open-detail-btn" data-match-id="${item.matchId}">상세 보기</button>
        ${cancelBtnHtml}
      </div>
    </div>`;
}

function bindScheduleCardActions(container) {
  if (!container) return;
  container.querySelectorAll('.open-review-btn').forEach((btn) => {
    btn.addEventListener('click', () => openMatchDetail(Number(btn.dataset.matchId), 'reviews'));
  });
  container.querySelectorAll('.open-detail-btn').forEach((btn) => {
    btn.addEventListener('click', () => openMatchDetail(Number(btn.dataset.matchId)));
  });
  container.querySelectorAll('.mine-cancel-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const confirmed = await confirmParticipationCancel(btn.dataset.cancelPolicy, btn.dataset.partStatus);
      if (!confirmed) return;
      try {
        const res = await api(`/api/participations/${btn.dataset.partId}/cancel`, { method: 'POST' });
        showToast(formatCancelSuccessToast(res));
        await syncCurrentUser();
        await loadMyParticipations();
        await loadAllOverview();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

function renderMyScheduleView() {
  const calWrap = document.getElementById('mineCalendarWrap');
  const listWrap = document.getElementById('mineListWrap');
  if (!calWrap || !listWrap) return;

  const filtered = getFilteredScheduleItems();
  calWrap.classList.toggle('hidden', state.mineMode !== 'calendar');
  listWrap.classList.toggle('hidden', state.mineMode !== 'list');

  // --- List View ---
  const listEl = document.getElementById('mineList');
  if (listEl) {
    listEl.innerHTML =
      filtered.length === 0
        ? `<div class="empty-state">조건에 맞는 일정이 없습니다.</div>`
        : filtered.map((item) => renderScheduleCardHtml(item, false)).join('');
    bindScheduleCardActions(listEl);
  }

  // --- Calendar View ---
  if (state.calYear === null || state.calMonth === null) {
    const initYM = pickInitialCalendarMonth(state.myScheduleItems);
    state.calYear = initYM.year;
    state.calMonth = initYM.month;
  }

  const year = state.calYear;
  const month = state.calMonth; // 0-indexed
  const ymPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const titleEl = document.getElementById('calMonthTitle');
  if (titleEl) titleEl.textContent = `${year}년 ${month + 1}월`;

  // Group filtered items by YYYY-MM-DD
  const byDate = new Map();
  for (const item of filtered) {
    const key = (item.startTime || '').slice(0, 10);
    if (!key) continue;
    if (!byDate.has(key)) byDate.set(key, []);
    byDate.get(key).push(item);
  }

  const firstDay = new Date(year, month, 1);
  const startDow = firstDay.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const totalCells = Math.ceil((startDow + daysInMonth) / 7) * 7;

  const cellsHtml = [];
  for (let i = 0; i < totalCells; i += 1) {
    const cellDate = new Date(year, month, i - startDow + 1);
    const cy = cellDate.getFullYear();
    const cm = cellDate.getMonth();
    const cd = cellDate.getDate();
    const dow = cellDate.getDay();
    const dateKey = `${cy}-${String(cm + 1).padStart(2, '0')}-${String(cd).padStart(2, '0')}`;
    const isOtherMonth = cm !== month;
    const dayItems = byDate.get(dateKey) || [];
    const isSelected = state.calSelectedDate === dateKey;

    const chipsHtml = dayItems
      .slice(0, 2)
      .map((item) => {
        const info = classifyScheduleItem(item);
        const hhmm = (item.startTime || '').slice(11, 16);
        const shortSport = SPORT_LABELS[item.sport] || item.sport;
        const prefix = item.relation === 'TEAM_BATTLE' ? '대결' : shortSport;
        return `<span class="cal-ev-chip cal-ev-${info.tone} num">${hhmm} ${prefix}</span>`;
      })
      .join('');
    const moreHtml = dayItems.length > 2 ? `<span class="cal-ev-more">+${dayItems.length - 2}건</span>` : '';

    cellsHtml.push(`
      <button type="button" class="cal-cell ${isOtherMonth ? 'other-month' : ''} ${dayItems.length > 0 ? 'has-events' : ''} ${isSelected ? 'selected' : ''} ${dow === 0 ? 'is-sun' : ''} ${dow === 6 ? 'is-sat' : ''}" data-cal-date="${dateKey}">
        <span class="cal-day-num num">
          <span>${cd}</span>
          ${dayItems.length > 0 ? `<span class="cal-day-count">${dayItems.length}</span>` : ''}
        </span>
        <span class="cal-events-stack">${chipsHtml}${moreHtml}</span>
      </button>
    `);
  }

  const gridEl = document.getElementById('calGrid');
  if (gridEl) {
    gridEl.innerHTML = cellsHtml.join('');
    gridEl.querySelectorAll('.cal-cell').forEach((cell) => {
      cell.addEventListener('click', () => {
        const clicked = cell.dataset.calDate;
        // If clicked a day in adjacent month, switch calendar month too
        const [cy, cm] = clicked.split('-').map(Number);
        if (cy !== state.calYear || cm - 1 !== state.calMonth) {
          state.calYear = cy;
          state.calMonth = cm - 1;
          state.calSelectedDate = clicked;
        } else {
          state.calSelectedDate = state.calSelectedDate === clicked ? '' : clicked;
        }
        renderMyScheduleView();
      });
    });
  }

  // --- Right Agenda Panel ---
  const agendaTitle = document.getElementById('calAgendaTitle');
  const agendaSub = document.getElementById('calAgendaSub');
  const showMonthBtn = document.getElementById('calShowMonthBtn');
  const agendaList = document.getElementById('calAgendaList');

  const hasSelectedInMonth = state.calSelectedDate && state.calSelectedDate.startsWith(ymPrefix);
  let agendaItems = [];
  if (hasSelectedInMonth) {
    const dt = new Date(`${state.calSelectedDate}T00:00:00`);
    agendaItems = byDate.get(state.calSelectedDate) || [];
    if (agendaTitle) agendaTitle.textContent = `${dt.getMonth() + 1}월 ${dt.getDate()}일 (${DAY_NAMES[dt.getDay()]}) 일정`;
    if (agendaSub) agendaSub.textContent = `선택한 날짜에 ${agendaItems.length}건의 일정이 있습니다.`;
    showMonthBtn?.classList.remove('hidden');
  } else {
    agendaItems = filtered.filter((i) => (i.startTime || '').startsWith(ymPrefix));
    if (agendaTitle) agendaTitle.textContent = `${month + 1}월 전체 일정 (${agendaItems.length}건)`;
    if (agendaSub) agendaSub.textContent = '달력에서 날짜를 클릭하면 해당 날짜만 모아볼 수 있습니다.';
    showMonthBtn?.classList.add('hidden');
  }

  if (agendaList) {
    agendaList.innerHTML =
      agendaItems.length === 0
        ? `<div class="empty-state" style="padding:36px 16px;">${hasSelectedInMonth ? '선택한 날짜에는 예정된 일정이 없습니다.' : `${month + 1}월에는 등록된 일정이 없습니다.`}</div>`
        : agendaItems.map((item) => renderScheduleCardHtml(item, true)).join('');
    bindScheduleCardActions(agendaList);
  }
}

async function loadMyParticipations() {
  setMineSubTab(state.mineSubTab);
  renderMyReputationCard();
  const teamsRow = document.getElementById('myTeamsRow');
  if (teamsRow) {
    teamsRow.innerHTML =
      state.myTeams.length === 0
        ? `<p class="muted" style="margin:0;">아직 소속된 크루가 없습니다. 팀 &amp; 랭킹에서 크루에 가입하거나 창단해보세요.</p>`
        : state.myTeams
            .map(
              (t) => `
              <div class="my-team-chip">
                <div class="crest crest-sm" style="--team-color:${escapeHtml(t.color)}">${escapeHtml(teamInitials(t.name))}</div>
                <div>
                  <strong>${escapeHtml(t.name)}</strong>
                  <div class="muted">${t.myTeamRole === 'CAPTAIN' ? '팀장' : '멤버'} · ${t.wins}승 ${t.draws}무 ${t.losses}패</div>
                </div>
              </div>`
            )
            .join('');
  }

  const agendaList = document.getElementById('calAgendaList');
  if (agendaList) agendaList.innerHTML = `<p class="muted">일정을 불러오는 중...</p>`;
  try {
    const { items } = await api('/api/schedule/mine');
    state.myScheduleItems = items || [];
    if (state.calYear === null || state.calMonth === null) {
      const initYM = pickInitialCalendarMonth(state.myScheduleItems);
      state.calYear = initYM.year;
      state.calMonth = initYM.month;
    }
    renderMyScheduleView();
  } catch (err) {
    if (agendaList) agendaList.innerHTML = `<div class="alert-error">${escapeHtml(err.message)}</div>`;
  }
}

async function loadAdminPanel() {
  const usersWrap = document.getElementById('adminUsersTable');
  const teamsWrap = document.getElementById('adminTeamsTable');
  const logsWrap = document.getElementById('adminLogsList');
  try {
    const [{ users }, { teams }, { logs }] = await Promise.all([api('/api/users'), api('/api/teams'), api('/api/audit-logs')]);
    usersWrap.innerHTML = `<table><thead><tr><th>사용자</th><th>역할</th><th>매너 온도</th><th>노쇼</th><th>상태</th><th>조치</th></tr></thead><tbody>${users
      .map((u) => `<tr><td><strong>${escapeHtml(u.name)}</strong><div class="muted">@${escapeHtml(u.username)}</div></td><td><span class="tag tag-neutral">${ROLE_LABELS[u.role] || u.role}</span></td><td>${renderMannerBadge(u.mannerTemp)}</td><td class="num">${u.noShowCount}회</td><td>${u.penaltyActive ? '<span class="tag tag-rose">참가 제한</span>' : '<span class="tag tag-green">정상</span>'}</td><td>${u.noShowCount > 0 || u.penaltyActive ? `<button class="btn btn-outline btn-sm reset-user-btn" data-id="${u.id}" data-name="${escapeHtml(u.name)}">해제</button>` : `<span class="muted">-</span>`}</td></tr>`)
      .join('')}</tbody></table>`;

    teamsWrap.innerHTML = `<table><thead><tr><th>팀명</th><th>전적</th><th>팀 노쇼</th><th>상태</th><th>조치</th></tr></thead><tbody>${teams
      .map((t) => `<tr><td><strong>${escapeHtml(t.name)}</strong><div class="muted">팀장 ${escapeHtml(t.captainName)}</div></td><td class="num">${t.wins}승 ${t.draws}무 ${t.losses}패</td><td class="num">${t.noShowCount}회</td><td>${t.penaltyActive ? '<span class="tag tag-rose">대결 제한</span>' : '<span class="tag tag-green">정상</span>'}</td><td>${t.noShowCount > 0 || t.penaltyActive ? `<button class="btn btn-outline btn-sm reset-team-btn" data-id="${t.id}" data-name="${escapeHtml(t.name)}">팀 해제</button>` : `<span class="muted">-</span>`}</td></tr>`)
      .join('')}</tbody></table>`;

    usersWrap.querySelectorAll('.reset-user-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const reason = await openReasonDialog({
          title: '개인 페널티 해제',
          message: `${btn.dataset.name}님의 노쇼 페널티 해제 사유를 입력해 주세요.`,
          placeholder: '해제 사유를 입력해 주세요 (5자 이상)',
          defaultValue: '사유 소명 확인 후 페널티 해제',
          confirmText: '해제하기',
          minLength: 5,
          maxLength: 200,
        });
        if (!reason) return;
        try { await api(`/api/users/${btn.dataset.id}/reset-penalty`, { method: 'POST', body: { reason } }); showToast('페널티 해제 완료'); await loadAdminPanel(); } catch (err) { showToast(err.message, 'error'); }
      });
    });

    teamsWrap.querySelectorAll('.reset-team-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const reason = await openReasonDialog({
          title: '팀 페널티 해제',
          message: `${btn.dataset.name} 팀의 대결 제한 해제 사유를 입력해 주세요.`,
          placeholder: '해제 사유를 입력해 주세요 (5자 이상)',
          defaultValue: '팀 소명 확인 후 대결 제한 해제',
          confirmText: '해제하기',
          minLength: 5,
          maxLength: 200,
        });
        if (!reason) return;
        try { await api(`/api/teams/${btn.dataset.id}/reset-penalty`, { method: 'POST', body: { reason } }); showToast('팀 페널티 해제 완료'); await loadAdminPanel(); } catch (err) { showToast(err.message, 'error'); }
      });
    });

    logsWrap.innerHTML = logs
      .map((l) => `<div class="audit-row"><div class="audit-head"><span>#${l.id} · ${ACTION_LABELS[l.action] || l.action}</span><span class="muted num">${formatDateTime(l.createdAt)}</span></div><div class="muted">수행: ${escapeHtml(l.actorName)} (${ROLE_LABELS[l.actorRole] || l.actorRole})${l.matchId ? ` · 매치 #${l.matchId}` : ''}${formatAuditTargetUser(l)}${l.targetTeamName ? ` · 팀 ${escapeHtml(l.targetTeamName)}` : ''}${formatAuditTransition(l.fromStatus, l.toStatus, l.action)}</div>${l.reason ? `<div>${escapeHtml(l.reason)}</div>` : ''}</div>`)
      .join('');
  } catch (err) {
    usersWrap.innerHTML = `<div class="alert-error">${escapeHtml(err.message)}</div>`;
  }
}

function openAuthModal() {
  closeAllPopovers();
  document.getElementById('authModal').classList.remove('hidden');
  document.getElementById('loginError').classList.add('hidden');
  document.getElementById('registerError').classList.add('hidden');
  syncModalScrollLock();
}
function closeAuthModal() {
  document.getElementById('authModal').classList.add('hidden');
  syncModalScrollLock();
}

function openCreateTeamModal() {
  closeAllPopovers();
  if (!state.user) {
    state.pendingAuthAction = 'create-team';
    showToast('로그인 후 바로 크루를 창단할 수 있습니다.');
    openAuthModal();
    return;
  }
  document.getElementById('createTeamError')?.classList.add('hidden');
  document.getElementById('createTeamModal')?.classList.remove('hidden');
  syncModalScrollLock();
  setTimeout(() => document.querySelector('#createTeamForm input[name="name"]')?.focus(), 120);
}
function closeCreateTeamModal() {
  document.getElementById('createTeamModal')?.classList.add('hidden');
  syncModalScrollLock();
}

function openMyProfileModal() {
  closeAllPopovers();
  if (!state.user) {
    showToast('로그인 후 내 용병 이력서를 등록할 수 있습니다.');
    openAuthModal();
    return;
  }
  populateMyProfileForm();
  document.getElementById('profileError')?.classList.add('hidden');
  document.getElementById('myProfileModal')?.classList.remove('hidden');
  syncModalScrollLock();
}
function closeMyProfileModal() {
  document.getElementById('myProfileModal')?.classList.add('hidden');
  syncModalScrollLock();
}

function openOffersInboxModal() {
  closeAllPopovers();
  if (!state.user) {
    showToast('로그인 후 스카우트 제안함을 확인할 수 있습니다.');
    openAuthModal();
    return;
  }
  document.getElementById('offersInboxModal')?.classList.remove('hidden');
  syncModalScrollLock();
  loadScoutOffers();
}
function closeOffersInboxModal() {
  document.getElementById('offersInboxModal')?.classList.add('hidden');
  syncModalScrollLock();
}

function setCreateMatchMode(type) {
  document.getElementById('createMatchTypeInput').value = type;
  document.querySelectorAll('#createTypePicker .type-card').forEach((b) => b.classList.toggle('active', b.dataset.createType === type));
  document.getElementById('homeTeamField').classList.toggle('hidden', type !== 'TEAM_BATTLE');
  document.getElementById('feeLabel').textContent = type === 'TEAM_BATTLE' ? '팀당 구장비 (원)' : '참가비 (원)';
  document.getElementById('maxPlayersLabel').textContent = type === 'TEAM_BATTLE' ? '경기 총 인원 (예: 5vs5 = 10)' : '모집 정원 (2~30명)';
}

function goHome() {
  closeAllPopovers();
  if (!document.getElementById('detailModal')?.classList.contains('hidden')) closeDetailModal();
  if (!document.getElementById('authModal')?.classList.contains('hidden')) closeAuthModal();
  if (!document.getElementById('scoutModal')?.classList.contains('hidden')) closeScoutModal();
  if (!document.getElementById('createTeamModal')?.classList.contains('hidden')) closeCreateTeamModal();
  if (!document.getElementById('myProfileModal')?.classList.contains('hidden')) closeMyProfileModal();
  if (!document.getElementById('offersInboxModal')?.classList.contains('hidden')) closeOffersInboxModal();
  if (!document.getElementById('teamDetailModal')?.classList.contains('hidden')) closeTeamDetailModal();
  if (!document.getElementById('playerRepModal')?.classList.contains('hidden')) closePlayerRepModal();

  state.heroManuallyToggled = true;
  state.heroCompact = false;
  syncHeroCompact();
  switchView('matches');
  resetMatchFilters();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function bindEvents() {
  document.getElementById('brandHome').addEventListener('click', (e) => {
    e.preventDefault();
    goHome();
  });
  document.querySelectorAll('.nav-item[data-view]').forEach((btn) => btn.addEventListener('click', () => switchView(btn.dataset.view)));

  document.getElementById('heroBattleBtn').addEventListener('click', () => {
    switchView('matches');
    document.querySelectorAll('#modeSegment .mode-pill').forEach((b) => b.classList.toggle('active', b.dataset.matchType === 'TEAM_BATTLE'));
    state.filters.matchType = 'TEAM_BATTLE';
    loadMatches();
    document.getElementById('view-matches').scrollIntoView({ behavior: 'smooth' });
  });
  document.getElementById('heroTeamsBtn')?.addEventListener('click', () => switchView('teams'));

  document.getElementById('openCreateTeamBtn')?.addEventListener('click', openCreateTeamModal);
  document.getElementById('closeCreateTeamModal')?.addEventListener('click', closeCreateTeamModal);
  document.getElementById('createTeamModal')?.addEventListener('click', (e) => { if (e.target.id === 'createTeamModal') closeCreateTeamModal(); });

  document.getElementById('openProfileModalBtn')?.addEventListener('click', openMyProfileModal);
  document.getElementById('closeMyProfileModal')?.addEventListener('click', closeMyProfileModal);
  document.getElementById('myProfileModal')?.addEventListener('click', (e) => { if (e.target.id === 'myProfileModal') closeMyProfileModal(); });

  document.getElementById('openOffersModalBtn')?.addEventListener('click', openOffersInboxModal);
  document.getElementById('closeOffersInboxModal')?.addEventListener('click', closeOffersInboxModal);
  document.getElementById('offersInboxModal')?.addEventListener('click', (e) => { if (e.target.id === 'offersInboxModal') closeOffersInboxModal(); });

  document.getElementById('closeTeamDetailModal')?.addEventListener('click', closeTeamDetailModal);
  document.getElementById('teamDetailModal')?.addEventListener('click', (e) => { if (e.target.id === 'teamDetailModal') closeTeamDetailModal(); });

  document.getElementById('closePlayerRepModal')?.addEventListener('click', closePlayerRepModal);
  document.getElementById('playerRepModal')?.addEventListener('click', (e) => { if (e.target.id === 'playerRepModal') closePlayerRepModal(); });

  document.getElementById('closeAppDialogModal')?.addEventListener('click', cancelActiveAppDialog);
  document.getElementById('appDialogCancelBtn')?.addEventListener('click', cancelActiveAppDialog);
  document.getElementById('appDialogModal')?.addEventListener('click', (e) => {
    if (e.target.id === 'appDialogModal') cancelActiveAppDialog();
  });
  document.getElementById('appDialogCopyBtn')?.addEventListener('click', async () => {
    const input = document.getElementById('appDialogCopyInput');
    if (!input) return;
    try {
      await navigator.clipboard.writeText(input.value);
      showToast('초대 링크가 복사되었습니다.');
    } catch {
      input.focus();
      input.select();
      document.execCommand?.('copy');
      showToast('초대 링크를 선택했어요. Ctrl+C로 복사해 주세요.');
    }
  });
  document.getElementById('appDialogForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!activeAppDialog) return;
    if (activeAppDialog.mode === 'reason') {
      const inputEl = document.getElementById('appDialogInput');
      const errEl = document.getElementById('appDialogError');
      const val = String(inputEl?.value || '').trim();
      if (val.length < activeAppDialog.minLength) {
        errEl.textContent = `${activeAppDialog.minLength}자 이상 입력해 주세요.`;
        errEl.classList.remove('hidden');
        inputEl?.focus();
        return;
      }
      if (val.length > activeAppDialog.maxLength) {
        errEl.textContent = `${activeAppDialog.maxLength}자 이하로 입력해 주세요.`;
        errEl.classList.remove('hidden');
        inputEl?.focus();
        return;
      }
      finishAppDialog(val);
      return;
    }
    finishAppDialog(true);
  });

  // Global delegation for clickable player names anywhere in the app
  document.addEventListener('click', (e) => {
    const playerBtn = e.target.closest('.player-link-btn[data-user-id]');
    if (!playerBtn) return;
    e.stopPropagation();
    const uid = Number(playerBtn.dataset.userId);
    if (uid) openPlayerReputationModal(uid);
  });

  const filterBtn = document.getElementById('filterPopoverBtn');
  const filterPop = document.getElementById('filterPopover');
  filterBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = filterPop.classList.contains('hidden');
    closeAllPopovers();
    if (isHidden) {
      filterPop.classList.remove('hidden');
      filterBtn.setAttribute('aria-expanded', 'true');
    }
  });
  filterPop?.addEventListener('click', (e) => e.stopPropagation());
  document.getElementById('popoverCloseFilterBtn')?.addEventListener('click', closeAllPopovers);
  document.getElementById('popoverResetFilterBtn')?.addEventListener('click', () => {
    resetMatchFilters();
    closeAllPopovers();
  });

  const wxBtn = document.getElementById('homeWeatherBtn');
  const wxPop = document.getElementById('homeWeatherPopover');
  wxBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = wxPop.classList.contains('hidden');
    closeAllPopovers();
    if (isHidden) {
      renderHomeWeatherUi();
      wxPop.classList.remove('hidden');
      wxBtn.setAttribute('aria-expanded', 'true');
    }
  });
  wxPop?.addEventListener('click', (e) => e.stopPropagation());

  document.getElementById('indoorOnlyFilter')?.addEventListener('change', (e) => {
    toggleIndoorOnlyFilter(e.target.checked);
  });

  const rangeBtn = document.getElementById('dateRangeBtn');
  const rangePop = document.getElementById('dateRangePopover');
  rangeBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = rangePop.classList.contains('hidden');
    closeAllPopovers();
    if (isHidden) {
      renderHomeRangeCalendar();
      rangePop.classList.remove('hidden');
      rangeBtn.setAttribute('aria-expanded', 'true');
    }
  });
  rangePop?.addEventListener('click', (e) => e.stopPropagation());

  document.addEventListener('click', () => closeAllPopovers());

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (activeAppDialog) { cancelActiveAppDialog(); return; }
    closeAllPopovers();
    if (!document.getElementById('playerRepModal')?.classList.contains('hidden')) { closePlayerRepModal(); return; }
    if (!document.getElementById('teamDetailModal')?.classList.contains('hidden')) { closeTeamDetailModal(); return; }
    if (!document.getElementById('authModal')?.classList.contains('hidden')) closeAuthModal();
    if (!document.getElementById('detailModal')?.classList.contains('hidden')) closeDetailModal();
    if (!document.getElementById('scoutModal')?.classList.contains('hidden')) closeScoutModal();
    if (!document.getElementById('createTeamModal')?.classList.contains('hidden')) closeCreateTeamModal();
    if (!document.getElementById('myProfileModal')?.classList.contains('hidden')) closeMyProfileModal();
    if (!document.getElementById('offersInboxModal')?.classList.contains('hidden')) closeOffersInboxModal();
  });

  document.querySelectorAll('#modeSegment .mode-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#modeSegment .mode-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.filters.matchType = btn.dataset.matchType;
      loadMatches();
    });
  });

  document.querySelectorAll('#sportChips .cat-tab').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('#sportChips .cat-tab').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      state.filters.sport = chip.dataset.sport;
      loadMatches();
    });
  });

  document.getElementById('statusFilter').addEventListener('change', (e) => { state.filters.status = e.target.value; loadMatches(); });
  document.getElementById('sortFilter')?.addEventListener('change', (e) => {
    state.filters.sort = e.target.value;
    renderActiveFilterBar();
    renderMatches(applyClientDateAndSort(state.matches));
  });

  // One-click preset chips (location / region / available time / match datetime)
  document.querySelectorAll('.preset-chips[data-preset-target]').forEach((group) => {
    group.querySelectorAll('.preset-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const target = group.dataset.presetTarget;
        const val = chip.dataset.value;
        if (target === 'create-location') document.querySelector('#createMatchForm input[name="location"]').value = val;
        if (target === 'profile-region') document.querySelector('#profileForm input[name="region"]').value = val;
        if (target === 'profile-time') document.querySelector('#profileForm input[name="availableTime"]').value = val;
      });
    });
  });

  document.querySelectorAll('#timePresetChips .preset-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const form = document.getElementById('createMatchForm');
      const now = new Date();
      const target = new Date(now);
      const preset = chip.dataset.timePreset;
      let startH = '19:00';
      let endH = '21:00';
      if (preset === 'tomorrow-eve') {
        target.setDate(now.getDate() + 1);
      } else if (preset === 'sat-am') {
        const diff = (6 - now.getDay() + 7) % 7 || 7;
        target.setDate(now.getDate() + diff);
        startH = '10:00';
        endH = '12:00';
      } else if (preset === 'sun-eve') {
        const diff = (7 - now.getDay()) % 7 || 7;
        target.setDate(now.getDate() + diff);
        startH = '20:00';
        endH = '22:00';
      }
      const yyyy = target.getFullYear();
      const mm = String(target.getMonth() + 1).padStart(2, '0');
      const dd = String(target.getDate()).padStart(2, '0');
      form.startTime.value = `${yyyy}-${mm}-${dd}T${startH}`;
      form.endTime.value = `${yyyy}-${mm}-${dd}T${endH}`;
    });
  });

  let searchTimer;
  document.getElementById('searchInput').addEventListener('input', (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { state.filters.search = e.target.value.trim(); loadMatches(); }, 200);
  });

  document.getElementById('refreshMatchesBtn').addEventListener('click', loadAllOverview);
  document.getElementById('togglePastMatchesBtn')?.addEventListener('click', async () => {
    state.showPastMatches = !state.showPastMatches;
    const btn = document.getElementById('togglePastMatchesBtn');
    const label = document.getElementById('togglePastMatchesLabel');
    const section = document.getElementById('pastMatchesSection');
    btn?.setAttribute('aria-expanded', String(state.showPastMatches));
    if (label) label.textContent = state.showPastMatches ? '지난 경기 접기' : '지난 경기 보기';
    section?.classList.toggle('hidden', !state.showPastMatches);
    if (state.showPastMatches) {
      await loadPastMatches();
    }
  });
  document.getElementById('refreshTeamsBtn').addEventListener('click', loadTeams);
  document.getElementById('refreshScoutBtn').addEventListener('click', loadScoutView);
  document.getElementById('refreshMineBtn').addEventListener('click', loadMyParticipations);
  document.getElementById('refreshAdminBtn').addEventListener('click', loadAdminPanel);

  // My Schedule sub-tabs, calendar controls & list switcher
  document.querySelectorAll('#mineSubTabs .mode-pill').forEach((btn) => {
    btn.addEventListener('click', () => setMineSubTab(btn.dataset.mineTab));
  });
  document.querySelectorAll('#mineViewMode .mode-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mineMode = btn.dataset.mineMode;
      document.querySelectorAll('#mineViewMode .mode-pill').forEach((b) => b.classList.toggle('active', b === btn));
      renderMyScheduleView();
    });
  });
  document.querySelectorAll('#mineStatusFilters .cat-tab').forEach((chip) => {
    chip.addEventListener('click', () => {
      state.mineFilter = chip.dataset.mineFilter;
      document.querySelectorAll('#mineStatusFilters .cat-tab').forEach((c) => c.classList.toggle('active', c === chip));
      renderMyScheduleView();
    });
  });
  document.getElementById('calPrevBtn')?.addEventListener('click', () => {
    if (state.calMonth === 0) { state.calYear -= 1; state.calMonth = 11; }
    else state.calMonth -= 1;
    state.calSelectedDate = '';
    renderMyScheduleView();
  });
  document.getElementById('calNextBtn')?.addEventListener('click', () => {
    if (state.calMonth === 11) { state.calYear += 1; state.calMonth = 0; }
    else state.calMonth += 1;
    state.calSelectedDate = '';
    renderMyScheduleView();
  });
  document.getElementById('calJumpMatchBtn')?.addEventListener('click', () => {
    const ym = pickInitialCalendarMonth(state.myScheduleItems);
    state.calYear = ym.year;
    state.calMonth = ym.month;
    state.calSelectedDate = '';
    renderMyScheduleView();
  });
  document.getElementById('calShowMonthBtn')?.addEventListener('click', () => {
    state.calSelectedDate = '';
    renderMyScheduleView();
  });
  document.getElementById('mineGoTeamsBtn')?.addEventListener('click', () => switchView('teams'));

  // Scout filters & forms
  renderScoutPositionPills();
  const profileFormEl = document.getElementById('profileForm');
  renderPositionSelectOptions(profileFormEl.position, profileFormEl.sport.value, 'ALL');
  syncProfileFootBySport(profileFormEl.sport.value, 'RIGHT');
  profileFormEl.sport.addEventListener('change', () => {
    renderPositionSelectOptions(profileFormEl.position, profileFormEl.sport.value, 'ALL');
    syncProfileFootBySport(profileFormEl.sport.value, profileFormEl.preferredFoot.value);
  });

  const regSportEl = document.getElementById('registerSportSelect');
  const regPosEl = document.getElementById('registerPositionSelect');
  renderPositionSelectOptions(regPosEl, regSportEl.value, 'ALL');
  regSportEl.addEventListener('change', () => {
    renderPositionSelectOptions(regPosEl, regSportEl.value, 'ALL');
  });

  document.getElementById('scoutSportFilter').addEventListener('change', (e) => {
    state.scoutFilters.sport = e.target.value;
    renderScoutPositionPills();
    loadScoutView();
  });

  let scoutSearchTimer;
  document.getElementById('scoutSearchInput').addEventListener('input', (e) => {
    clearTimeout(scoutSearchTimer);
    scoutSearchTimer = setTimeout(() => {
      state.scoutFilters.search = e.target.value.trim();
      loadScoutView();
    }, 200);
  });

  document.querySelectorAll('#offerBoxTabs .mode-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#offerBoxTabs .mode-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.offerTab = btn.dataset.offerTab;
      loadScoutOffers();
    });
  });

  document.getElementById('profileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = document.getElementById('profileError');
    errBox.classList.add('hidden');
    if (!state.user) {
      openAuthModal();
      return;
    }
    const fd = new FormData(e.currentTarget);
    try {
      await api('/api/profiles/me', {
        method: 'PUT',
        body: {
          sport: fd.get('sport'),
          position: fd.get('position'),
          skillLevel: fd.get('skillLevel'),
          preferredFoot: fd.get('preferredFoot'),
          region: fd.get('region'),
          availableTime: fd.get('availableTime'),
          bio: fd.get('bio'),
          status: 'OPEN',
        },
      });
      showToast('용병 이력서가 저장·공개되었습니다!');
      closeMyProfileModal();
      await syncCurrentUser();
      await loadScoutView();
    } catch (err) {
      errBox.textContent = err.message;
      errBox.classList.remove('hidden');
      showToast(err.message, 'error');
    }
  });

  document.getElementById('toggleProfileStatusBtn').addEventListener('click', async (e) => {
    const nextStatus = e.currentTarget.dataset.nextStatus;
    try {
      await api('/api/profiles/me/status', { method: 'PATCH', body: { status: nextStatus } });
      showToast(nextStatus === 'PAUSED' ? '용병 이력서를 일시중지했습니다.' : '용병 이력서를 다시 공개했습니다.');
      await syncCurrentUser();
      await loadScoutView();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.querySelectorAll('#scoutTypeSwitch .seg-item').forEach((btn) => {
    btn.addEventListener('click', () => setScoutOfferType(btn.dataset.offerType));
  });

  document.getElementById('closeScoutModal').addEventListener('click', closeScoutModal);
  document.getElementById('scoutModal').addEventListener('click', (e) => {
    if (e.target.id === 'scoutModal') closeScoutModal();
  });

  document.getElementById('scoutOfferForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const errBox = document.getElementById('scoutOfferError');
    errBox.classList.add('hidden');
    const profileId = Number(fd.get('profileId'));
    const offerType = fd.get('offerType');
    const body = { offerType, message: fd.get('message') };
    if (offerType === 'MATCH_INVITE') body.targetMatchId = Number(fd.get('targetMatchId'));
    else body.targetTeamId = Number(fd.get('targetTeamId'));

    try {
      await api(`/api/profiles/${profileId}/offers`, { method: 'POST', body });
      form.message.value = '';
      closeScoutModal();
      showToast('스카우트 제안을 발송했습니다!');
      state.offerTab = 'sent';
      document.querySelectorAll('#offerBoxTabs .mode-pill').forEach((b) => b.classList.toggle('active', b.dataset.offerTab === 'sent'));
      await loadScoutOffers();
    } catch (err) {
      errBox.textContent = err.message;
      errBox.classList.remove('hidden');
      showToast(err.message, 'error');
    }
  });

  document.querySelectorAll('#teamColorSwatches .swatch').forEach((sw) => {
    sw.addEventListener('click', () => {
      document.querySelectorAll('#teamColorSwatches .swatch').forEach((s) => s.classList.remove('active'));
      sw.classList.add('active');
      document.getElementById('teamColorInput').value = sw.dataset.color;
    });
  });

  document.getElementById('createTeamForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = document.getElementById('createTeamError');
    errBox.classList.add('hidden');
    if (!state.user) { openAuthModal(); return; }
    const form = e.currentTarget;
    const fd = new FormData(form);
    try {
      const { team } = await api('/api/teams', {
        method: 'POST',
        body: { name: fd.get('name'), sport: fd.get('sport'), skillLevel: fd.get('skillLevel'), color: fd.get('color'), description: fd.get('description') },
      });
      form.reset();
      document.getElementById('teamColorInput').value = '#0f9d58';
      closeCreateTeamModal();
      showToast(`"${team.name}" 팀이 창단되었습니다.`);
      await syncCurrentUser();
      await loadTeams();
    } catch (err) { errBox.textContent = err.message; errBox.classList.remove('hidden'); showToast(err.message, 'error'); }
  });

  document.querySelectorAll('#createTypePicker .type-card').forEach((btn) => btn.addEventListener('click', () => setCreateMatchMode(btn.dataset.createType)));
  document.querySelector('#createMatchForm select[name="sport"]')?.addEventListener('change', () => populateCreateMatchOptions());
  syncCreateMatchMinDateTime();

  document.getElementById('createMatchForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const errBox = document.getElementById('createMatchError');
    errBox.classList.add('hidden');
    const matchType = fd.get('matchType');
    try {
      const payload = {
        matchType, skillLevel: fd.get('skillLevel'), title: fd.get('title'), sport: fd.get('sport'),
        location: fd.get('location'), description: fd.get('description'), startTime: fd.get('startTime'),
        endTime: fd.get('endTime'), fee: Number(fd.get('fee')), maxPlayers: Number(fd.get('maxPlayers')),
      };
      if (matchType === 'TEAM_BATTLE') payload.homeTeamId = Number(fd.get('homeTeamId'));
      const { match } = await api('/api/matches', { method: 'POST', body: payload });
      form.reset();
      setCreateMatchMode('MERCENARY');
      showToast(`새 매치 "${match.title}"가 등록되었습니다.`);
      switchView('matches');
      await loadAllOverview();
      await openMatchDetail(match.id);
    } catch (err) { errBox.textContent = err.message; errBox.classList.remove('hidden'); showToast(err.message, 'error'); }
  });

  document.getElementById('closeAuthModal').addEventListener('click', closeAuthModal);
  document.getElementById('authModal').addEventListener('click', (e) => { if (e.target.id === 'authModal') closeAuthModal(); });

  document.querySelectorAll('#authModal .seg-item').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('#authModal .seg-item').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      const mode = tab.dataset.authTab;
      document.getElementById('authModalTitle').textContent = mode === 'login' ? '로그인' : '회원가입';
      document.getElementById('loginForm').classList.toggle('hidden', mode !== 'login');
      document.getElementById('registerForm').classList.toggle('hidden', mode !== 'register');
    });
  });

  document.querySelectorAll('.demo-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const form = document.getElementById('loginForm');
      form.username.value = btn.dataset.user;
      form.password.value = '';
      form.password.focus();
    });
  });

  document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const errBox = document.getElementById('loginError');
    errBox.classList.add('hidden');
    try {
      const { accessToken, user } = await api('/api/auth/login', { method: 'POST', body: { username: fd.get('username'), password: fd.get('password') } });
      state.token = accessToken;
      localStorage.setItem('matchup_token', accessToken);
      await syncCurrentUser();
      closeAuthModal();
      showToast(`${user.name}님 환영합니다.`);
      await loadAllOverview();
      if (state.pendingAuthAction === 'create-team') {
        state.pendingAuthAction = null;
        switchView('teams');
        openCreateTeamModal();
      } else {
        if (state.view === 'scout') await loadScoutView();
        if (state.view === 'teams') await loadTeams();
        if (state.pendingInviteMatchId) {
          const reopenId = state.pendingInviteMatchId;
          state.pendingInviteMatchId = null;
          await openMatchDetail(reopenId, null, { skipUserSync: true });
        }
      }
    } catch (err) { errBox.textContent = err.message; errBox.classList.remove('hidden'); }
  });

  document.getElementById('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const errBox = document.getElementById('registerError');
    errBox.classList.add('hidden');
    try {
      const { accessToken, user } = await api('/api/auth/register', {
        method: 'POST',
        body: { username: fd.get('username'), name: fd.get('name'), password: fd.get('password'), role: fd.get('role'), position: fd.get('position') },
      });
      state.token = accessToken;
      localStorage.setItem('matchup_token', accessToken);
      await syncCurrentUser();
      closeAuthModal();
      showToast(`회원가입 완료 — ${user.name}님 환영합니다.`);
      await loadAllOverview();
      if (state.view === 'scout') await loadScoutView();
      if (state.view === 'teams') await loadTeams();
      if (state.pendingInviteMatchId) {
        const reopenId = state.pendingInviteMatchId;
        state.pendingInviteMatchId = null;
        await openMatchDetail(reopenId);
      }
    } catch (err) { errBox.textContent = err.message; errBox.classList.remove('hidden'); }
  });

  document.getElementById('closeDetailModal').addEventListener('click', closeDetailModal);
  document.getElementById('detailModal').addEventListener('click', (e) => { if (e.target.id === 'detailModal') closeDetailModal(); });
}

// 로컬 개발 환경에서만 테스트 계정 빠른 입력을 노출 (배포 모드·확인 실패 시 숨김 유지)
async function applyDemoLoginVisibility() {
  try {
    const health = await api('/api/health');
    document.getElementById('demoLoginBox')?.classList.toggle('hidden', health.demoLogin !== true);
  } catch {
    // 상태 확인 실패 시 숨김 유지
  }
}

async function init() {
  bindEvents();
  applyDemoLoginVisibility();
  await syncCurrentUser();
  await loadAllOverview();

  // 초대 링크(/?match=3&party=P-XXXX)로 진입 시 자동으로 매치 모달 오픈 & 코드 입력
  const params = new URLSearchParams(window.location.search);
  const matchParam = params.get('match');
  const partyParam = params.get('party');
  if (partyParam) state.pendingInvitePartyCode = partyParam.trim().toUpperCase();
  if (matchParam && /^\d+$/.test(matchParam)) {
    const matchId = Number(matchParam);
    if (!state.user) state.pendingInviteMatchId = matchId;
    await openMatchDetail(matchId, null, { skipUserSync: true });
  }
}

init();
