# 04. 기술 아키텍처 & 멀티페이지 최적화 기획서

> **목표**: 단일 HTML 프로토타입을 **유지보수 가능하고, 초기 로딩이 빠르며(`LCP < 1.8s`), Vercel Pro에서 추가 과금 없이 매끄럽게 확장되는 멀티페이지 웹 앱**으로 전환하기 위한 기술·최적화 청사진입니다.

---

## 1. 권장 기술 스택 (Tech Stack)

| 계층 | 선택 기술 | 선정 이유 |
| :--- | :--- | :--- |
| **코어 프레임워크** | **React 19 + TypeScript + Vite 6** | 순수 정적/SPA 배포로 Vercel 서버리스 함수 과금 `0원`, 빌드 `5초` 미만, 기존 React 생태계 부품 100% 호환 |
| **라우팅** | **React Router v7** (또는 TanStack Router) | 16개 멀티페이지 라우팅 + `?world=&r=` URL 쿼리 동기화 + 라우트별 `React.lazy` 코드 스플리팅 |
| **스타일링** | **Tailwind CSS v4 (빌드 타임 컴파일)** | 현재 런타임 CDN(`cdn.tailwindcss.com`) 제거 → 미사용 CSS 자동 트리셰이킹으로 CSS 번들 `~12KB gzip` 달성 |
| **전역 상태 & 영속화** | **Zustand + `persist` (`localStorage`)** | 대화 기록·관계도·타로·결말·찜·쿠폰·모션 정지를 단일 스토어에서 관리하며, 추후 백엔드(Firebase/Supabase) 교체 용이 |
| **검증된 GitHub UI 부품** | `embla-carousel`, `motion`, `vaul`, `cmdk`, `sonner`, `atropos`, `wavesurfer.js`, `assistant-ui`, `magicui` | 앞서 선별한 오픈소스 부품을 페이지별로 **지연 로드(Lazy Load)**해 초기 번들 비대화 방지 |

---

## 2. 프로젝트 디렉터리 구조 (Proposed Structure)

```text
good-luck-universe/
├── docs/                           # 프로젝트 기획·설계 문서 (현재 준비 완료)
│   ├── 01-BENCHMARK-AND-PRD.md
│   ├── 02-IA-SITEMAP-AND-PAGES.md
│   ├── 03-DESIGN-SYSTEM.md
│   ├── 04-TECH-AND-OPTIMIZATION.md
│   └── 05-ROADMAP-AND-QA.md
├── public/
│   ├── assets/                     # 최적화된 AVIF/WebP 35mm 실사 에셋
│   └── og/                         # 소셜 공유용 Open Graph 카드 이미지
├── src/
│   ├── app/
│   │   ├── router.tsx              # 16개 라우트 정의 + React.lazy 청크 분할
│   │   └── AppShell.tsx            # 데스크톱 2-Zone(헤더+좌측레일) / 모바일 5탭
│   ├── pages/                      # 카테고리별 페이지 모듈 (라우트별 코드 스플리팅 단위)
│   │   ├── HomePage.tsx            # /
│   │   ├── WorldsPage.tsx          # /worlds, /worlds/:slug
│   │   ├── CastListPage.tsx        # /cast (?world=&group=&tag=)
│   │   ├── CastProfilePage.tsx     # /cast/:id (관계 모드 4종 + 보이스)
│   │   ├── ChatInboxPage.tsx       # /chat
│   │   ├── TalkRoomPage.tsx        # /talk/:id (?r=0..3 2분할 스플릿 채팅)
│   │   ├── StoriesPage.tsx         # /stories
│   │   ├── SceneReaderPage.tsx     # /stories/:id (3단계 비주얼 노벨 -> 채팅 브리지)
│   │   ├── FortuneHubPage.tsx      # /fortune, /fortune/daily, /fortune/report-2027, /fortune/archive
│   │   ├── EventsPage.tsx          # /events (98% 할인 + 3D 쿠폰 + 별빛 우체국 0/5)
│   │   ├── ContentsPage.tsx        # /contents, /contents/:slug (아티클 + 3D 포토카드)
│   │   ├── MembershipPage.tsx      # /membership (월간/연간 토글 + BorderBeam)
│   │   └── MyHubPage.tsx           # /me, /saved, /bonds, /privacy
│   ├── components/
│   │   ├── shell/                  # TopHeader, LeftRail, MobileTabBar, CmdkPalette, VaulDrawer
│   │   ├── media/                  # VoiceWaveformPlayer, Tilt3DCard, PhotocardHolo
│   │   └── chat/                   # SplitPortraitPane, MessageStream, QuickReplyBar
│   ├── data/                       # 단일 정답 데이터 소스 (SSOT: worlds, casts, stories, articles)
│   ├── store/                      # Zustand 영속 스토어 (userStore, chatStore, fortuneStore, uiStore)
│   └── services/                   # ChatAdapter (로컬 스크립트 -> 추후 LLM API 무중단 교체)
└── vercel.json                     # SPA rewrites + 정적 자산 1년 immutable 캐시 헤더
```

