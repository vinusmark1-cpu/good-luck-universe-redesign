# GOOD LUCK UNIVERSE — 최종 완성도·보안 감사 보고서 & 100% 무인 24×7 자동 성장 운영 기획안

- **문서 번호**: `docs/07-SECURITY-AUDIT-AND-24X7-AUTONOMOUS-OPS.md`
- **작성일**: `2026-12-18`
- **대상 프로젝트**: `good-luck-universe-redesign` (`v2.1-qa-layout-scroll`, `https://good-luck-universe-redesign.vercel.app`)
- **검수 방식**:
  - 현재 실행 환경에는 `페이블 5.2` / `아스트라 6.3` 모델 식별자가 별도 등록되어 있지 않아, 동일한 목적의 **이중 교차 감사**를 위해 독립된 2개 전문 서브에이전트(① 개발 완성도 검수관, ② OWASP·클라이언트·배포 보안 감사관) 병렬 감사 + `npm audit` + 실서비스 HTTP 헤더/라우트 직접 점검을 수행했습니다.

---

## PART 1. 최종 개발 완성도 검수 (Frontend Demo vs. Commercial Launch)

### 1-1. 종합 판정
| 구분 | 완성도 | 판정 요약 |
| :--- | :---: | :--- |
| **프론트엔드 인터랙티브 프로토타입 (v2.1)** | **92%** | 21개 `<Route>` 연결 완료, 내부 깨진 링크 `0건`, 이미지 에셋 누락 `0건`, `tsc --noEmit` 에러 `0건`, `npm audit` 취약점 `0건`, 4개 뷰포트 `18/18` QA 통과 |
| **라이브 배포 무결성 (Vercel)** | **주의 (P0 발견)** | 루트(`/`)는 `200 OK`이나, `/worlds`·`/cast`·`/talk/seoha` 등 **서브 경로 직접 접속·새로고침 시 Vercel에서 `HTTP 404` 반환** (즉시 수정 필요) |
| **실제 상용 서비스 출시 기준 (Full-Stack)** | **38%** | AI 채팅·보이스콜·결제·쿠폰·알림·만세력이 모두 클라이언트(`localStorage`) 시뮬레이션 단계. 실서비스 오픈 전 백엔드·DB·결제·보안 헤더 필수 |

### 1-2. 프론트엔드 세부 미완/보완 포인트 (즉시 개선 가능)
1. **[P0] Vercel 서브 라우트 `404` 오류**: API 업로드 정적 배포 시 `vercel.json`의 SPA 리라이트가 적용되지 않아 딥링크/새로고침 시 `404` 발생 → `vercel.json` 라우팅 규칙 및 배포 설정 수정 필요.
2. **초기 JS 번들 크기 초과**: `vite.config.ts`의 `manualChunks`에 `'react-dom'`만 지정되어 `'react-dom/client'`가 메인 청크로 누출됨 (초기 gzip `168.3KB` vs 목표 `120KB` 미만). `PhotoCollectedModal`의 `canvas-confetti`도 지연 로딩 권장.
3. **`KO/EN` 다국어 부분 연결**: `AppShell.tsx`의 언어 토글이 상단 데스크톱 메뉴 7개와 검색 버튼만 영어로 바꾸고, 사이드바·모바일 탭·본문은 한국어 고정.
4. **미연결/토스트 전용 UI 흐름**:
   - `FortunePages.tsx:179-185` (`2027 전체 리포트 1,000원 열기`) & `MembershipPage.tsx:106-154` (라이트/프리미엄 결제) → 토스트 시뮬레이션.
   - `MembershipPage.tsx:18-26` (앱 출시 알림 이메일) → 이메일 문자열 미저장.
   - `ContentsPage.tsx` → `useUniverseStore`의 `collectedPhotocards` 미연동.
   - `FortunePages.tsx:229` → 사주 보이즈 상담관 5인 전부 `/talk/seoha`로 링크.
   - `AppShell.tsx:492` → 가짜 사업자등록번호(`000-00-00000`) 및 통신판매업번호 플레이스홀더.
