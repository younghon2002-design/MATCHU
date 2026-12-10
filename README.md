# MatchU (맺지유) — 풋살·운동 용병 매칭, 팀 대결 챌린지 & FA 스카우트 웹서비스

> **2026학년도 2학기 웹서비스설계 한국어 분반 · Term Project (개인)**

호스트가 용병 매치를 개설해 시간 중복 없이 용병을 모집·팀 배정·출석 관리하고, 팀장(CAPTAIN)이 크루를 창단해 다른 팀과 직접 출사표 기반 **팀 대결(Challenge)**을 성사시키고 스코어·승점 랭킹·노쇼 페널티까지 관리하는 스포츠 매칭 웹서비스입니다.

---

## 1. 핵심 기능과 업무 규칙

| 구분 | 구현 내용 |
|---|---|
| **인증·계정** | 회원가입(`PLAYER`/`HOST`), 로그인, `node:crypto` `scryptSync` + 16바이트 랜덤 salt 비밀번호 해시 저장, JWT(HS256) 인증 및 요청별 실시간 DB 사용자·페널티 조회 |
| **역할·소유권 권한** | `HOST`(용병 매치 개설·수정·팀 배정·마감·출석/노쇼·취소), `PLAYER`(용병 참가/취소, 팀 창단 시 `CAPTAIN`으로 팀 대결 개설·신청·수락), `ADMIN`(개인·팀 노쇼 페널티 해제, 전체 감사 로그 조회). 본인 매치 셀프 참가·셀프 대결 신청 금지(`403`) |
| **용병 매치 (`MERCENARY`)** | 종목별 맞춤 포지션(풋살 `PIVO/ALA/FIXO/GK`, 축구 `FW/MF/DF/GK`, 농구 `PG/SG/SF/PF/C`, 배드민턴 `FRONT/BACK/SINGLES`), 시간대 중복 신청 차단(`409 TIME_CONFLICT`), 동일 매치 중복·재신청 차단(`409 ALREADY_JOINED`), **플랩 방식 친구와 같이 신청(최대 3인 All-or-Nothing) 및 초대 코드/딥링크(`/?match=ID&party=CODE`) 합류**, 정원 도달 시 `FULL` 자동 전환 및 대기열 등록, 확정자 취소 시 FIFO(`created_at ASC, id ASC`) 1순위 자동 승급, **동반 친구 같은 팀 우선 + 포지션 균형 A/B 팀 배정 & 수동 팀 스왑**, SVG 피치 전술 보드, 출석/노쇼 기록→노쇼 2회 누적 시 개인 페널티 자동 발동(`403 PENALTY_RESTRICTED`) |
| **팀 & 대결 챌린지 (`TEAM_BATTLE`)** | 크루(팀) 창단·가입·탈퇴(팀장 탈퇴 금지 `409`), 승점(승3·무1·패0) 실시간 리그 랭킹 보드, **종목별 팀당 최소 로스터 인원 검증(풋살 5명 · 축구 9명 · 농구 3명 · 배드민턴 2명 — 개설·신청·수락 시점 모두 재검사 `409 INSUFFICIENT_TEAM_MEMBERS`)**, 팀 대결 상대 모집 매치 개설, 타 팀장의 출사표 대결 신청(셀프 대결·팀 페널티·팀 시간 중복 차단), **홈 팀장 대결 수락 시 선택 팀 확정 + 경쟁 대기 신청 일괄 자동 거절(`AUTO_REJECT_CHALLENGE`) 단일 트랜잭션**, 최종 스코어 입력 시 양 팀 승/무/패 전적 자동 반영 또는 원정 팀 노쇼(3:0 부전승 + 팀 노쇼 페널티) 처리 |
| **FA 용병 스카우트 (`mercenary_profiles`, `scout_offers`)** | 일반 플레이어가 희망 종목·포지션·실력·주발·활동 지역·가능 시간대·자기소개를 이력서처럼 등록·수정·일시중지(`OPEN`/`PAUSED`), 실제 출석/노쇼 신뢰도 배지 자동 연동, 호스트(매치 용병 초대) 및 팀장(팀 영입 제안)의 직접 스카우트 발송 → **수락 시 단일 트랜잭션으로 매치 자동 확정(시간 중복·정원 재검사) 또는 팀 자동 합류** |
| **경기 후 선수 평가 · POM · 매너 온도** | 완료(`COMPLETED`) **용병 매치 및 팀 대결**(부전승 제외)의 출석 참가자·양 팀 멤버·호스트가 서로 실력 태그·매너/비매너 태그·별점·한 줄 코멘트(최대 120자) 및 오늘의 POM(MVP) 1표 투표 가능(셀프·미참가·제3자·중복 `403/409` 차단). 출석(`+0.3°C`), 매너 칭찬(`+0.4~1.0°C`), POM(`+0.8°C`), 노쇼(`-3.0°C`), 비매너(`-1.5°C`)가 매너 온도(`36.5°C` 시작)에 단일 트랜잭션으로 반영되어 마이페이지·선수 매너 카드 모달·팀 로스터·FA 스카우트에 연동 |
| **인앱 알림 · 외부 기상/지도 연동** | 상단 알림 센터(`/api/notifications`: 대결 신청·스카우트 제안·미평가 완료 매치·대기열 자동 승급), 팀 상세 로스터 모달(`/api/teams/:id`), 선수 매너 평판 팝업(`/api/users/:id/reputation`), **Open-Meteo 실시간 날씨·강수확률·미세먼지 백엔드 프록시(`/api/matches/:id/weather`, 30분 TTL 캐시·장애 격리 Fallback)** 및 **Leaflet + OpenStreetMap 구장 미니 지도 + 카카오맵/네이버지도 길찾기** 연동 (무료·API 키 불필요) |
| **삭제 불가 데이터 비활성화 정책** | 참가·출석·대결 이력이 연결된 매치는 물리 삭제 대신 사유(5~200자)와 함께 `CANCELLED` 상태로 비활성화하며, 활성 참가자(`MATCH_CANCELLED`) 및 대기 대결 신청(`REJECTED`)을 일괄 정리해 일정을 복구 |
| **트랜잭션 일관성 & 감사 로그** | 모든 복합 변경을 `BEGIN IMMEDIATE` ~ `COMMIT`/`ROLLBACK` 단일 트랜잭션으로 처리하고 `match_audit_logs`에 행위자·전후 상태·원인 로그 ID(`cause_log_id`)를 원자적으로 기록 |
| **API 문서화** | OpenAPI 3.0 명세(`/api/openapi.json`) 및 Swagger UI(`/api-docs`) 제공 |