---

## 3. 단일 데이터 스키마 & 교차 페이지 상태 동기화 (Cross-Route State)

벤치마크의 핵심 재미("한 페이지에서 한 행동이 다른 페이지에 살아 반영되는 경험")를 버그 없이 구현하기 위해 **단일 스토어 구조**를 정의합니다.

```ts
interface GoodLuckState {
  profile: { nickname: string; theme: 'dark' | 'light'; lang: 'ko' | 'en'; reducedMotion: boolean };
  savedCastIds: string[];                              // /cast 하트 <-> /saved, 헤더 뱃지
  bonds: Record<string, { score: number; level: number }>; // /talk 메시지 <-> /cast/:id, /bonds
  threads: Record<string, ChatMessage[]>;              // key: `${castId}:${roleIdx}` (최대 240건/방)
  unlockedEndings: Record<string, string[]>;           // /stories/:id <-> /me, /talk 씬 브리지
  dailyFortune: { dateKey: string; cardId: string; element?: string } | null; // 자정 리셋 <-> 좌측 레일 위젯
  reportArchive: SavedReport[];                        // 최대 36건 <-> /fortune/archive
  claimedCoupons: string[];                            // /events <-> /membership 첫 결제 적용
  unlockedLetters: string[];                           // 미션 달성 <-> /events 별빛 우체국 (0/5)
}
```

---

## 4. 6대 성능 · UX · SEO 최적화 전략

### ① 런타임 CDN 제거 & 라우트별 코드 스플리팅 (JS 번들 최적화)
- **현황 문제**: 1차 프로토타입은 `cdn.tailwindcss.com` 런타임 스크립트를 매 로드마다 실행합니다.
- **최적화**: Vite + Tailwind CSS v4 빌드 타임 컴파일로 전환하고, `WaveSurfer.js`, `Atropos`, `assistant-ui` 등 무거운 인터랙션 모듈은 **해당 페이지 진입 시에만 동적 로드(`React.lazy`)**합니다.
- **목표**: 초기 홈 JS `< 120KB gzip`, 초기 CSS `< 15KB gzip`.

### ② 이미지 & LCP 최적화 (CLS `0.00` 달성)
- 히어로 1번 슬라이드 이미지만 `<link rel="preload" as="image">` + `fetchpriority="high"` 적용, 2~5번 슬라이드 및 하단 섹션은 `loading="lazy" decoding="async"`.
- 모든 이미지 컨테이너에 명시적 `aspect-ratio`(`16/9`, `4/3`, `3/4`) 고정으로 레이아웃 밀림(CLS) 원천 차단.
- 빌드 파이프라인에서 `sharp` 기반 `AVIF` + `WebP` 다중 해상도(`480w / 760w / 1200w`) 자동 생성.

### ③ 폰트 로딩 최적화
- `Pretendard Variable`은 `dynamic-subset` WOFF2만 로드하고, `Noto Serif KR`은 사용 웨이트(`400, 600, 700`)만 서브셋 로드 + `font-display: swap`.

### ④ 애니메이션 GPU 합성 & `모션 일시정지` 전역 연동
- 모든 전환 애니메이션은 `transform`, `opacity`만 사용(Layout Thrashing 유발하는 `width/height/top` 애니메이션 금지).
- OS `prefers-reduced-motion` 및 좌측 레일 `모션 일시정지` 토글이 켜지면 `html[data-motion="reduced"]`를 부여해 히어로 자동넘김, 3D 틸트, 보더 빔, 쉬머 효과를 즉시 정지.

### ⑤ Vercel Edge 캐싱 & SPA 라우팅 (`vercel.json`)
```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }],
  "headers": [
    {
      "source": "/assets/(.*)",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }]
    }
  ]
}
```
- `/assets/*`에 1년 `immutable` 캐시를 걸어 재방문 시 **Vercel 데이터 전송량(Bandwidth) 소모를 80% 이상 절감**합니다.

### ⑥ 라우트별 동적 메타태그 & SEO
- 각 페이지 진입 시 `document.title`과 `<meta name="description">`을 언어(`KO/EN`)와 카테고리(예: `SEOHA 프로필 | GOOD LUCK UNIVERSE`)에 맞춰 동적 갱신합니다.
