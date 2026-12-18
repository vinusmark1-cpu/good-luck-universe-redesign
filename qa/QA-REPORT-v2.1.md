# GOOD LUCK UNIVERSE — v2.1 레이아웃 · 가로 스크롤 전수 QA 리포트 & 체크리스트

- **QA 사이클 ID**: `QA-CYCLE-01` (`v2.1-qa-layout-scroll`)
- **검증 일시**: `2026-12-18`
- **검증 대상 뷰포트**:
  - Mobile XS (`360 × 800`)
  - Mobile Standard (`390 × 844`)
  - Tablet / Split Entry (`1024 × 900`)
  - Desktop Standard (`1440 × 900`)
- **재사용 데이터셋 파일**: [`qa/qa-dataset.json`](./qa-dataset.json)
- **최종 결과**: **18 / 18 PASS (발견 결함 14건 전량 수정 및 재검증 완료 · 콘솔 에러 0건 · 가로 오버플로우 `mainShiftX = 0`)**

---

## 1. QA 완료 체크리스트 (14건 결함 수정 + 4건 회귀 검증)

### P0 — 치명적 레이아웃 깨짐 / 텍스트 충돌 (4건)
- [x] **QA-001** `/` (`360px` / `390px`) — 스포트라이트 카드 우측 테두리·소개글·`0:00 / 0:05` 타이머 잘림 해결 (`HomePage.tsx` `min-w-0` + `VoiceWaveformPlayer.tsx` 반응형 캔버스 래퍼)
- [x] **QA-002** `/cast/seoha` (`360px` / `390px`) — 프로필 페이지 하트 버튼·누적 대화수·관계 선택 카드·`30초 보이스콜`·보이스 레터 우측 잘림 해결 (`CastProfilePage.tsx` `min-w-0` + `flex-wrap`)
- [x] **QA-003** `/talk/seoha?r=0` (`360px` / `390px`) — 모바일 채팅방 상단 접이식 배너 명대사와 `프로필` 버튼 테두리 겹침 해결 (`min-w-0 flex-1 truncate` + `gap-3`)
- [x] **QA-007** `/cast` (`390px` / `1024px`) — 태블릿 `1024px`에서 필터 알약(`LABEL · STA`)이 검색 입력창에 부딪혀 잘리던 결함 해결 (`xl:flex-row` 2단 분리 + 간결한 `whitespace-nowrap` 라벨)
- [x] **QA-013** `/` (`1024px`) — `THREE WORLDS` 3열 카드 상단 배지(`GOOD LUCK LABEL`)와 하단 제목(`LABEL`/`FRIENDS`) 직접 충돌 및 `98% 할인`/`오픈 기념` 2줄 꺾임 해결 (`min-h-[270px]` 확보 + 단일 행 배지)

### P1 — 가로 스크롤 클리핑 / 텍스트 잘림 / 줄바꿈 깨짐 (7건)
- [x] **QA-004** `/talk/seoha?r=0` (`360px`) — 채팅방 상단 캐스트 이름 `'서하'`가 `'서.'`으로 잘리던 결함 해결 (`shrink-0 whitespace-nowrap` + `♥ Lv.N` 배지 `sm:` 이상 분리)
- [x] **QA-005** `/talk/seoha?r=0` (`360px` / `390px`) — 추천 답장 칩 가로 스크롤 시 우측 `.chip-fade-mask`가 마지막 칩 글씨(`복잡해요`)를 어둡게 먹던 현상 제거 (`scroll-padding-inline: 12px` + `pr-4`)
- [x] **QA-006** `/` (`360px` / `390px`) — `MOMENTS` 링/레드닷 상단 잘림 및 `5인 캐스트 셀렉터` / `세 개의 세계관` 우측 끝 여백 부족 해결 (`py-1.5 px-1 pr-4`)
- [x] **QA-008** `/stories` (`390px`) — `'전체 (5)'` 필터 알약이 2줄로 줄바꿈되던 결함 해결 (`shrink-0 whitespace-nowrap`)
- [x] **QA-010** `/events` (`360px` / `390px`) — `별빛 우체국` 5개 원형 편지 슬롯 좌우 테두리 잘림 해결 (`w-11 h-11 sm:w-14 sm:h-14 gap-2 sm:gap-3`로 360px 내 완전 수납)
- [x] **QA-011** `⌘K 검색 모달` (`390px`) — 모바일 검색 모달 우측 상단 닫기(`×`) 버튼 절반 잘림 해결 (`Command.Input` `min-w-0` + 닫기 버튼 `shrink-0`)
- [x] **QA-014** `/talk/seoha?r=0`, `/membership` (`1024px`) — 채팅 좌측 패널 `'5초 보이스 샘플'` 1글자 세로 찌그러짐 및 배지 2줄 꺾임 해결(`lg:col-span-5 xl:col-span-4`), 멤버십 `MOBILE APP PRE-REGISTRATION` 하이픈 줄바꿈 정리(`MOBILE APP · PRE-ORDER`)