5. **접근성(a11y) 보완점**: `FortunePages.tsx:338-349` 데일리 타로 카드(`<TiltCard>`)가 `<div>` `onClick` 전용이라 키보드(`Tab`/`Enter`) 선택 불가; `EventsPage.tsx` 비밀 편지 모달 `Escape` 키 닫기 누락.

### 1-3. 상용화(Commercial Launch) 필수 백엔드 갭
- **인증/DB**: Supabase/PostgreSQL 기반 계정 로그인(소셜/이메일), 유저별 데이터 클라우드 동기화, 이벤트 연령/기간 자격 서버 검증.
- **실제 AI/보이스**: 서버 프록시 LLM 스트리밍(Vercel AI SDK), 벡터 기억(Mem0/pgvector), 실제 TTS/WebRTC 보이스콜(Pipecat/LiveKit) + 서버 강제 30초 무료 제한.
- **결제/정산**: Toss Payments / PortOne / Stripe 정기구독·단건결제·웹훅·환불 처리.
- **선제 푸시**: Service Worker Web Push(VAPID) / FCM / APNs + `Inngest` 스케줄러.
- **SEO·관측성**: Open Graph 메타태그(`og:image` 등), `robots.txt`, `sitemap.xml`, Sentry 에러 추적, PostHog/GA4 퍼널 분석.

---

## PART 2. 종합 보안 취약점 점검 결과 (`SEC-01` ~ `SEC-12`)

### 2-1. 안전 확인 항목 (Baseline PASS)
- **XSS / DOM Injection 기본 방어 양호**: `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`, `javascript:` URL 전무(`0건`).
- **Open Redirect / Tabnabbing 안전**: 외부 `target="_blank"` 링크 `0건`, `navigate()`에 외부 URL 입력 경로 없음.
- **의존성·시크릿 위생 양호**: `npm audit` 취약점 **`0건`**, 소스 코드 내 하드코딩된 API 키/토큰 **`0건`**, 프로덕션 소스맵 미노출.

### 2-2. 발견된 보안 취약점 목록 (심각도순)

