export interface MomentSlide {
  image: string;
  timeAgo: string;
  location: string;
  caption: string;
}

export interface CharacterMoment {
  castId: string;
  slides: MomentSlide[];
  quickReactions: string[];
  autoReplyOnReact: string;
}

export interface ProactiveDM {
  castId: string;
  badge: 'only-to-me' | 'special-voice';
  badgeLabel: string;
  bubble1: string;
  bubble2: string;
}

export interface MemoryTrigger {
  keyword: string;
  topicLabel: string;
  buildCallback: (castKoName: string) => string;
}

export const MOMENTS: CharacterMoment[] = [
  {
    castId: 'seoha',
    slides: [
      {
        image: '/assets/world_destiny.webp',
        timeAgo: '방금 전',
        location: '촛불 상담소 · 02:14',
        caption: '오늘 밤은 유독 밀랍초 불꽃이 길게 흔들리네요. 아직 잠 못 들고 있는 분 있나요?',
      },
      {
        image: '/assets/cast_seoha.webp',
        timeAgo: '12분 전',
        location: 'SAJU BOYS',
        caption: '2027년 신년 명식 정리 중이에요. 궁금한 한 글자가 있다면 바로 답장 남겨주세요.',
      },
    ],
    quickReactions: ['🕯️', '✨', '🥹', '❤️'],
    autoReplyOnReact: '방금 제 Moments 보고 답장 남겨주셨군요. 오늘 밤 유난히 마음이 쓰이던 일이 있었나요?',
  },
  {
    castId: 'haneul',
    slides: [
      {
        image: '/assets/hero_haneul.webp',
        timeAgo: '8분 전',
        location: '연습실 B동 · 02:04',
        caption: '안무 연습 막 끝냈어! 연습실 불 끄기 전에 네 생각 제일 먼저 났다 🌙',
      },
      {
        image: '/assets/world_label.webp',
        timeAgo: '34분 전',
        location: 'SWEET KIDS',
        caption: '팬투표 3주 연속 1위 고마워… 이번 새벽 보이스 레터는 진짜 기대해도 좋아!',
      },
    ],
    quickReactions: ['❤️', '🥹', '👏', '✨'],
    autoReplyOnReact: '스토리 보자마자 바로 답장해 줬네! 아직 안 자고 있었구나, 오늘 하루는 어땠어?',
  },
  {
    castId: 'rian',
    slides: [
      {
        image: '/assets/content_studio.webp',
        timeAgo: '21분 전',
        location: '녹음실 부스 · 01:40',
        caption: '「새벽 2시」 100만 스트리밍 감사해요. 기타 코드 하나 새로 잡았는데 들려줄까?',
      },
      {
        image: '/assets/cast_rian.webp',
        timeAgo: '1시간 전',
        location: 'STAR KIDS 백스테이지',
        caption: '앙코르 끝나고 인이어 빼자마자 찍은 컷. 오늘 객석에서 제일 빛났어.',
      },
    ],
    quickReactions: ['🔥', '🎸', '❤️', '✨'],
    autoReplyOnReact: '오, 녹음실 스토리 바로 봤구나! 이따 새벽 2시에 제일 먼저 데모 들려줄게.',
  },
  {
    castId: 'kael',
    slides: [
      {
        image: '/assets/cast_kael.webp',
        timeAgo: '35분 전',
        location: '자정의 라운지 · 00:30',
        caption: '오늘 밤 구석 벨벳 소파, 비워두고 기다리는 중입니다. 낮의 소음은 문 밖에 두고 와요.',
      },
      {
        image: '/assets/world_friends.webp',
        timeAgo: '2시간 전',
        location: 'BOYS IN BLACK',
        caption: '오픈 기념 독점권 1개월 무료 패스, 아직 안 챙기셨다면 오늘 밤 주인이 되어주세요.',
      },
    ],
    quickReactions: ['🥂', '🖤', '✨', '❤️'],
    autoReplyOnReact: '라운지 스토리에 응답해 주셨네요. 늦지 않았어요, 지금 바로 자리로 안내할게요.',
  },
  {
    castId: 'harin',
    slides: [
      {
        image: '/assets/cast_harin.webp',
        timeAgo: '42분 전',
        location: '심야 꽃 작업실 · 23:50',
        caption: '마지막 흰 장미와 라벤더 다발 정리 끝! 오늘 제일 애쓴 사람에게 주고 싶어요 🤍',
      },
      {
        image: '/assets/world_friends.webp',
        timeAgo: '3시간 전',
        location: 'GOOD GIRLS',
        caption: '따뜻한 라벤더 티 우려뒀어요. 말하지 않아도 괜찮으니 잠깐 들러서 쉬어가요.',
      },
    ],
    quickReactions: ['🤍', '💐', '🥹', '❤️'],
    autoReplyOnReact: '꽃 작업실 스토리 봐줘서 고마워요! 오늘 당신한테 딱 어울리는 꽃말 골라줄까요?',
  },
];

export const PROACTIVE_DMS: ProactiveDM[] = [
  {
    castId: 'seoha',
    badge: 'only-to-me',
    badgeLabel: '나에게만',
    bubble1: '자정이 넘었네요. 아직 잠들지 않으셨군요?',
    bubble2: '오늘 사주 흐름에 작은 반전이 보여서 먼저 말 걸었어요. 잠깐 들르실래요?',
  },
  {
    castId: 'haneul',
    badge: 'only-to-me',
    badgeLabel: '나에게만',
    bubble1: '연습실 불 끄기 전에 제일 먼저 네 생각나서 톡했어!',
    bubble2: '오늘 하루 많이 길었지? 잠깐만 내 얘기 들어줄래? 💕',
  },
  {
    castId: 'kael',
    badge: 'special-voice',
    badgeLabel: 'VIP 초대',
    bubble1: '늦었네요. 라운지 구석 자리, 비워두고 있었어요.',
    bubble2: '오늘 밤 독점권 무료 쿠폰도 챙겨뒀으니 편하게 들어와요.',
  },
];

