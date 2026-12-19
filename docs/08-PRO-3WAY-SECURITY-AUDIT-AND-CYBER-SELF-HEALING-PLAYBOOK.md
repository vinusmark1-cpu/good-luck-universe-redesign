# GOOD LUCK UNIVERSE — 3각 최상급(`pro`) 정밀 보안 재감사 · 사이버테러 예방 · 무인 장애 대처 및 자가 개선(Self-Healing) 마스터 플레이북

- **문서 번호**: `docs/08-PRO-3WAY-SECURITY-AUDIT-AND-CYBER-SELF-HEALING-PLAYBOOK.md`
- **작성일**: `2026-12-19`
- **감사 대상**: `good-luck-universe-redesign` `v2.2` (Stage 1~4 전체 코드, `vercel.json`, `supabase/migrations/001_goodluck_universe_rls.sql`, `.github/workflows/*`, `scripts/qa-gate.mjs`, `ops/*`)
- **감사 모델 투명성 안내**:
  - 현재 실행 환경의 서브에이전트 호출기에는 `코덱스 6.3` · `아스트라` · `페이블` 모델 식별자가 별도 등록되어 있지 않습니다.
  - 이에 현재 환경에서 호출 가능한 **최상급 추론 티어(`pro`) 기반의 독립 3각 전문 보안 감사 에이전트**를 병렬 투입해 교차 심층 감사(① AppSec·프론트·`/ops`·CSP, ② DevSecOps·CI/CD·공급망·자동화 엔진, ③ DB RLS·사이버테러 내성) + 실서비스 HTTP/`npm audit` 점검을 수행했습니다.

---

## PART 1. 3각 정밀 보안 재감사 결과 (Stage 1~4 심층 점검)

### 1-1. 안전 확인 항목 (Verified Clean Baseline)
- **DOM XSS / 코드 실행 싱크 `0건`**: `src/` 전체에 `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`, 인라인 `<script>` 전무.
- **ReDoS 안전**: `src/lib/security.ts` 10개 정규식 모두 선형 시간 실행 확인.
- **의존성 CVE `0건`**: 프로덕션 41개 + 개발 154개 패키지 전체 `npm audit` 취약점 `0건`.
- **실서비스 7대 OWASP 헤더 & 14/14 SPA 200 확인**: `https://good-luck-universe-redesign.vercel.app` 라이브 응답에서 7대 보안 헤더 정상 확인.

### 1-2. 새롭게 포착된 핵심 취약점 (심각도순 통합표)

#### 🔴 CRITICAL (상용 백엔드 연결 전 반드시 수정 — 3건)

| ID | 영역 | 정확한 코드 위치 | 취약점 및 공격 시나리오 | 필수 방어 패치 |
| :--- | :--- | :--- | :--- | :--- |
| **CRIT-01** | **DB RLS (권한 승격)** | `supabase/migrations/001_goodluck_universe_rls.sql:15-17, 113-114` | `profiles_own_update` 정책이 행 단위(`auth.uid() = id`)만 검사하고 컬럼을 제한하지 않음 → 로그인 유저가 자신의 `membership_tier`를 `'vip'`로, `membership_expires_at`·`birth_year`를 직접 수정해 유료 권한·연령 제한을 우회 가능 | `REVOKE ALL` 후 `GRANT UPDATE (nickname) ON profiles TO authenticated`로 컬럼 제한 + `BEFORE UPDATE` 트리거로 `membership_tier`/`expires_at`/`birth_year` 변경 차단 + `WITH CHECK` 명시 |
| **CRIT-02** | **DB RLS (누락)** | `supabase/migrations/001_goodluck_universe_rls.sql:55-63, 104-111` | `public.coupons` 테이블에 `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`가 **누락**됨 (주석 122행과 실제 SQL 불일치) → Supabase 기본 권한 하에 비인가 사용자가 미공개 쿠폰 조회·변조 위험 | `ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;` + `REVOKE ALL FROM PUBLIC, anon, authenticated;` 즉시 적용 |
| **CRIT-03** | **비용 폭탄 (DoW)** | `ops/inngest-autonomous-ops.ts:45-57`, `VoiceCallModal.tsx:14,44-52`, `001_rls.sql:38` | `evaluateFinOpsBudget`가 무상태 함수이며 `NaN`/음수 입력 시 **`normal/pro`로 페일오픈(Fail-Open)**, 동시 요청 시 TOCTOU 레이스 컨디션 발생; DB `chat_messages`는 2,000자 허용(클라이언트 500자의 4배); 30초 통화 서버 원자적 예약 RPC 부재 | `NaN`/음수 시 `paid_only_lock`으로 **페일클로즈(Fail-Closed)** + `finops_daily_spend` 원자적 선차감 테이블 + AI 공급자 콘솔 하드 월간 한도 + `reserve_voice_seconds_safe` 리스 RPC (`LiveKit JWT TTL = 잔여초`) |