| ID | 심각도 | 영역 | 위치 | 취약점 내용 및 위험 | 권장 방어 조치 |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **SEC-01** | **High** | HTTP 보안 헤더 | `vercel.json:1-15` | `CSP`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `COOP` 전부 미설정 + `access-control-allow-origin: *` 노출 (클릭재킹·XSS 파급·Referer 유출 위험) | `vercel.json` 전역 헤더에 엄격한 CSP + 6대 보안 헤더 즉시 적용 |
| **SEC-02** | **High** | 클라이언트 신뢰/변조 | `useUniverseStore.ts:231,263-282`, `VoiceCallModal.tsx:14,44-52`, `EventsPage.tsx:29,173-174` | `localStorage`에서 VIP 쿠폰(`GL-VIP-FREE`, 30만 원 상당)·호감도·포토카드 해금 판정, React 상태만으로 30초 보이스콜 무료 제한 → 개발자도구 변조/모달 재오픈으로 무제한 우회 가능 | 모든 유료 권한·쿠폰·할인 자격·30초 통화 쿼터를 인증된 서버 DB에서 검증·집행 |
| **SEC-03** | **High** *(Phase 4B)* | OWASP LLM Top 10 | `useUniverseStore.ts:210-228`, `TalkRoomPage.tsx:555-561`, `VoiceCallModal.tsx` | 실제 LLM/Mem0/TTS 연동 시 ① 닉네임·기억(`memories`) 경유 간접 프롬프트 인젝션, ② 타 유저 벡터 메모리 유출(PIPA 위반), ③ 무제한 토큰/TTS/WebRTC 비용 폭탄(Denial of Wallet) | 시스템 프롬프트 격리, 구조화 JSON 기억 추출, 세션 기반 `userId` 테넌트 격리, ZDR API, 서버 Rate-limit + 30s WebRTC TTL 강제 |
| **SEC-04** | **Medium** | 공급망 / CDN | `index.html:11-14` | `cdn.jsdelivr.net` Pretendard CSS에 SRI(`integrity`) 및 `crossorigin` 누락, 외부 폰트 CDN 의존성 | 폰트 자체 호스팅(`@fontsource`/WOFF2) 권장; 임시 조치로 `integrity="sha384-..."` + `crossorigin="anonymous"` 적용 |
| **SEC-05** | **Medium** | 상태 복원 / DoS | `useUniverseStore.ts:474-476`, `App.tsx:85-86`, `AppShell.tsx:64,84` | `localStorage` 스키마 검증(`merge`/`version`) 없음 + `<AppShell>`이 `RouteErrorBoundary` 바깥에 마운트되어 손상된 JSON 저장 시 복구 불가 화이트스크린 | Zustand `version`+Zod/타입가드 `merge` 검증 추가 및 `<AppShell>` 최상위 `ErrorBoundary`(초기화 복구 버튼 포함) 감싸기 |
| **SEC-06** | **Medium** | 입력 검증 / DoS | `TalkRoomPage.tsx:34-36,88,116` | `?r=` 쿼리 파라미터에 `Number.isInteger()` 검증 누락 → 소수점(`?r=0.5`) 링크 접속 시 `activeRole`이 `undefined`가 되어 즉시 크래시(`TypeError`) | `/^\d+$/` 정규식 + `Number.isInteger` 검증 및 `cast.roles[0]` 폴백 강제 |
| **SEC-07** | **Medium** | 개인정보 / 저장소 | `useUniverseStore.ts:43,47,55`, `FortunePages.tsx:101-108` | 사적 롤플레이 대화, 개인사 기억(`면접`/`이직`/`연애`), 출생연도가 `localStorage`에 평문 무기한 보관 | 상용화 시 서버 암호화 저장 이전, 클라이언트 저장 최소화 및 세션 전용 모드 옵션 제공 |
| **SEC-08** | **Low** | 입력 길이 / 저장소 DoS | `TalkRoomPage.tsx:555-561`, `MomentsBar.tsx:211-217` | 채팅·모멘츠 입력창에 `maxLength` 제한 및 `QuotaExceededError` 예외 처리 누락 | `maxLength={500}` 적용 및 스토어 단 문자열 절단·용량 예외 처리 |
| **SEC-09** | **Low** | 시크릿 위생 | `.gitignore:1-5` | `.env`, `.env.local`, `*.pem`, `*.key` 패턴 누락 (백엔드 키 추가 시 Git 유출 위험) | `.gitignore`에 환경변수/키 파일 패턴 즉시 추가 + GitHub Secret Scanning 활성화 |
| **SEC-10** | **Low** | 캐시 / 리라이트 | `vercel.json:4-13` | 해시 없는 `/assets/*.webp`에 1년 `immutable` 캐시 적용, 향후 `/api/*` 경로가 `index.html`로 덮일 위험 | `src/assets/` Vite 해시 임포트 또는 `stale-while-revalidate` 전환, 리라이트에서 `/api/`·정적 파일 제외 |
| **SEC-11** | **Low** | 데이터 보호 UX | `MyHubPages.tsx:97-107`, `useUniverseStore.ts:453-472` | "기록 모두 지우기"가 확인 모달 없이 1클릭 즉시 삭제되며 `localStorage` 키 자체를 제거하지 않음 | 2단계 확인 모달 추가 + `localStorage.removeItem('good-luck-universe-v2')` 완전 삭제 |
| **SEC-12** | **Info** | 의존성 / 법무 | `package.json:19`, `AppShell.tsx:492` | `vaul` 패키지 업스트림 유지보수 중단 상태, 푸터 사업자 정보 플레이스홀더 | 추후 Radix Dialog/Base UI 전환 계획 수립, 상용 오픈 전 실제 사업자/약관 분리 |

---

## PART 3. 100% 무인 자동 성장 웹사이트 운영 아키텍처 (24시간 × 7일)

### 3-1. 핵심 철학: "폐쇄 루프(Closed-Loop) 자동 성장 + 안전장치(Guardrails)"
웹사이트가 사람 개입 없이 **스스로 방어하고, 개선하고, 고객을 응대하고, 트래픽을 키워 매출을 늘리려면** 단순 크론잡이 아니라 **"관측(Observe) → 판단(Decide) → 실행(Act) → 검증(Verify) → 배포/학습(Ship & Learn)"**의 순환 루프와 **엄격한 권한·예산·롤백 안전장치**가 결합되어야 합니다.