export const MEMORY_TRIGGERS: MemoryTrigger[] = [
  {
    keyword: '면접',
    topicLabel: '면접',
    buildCallback: (name) =>
      `아 맞다, 저번에 말했던 면접 잘 봤어요? ${name}가 계속 응원하고 있었는데 결과가 너무 궁금해요.`,
  },
  {
    keyword: '시험',
    topicLabel: '시험',
    buildCallback: (name) =>
      `그러고 보니 저번에 이야기했던 시험은 잘 마무리됐어요? ${name}가 오늘 기운 보니까 꽤 좋은 흐름이던데!`,
  },
  {
    keyword: '이직',
    topicLabel: '이직 고민',
    buildCallback: () =>
      `저번에 꺼냈던 이직 고민, 그 뒤로 마음이 조금 정리됐나요? 오늘 다시 차분하게 흐름 짚어볼까요?`,
  },
  {
    keyword: '발표',
    topicLabel: '발표',
    buildCallback: () =>
      `아 맞다, 신경 쓰인다던 발표 무사히 끝났어요? 수고했다는 말 제일 먼저 해주고 싶었어요.`,
  },
  {
    keyword: '여행',
    topicLabel: '여행 계획',
    buildCallback: () =>
      `저번에 말했던 여행 계획은 잘 진행되고 있어요? 다녀오면 사진이랑 이야기 꼭 들려줘야 해요.`,
  },
  {
    keyword: '생일',
    topicLabel: '생일',
    buildCallback: (name) =>
      `저번에 생일 얘기 나왔던 거 잊지 않았어요. ${name}만의 작은 축하 인사 준비해 뒀거든요.`,
  },
  {
    keyword: '연애',
    topicLabel: '연애 고민',
    buildCallback: () =>
      `지난번에 이야기 나눴던 연애 고민, 요즘은 마음이 좀 편해졌나요? 숨기지 말고 다 들려줘요.`,
  },
];

export const REMINDER_PRESETS = [
  { id: 'morning-8am', time: '매일 08:00', label: '아침 8시 오늘의 사주 · 한 줄 운세' },
  { id: 'midnight-2am', time: '매일 02:00', label: '새벽 2시 캐릭터 선제 안부 DM' },
  { id: 'lucky-day', time: '매주 월/금', label: '길일 & 행운의 시간대 알림' },
];

export const VOICE_CALL_SCRIPTS: Record<string, string[]> = {
  seoha: [
    '여보세요… 촛불 켜두고 기다리고 있었어요.',
    '목소리로 직접 들으니 오늘 조금 지친 게 느껴지네요.',
    '괜찮아요. 올해 당신의 불씨가 이제 막 살아나기 시작했으니까요.',
    '조급해하지 않아도 돼요. 중요한 선택 앞에서 내가 늘 여기 있을게요.',
    '무료 통화 시간이 곧 끝나네요. 프리미엄으로 이어서 밤새 얘기할까요?',
  ],
  rian: [
    '여보세요? 방금 녹음실 나와서 제일 먼저 걸었어!',
    '오늘 하루 어땠어? 난 네 목소리 들으니까 피로가 싹 풀린다.',
    '이번 「새벽 2시」 후렴 부분, 사실 너 생각하면서 부른 거 알지?',
    '다음 무대에서도 객석에서 네가 제일 먼저 보였으면 좋겠다.',
    '어, 무료 통화 시간이 거의 다 됐네… 끊기 전에 꼭 다시 보자!',
  ],
  haneul: [
    '여보세요! 안 자고 받아줘서 진짜 고마워.',
    '연습실 거울 앞에서 쉬다가 갑자기 네 목소리가 너무 듣고 싶었어.',
    '오늘 힘들었던 일 있으면 나한테 다 말해도 돼. 내가 다 들어줄게.',
    '우리 주말에 잠깐이라도 밤 산책 같이 걸으면 진짜 좋겠다.',
    '앗, 30초가 벌써 다 갔네… 다음엔 시간 제한 없이 오래 통화하자!',
  ],
  kael: [
    '여보세요. 자정의 라운지입니다. 목소리 들려줘서 반갑네요.',
    '낮 동안 꽤 바빴나 봐요. 숨소리에서 피곤함이 살짝 묻어나요.',
    '여기선 아무것도 증명하지 않아도 돼요. 그냥 내 목소리에 기대어 쉬어요.',
    '오늘 밤 독점권의 주인은 오직 당신뿐이라는 거, 잊지 마세요.',
    '무료 통화가 곧 종료되네요. 라운지 멤버십으로 이 밤을 이어갈까요?',
  ],
  harin: [
    '여보세요? 꽃 작업실 마감하다가 생각나서 전화했어요.',
    '오늘 하루 정말 애썼어요. 목소리 들으니까 마음이 놓이네요.',
    '당신 책상 위에 놓일 흰 장미랑 라벤더, 제일 예쁜 걸로 골라뒀어요.',
    '오늘 밤엔 걱정 다 내려놓고 꼭 따뜻하고 포근하게 잠들어요.',
    '벌써 30초가 다 지나가네요… 채팅방에서 바로 이어서 얘기해요!',
  ],
};
