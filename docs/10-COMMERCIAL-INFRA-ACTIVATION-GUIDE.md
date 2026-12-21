# GOOD LUCK UNIVERSE — 상용 인프라 10분 활성화 런북 (v2.5)

> **목적:** 현재 정적 Zero-Cost 프로토타입(`localStorage` 모드)에서 실제 상용 서비스로 전환할 때 오너가 **10분 내**에 `IMP-01`, `IMP-02`, `IMP-03`을 순서대로 활성화할 수 있는 실행 체크리스트입니다.
> **원칙:** 모든 클라이언트 키(`VITE_*`)와 서버 전용 키(`SERVICE_ROLE`, `WEBHOOK_SECRET`, `AWS_SECRET`)는 반드시 분리하며, 무인 에이전트에는 `service_role` 키를 절대 부여하지 않습니다.

---

## 0. 10분 활성화 타임라인 요약

| 단계 | 항목 | 예상 시간 | 완료 기준 |
| :--- | :--- | :---: | :--- |
| **Step 1** | **IMP-01** Supabase `001→002` 마이그레이션 + Toss/Stripe 결제 키 연결 | 4분 | RLS 정책 활성화 + `redeem_coupon_safe` RPC 동작 + 결제 웹훅 서명 검증 통과 |
| **Step 2** | **IMP-02** `ops.goodluckuniverse.com` 서브도메인 분리 + Cloudflare Access FIDO2 MFA | 3분 | 공개 도메인 `/ops` 비활성화 + `ops.` 도메인 FIDO2 하드웨어 키 인증 통과 |
| **Step 3** | **IMP-03** Cloudflare WAF/Turnstile + Upstash Redis + S3 Object Lock WORM 백업 | 3분 | WAF/Turnstile 동작 + 레이트리밋 차단 확인 + `backup-encrypted-s3-worm.yml` 첫 성공 |

---

## 1. [IMP-01] Supabase Postgres (`001→002`) & 결제/인증 키 연결 (4분)