---

## 2. 사용 기술 및 실행 조건

- **Runtime**: Node.js `24.x` (`node:sqlite`, `node:crypto`, `node:test` 내장 모듈 — **Node.js 20 이하 미지원**)
- **Backend**: Express 5 (`express`), JWT (`jsonwebtoken`), Swagger UI (`swagger-ui-dist`)
- **Database**: SQLite (`node:sqlite` `DatabaseSync`, WAL 모드, 외래키·CHECK·UNIQUE 제약 활성화 — 별도 DB 서버 불필요)
- **Frontend**: HTML5 / CSS3 / Vanilla ES Modules + 인터랙티브 SVG 풋살 코트 전술 보드 (상대 경로 `/api/...` 호출로 JCloud 배포 완벽 호환)
- **Container**: Docker (`node:24-slim`), Docker Compose

---

## 3. 설치 및 로컬 실행 방법

```bash
node --version   # v24.x 확인
npm ci
cp .env.example .env   # 운영/배포 시 JWT_SECRET을 32자 이상 무작위 값으로 설정
npm run db:reset       # 초기 시연 데이터(계정 15명, 팀 4개, 매치 13개) 생성
npm start
```

- 웹 서비스: `http://localhost:3000`
- Swagger UI: `http://localhost:3000/api-docs`
- 상태 확인: `http://localhost:3000/api/health`

### 환경변수 항목 (`.env.example` 참조, 비밀 값 Git 커밋 금지)