```mermaid
flowchart LR
    U["유저 트래픽 · CS · 결제 · 로그"] --> A["Analytics & FinOps Agent\n(KPI · 이탈 · 원가 분석)"]
    U --> CS["CS & Retention Agent\n(24/7 실시간 응대 · 선제 DM)"]
    U --> SEC["SecOps Sentinel Agent\n(WAF · 취약점 · LLM 방어)"]

    A --> CMD["Commander Orchestrator\n(우선순위 · 예산 · 배포동결 통제)"]
    CS --> CMD
    SEC --> CMD

    CMD --> DEV["SRE / Backend Dev Agent"]
    CMD --> FE["Frontend / CRO Agent"]
    CMD --> CNT["Content & Lore Agent"]
    CMD --> MKT["Growth / SEO Marketing Agent"]

    DEV --> QA["QA Regression Gatekeeper\n(qa/qa-dataset.json 4-뷰포트 자동검증)"]
    FE --> QA
    CNT --> QA

    QA -->|"100% PASS"| PROD["Vercel Production\n(카나리 배포 · 3분 자동 롤백)"]
    MKT --> U
    PROD --> U
```

### 3-2. 9개 무인 전담 에이전트 편제표

| # | 에이전트명 | 역할 및 핵심 미션 | 자율 권한 등급 | 핵심 자동화 툴/연동 |
| :-: | :--- | :--- | :---: | :--- |
| **0** | **Commander (총괄 오케스트레이터)** | 전체 8개 에이전트 스케줄·충돌 중재, 작업 티켓 배정, 일간/주간 오너 브리핑, 피크타임 배포 동결 및 비상 킬스위치 통제 | L2 (총괄) | Inngest / Temporal + GitHub Projects + Slack |
| **1** | **SecOps Sentinel (보안·방어)** | 24/7 WAF/Rate-limit 이상 트래픽 차단, 매일 `npm audit`·Dependabot·Secret 스캔, CSP 위반 로그 분석, LLM 프롬프트 인젝션 탐지 | L1 (방어 자동) | Cloudflare WAF + GitHub Advanced Security + Sentry |
| **2** | **SRE / Backend Dev (백엔드·인프라)** | API/DB 헬스체크(1분 주기), 에러율 `>1%` 시 3분 내 자동 롤백, DB 백업·인덱스 최적화, 결제 웹훅/구독 정합성 감시, 버그 수정 PR | L1 (복구/패치) | Vercel API + Supabase + GitHub Actions |
| **3** | **Frontend / CRO (프론트·성능·전환)** | Core Web Vitals(LCP/CLS/INP) 감시, 번들 크기 회귀 차단, 이탈 높은 페이지 CTA/카피 A/B 변형 PR 생성, 접근성·다국어 보완 | L1 (PR 생성) | Lighthouse CI + PostHog Experiments + Vite |
| **4** | **QA Gatekeeper (검수·품질 문지기)** | 모든 코드·콘텐츠 PR마다 `qa/qa-dataset.json` 기반 4개 뷰포트(`360/390/1024/1440`) Playwright 회귀·스크롤·콘솔 검증, 100% PASS 시만 머지 승인 | **필수 게이트** | Playwright + `qa/qa-dataset.json` + GitHub Checks |
| **5** | **CS & Retention (고객응대·이탈방지)** | 24/7 실시간 고객 문의 자동 응대(`<10초`), 결제·버그 티켓 분류 및 SRE 자동 전달, 규정 내 소액 환불 처리, 48h/7d 미접속 유저 캐릭터 선제 DM 발송 | L1/L2 | Helpdesk Webhook + LLM RAG + Inngest Push |
| **6** | **Content & Lore (콘텐츠·세계관)** | 매일 자정 타로·운세·24시간 모멘츠 갱신, 주간 신규 스토리 에피소드·캐스트 대사 초안 작성, 세계관 톤(35mm 시네마틱·캐릭터성) 일관성 검수 | L1 (예약 발행) | CMS / Supabase + Brand Tone Checker |
| **7** | **Growth & SEO Marketing (마케팅·유입)** | 검색 트렌드(사주/운세/AI대화) 수집 → `/contents` SEO 아티클 자동 발행, SNS 숏폼/카드뉴스 생성·예약 배포, 유입→대화→결제 전환 퍼널 실험 | L1/L2 | Search Console API + SNS Buffer/API + PostHog |
| **8** | **Analytics & FinOps (데이터·수익성)** | 일일 DAU·D1/D7 리텐션·전환율·ARPU vs LLM/TTS/Vercel 원가 집계, 원가율 초과 시 경량 모델(`Flash`) 자동 전환, 주간 성장 액션 3건 도출 | L1 (리포트/쿼터) | PostHog + Stripe/Toss API + LLM Usage Meter |