#### 🟠 HIGH (즉시 수정 권장 — 10건)

| ID | 영역 | 위치 | 취약점 요약 | 방어 패치 |
| :--- | :--- | :--- | :--- | :--- |
| **HIGH-01** | **CI/CD 과권한** | `.github/workflows/nightly-secops-audit.yml:11,19,28` | 미사용 `issues: write` 권한 부여 + `persist-credentials: false` 누락 + 불필요한 `npm ci` 실행(194개 패키지 라이프사이클 스크립트 노출) | `issues: write` 제거, `persist-credentials: false` 추가, `nightly-secops-audit`에서 `npm ci` 제거 |
| **HIGH-02** | **배포 동결 불일치** | `ops/inngest-autonomous-ops.ts:27-40`, `autonomous-ops-cron.yml:37-40` | 금요일 **`17:30–20:59 KST` 3.5시간 정책 불일치**(Inngest는 `FROZEN`, GitHub Cron은 `OPEN`), 잘못된 `Date(NaN)` 입력 시 페일오픈, 주말에도 `nightly-patch-qa-canary` 스케줄 충돌 | 단일 공유 모듈에서 `isDeployFreezeActive` 실행, `NaN` 시 `frozen: true` 페일클로즈, 프로모션 직전 동결 재검사 강제 |
| **HIGH-03** | **DB 채팅/기억 위조** | `001_goodluck_universe_rls.sql:28,35-39,48-50,116-118` | `chat_threads`/`chat_messages`/`episodic_memories`의 `FOR ALL` 정책으로 유저가 `bond_score` 임의 조작, `role='ai'` 가짜 메시지 삽입, 타인 `thread_id` 연결, `episodic_memories` 직접 삽입(간접 프롬프트 인젝션) 가능 | 클라이언트는 `SELECT`/`DELETE`만 허용, 모든 메시지/호감도/기억 쓰기는 서버 Edge Function 전용화 + 복합 FK `(thread_id, user_id)` 추가 |
| **HIGH-04** | **쿠폰 RPC 보안** | `001_goodluck_universe_rls.sql:127-161` | `redeem_coupon_safe`에 `REVOKE EXECUTE FROM PUBLIC, anon` 누락, 실제 혜택(`profiles.membership_tier`) 미반영, 에러 메시지 분기 통한 코드 열거 오라클, `ON DELETE CASCADE`로 탈퇴→재가입 무한 무료 악용 가능 | `REVOKE ALL` + `service_role` 전용화, 단일 에러 코드(`REDEEM_REJECTED`), `entitlement_grants` 혜택 반영, HMAC 솔트 기반 `redemption_abuse_hashes` 방지 테이블 추가 |
| **HIGH-05** | **가입 트리거/대기열** | `001_goodluck_universe_rls.sql:12-20, 74-87` | `auth.users` 가입 시 `profiles`/`voice_call_quotas` 자동 생성 트리거 부재, `waitlist_leads` 이메일 중복 시 열거(Enumeration) 및 봇 스팸 취약 | `on_auth_user_created` 트리거 추가, 대기열은 Turnstile+레이트리밋 Edge Function + `ON CONFLICT DO NOTHING` 단일 응답 처리 |
| **HIGH-06** | **어드민 `/ops` 공개 노출** | `src/App.tsx:171`, `AppShell.tsx:508`, `MyHubPages.tsx:90`, `robots.txt:3` | `/ops`가 무인증 공개 라우트 + 푸터/마이페이지/`robots.txt` 노출 → 내부 에이전트 ID·배포 동결 시간·FinOps `$50` 상한·`SEC-02 READY_FOR_KEYS` 미적용 상태까지 외부 정찰 봇에 노출 | 상용 오픈 전 `/ops`를 공개 SPA 번들에서 완전 분리 → 별도 어드민 서브도메인 + **Cloudflare Access(SSO + FIDO2 하드웨어 MFA)** 뒤로 격리 |
| **HIGH-07** | **L7 DDoS / 봇 무방비** | 인프라(현재 Vercel 직결) | Cloudflare WAF·Turnstile·Under-Attack Mode·Origin Lock 및 분산 Redis Rate Limit 미구성 | Cloudflare 프록시 + WAF + Turnstile + Origin Lock + Upstash Redis 슬라이딩 윈도우 레이트리밋 |
| **HIGH-08** | **랜섬웨어 백업 부재** | 리포지토리 전체 | DB 백업 검증이 문서·주석에만 존재하고 실제 PITR·불변 백업·복구 테스트 스크립트 없음 | Supabase PITR + **교차 계정(Cross-Account) AWS S3 Object Lock(Compliance Mode)** 암호화 `pg_dump` + 월 1회 자동 복구 훈련 |
| **HIGH-09** | **시크릿 격리 미흡** | `.env.example:7-35` | `SUPABASE_SERVICE_ROLE_KEY` 등 초고권한 키가 단일 평면 템플릿에 혼재 (에이전트 침해 시 전체 DB 장악) | 무인 에이전트에 `service_role` 절대 금지 → 에이전트별 최소권한 DB Role/Edge Function 분리 + 90일 키 로테이션 |
| **HIGH-10** | **킬스위치 독립성 부재** | `docs/07:100` | 비상 킬스위치가 `Commander` 에이전트 제어권 안에 있으면 `Commander` 침해·오작동 시 멈출 수 없음 | 어떤 에이전트 토큰으로도 접근 불가능한 **대역외(Out-of-Band) 오너 전용 Break-Glass 킬스위치** 분리 구축 |

