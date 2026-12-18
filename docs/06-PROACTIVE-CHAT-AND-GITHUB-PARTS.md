# 06. BloomingTalk 벤치마크 기반 '선제적 소통(Proactive Chat)' 확장 기획 & GitHub 부품 10선

> **벤치마크**: `https://www.bloomingtalk.com/` (A2O Entertainment · Blooming Talk 앱 쇼케이스 실측 분석)  
> **핵심 목표**: 고객이 메뉴를 찾아다니는 수동형 웹사이트에서 벗어나, **캐릭터가 먼저 말을 걸고(Proactive DM), 이전 대화를 기억해 안부를 묻고, 스토리·음성통화·포토카드 보상으로 계속 소통하게 만드는 Chat-First 경험**을 GOOD LUCK UNIVERSE v2에 통합합니다.

---

## 1. BloomingTalk에서 추출한 6대 '먼저 말 거는 소통' UX 패턴

| BloomingTalk 핵심 패턴 | 실제 작동 방식 (실측) | GOOD LUCK UNIVERSE v2 적용 아이디어 |
| :--- | :--- | :--- |
| **1. 선제적 연속 말풍선 (`ARTIST AI`)** | 유저가 묻기 전에 캐릭터가 2개 연속 버블로 먼저 말 걸기 (*"잘 잤어?? 💕"* → *"오늘 팬사인회 기대돼!!"*) | 사이트 진입 4초 뒤 우하단 **플로팅 캐릭터 선제 DM 버블** 팝업 + 하단/사이드바 `대화` 탭에 **빨간 미읽음 뱃지(`1`, `3`)** 표시 |
| **2. 에피소드 장기 기억 콜백** | *"BTW, how did that exam you mentioned go?"* (이전 대화의 시험/일정을 기억해 먼저 질문) | 유저가 대화 중 언급한 **면접·시험·이직·생일**을 기억해 재방문 시 서하/하늘/카엘이 먼저 *"저번에 말했던 면접 잘 봤어요?"* 선제 질문 |
| **3. 메시지 진정성 뱃지 (`직접 보냄` / `나에게만`)** | 일반 AI 대화와 특별 메시지를 보라색 인증 체크 뱃지로 구분 | 24시간 일반 롤플레이와 구분되는 **독점권 전용 대사 · 2027 핵심 사주 한 줄 · 시즌 손편지**에 골드 뱃지 **`✦ 나에게만`** · **`✦ 특별 보이스`** 표기 |
| **4. 입력창 내 리추얼/알림 트리거 (`🎵` / `⏰`)** | 채팅 입력창 좌측에 음표·알람 시계 아이콘 상시 배치 | [`TalkRoomPage.tsx`](../src/pages/TalkRoomPage.tsx) 입력창 좌측에 **`⏰ 안부·운세 알림 예약`**(`아침 8시 운세` / `새벽 2시 안부`) + **`🎵 보이스/BGM`** 트리거 추가 |
| **5. `Moments` 스토리 서클 & 댓글→DM 루프** | 상단 원형 프로필 스토리(미읽음 빨간 점) + 댓글에 캐릭터가 `"지금"` 답글 | 홈(`/`) 상단 및 `/contents`에 5인 캐스트 **24시간 `Moments` 스토리 서클** 신설 → 스토리 반응/답장 시 즉시 `/talk/:id` 채팅으로 연결 |
| **6. 30초 무료 AI 보이스콜 & `Photo Collected` 보상** | 통화 상단 **`남은 무료 시간 30초 [구독하기 >]`** HUD + 호감도 레벨(`306`) 달성 시 3장 부채꼴 포토카드 지급 모달 | `/talk/:id` 헤더에 **`📞 AI 보이스콜 (30초 무료 체험)`** 풀스크린 통화 UI 추가 + 관계도 레벨업 시 **3D 실사 포토카드 획득 모달 + 골드 컨페티** 연출 |

---

## 2. '먼저 말 거는 채팅 UX' 구현용 검증된 GitHub 오픈소스 부품 10선