---

### 3-3. 24시간 × 7일 무인 운영 타임테이블 (KST 한국 시간 기준)

> **굿럭 유니버스의 트래픽 특성**: 감성 AI 롤플레이·사주/타로 서비스는 **출근길(08:00~09:30)**, **점심(12:00~13:30)**, 그리고 **야간 피크(21:00~01:00)**에 트래픽과 결제가 집중됩니다. 따라서 **코드 변경/배포는 저트래픽 심야(02:00~04:30)와 오후(15:00~17:30)에 집중**하고, **21:00~01:00 피크타임은 배포 완전 동결(Freeze) + 실시간 방어 모드**로 설계합니다.

#### A. 24시간 상시 이벤트 기반(Event-Driven) 대기조 (00:00 ~ 24:00)
- **SecOps Sentinel**: 1분 주기 이상 트래픽/브루트포스/LLM 프롬프트 인젝션 패턴 실시간 탐지 & IP/세션 자동 레이트리밋.
- **SRE Monitor**: 1분 주기 합성 헬스체크(`/` + `/talk/seoha` + API + 결제 웹훅) → 5xx 에러율 `>1%` 또는 연속 3회 실패 시 **즉시 이전 정상 배포로 자동 롤백** + 장애 분석 티켓 발행.
- **CS Agent**: 고객 문의 접수 후 10초 이내 1차 자동 답변, 버그/결제 오류는 재현 로그 첨부해 SRE 큐로 자동 에스컬레이션.
- **QA Gatekeeper**: GitHub PR 생성 즉시 `tsc` + `lint` + `npm audit` + `qa/qa-dataset.json` 4-뷰포트 Playwright 자동 실행.

#### B. 시간대별 정밀 배치 스케줄 (KST 00:00 ~ 23:59)