| 변수명 | 기본값 | 설명 |
|---|---|---|
| `PORT` | `3000` | HTTP 서버 포트 |
| `HOST` | `0.0.0.0` | 바인딩 호스트 (JCloud 외부 접속 시 `0.0.0.0`) |
| `JWT_SECRET` | 개발용 랜덤 생성 | JWT HS256 서명 비밀키 (배포 시 32자 이상 필수) |
| `JWT_EXPIRES_IN` | `4h` | JWT 액세스 토큰 만료 시간 |
| `DB_PATH` | `./data/matchup.sqlite` | SQLite 데이터베이스 파일 경로 |
| `CORS_ORIGIN` | (비어 있음) | 교차 출처 허용 Origin 목록(쉼표 구분) |
| `SEED_USER_PASSWORD` | 로컬: 개발용 기본값 / 배포: **필수** | 시연 계정(`host1`·`host2`·`player1~4`) 공통 비밀번호, 8자 이상 |
| `SEED_ADMIN_PASSWORD` | 로컬: 개발용 기본값 / 배포: **필수** | 관리자 계정(`admin1`) 비밀번호, 8자 이상 |

> `NODE_ENV=production`(Docker 이미지 기본값)에서는 32자 이상의 `JWT_SECRET`과 8자 이상의 `SEED_USER_PASSWORD`/`SEED_ADMIN_PASSWORD`가 설정되지 않으면 서버 시작 또는 시드 생성을 거부합니다. 시드는 **DB에 사용자가 한 명도 없을 때 한 번만** 들어가므로, 비밀번호를 바꾸려면 DB를 초기화(`npm run db:reset` 또는 `data/` 삭제)해야 합니다.

---

## 4. 시연용 테스트 계정 및 초기 시드 데이터

초기 DB에는 **주요 시연 계정 7명 + 5vs5 팀 로스터 멤버 8명(총 15명)**, **4개 팀(활성 3팀 각 5명 풀 스쿼드)**, **13개 매치(12월 전반 용병 10건[완료 1건 포함] + 팀 대결 3건)**, **초기 선수 평가·POM 시드 데이터**가 준비되어 있습니다.

| 아이디 | 역할 / 팀장 소속 | 주요 시연 용도 |
|---|---|---|
| `host1` | `HOST` · 전북대 불꽃 FC 팀장 | 매치 #1(용병 A/B 팀 배정), 매치 #4(출석/노쇼), 매치 #5(팀 대결 수락→자동 거절→스코어 입력) |
| `host2` | `HOST` · 덕진 유나이티드 팀장 | 매치 #6(대결 성사 완료→스코어/원정 노쇼 처리), 타 호스트 권한 분리 검증 |
| `player1` | `PLAYER` · 캠퍼스 스트라이커즈 팀장 | 매치 #2 신청 시 `TIME_CONFLICT`, 매치 #1 취소 시 `player3` 자동 승급, 팀 대결 개설/신청 |
| `player2` | `PLAYER` | 일반 플레이어 참가·팀 창단/가입 시연 |
| `player3` | `PLAYER` (노쇼 1회) | 매치 #1 대기자(자동 승급 대상), 매치 #4 노쇼 체크 시 2회 누적 페널티 발동 대상 |
| `player4` | `PLAYER` (페널티) · 고스트 일레븐 팀장(팀 페널티) | 개인 `PENALTY_RESTRICTED` 및 팀 `TEAM_PENALTY_RESTRICTED` 403 차단 검증 |
| `admin1` | `ADMIN` | 관리자 패널에서 개인·팀 노쇼 페널티 해제 및 전체 감사 로그 점검 |

- 비밀번호는 `SEED_USER_PASSWORD`(일반 계정 공통), `SEED_ADMIN_PASSWORD`(`admin1`) 환경변수로 정합니다.
- **배포 서버의 실제 테스트 계정 비밀번호는 저장소에 적지 않고 LMS 제출란에만 기재합니다.**

---

## 5. 자동화 테스트 실행 (`30/30 PASS`)

```bash
npm test
```