#### 🟡 MEDIUM (단기 보강 — 주요 10건 요약)
1. **가드레일 우회 & 위기 발화 시 축하 모달 버그 (`F-04`)**: `MomentsBar`의 `injectMomentReply`가 `evaluateMessageSafety`·`sanitizeUserText`를 우회하고, `TalkRoomPage`에서 자해 위기·인젝션 차단 메시지에도 `incrementBond: true`가 실행되어 포토카드 축하 폭죽 모달이 뜰 수 있음 → `blocked: boolean` 반환 및 `injectMomentReply` 통합 검증 필수.
2. **Zustand `merge()` 중첩 검증 누락 & `__proto__` 프로토타입 변조 (`F-02`, `F-03`)**: `threads`/`reportArchive`/`memories` 내부 원소 미검증 + `asStringArrayRecord`에서 `"__proto__"` 키 필터링 누락 → `FORBIDDEN_KEYS` 차단 및 원소별 타입 가드 추가.
3. **유니코드 정규화·제로폭 우회 (`F-05`)**: `sanitizeUserText`에 `NFKC` 정규화 및 제로폭(`U+200B~200F`), Bidi 제어문자(`U+202A~202E`), C1 제어문자 제거 추가.
4. **쿠폰 어댑터 페일오픈 (`F-06`)**: `universeApi.ts:19-23`의 미구현 `supabaseConnected` 분기가 `{ ok: true }`를 반환 → `{ ok: false, reason: 'not_implemented' }`로 페일클로즈 + 텔레메트리에서 원본 쿠폰 코드 마스킹.
5. **GitHub Actions 공급망 (`GHA-02~06`)**: `@v4` → 40자리 Commit SHA 고정, 전 워크플로우 `persist-credentials: false`, `timeout-minutes: 10`, `concurrency` 추가, `npm audit`에서 `--omit=dev` 제거(빌드 툴체인 포함 전수 감사), `CODEOWNERS`로 보안·CI 경로 보호.
6. **웹훅 서명·서킷브레이커 부재 (`OPS-03`, `OPS-04`)**: Inngest/Toss HMAC 서명·±5분 리플레이 방어, 연속 3회 실패 시 에이전트 자동 일시정지, 롤백 쿨다운(30분 1회/일 2회/보안 패치 마커 이전 롤백 금지).
7. **`scripts/qa-gate.mjs` 탐지 사각지대 (`QA-01~04`)**: SAST 정규식에 `+=`, `srcDoc`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `window.open` 추가; 라이브 점검에 `AbortSignal.timeout(10000)` + `Content-Type`/`<div id="root">`/동일 Origin 확인 + CSP/HSTS 지시문 값 강도 검증 추가; 데이터셋 `>= 22` 일치 검증.
8. **`ops_audit_logs` 불변성 (`MEDIUM-01`)**: `REVOKE TRUNCATE`, `BEFORE UPDATE/DELETE/TRUNCATE` 차단 트리거, SHA-256 해시 체인(`prev_hash`/`row_hash`) 및 외부 WORM 로그 전송.
9. **DB FK 인덱스 & 결제 멱등성 테이블 (`MEDIUM-02`)**: FK/RLS 컬럼 복합 인덱스 추가(L7 DoS 시 Full Scan 방지) + `payment_webhook_events` 멱등성 테이블.
10. **CSP·폰트 자체 호스팅 (`F-07`, `F-08`)**: Pretendard·Noto Serif KR WOFF2 자체 호스팅으로 외부 CDN 의존성 제거 + `report-to` CSP 위반 리포트 수집.