### P2 — 가로 스크롤 여백 및 오버레이 가독성 보강 (2건)
- [x] **QA-009** `/contents` (`390px`) — 읽을거리 카테고리 필터 알약 `shrink-0 whitespace-nowrap` + 우측 끝 여백(`pr-4`) 보강
- [x] **QA-012** `전역 앱 쉘` (`390px` / `1024px`) — 스크롤 시 고정 헤더·하단 탭바 뒤 본문 비침 완화(`--bg-glass` 불투명도 `0.94`/`0.95` 상향) 및 플로팅 DM `z-30` 정돈

### 회귀 검증 및 예방적 하드닝 (4건)
- [x] **QA-015** `/chat` — `ChatInboxPage` 세계관 필터 알약 `shrink-0 whitespace-nowrap` + `pr-4` 예방 보강
- [x] **QA-016** `/fortune/report-2027` — 12컬럼 그리드 `min-w-0` 및 `98% 할인` 배지 `whitespace-nowrap` 예방 보강
- [x] **QA-017** `/`, `/cast/seoha`, `/talk/seoha?r=0` (`1440px`) — 데스크톱 표준 뷰포트 레이아웃 회귀 없음 확인
- [x] **QA-018** `전 라우트` (`360px` · `390px` · `1024px` · `1440px`) — `scrollWidth <= innerWidth`, 가로 휠 `mainShiftX = 0`, 콘솔 에러 `0건` 최종 통과

---

## 2. 수정된 파일 목록 (총 14개 파일)
1. `src/index.css` — `--bg-glass` 불투명도 상향(`0.94`/`0.95`), `.chip-fade-mask` 마스크 제거
2. `src/components/media/VoiceWaveformPlayer.tsx` — 반응형 캔버스 래퍼 + `min-w-0 overflow-hidden` + 타이머 상단 행 이동
3. `src/components/proactive/MomentsBar.tsx` — 상하좌우 스크롤 여백(`py-1.5 px-1 pr-4`)
4. `src/components/proactive/ProactiveFloatingDM.tsx` — 모달 계층 보호(`z-30`)
5. `src/components/shell/CmdkPalette.tsx` — 입력창 `min-w-0`, 닫기 버튼 `shrink-0`
6. `src/pages/HomePage.tsx` — `THREE WORLDS` 카드 높이/배지 충돌 해소, 스포트라이트 `min-w-0`, 프로모션 배지 `whitespace-nowrap`
7. `src/pages/CastProfilePage.tsx` — 2컬럼 `min-w-0`, 관계 선택 헤더 `flex-wrap`, 버튼 `whitespace-nowrap`
8. `src/pages/TalkRoomPage.tsx` — `lg:col-span-5/7`, 헤더 이름 잘림 방지, 모바일 배너 `truncate`, 칩 `whitespace-nowrap`
9. `src/pages/CastListPage.tsx` — `xl:flex-row` 2단 분리, 간결한 필터 라벨 + `whitespace-nowrap`
10. `src/pages/StoriesPage.tsx` — 필터 알약 `shrink-0 whitespace-nowrap` + `pr-4`
11. `src/pages/ContentsPage.tsx` — 카테고리 필터 `shrink-0 whitespace-nowrap` + `pr-4`
12. `src/pages/EventsPage.tsx` — 별빛 우체국 5개 봉투 슬롯 반응형 크기(`w-11 sm:w-14`) + 그리드 `min-w-0`
13. `src/pages/MembershipPage.tsx` — 앱 사전알림 라벨 1줄 고정(`MOBILE APP · PRE-ORDER`) + `xl:flex-row`
14. `src/pages/ChatInboxPage.tsx` & `src/pages/FortunePages.tsx` — 필터·그리드 예방적 `min-w-0` / `whitespace-nowrap`

---

## 3. 매 QA 사이클 재사용 가이드 (`qa/qa-dataset.json` 활용법)
앞으로 새 기능을 추가하거나 디자인을 수정할 때마다 아래 순서로 `qa/qa-dataset.json`을 누적 활용합니다.
1. **기준 데이터 로드**: 에이전트에게 *"기존 `qa/qa-dataset.json` 케이스(QA-001~QA-018) 회귀 검증 + 신규 페이지 QA 진행해줘"*라고 요청합니다.
2. **필수 공통 규칙(`globalRules`) 자동 검사**:
   - CSS Grid 자식 `min-w-0` 누락 여부
   - 가로 스크롤 컨테이너(`overflow-x-auto`) 우측 `pr-4`·상하 `py-1` 여백 여부
   - 알약/배지 `shrink-0 whitespace-nowrap` 적용 여부
   - 4개 표준 뷰포트(`360x800`, `390x844`, `1024x900`, `1440x900`)에서 `mainShiftX === 0` 및 콘솔 에러 `0` 여부
3. **신규 케이스 누적**: 새 결함이 발견되면 `QA-019`, `QA-020`… 형식으로 `cases[]`에 추가하고, `history[]`에 `QA-CYCLE-02` 기록을 남겨 릴리스별 품질 추이를 관리합니다.