- **T01~T06**: 회원가입·해시·인증, 역할·소유권 권한, 정원 마감·FIFO 자동 승급·복구, 중복 요청·시간 겹침·페널티 차단, 출석/노쇼→자동 페널티→관리자 해제, 정원 증원 승급·매치 취소(비활성화)
- **T07, T10, T15, T18, T21**: SQLite `BEFORE INSERT` 트리거 실패 주입(Fault Injection)으로 `AUTO_PROMOTE`, `PENALTY_TRIGGERED`, `CANCEL_MATCH`, `AUTO_REJECT_CHALLENGE`, 스카우트 초대 수락(`JOIN_CONFIRMED`), 친구 동반 신청 중간 오류 시 **전체 트랜잭션 롤백** 검증
- **T08~T09**: 파일 DB 서버 재시작 영속성, OpenAPI/Health 엔드포인트, 입력값 경계 검증
- **T11~T14**: 팀 창단·가입·탈퇴(팀장 탈퇴 금지), 용병 A/B 팀 균형 배정·수동 스왑·스코어 기록, 팀 대결 신청(셀프 대결·팀 페널티·팀 시간 중복 차단), 대결 수락(경쟁 신청 자동 거절)→스코어 전적 반영 & 원정 노쇼 처리
- **T16~T17**: FA 용병 이력서 등록·수정·일시중지 및 페널티 계정 차단, 스카우트 제안(매치 초대·팀 영입) 발송·권한/중복 차단 및 수락 시 자동 매치 확정/팀 합류
- **T19~T20**: 종목별 맞춤 포지션 검증(종목-포지션 불일치 `400` 차단), 플랩 방식 친구와 같이 신청(최대 3인 All-or-Nothing)·초대 코드 합류·4인 초과 차단(`409 PARTY_FULL`)·동반 친구 같은 팀 우선 배정 검증
- **T22**: 배포 환경(`NODE_ENV=production`) 32자 이상 `JWT_SECRET` 필수 검사 및 프론트엔드 HTML 평문 비밀번호 미포함 검증
- **T23~T24**: 완료 매치 선수 평가(실력/매너 태그·한 줄 코멘트)·POM 투표·권한/셀프/중복 차단·매너 온도/스카우트 연동 및 오류 주입 시 전체 롤백 검증
- **T25**: 통합 일정 API(`/api/schedule/mine`) — 용병 참가·호스트 운영·소속 팀 대결 통합 조회 및 완료 매치 미평가 카운트 검증
- **T26**: 팀 대결 종목별 최소 로스터 인원 검사(풋살 5명·축구 9명·농구 3명·배드민턴 2명) 및 수락 시점 탈퇴 인원 재검사 검증
- **T27**: 팀 대결(`TEAM_BATTLE`) 완료 후 홈·원정 소속 멤버 간 선수 평가·POM 투표, 미출전 제3자 `403` 차단 및 원정 노쇼 부전승 평가 차단(`409`) 검증
- **T28**: 인앱 알림 센터(`/api/notifications`), 팀 상세 로스터(`/api/teams/:id`) 및 선수 매너 평판 조회(`/api/users/:id/reputation`) 검증
- **T29**: 외부 날씨 API 프록시(`/api/matches/:id/weather`) 정상 매핑(우천 주의·실내 구장 판정)·30분 TTL 캐시 히트·외부 API 장애 시 `200 OK` Fallback 격리 및 구장 검색(`/api/venues/search`) 검증
- **T30**: 홈 화면용 주간·현재 날씨 프록시(`/api/weather/forecast`) 정상 매핑(현재 기온·초미세먼지·16일 일별 요약)·30분 TTL 캐시 히트 및 장애 시 `200 OK` Fallback 격리 검증

---

## 6. JCloud 배포 방법

```bash
git clone <GitHub-저장소-URL>
cd matchup
cp .env.example .env
# .env 파일에 32자 이상 JWT_SECRET, SEED_USER_PASSWORD, SEED_ADMIN_PASSWORD 입력
docker compose up -d --build
```
(Docker 미사용 시 `.env`에 같은 값을 넣고 `NODE_ENV=production npm ci --omit=dev && NODE_ENV=production npm run db:seed && NODE_ENV=production npm start`로 실행 가능)

배포 후 JCloud 방화벽에서 `3000`번 포트를 개방하고, 다른 컴퓨터 브라우저에서 `http://<JCloud-IP>:3000` 접속 및 개발자 도구 Network 탭에서 API 요청이 `localhost`가 아닌 배포 주소로 향하는지 확인합니다.