---

## PART 2. 사이버테러 사전 예방 7대 방어 체계 (Zero-Trust Cyber-Terror Defense)

```mermaid
flowchart TD
    INET["인터넷 트래픽 / 공격자"] --> CF["Layer 1: Cloudflare Edge\nWAF · L7 DDoS · Turnstile · Under-Attack Mode"]
    CF -->|"Origin Lock Secret"| VERCEL["Layer 2: Vercel Edge + OWASP 7 Headers\n엄격 CSP · HSTS · XFO DENY · SRI"]
    VERCEL --> API["Layer 3: API Gateway / Edge Functions\nUpstash Redis Rate-Limit · 세션 인증 · 입력 500자·NFKC·LLM 가드레일"]
    API --> FIN["Layer 4: FinOps Atomic Gate\nfinops_daily_spend 선차감 · 85% Flash · 100% 유료보호 · 공급자 월간 하드캡"]
    FIN --> DB["Layer 5: Supabase Postgres\n컬럼 제한 GRANT · Strict RLS · Scoped Agent Roles · Immutable Audit Log"]
    DB --> WORM["Layer 6: Cross-Account Immutable Backup\nAWS S3 Object Lock (Compliance Mode) + 월 1회 자동 복구 훈련"]
    OWNER["오너 전용 FIDO2 하드웨어 키"] -.->|"대역외 독립 제어 (에이전트 접근 불가)"| KS["Layer 7: Out-of-Band Break-Glass Kill-Switch\n정적유지보수 · AI차단 · 보이스차단 · 결제차단 · 봇전면동결"]
    KS -.-> CF
    KS -.-> API
```

### 7대 사이버테러 유형별 사전 예방 규칙
1. **대규모 L7 DDoS · 봇 폭격**: Cloudflare 프록시 전면 배치 + `/api/auth`, `/api/chat`, `/api/coupons`, `/api/waitlist`에 **Turnstile(무자각 봇 챌린지)** 적용 + Vercel Origin은 Cloudflare Origin Lock으로 직접 타격 차단 + Upstash Redis IP/ASN/유저별 슬라이딩 윈도우 레이트리밋.
2. **AI 비용 폭탄(Denial-of-Wallet)**:
   - ① AI/TTS/LiveKit 공급자 결제 콘솔 자체에 **월간 하드 스펜드 상한** 설정(코드가 뚫려도 청구 폭탄 원천 차단).
   - ② DB `finops_daily_spend` 원자적 선차감 RPC(`70%` 경고 → `85%` 자동 `Flash` 전환 → `100%` 유료 회원만 보호).
   - ③ 무료 30초 보이스콜은 `reserve_voice_seconds_safe`가 발급한 **서버 강제 `LiveKit JWT TTL(<=30s)`**로 물리적 끊김 강제.
   - ④ **예외 안전 규칙**: `paid_only_lock` 발동 중에도 자해·위기 상담 안내(`109`/`1577-0199`) 결정론적 응답은 **절대 차단하지 않음**.
3. **랜섬웨어 · 데이터 파괴 · 악의적 삭제**:
   - Supabase PITR(시점 복구) + **완전 분리된 별도 AWS 계정의 S3 Object Lock(Compliance Mode)**에 암호화(`age`/KMS) 일일 `pg_dump` 전송(프로덕션 키는 `PutObject`만 가능, 삭제/덮어쓰기 불가).
   - 매월 1일 `04:00 KST` 임시 DB에 자동 복원 후 무결성 체크섬 검증(복구 안 되는 백업은 백업이 아님).