| 시간 (KST) | 구간 성격 | 주 담당 에이전트 | 자동 수행 작업 |
| :--- | :--- | :--- | :--- |
| **00:00 – 00:30** | 자정 리추얼 전환 | **Content**, **SRE** | ① 오늘의 타로/오행 자정 시드 갱신 ② 24시간 모멘츠 신규 컷 오픈 ③ Supabase 일일 전체 스냅샷 백업 검증 |
| **02:00 – 03:00** | 심야 보안·의존성 점검 | **SecOps**, **SRE** | ① `npm audit`·의존성 CVE·GitHub Secret 전수 스캔 ② 보안 헤더·CSP 위반 리포트 점검 ③ DB 슬로우 쿼리/인덱스 자동 분석 |
| **03:00 – 04:30** | 심야 무인 패치·QA·배포 | **Backend Dev**, **Frontend**, **QA** | ① 보안/버그 자동 패치 PR 생성 ② `qa/qa-dataset.json` 전 라우트 4-뷰포트 회귀 테스트 ③ **100% PASS 시 자동 머지 & 카나리 배포** (실패 시 자동 보류) |
| **06:00 – 07:30** | 모닝 정산 & SEO 발행 | **Analytics/FinOps**, **Marketing** | ① 전일 DAU·리텐션·전환율·LLM/TTS 원가(COGS) 정산 ② 검색 트렌드 기반 `/contents` SEO 아티클 1편 초안·발행 및 `sitemap.xml` 갱신 |
| **08:00 – 09:30** | 출근길 선제 리텐션 피크 | **CS/Retention**, **SRE** | ① `08:00` 예약 유저 대상 캐릭터 모닝 선제 DM/푸시 발송 ② 출근길 API 응답속도·LLM 지연시간 집중 감시 |
| **10:00 – 11:30** | CS 인사이트 → 개발 백로그화 | **CS**, **Commander** | ① 전일 CS 문의·환불·불만 키워드 Top 5 클러스터링 ② 제품 결함/UX 마찰 항목을 자동으로 Dev/FE 작업 티켓으로 변환·우선순위 배정 |
| **12:00 – 13:30** | 점심 트래픽 & SNS 배포 | **Marketing**, **Analytics** | ① 점심 피크 유입 채널·전환 퍼널 실시간 트래킹 ② SNS 숏폼/포토카드 티저 자동 예약 발행 및 반응률 수집 |
| **15:00 – 17:30** | 오후 개선·CRO 스프린트 | **Frontend**, **Content**, **QA** | ① 이탈 구간 개선 UI/A-B 테스트 PR 생성 ② 신규 스토리 선택지·캐스트 대사 톤 검수 ③ QA 스테이징 검증 완료 후 피크 전 마지막 안전 배포(17:30 마감) |
| **18:00 – 20:30** | 프라임타임 사전 점검 | **SRE**, **FinOps**, **Marketing** | ① LLM/TTS 일일 잔여 쿼터 및 캐시 워밍 점검 ② 48시간 미접속 휴면 위험 유저에게 "서하/하늘이가 기다려요" 맞춤 선제 DM 트리거 |
| **21:00 – 01:00** | **핵심 피크타임 (배포 동결)** | **SecOps**, **SRE**, **CS** | 🔒 **코드/DB 스키마 배포 전면 동결(Deploy Freeze)**. 고가용성 모니터링, 실시간 CS 응대, 이상 트래픽/어뷰징 차단, 장애 시 롤백만 허용 |
| **23:30 – 23:59** | 일일 오너 브리핑 | **Commander**, **Analytics** | 오너(대표님)에게 Slack/이메일 1페이지 요약 발송: 매출·신규유입·CS 해결률·보안차단·자동배포 내역 + **승인 대기(L3) 안건만 체크박스 정리** |

#### C. 요일별(월~일) 주간 자동 성장 사이클

| 요일 | 주간 특화 미션 | 주 담당 에이전트 |
| :---: | :--- | :--- |
| **월** | **주간 성장 전략 & A/B 실험 개시** — 지난주 퍼널 이탈 Top 2 진단 후 이번 주 실험 2건(히어로 카피·결제 동선 등) 자동 셋업 | Commander · Analytics · Marketing · FE |
| **화** | **콘텐츠·SEO 확장 데이** — 신규 24h 모멘츠 팩 + `/contents` SEO 매거진 2편 발행 + 내부 링크 최적화 | Content · Marketing · QA |
| **수** | **심층 보안·모의 방어 데이** — OWASP 헤더/인증/RLS 정책 점검 + LLM 프롬프트 인젝션 레드팀 시뮬레이션(방어 테스트) + 패키지 패치 | SecOps · SRE · QA |
| **목** | **성능·QA 데이터셋 진화 데이** — Lighthouse/번들 최적화 + 신규 UI 케이스를 `qa/qa-dataset.json`에 자동 추가(`QA-CYCLE-N`) | Frontend · QA · Backend Dev |
| **금** | **주말 프로모션 준비 & 배포 락** — 주말 한정 이벤트/비밀 편지/SNS 콘텐츠 예약 완료 후 17:30부터 주말 배포 동결 | Marketing · Content · Commander |
| **토** | **주말 고트래픽 집중 방어** — CS·SRE·SecOps 실시간 무인 방어 우선, 바이럴 키워드 포착 시 SNS 반응형 포스트만 자동 발행 | SRE · CS · SecOps · Marketing |
| **일** | **FinOps 원가 최적화 & 차주 로드맵** — 주간 DB 정리·미사용 캐시/로그 아카이빙·LLM 모델 단가 최적화 + 다음 주 실행 계획서 자동 생성 | FinOps · SRE · Commander |