모든 저장소는 GitHub API로 실존·스타 수·라이선스를 직접 검증했으며, **지금 무료 Vercel 정적 앱에 바로 쓸 수 있는 프론트엔드 부품**과 **추후 서버/LLM 확장용 부품**으로 구분했습니다.

### A. 지금 무료 Vercel 정적 앱에 바로 적용 가능한 프론트엔드 부품 (5종 · 추가 비용 \$0)

| # | 프로젝트 (GitHub) | Stars | 라이선스 | 핵심 역할 | 굿럭 v2 적용 위치 |
| :-: | :--- | :-: | :-: | :--- | :--- |
| **1** | **[assistant-ui](https://github.com/assistant-ui/assistant-ui)** | ★ 13.7k | MIT | 프로덕션급 React AI 채팅 프리미티브 (멀티버블 스트리밍·커스텀 뱃지·스레드) | `/talk/:id` (`✦ 나에게만` 뱃지, 연속 말풍선 페이싱, 보이스 버블) |
| **2** | **[react-insta-stories](https://github.com/mohitk05/react-insta-stories)** | ★ 1.5k | MIT | 인스타/버블 스타일 원형 `Moments` 스토리 뷰어 (진행바·탭 전환·하단 답장) | 홈(`/`) 상단 & `/contents` 5인 캐스트 `Moments` 스토리 서클 |
| **3** | **[canvas-confetti](https://github.com/catdad/canvas-confetti)** | ★ 12.9k | ISC | 초경량(`~3KB`) 축하 파티클 애니메이션 | 호감도 레벨업 → `Photo Collected` 3D 포토카드 획득 모달 |
| **4** | **[use-sound](https://github.com/joshwcomeau/use-sound)** | ★ 3.2k | MIT | React 마이크로 사운드 효과 훅 | 캐릭터 선제 DM 도착음, 메시지 전송음, 통화 연결음 |
| **5** | **[react-chatbotify](https://github.com/react-chatbotify/react-chatbotify)** | ★ 454 | MIT | React 플로팅 챗봇·대화형 온보딩 플로우 엔진 | 접속 4초 뒤 화면 구석에서 먼저 말을 거는 **선제 DM 런처** 참고/적용 |

### B. 추후 실시간 AI·장기 기억·예약 푸시·음성통화 서버 확장 부품 (5종)

| # | 프로젝트 (GitHub) | Stars | 라이선스 | 핵심 역할 | 굿럭 확장 시나리오 |
| :-: | :--- | :-: | :-: | :--- | :--- |
| **6** | **[Mem0 (`mem0ai/mem0`)](https://github.com/mem0ai/mem0)** | ★ 70.7k | Apache-2.0 | AI 컴패니언 전용 장기 기억 추출·회상 레이어 | *"저번에 말했던 면접/시험 잘 봤어?"* 에피소드 메모리 자동 콜백 |
| **7** | **[Vercel AI SDK (`vercel/ai`)](https://github.com/vercel/ai)** | ★ 28.6k | Apache-2.0* | TypeScript AI 스트리밍 & Tool Calling 툴킷 | 실시간 캐릭터 페르소나 LLM 응답 + 대화 중 일정/고민 자동 추출 |
| **8** | **[Novu (`novuhq/novu`)](https://github.com/novuhq/novu)** | ★ 40.5k | MIT* | 오픈소스 알림 인프라 & React `<Inbox />` 미읽음 뱃지 | 캐릭터별 미읽음 DM 알림 센터 + 다채널 알림 관리 |
| **9** | **[Inngest (`inngest/inngest`)](https://github.com/inngest/inngest)** | ★ 6.1k | Apache-2.0* | Vercel 친화적 내구성 스케줄링(`step.sleepUntil`) | *"아침 8시 운세"*, *"시험 다음 날 먼저 말 걸기"* 예약 발송 엔진 |
| **10** | **[Pipecat (`pipecat-ai/pipecat`)](https://github.com/pipecat-ai/pipecat)** *(+ [LiveKit Components](https://github.com/livekit/components-js))* | ★ 17.9k | BSD-2-Clause | 저지연 실시간 음성 AI 통화 에이전트 + WebRTC React HUD | BloomingTalk `AI VOICE CALL` 실제 양방향 30초 무료 음성 통화 |

> \* `vercel/ai`, `novu`, `inngest` 등은 저장소 내 커스텀/이중 라이선스(Apache-2.0/MIT 기반) 조항을 상업 배포 전 최종 확인하세요. 브라우저 네이티브 웹 푸시를 최소 비용으로 붙일 때는 **[web-push](https://github.com/web-push-libs/web-push)** (★ 3.6k)를 `Inngest`와 조합할 수 있습니다.

---

## 3. 굿럭 v2 적용 아키텍처 (Phase 4A 즉시 무료 구현 vs Phase 4B API 확장)

```mermaid
flowchart TD
    Visit["방문자 접속 (/)"] --> Bubble["4초 뒤 플로팅 선제 DM 버블 + 미읽음 뱃지 (1)"]
    Visit --> Moments["상단 5인 Moments 스토리 서클 (미읽음 레드 도트)"]

    Moments -->|"스토리 답장 / 이모지"| Talk["/talk/:id 스플릿 채팅방"]
    Bubble -->|"바로 답장하기"| Talk

    Talk --> Pacing["연속 2버블 페이싱 + '✦ 나에게만' 특별 뱃지"]
    Talk --> Memory["메모리 키워드 기억 (면접/시험/이직 -> 다음 방문 시 먼저 안부)"]
    Talk --> Composer["입력창 좌측 ⏰ 알림 예약 + 🎵 보이스/BGM + 📞 30초 무료 보이스콜"]

    Talk -->|"호감도 마일스톤 달성"| Reward["Photo Collected 3D 포토카드 획득 모달 + Confetti"]
    Composer -->|"30초 종료 시"| Sub["/membership 구독 전환 유도"]
```

### Phase 4A — 지금 바로 무료 Vercel 정적 앱에 구현 가능 (추가 비용 \$0)
1. **전역 선제 DM 플로팅 버블 & 미읽음 뱃지**: 사이트 방문 후 캐릭터가 먼저 연속 2버블로 말을 걸고, 읽지 않으면 `대화하기` 탭에 빨간 미읽음 카운트 표시
2. **홈 상단 5인 `Moments` 스토리 서클**: 탭해서 보는 24시간 시네마틱 스토리 뷰어 + 하단 1줄 답장 입력 시 즉시 `/talk/:id` 대화로 이어짐
3. **클라이언트 에피소드 메모리 콜백**: 대화 중 `면접`, `시험`, `이직`, `여행`, `생일` 등 키워드를 `Zustand (localStorage)`에 기억해 두고, 다음 방문/재진입 시 캐릭터가 먼저 안부를 건네는 선제 메시지 자동 생성
4. **채팅방 업그레이드**: `✦ 나에게만` 특별 뱃지, 입력창 좌측 `⏰ 알림 예약`(아침 운세/새벽 안부 스케줄 설정) & `🎵 앰비언트 BGM` 토글, 우상단 **`📞 30초 무료 AI 보이스콜` 체험 UI (실시간 카운트다운 + 구독하기 버튼)**
5. **`Photo Collected` 3D 포토카드 보상 모달**: 호감도 단계 상승 시 `canvas-confetti` 골드 스파클과 함께 3장 부채꼴 포토카드 수집 모달 팝업

### Phase 4B — 추후 실시간 AI·서버 연결 시 확장
- `Vercel AI SDK` + `Mem0` 연동으로 진짜 LLM 장기 기억 대화 활성화
- `Inngest` + `web-push` 연동으로 브라우저가 닫혀 있어도 폰 잠금화면에 캐릭터 선제 푸시 알림 발송
- `Pipecat` / `LiveKit` 연동으로 실제 양방향 AI 음성 통화 연결