4. **관리자 탈취(`/ops` 침투) · 크리덴셜 스터핑**:
   - 상용화 시 `/ops`를 일반 고객 앱에서 제거하고 별도 서브도메인(`ops-internal.*`)에 배포 + **Cloudflare Access(SSO + WebAuthn/FIDO2 하드웨어 MFA)** 강제.
   - Supabase Auth 유출 비밀번호(HIBP) 차단 + 짧은 JWT 만료 + Refresh Token Rotation 활성화.
5. **웹사이트 변조(Defacement) · 트렌드 오염 공격**:
   - `content-lore`·`growth-seo` 에이전트가 외부 검색 트렌드를 수집해 자동 발행할 때 **반드시 구조화 JSON 스키마 + 외부 URL 화이트리스트 + 독성/피싱 분류기 + 일일 발행량 상한**을 거친 뒤에만 발행.
   - `scripts/qa-gate.mjs`가 매시간 라이브 HTML의 `<script>` 해시·CSP 지시문 강도·핵심 DOM을 대조해 변조 감지 시 즉시 알림 및 정적 안전 버전으로 롤백.
6. **공급망 · CI/CD 장악 차단**:
   - 모든 GitHub Actions `@v4` → 40자리 Commit SHA 고정, `.npmrc` `ignore-scripts=true`, `CODEOWNERS`로 `.github/workflows/`, `supabase/migrations/`, `vercel.json`, `scripts/`, `ops/` 변경 시 오너 서명 강제.
7. **대역외 오너 비상 킬스위치 (Out-of-Band Break-Glass Kill-Switch)**:
   - 무인 에이전트(`Commander` 포함)가 해킹되거나 폭주해도 오너가 스마트폰/FIDO2 키로 **3초 만에 독립 차단**할 수 있는 5개 스위치(별도 Cloudflare Worker/KV 계정):
     1. `FREEZE_AUTONOMOUS_BOTS` (모든 무인 에이전트 쓰기/PR/발행 즉시 동결)
     2. `DISABLE_AI_LLM` (실시간 LLM 호출 차단 → 캐시/정적 안내 모드)
     3. `DISABLE_VOICE_RTC` (실시간 보이스콜 토큰 발급 즉시 중단)
     4. `DISABLE_COUPONS_PAYMENTS` (쿠폰·결제 웹훅 일시 중단)
     5. `MAINTENANCE_STATIC_MODE` (Cloudflare 엣지에서 읽기 전용 안내 페이지 즉시 서빙)

---

## PART 3. 무인 운영 중 문제 발생 시 자동 대처(Incident Response) & 자가 개선(Self-Healing) 기획

### 3-1. 장애·공격 심각도 4등급 자동 대응 매트릭스 (`SEV-1` ~ `SEV-4`)

| 등급 | 트리거 조건 (자동 감지) | 목표 대응 시간 | 100% 무인 자동 대처 프로토콜 | 오너 알림 |
| :---: | :--- | :---: | :--- | :--- |
| **SEV-1 (비상/테러)** | L7 DDoS 폭주 · 5xx 에러율 `>5%` · 결제/권한 변조 탐지 · 웹사이트 변조 감지 · 일일 FinOps `100%` 돌파 | **60초 내 격리 / 3분 내 복구** | ① Cloudflare Under-Attack Mode 자동 전환 ② 문제 기능 킬스위치(`AI`/`결제`/`봇`) 자동 격리 ③ **최근 정상 배포로 자동 롤백** *(단, 보안 패치 마커 이전으로는 절대 롤백 금지)* ④ 포렌식 로그/스냅샷 WORM 보존 ⑤ CS 에이전트 비상 공지 모드 전환 | **즉시 긴급 호출** (SMS + Slack `@channel` + 이메일) |
| **SEV-2 (주요 장애)** | 5xx `1~5%` · API 응답 `>3s` · 특정 라우트 404/크래시 · FinOps `85%` 도달 · LLM 공급자 장애 | **3분 내 완화 / 30분 내 패치 PR** | ① 카나리 배포 자동 중단 및 이전 버전 롤백(30분 쿨다운·일 2회 상한으로 롤백 루프 차단) ② LLM `Pro → Flash` 또는 보조 모델(Gemini↔OpenAI) 자동 페일오버 ③ SRE/Dev 에이전트 원인 분석 + 핫픽스 PR 생성 → QA 100% PASS 대기 | Slack 즉시 알림 + 15분 내 상태 업데이트 |
| **SEV-3 (부분/UX 결함)** | 단일 화면 레이아웃 깨짐 · 콘솔 에러 증가 · 동일 CS 불만 1시간 내 5건 이상 집중 | **2시간 내 패치 PR / 다음 안전 창구 배포** | ① CS 에이전트 불만 클러스터링 → 재현 URL/뷰포트 첨부해 Dev/FE 티켓 생성 ② Frontend/Dev 자동 수정 PR → `qa/qa-dataset.json` 4-뷰포트 자동 검증 ③ 안전 배포 창구(`03:00` 또는 `15:00 KST`)에 카나리 배포 | `23:30 KST` 일일 오너 브리핑 포함 |
| **SEV-4 (최적화/예방)** | Core Web Vitals 하락 · `npm audit` Moderate CVE · 전환율/리텐션 하락 | **주간 사이클 자동 반영** | ① 주간 백로그 자동 등록 ② 수요일(보안)·목요일(성능/QA)·월요일(CRO A/B) 정기 스프린트에서 자동 개선 PR 생성 및 검증 | 주간 일요일 리포트 포함 |