---

### 3-4. 100% 무인 운영을 망가지지 않게 지키는 5대 안전장치 (Guardrails)

1. **절대 머지 금지 게이트 (Zero-Bypass CI)**:
   - 어떤 에이전트(Dev/FE/Content)도 `main`에 직접 커밋 불가.
   - 반드시 `PR 생성 → tsc + eslint + npm audit + Playwright(qa/qa-dataset.json) 100% PASS → 자동 머지` 파이프라인 통과 필수.
2. **3단계 자율 권한 매트릭스 (L1 / L2 / L3)**:
   - **L1 완전 무인 (자동 실행)**: 버그/레이아웃 수정, `qa-dataset` 회귀 검증, 일반 CS 답변, 매일 타로/모멘츠/SEO 발행, 악성 IP 차단, 장애 시 이전 버전 롤백.
   - **L2 조건부 무인 (한도 내 자동)**: 규정 충족 소액 환불(예: ₩10,000 이하 미사용 결제), 통계적 유의성(`p < 0.05`) 확보된 A/B 테스트 승자 자동 반영, 원가 급증 시 LLM 경량 모델 자동 전환.
   - **L3 오너 승인 필수 (사람 최종 클릭)**: 멤버십 가격/할인율 변경, PG 결제키·인증키 교체, DB 테이블 삭제 마이그레이션, 이용약관/개인정보처리방침 변경, 월간 API/광고 예산 상한 증액.
3. **FinOps 하드캡 (Denial-of-Wallet 원천 차단)**:
   - LLM/TTS/광고 API에 일일·월간 하드 리밋 설정: `70%` 경고 → `85%` 자동 경량 모델 전환 및 무료 유저 일일 대화 캡 축소 → `100%` 유료 회원 우선 보호 모드.
4. **피크타임 배포 동결 & 3분 자동 롤백**:
   - 매일 `21:00–01:00 KST` 및 금요일 `17:30`~일요일 자정 코드 배포 자동 차단.
   - 카나리 배포 후 15분간 Sentry 에러율 `>1%` 또는 결제 성공률 급락 시 Vercel 이전 정상 배포로 즉시 롤백.
5. **감정·안전 가드레일 (AI 캐릭터 특화)**:
   - 사주·위로 롤플레이 특성상 자해·우울·법률/의료 오진 유도 발화 감지 시 즉시 안전 안내 메시지로 전환하고 CS/SecOps 로그에 마스킹 기록.

---

### 3-5. 실제 구축을 위한 권장 기술 스택 & 단계별 로드맵

| 단계 | 목표 | 핵심 구현 항목 | 예상 기간 |
| :---: | :--- | :--- | :---: |
| **Stage 1 (즉시)** | **라이브 결함 + 보안 하드닝** | ① Vercel 서브 경로 `404` 수정 ② `vercel.json` 6대 보안 헤더(`SEC-01`) ③ `?r=` 크래시(`SEC-06`)·`localStorage` 검증(`SEC-05`)·`.gitignore`(`SEC-09`)·입력 `maxLength`(`SEC-08`) 수정 | 1일 |
| **Stage 2 (기반)** | **실제 백엔드 + 결제 + AI 연동** | Supabase(Auth/Postgres/RLS) + Vercel AI SDK + Mem0(테넌트 격리) + Toss/Stripe 결제 웹훅 + Sentry/PostHog 연결 | 1~2주 |
| **Stage 3 (자동화)** | **CI/QA/보안 무인 파이프라인** | GitHub Actions에 `qa/qa-dataset.json` Playwright E2E 연동 + Dependabot + Cloudflare WAF + 1분 헬스체크/자동 롤백 | 3~5일 |
| **Stage 4 (자율성장)** | **9-에이전트 24×7 오케스트레이션** | `Inngest` 스케줄러로 위 24×7 타임테이블 가동 + CS/SEO/Content/FinOps 에이전트 연결 + Slack 23:30 일일 오너 리포트 완성 | 1주 |