### 1-1. Supabase 프로젝트 생성 & 스키마·보안 마이그레이션
1. [Supabase Dashboard](https://supabase.com/dashboard)에서 프로덕션 프로젝트 생성 (**Region: `ap-northeast-2` Seoul**, **PITR 활성화** 권장).
2. `SQL Editor`에서 아래 두 마이그레이션을 **반드시 순서대로** 실행합니다.
   - 1차 기본 스키마·RLS: `supabase/migrations/001_goodluck_universe_rls.sql`
   - 2차 보안 하드닝(`CRIT-01~03`, `HIGH-03~05`, `MEDIUM-01~02`): `supabase/migrations/002_security_hardening.sql`
3. 적용 검증 쿼리 실행:
   ```sql
   -- 모든 핵심 테이블에 RLS 활성화 여부 확인 (전부 true여야 정상)
   SELECT tablename, rowsecurity
   FROM pg_tables
   WHERE schemaname = 'public'
     AND tablename IN (
       'profiles', 'chat_threads', 'chat_messages', 'coupons',
       'coupon_redemptions', 'voice_call_quotas', 'finops_daily_spend',
       'ops_audit_logs', 'payment_webhook_events'
     );
   ```

### 1-2. Vercel 환경변수 & 서버 전용 시크릿 분리 주입
- **Vercel Production (공개 클라이언트 허용 — `VITE_*`만):**
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
  - `VITE_SENTRY_DSN` / `VITE_POSTHOG_KEY` (선택)
- **Supabase Edge Functions / Vercel Server-Only (브라우저 번들 절대 금지):**
  - `SUPABASE_SERVICE_ROLE_KEY` (결제 웹훅·쿠폰/보이스 쿼터 RPC 전용)
  - `REDEMPTION_ABUSE_HMAC_SECRET` (`openssl rand -hex 32`로 신규 생성)
  - **국내 PG (Toss Payments):** `TOSS_CLIENT_KEY`, `TOSS_SECRET_KEY`, `TOSS_WEBHOOK_SECRET`
  - **글로벌 PG (Stripe 병행 시):** `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
  - **AI / 보이스:** `GEMINI_API_KEY`, `OPENAI_API_KEY`, `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`
  - **안전 킬스위치:** `ALLOW_AUTONOMOUS_DEPLOY=false` (기본값 유지, L3 승인 시에만 일시 해제)

> **주의:** Toss/Stripe 웹훅 엔드포인트는 서명 검증 후 `public.payment_webhook_events` 멱등키(`event_id`)를 먼저 `INSERT ON CONFLICT DO NOTHING` 처리하여 중복 지급을 원천 차단합니다.

---

## 2. [IMP-02] `ops.goodluckuniverse.com` 서브도메인 분리 + Cloudflare Access FIDO2 MFA (3분)

### 2-1. 어드민 번들 및 서브도메인 분리
1. Vercel에서 어드민 전용 프로젝트(또는 환경변수 `VITE_APP_SURFACE=ops`)를 생성하고 커스텀 도메인 **`ops.goodluckuniverse.com`**을 연결합니다.
2. 공개 소비자 도메인(`goodluckuniverse.com`)에서는 `/ops` 라우트를 빌드/노출에서 제외하거나 `404`로 응답하도록 전환합니다(`HIGH-06` 완전 해소).

### 2-2. Cloudflare Zero Trust Access + FIDO2 하드웨어 키 강제
1. **Cloudflare Zero Trust → Access → Applications → Add an application → Self-hosted** 선택.
2. Application 도메인에 `ops.goodluckuniverse.com` 등록, 세션 수명 **8 hours** 설정.
3. **Access Policy (Allow):**
   - `Include`: 오너/핵심 운영자 이메일(Google Workspace / GitHub SSO)
   - `Require`: **Authentication Method = `hwk` (FIDO2 / WebAuthn 하드웨어 키 또는 Passkey)**
4. **Origin Protection:** Vercel/Edge 미들웨어에서 `Cf-Access-Jwt-Assertion` 헤더의 서명(JWKS)과 `aud` 클레임을 검증하여 Cloudflare 우회 직접 접속을 차단합니다.

---

## 3. [IMP-03] Cloudflare WAF · Turnstile · Upstash Redis · S3 Object Lock WORM (3분)

### 3-1. Cloudflare WAF + Origin Lock + Turnstile
1. 도메인 네임서버를 Cloudflare로 위임하고 DNS 레코드를 **Proxied (주황 구름)** 상태로 전환합니다.
2. **Security → WAF:**
   - `Cloudflare Managed Ruleset` + `OWASP Core Ruleset` 활성화.
   - Rate Limiting Rule: `/api/*` 경로 IP당 1분 60회 초과 시 `Managed Challenge` 또는 `Block`.
3. **Cloudflare Turnstile:** 사이트 생성 후 키를 발급받아 환경변수에 주입합니다.
   - 클라이언트: `TURNSTILE_SITE_KEY`
   - 서버 검증: `TURNSTILE_SECRET_KEY` (대상: `/api/auth`, `/api/chat`, `/api/coupons`, `/api/waitlist`)

### 3-2. Upstash Redis 분산 레이트리밋
1. [Upstash Console](https://console.upstash.com/)에서 Seoul(`ap-northeast-2`) Redis DB 생성.
2. 서버 환경변수에 `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` 주입.
3. 슬라이딩 윈도우 기준 적용: 비로그인 IP 분당 20회, 로그인 유저 분당 40회, 쿠폰 시도 시간당 5회.

### 3-3. 교차 계정 AWS S3 Object Lock (COMPLIANCE) WORM 백업 활성화
1. **운영 계정과 분리된 별도 AWS 보안 백업 계정**에서 S3 버킷 생성:
   - **Versioning:** Enabled (필수)
   - **Object Lock:** Enabled (**Default Retention: `COMPLIANCE`, `30 days`** — 루트 계정 포함 누구도 조기 삭제/덮어쓰기 불가)
   - **Block Public Access:** 4개 옵션 모두 ON
2. 백업 업로더 전용 IAM 사용자 생성 후 **`PutObject` 단일 권한만 부여** (`DeleteObject`, `PutObjectRetention` 절대 금지):
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Action": ["s3:PutObject"],
         "Resource": "arn:aws:s3:::YOUR-WORM-BUCKET/goodluck-prod/*"
       }
     ]
   }
   ```
3. 오프라인 금고(오너 개인 비밀번호 관리자)에서 `age` 키쌍 생성:
   ```bash
   age-keygen -o goodluck-backup-master.key
   # 출력된 public key (age1...)만 GitHub Secret에 등록하고 private key 파일은 오프라인 금고 보관!
   ```
4. **GitHub Repository → Settings → Secrets and variables → Actions**에 아래 시크릿 등록:
   - `SUPABASE_DB_URL` (읽기 전용 백업 Role 또는 Postgres 연결 URI)
   - `BACKUP_S3_BUCKET` (예: `goodluck-worm-backups-kr`)
   - `BACKUP_S3_PREFIX` (선택, 기본 `goodluck-prod`)
   - `BACKUP_AWS_REGION` (기본 `ap-northeast-2`)
   - `BACKUP_AWS_ACCESS_KEY_ID` / `BACKUP_AWS_SECRET_ACCESS_KEY` (`PutObject` 전용 키)
   - `BACKUP_AGE_RECIPIENT` (`age1...` 공개키 — 권장) *또는* `BACKUP_AES256_KEY_HEX` (64자리 hex)
5. **즉시 검증:** GitHub Actions → **`SecOps WORM · Daily Encrypted Postgres Backup to S3 Object Lock`** → **Run workflow** 실행 후 S3 객체 메타데이터(`ObjectLockMode=COMPLIANCE`, `sha256`) 확인.

---

## 4. 최종 Go-Live 체크리스트

- [ ] `001_goodluck_universe_rls.sql` → `002_security_hardening.sql` 적용 및 전 테이블 `rowsecurity = true` 확인
- [ ] `VITE_*` 번들에 `SERVICE_ROLE` / `TOSS_SECRET` / `AWS_SECRET` 문자열 0건 검증
- [ ] `ops.goodluckuniverse.com` FIDO2 키 미소지 브라우저에서 접근 차단 확인
- [ ] Cloudflare WAF + Turnstile + Upstash Redis 429 응답 테스트 통과
- [ ] `.github/workflows/backup-encrypted-s3-worm.yml` 수동 실행 녹색 통과 및 임시 스테이징 DB 복호화·복구 훈련 완료
- [ ] 90일 시크릿 로테이션 캘린더 등록 (분기 1회 키 교체 + 월 1회 백업 복구 리허설)