### 3-2. 무인 에이전트 폭주 방지 서킷브레이커 (Anti-Loop Safety)
무인 운영에서 가장 위험한 사고 중 하나는 **"에이전트가 고치려다 무한 루프로 망가뜨리는 상황"**입니다. 이를 원천 차단하기 위해 모든 에이전트에 4중 서킷브레이커를 강제합니다.
1. **연속 실패 차단 (`consecutive_failures >= 3`)**: 동일 에이전트/워크플로우가 3회 연속 실패(빌드 실패, QA 탈락, API 오류)하면 해당 에이전트를 **자동 일시정지(`PAUSED`)**하고 오너에게 원인 로그와 함께 보고합니다.
2. **PR/이슈 폭주 제한**: 에이전트당 동시 오픈 PR 최대 **2개**, 하루 자동 생성 이슈 최대 **5개**, 자동 머지 하루 최대 **3회**로 상한 고정.
3. **롤백 스톰 차단**: 자동 롤백은 **30분당 최대 1회, 24시간 최대 2회**로 제한. 롤백 후에도 5xx가 유지되면 코드 문제가 아닌 외부 장애(DB/API)로 판정하고 롤백을 중단한 뒤 **정적 유지보수/페일오버 모드**로 전환.
4. **보안 패치 회귀 금지 마커**: `security-fix` 태그가 붙은 커밋은 자동 롤백 하한선(`min_safe_commit`)으로 고정되어, 자동 롤백이 과거 취약 버전을 되살리는 사고를 원천 차단.

### 3-3. 문제가 발생할수록 시스템이 강해지는 6단계 자가 개선(Self-Healing Immune Loop)

```mermaid
flowchart LR
    S1["1. Detect & Contain\n1분 감지 · 격리 · 롤백\n(서킷브레이커 보호)"] --> S2["2. Auto-Forensics\n로그 · Diff · WAF/CSP\n자동 원인 분석(RCA)"]
    S2 --> S3["3. Immunize (영구 면역)\nqa/qa-dataset.json 케이스 추가\n+ qa-gate.mjs 규칙 영구 편입"]
    S3 --> S4["4. Guarded Fix PR\n최소권한 브랜치 패치\n+ Zero-Bypass CI 100% PASS"]
    S4 --> S5["5. Windowed Canary\n동결시간 확인 후 10%→100%\n15분 관측 · 이상 시 즉시 복원"]
    S5 --> S6["6. Weekly Evolution\n매주 일요일 가드레일·WAF·\n에이전트 프롬프트 버전업"]
    S6 -.->|"면역 강화된 룰로 재투입"| S1
```

| 단계 | 자동 실행 메커니즘 | 산출물 (영구 자산으로 축적) |
| :-: | :--- | :--- |
| **1. 탐지·격리** | 1분 헬스체크·Sentry·Cloudflare WAF·FinOps 미터가 이상 징후 포착 즉시 격리/롤백 | `ops_audit_logs` 불변 해시 기록 |
| **2. 자동 포렌식(RCA)** | `Commander`가 장애 전후 30분 로그, 최근 배포 커밋 diff, 에러 스택, 공격 IP 패턴을 묶어 5-Why 원인 분석서 자동 작성 | `docs/postmortems/INC-YYYYMMDD-NN.md` |
| **3. 영구 면역화 (핵심!)** | **발생한 장애/공격을 재발 불가능하게 코드화**: UI/스크롤 결함이면 `qa/qa-dataset.json`에 신규 케이스(`QA-0XX`) 자동 추가, 보안 결함이면 `scripts/qa-gate.mjs` SAST/헤더 검사 규칙에 영구 편입 | `qa/qa-dataset.json` + `scripts/qa-gate.mjs` 영구 규칙 |
| **4. 가드 패치 PR** | 담당 에이전트(SRE/FE/SecOps)가 패치 + 신규 회귀 테스트를 PR로 제출 → `QA Gatekeeper`가 `tsc + audit + qa-gate + 4-뷰포트` 100% PASS 검증 | 검증 통과 PR (보안 경로는 `CODEOWNERS` 오너 승인) |
| **5. 창구 카나리 배포** | 배포 동결(`21:00–01:00`·주말)이 아닐 때만 배포(단, `SEV-1` 보안 핫픽스는 오너 Break-Glass 승인 하에 즉시 배포), 15분간 에러율/지연 관측 | Vercel 프로덕션 릴리스 + 롤백 기준점 갱신 |
| **6. 주간 자가 진화** | 매주 일요일 `Commander` + `Analytics`가 한 주간 모든 인시던트·차단 공격·CS 불만을 분석해 ① WAF 룰 강화 ② CS RAG 답변 보강 ③ 에이전트 프롬프트 개선안을 오너 주간 리포트로 제출 | 주간 진화 리포트 & 차주 자동 로드맵 |

---

## PART 4. 지금 바로 적용 가능한 v2.3 긴급 보안 하드닝 패치 목록

이번 3각 `pro` 감사에서 포착된 **코드 레벨 취약점은 외부 키 없이도 지금 즉시 전량 패치 가능**합니다:
1. **`supabase/migrations/002_security_hardening.sql` 추가**: `CRIT-01`(프로필 컬럼 승격 차단), `CRIT-02`(`coupons` RLS 활성화), `HIGH-03~05`(채팅/기억 서버 전용화·복합 FK·`redeem_coupon_safe` 강화·`auth.users` 트리거·원자적 `reserve_voice_seconds_safe` 리스 RPC·불변 감사 로그·인덱스).
2. **프론트엔드·가드레일 패치 (`F-02~06`, `F-10`)**:
   - `src/lib/security.ts`: `NFKC` 정규화 + 제로폭/Bidi/C1 제거 + `FORBIDDEN_KEYS`(`__proto__`/`constructor`/`prototype`) 차단 + 중첩 상태 원소별 타입 검증기.
   - `src/store/useUniverseStore.ts` + `TalkRoomPage.tsx` + `MomentsBar.tsx`: `injectMomentReply` 안전 가드레일 적용, 위기/인젝션 차단 시 `incrementBond: false` 수정(축하 폭죽 오작동 제거), `setNickname` 정제.
   - `src/services/universeApi.ts`: 미구현 서버 분기 페일클로즈(`ok: false`) + 텔레메트리 쿠폰 코드 마스킹 + `crypto.randomUUID()`.
3. **CI/CD·자동화 엔진 패치 (`GHA-01~07`, `OPS-01~02`, `QA-01~04`)**:
   - `ops/inngest-autonomous-ops.ts`: `isDeployFreezeActive` / `evaluateFinOpsBudget` `NaN`/음수 페일클로즈 + 금요일 `17:30 KST` 단일 로직 통일.
   - `.github/workflows/*.yml`: 미사용 `issues: write` & 불필요 `npm ci` 제거, `persist-credentials: false`, `timeout-minutes`, `concurrency`, 전체 `npm audit`(dev 포함) 적용, `.github/CODEOWNERS` 추가.
   - `scripts/qa-gate.mjs`: SAST 패턴 확대(`+=`, `srcDoc`, `outerHTML`, `window.open` 등), `AbortSignal.timeout(10000)` + `Content-Type`/`<div id="root">`/Origin 검사 + CSP/HSTS 지시문 값 강도 검증 + `qa-dataset` `>= 22` 검증.
4. **`/ops` 접근 정책 정비 (`F-01`)**: 상용화 전 고객 푸터·`robots.txt` 노출 제거 및 빌드 플래그/어드민 접근 게이트 적용.
