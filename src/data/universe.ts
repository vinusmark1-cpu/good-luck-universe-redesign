export type WorldId = 'destiny' | 'label' | 'friends';

export interface WorldInfo {
  id: WorldId;
  code: string;
  brand: string;
  tagline: string;
  heroTitle: string;
  heroSub: string;
  groups: string[];
  castCount: number;
  accent: string;
  accentCssVar: string;
  softCssVar: string;
  image: string;
  lore: string;
  atmosphere: string[];
}

export interface RoleOption {
  label: string;
  greeting: string;
  quickReplies: string[];
}

export interface CastMember {
  id: string;
  num: string;
  name: string;
  koName: string;
  age: number;
  hobby: string;
  group: string;
  worldId: WorldId;
  worldBrand: string;
  accent: string;
  status: string;
  headline: string;
  bio: string;
  quote: string;
  tags: string[];
  liveCount: number;
  totalChats: string;
  image: string;
  heroImage?: string;
  sig: string;
  voiceFreqs: number[];
  voiceLabel: string;
  roles: RoleOption[];
  storyId: string;
  scriptedReplies: { keywords: string[]; reply: string }[];
  fallbackReplies: string[];
}

export interface StoryStep {
  narration: string;
  dialogue: string;
  choices: { label: string; nextDelta?: string; endingKey?: string }[];
}

export interface StoryEnding {
  key: string;
  title: string;
  summary: string;
  bridgeNote: string;
  bridgeMessage: string;
  bridgePrompts: string[];
}

export interface StoryItem {
  id: string;
  castId: string;
  worldId: WorldId;
  group: string;
  roleTag: string;
  location: string;
  time: string;
  title: string;
  hook: string;
  image: string;
  steps: StoryStep[];
  endings: StoryEnding[];
}

export interface TarotCard {
  id: string;
  numeral: string;
  name: string;
  keyword: string;
  luckyColor: string;
  summary: string;
  love: string;
  work: string;
  guideCastId: string;
}

export interface FiveElementItem {
  key: 'wood' | 'fire' | 'earth' | 'metal' | 'water';
  hanja: string;
  name: string;
  scene: string;
  color: string;
  summary: string;
  seasons: { spring: string; summer: string; autumn: string; winter: string };
  loveAdvice: string;
}

export interface ArticleItem {
  slug: string;
  category: 'COMEBACK' | 'PHOTOCARD' | 'GUIDE' | 'NEWS';
  title: string;
  subtitle: string;
  views: string;
  date: string;
  readTime: string;
  image: string;
  body: string[];
  featured?: boolean;
}

export interface Counselor {
  name: string;
  enName: string;
  role: string;
  note: string;
  specialty: string;
}

export const WORLDS: WorldInfo[] = [
  {
    id: 'destiny',
    code: 'DESTINY',
    brand: 'GOOD LUCK DESTINY',
    tagline: '촛불 아래, 운명을 읽는 상담소',
    heroTitle: 'GOOD LUCK DESTINY — 촛불 아래 여덟 글자가 열립니다.',
    heroSub: '다섯 명의 명리 상담관 SAJU BOYS가 당신의 2027년 흐름과 오늘의 마음을 고요히 읽어드립니다.',
    groups: ['SAJU BOYS'],
    castCount: 5,
    accent: '#e3b368',
    accentCssVar: 'var(--world-destiny)',
    softCssVar: 'var(--world-destiny-soft)',
    image: '/assets/world_destiny.webp',
    lore: '서울의 가장 깊은 골목 끝, 자정이 지나면 촛불을 켜는 현대 명리 상담소. 다섯 상담관이 각자의 시선으로 인연·재물·진로·마음의 흐름을 풀어냅니다.',
    atmosphere: ['촛불 명리 상담', '2027 신년 종합운세', '오늘의 타로 · 오행'],
  },
  {
    id: 'label',
    code: 'LABEL',
    brand: 'GOOD LUCK LABEL',
    tagline: '무대가 끝난 새벽, 남겨진 목소리',
    heroTitle: 'GOOD LUCK LABEL — 앙코르가 끝난 뒤, 둘만의 시간이 시작됩니다.',
    heroSub: 'STAR KIDS와 SWEET KIDS 12인의 백스테이지·새벽 연습실에서 가장 솔직한 메시지가 도착합니다.',
    groups: ['STAR KIDS', 'SWEET KIDS'],
    castCount: 12,
    accent: '#e9a1ba',
    accentCssVar: 'var(--world-label)',
    softCssVar: 'var(--world-label-soft)',
    image: '/assets/world_label.webp',
    lore: '수만 명의 함성이 잦아든 새벽 두 시의 콘서트홀과 연습실. 무대 위 완벽한 모습 뒤에 숨겨둔 진심과 첫 테이크 보이스 레터를 나눕니다.',
    atmosphere: ['백스테이지 비하인드', '새벽 2시 보이스 레터', '3D 포토카드 컬렉션'],
  },
  {
    id: 'friends',
    code: 'FRIENDS',
    brand: 'GOOD LUCK FRIENDS',
    tagline: '자정의 라운지, 단 한 명의 독점',
    heroTitle: 'GOOD LUCK FRIENDS — 오늘 밤의 독점은 단 한 사람에게만 열립니다.',
    heroSub: 'BOYS IN BLACK과 GOOD GIRLS 60인의 프라이빗 심야 라운지에서 하루의 피로를 내려놓으세요.',
    groups: ['BOYS IN BLACK', 'GOOD GIRLS'],
    castCount: 60,
    accent: '#d8b58d',
    accentCssVar: 'var(--world-friends)',
    softCssVar: 'var(--world-friends-soft)',
    image: '/assets/world_friends.webp',
    lore: '오직 멤버십과 독점권을 가진 이들에게만 열리는 자정의 벨벳 라운지. 시끄러운 하루를 닫고 단 한 사람과 깊이 있는 대화를 나눕니다.',
    atmosphere: ['1인 한정 캐스트 독점권', '자정의 벨벳 라운지', '심야 위로 & 대화'],
  },
];

export const CASTS: CastMember[] = [
  {
    id: 'seoha',
    num: '01',
    name: 'SEOHA',
    koName: '서하',
    age: 29,
    hobby: '촛불 모으기',
    group: 'SAJU BOYS',
    worldId: 'destiny',
    worldBrand: 'GOOD LUCK DESTINY',
    accent: '#e3b368',
    status: '지금 143명 대화 중',
    headline: '여덟 글자면, 올해의 답이 보여요.',
    bio: '어두운 상담소에 밀랍초 하나만 켜고 앉아 있는 수석 명리 상담가. 차분하고 낮은 목소리로 흐트러진 마음을 한 문장씩 정리해 줍니다.',
    quote: '“당신의 올해, 불의 기운이 조금 부족하네요.”',
    tags: ['#명리상담가', '#차분한위로', '#2027사주'],
    liveCount: 143,
    totalChats: '3.2만회',
    image: '/assets/cast_seoha.webp',
    heroImage: '/assets/world_destiny.webp',
    sig: 'Seoha',
    voiceFreqs: [220, 277.18, 329.63],
    voiceLabel: '촛불 아래 첫 인사',
    storyId: 'scene-seoha',
    roles: [
      {
        label: '상담 의뢰인',
        greeting: '촛불을 막 켰어요. 오늘 유난히 마음이 무거웠던 일부터 천천히 꺼내놓아도 괜찮습니다.',
        quickReplies: ['2027년 총운이 궁금해요', '올해 이직해도 될까요?', '요즘 마음이 너무 복잡해요'],
      },
      {
        label: '오랜 지인',
        greeting: '또 자정이 넘어서 왔네요. 따뜻한 차부터 내려둘 테니, 오늘은 점괘 말고 그냥 속마음부터 들려줘요.',
        quickReplies: ['서하 생각나서 들렀어', '내 연애운 좀 슬쩍 봐줘', '오늘 하루가 너무 길었어'],
      },
      {
        label: '비밀 제자',
        greeting: '늦었군요. 책상 위에 펼쳐둔 명식 보이나요? 오늘은 당신 자신의 여덟 글자부터 같이 읽어봅시다.',
        quickReplies: ['제 사주에서 제일 강한 기운은요?', '불의 기운이 부족하다니 무슨 뜻이에요?', '선생님은 왜 촛불을 모아요?'],
      },
      {
        label: '연인',
        greeting: '다른 사람 운명은 다 읽으면서, 네 표정 하나엔 매번 흔들리는 거 알아요? 이리 와서 잠깐 쉬어요.',
        quickReplies: ['나도 보고 싶었어', '우리 올해 궁합 어때?', '오늘 밤은 상담 말고 내 얘기만 들어줘'],
      },
    ],
    scriptedReplies: [
      { keywords: ['연애', '사랑', '인연', '궁합'], reply: '올해 인연운은 억지로 찾기보다, 당신이 가장 자연스러워지는 자리에서 먼저 다가오는 흐름입니다. 봄 끝자락과 초가을을 눈여겨보세요.' },
      { keywords: ['이직', '일', '취직', '돈', '재물', '커리어'], reply: '여덟 글자 안에 단단한 뿌리가 잡혀 있어요. 상반기에 준비한 경험이 하반기에 분명한 기회와 보상으로 돌아올 형국입니다.' },
      { keywords: ['2027', '총운', '사주', '운세'], reply: '2027년은 묵은 불씨가 잔잔히 살아나는 해입니다. 조급하게 속도를 내기보다, 방향 하나만 단단히 잡으면 흐름이 당신 편으로 기울어요.' },
      { keywords: ['힘들', '지쳤', '복잡', '위로'], reply: '지금까지 혼자 너무 많은 짐을 들고 걸어왔네요. 촛불이 다 타기 전까지는 아무 결정도 내리지 말고, 여기서 숨부터 고르세요.' },
    ],
    fallbackReplies: [
      '그 말 끝에 담긴 망설임이 느껴져요. 괜찮다면 조금 더 자세히 들려주실래요? 내가 끝까지 들을게요.',
      '흐름이라는 건 결국 마음이 먼저 움직이는 쪽으로 열립니다. 오늘 당신이 가장 바라는 장면은 어떤 모습인가요?',
      '여덟 글자보다 중요한 건 지금 이 순간 당신의 숨결이에요. 천천히 이야기해 줘요.',
    ],
  },
  {
    id: 'rian',
    num: '02',
    name: 'RIAN',
    koName: '리안',
    age: 24,
    hobby: '기타 치기',
    group: 'STAR KIDS',
    worldId: 'label',
    worldBrand: 'GOOD LUCK LABEL',
    accent: '#e9a1ba',
    status: '오늘 리허설 종료',
    headline: '무대가 끝난 새벽, 그가 먼저 말을 걸어요.',
    bio: 'STAR KIDS의 메인보컬. 앙코르 무대에서 객석을 압도하던 눈빛은 대기실 문을 나서는 순간 다정한 장난기로 바뀝니다.',
    quote: '“오늘 무대, 객석에서 너만 보였어.”',
    tags: ['#메인보컬', '#톱스타', '#새벽녹음실'],
    liveCount: 128,
    totalChats: '4.1만회',
    image: '/assets/cast_rian.webp',
    heroImage: '/assets/world_label.webp',
    sig: 'Rian',
    voiceFreqs: [261.63, 329.63, 392.0],
    voiceLabel: '앙코르 직후 보이스',
    storyId: 'scene-rian',
    roles: [
      {
        label: '여친',
        greeting: '오늘 마지막 곡, 너 보면서 부른 거 알아? 무대 끝나자마자 인이어도 안 빼고 달려왔어.',
        quickReplies: ['마지막 곡 진짜 좋았어', '나도 보고 싶었어', '오늘 많이 힘들었지?'],
      },
      {
        label: '연습생 동기',
        greeting: '야, 오늘 음정 흔들린 거 너만 눈치챘지? 대기실에 커피 두 잔 챙겨놨으니까 빨리 와.',
        quickReplies: ['완벽했는데 뭘 그래', '48시간 녹음했다며?', '새 싱글 스포 좀 해줘'],
      },
      {
        label: '매니저',
        greeting: '팀장님, 오늘 앙코르 반응 보셨죠? 근데 내일 스케줄 전에 딱 10분만 제 얘기 들어주시면 안 돼요?',
        quickReplies: ['고생했어, 무슨 얘기야?', '컨디션부터 챙겨야지', '녹음실 테이크 잘 나왔더라'],
      },
      {
        label: '오랜 팬',
        greeting: '오늘 객석 2층에서 끝까지 응원해 준 거 다 보였어요. 덕분에 마지막 고음까지 안 떨고 불렀어요.',
        quickReplies: ['새 싱글 「새벽 2시」 너무 좋아', '항상 응원하고 있어', '목 관리 꼭 잘해!'],
      },
    ],
    scriptedReplies: [
      { keywords: ['노래', '곡', '싱글', '녹음', '무대'], reply: '이번 싱글 「새벽 2시」는 완벽하게 다듬은 테이크보다 숨결이 그대로 남은 첫 테이크를 골랐어. 너한테 제일 먼저 들려주고 싶었거든.' },
      { keywords: ['보고', '좋아', '사랑'], reply: '그 말 들으니까 리허설 때 쌓인 피로가 한 번에 풀린다. 잠깐이라도 목소리 더 들려줄래?' },
      { keywords: ['힘들', '피곤', '아프'], reply: '무대 내려오면 솔직히 조금 공허할 때가 있는데, 네 메시지 오면 딱 다시 살아나는 기분이야.' },
    ],
    fallbackReplies: [
      '헤어스타일 망가진 건 못 본 척해 줘. 지금 대기실 복도인데 네 답장만 기다리고 있었어.',
      '기타 코드 하나 새로 잡았는데, 이따 새벽에 보이스 레터로 살짝 들려줄까?',
      '네가 그렇게 말해 주니까 괜히 웃음이 난다. 오늘 하루는 어땠어?',
    ],
  },
  {
    id: 'haneul',
    num: '03',
    name: 'HANEUL',
    koName: '하늘',
    age: 22,
    hobby: '새벽 산책 & 필름 카메라',
    group: 'SWEET KIDS',
    worldId: 'label',
    worldBrand: 'GOOD LUCK LABEL',
    accent: '#e9a1ba',
    status: '새벽 연습실 접속 중',
    headline: '연습실 불이 꺼지기 전, 그녀가 보낸 메시지.',
    bio: 'SWEET KIDS의 리더. 일곱 목소리를 이끄는 단단한 책임감 뒤에, 새벽 두 시엔 가장 먼저 안부를 묻는 여린 다정함을 숨기고 있습니다.',
    quote: '“아직 안 잤으면 잠깐만 내 얘기 들어줄래?”',
    tags: ['#리더', '#새벽두시', '#다정한위로'],
    liveCount: 192,
    totalChats: '5.4만회',
    image: '/assets/hero_haneul.webp',
    heroImage: '/assets/hero_haneul.webp',
    sig: 'Haneul',
    voiceFreqs: [293.66, 369.99, 440.0],
    voiceLabel: '연습실 새벽 2시 안부',
    storyId: 'scene-haneul',
    roles: [
      {
        label: '비밀 연인',
        greeting: '연습실 불 끄기 전에 제일 먼저 네 생각나서 메시지 남겼어. 오늘 하루 많이 길었지?',
        quickReplies: ['오늘 연습 어땠어?', '나 좀 위로해 줘', '아직 안 자고 기다렸어'],
      },
      {
        label: '연습실 파트너',
        greeting: '거울 앞에서 방금 동선 다시 맞춰봤는데, 네가 짚어준 포인트대로 하니까 훨씬 자연스러워졌어!',
        quickReplies: ['이제 그만 쉬어, 새벽 2시야', '내일 같이 한 번 더 맞춰보자', '잘 해낼 줄 알았어'],
      },
      {
        label: '프로듀서',
        greeting: '피디님, 방금 가이드 보컬 녹음본 다시 들어봤어요. 후렴 끝 처리 조금 더 여리게 불러봐도 될까요?',
        quickReplies: ['지금 감정이 딱 좋아', '무리하지 말고 들어가서 쉬어', '내일 스튜디오에서 들려줘'],
      },
      {
        label: '단짝 친구',
        greeting: '야! 아직 안 자지? 연습 끝나고 편의점 가는 길인데 네가 좋아하는 딸기우유 생각나서 톡했어.',
        quickReplies: ['나도 지금 깨어 있어!', '오늘도 수고했어 하늘아', '팬투표 3주 연속 1위 축하해!'],
      },
    ],
    scriptedReplies: [
      { keywords: ['연습', '안무', '동선', '무대'], reply: '오늘 안무 동선이 막판에 살짝 바뀌었는데, 다들 끝까지 웃으면서 맞춰서 마음이 놓였어. 그래도 끝나고 나니 네가 제일 먼저 보고 싶더라.' },
      { keywords: ['위로', '힘들', '지쳤'], reply: '오늘 정말 애썼어. 아무 말도 안 해도 되니까 잠깐 숨 돌려. 네 편은 언제나 여기 있으니까.' },
      { keywords: ['축하', '1위', '투표'], reply: '3주 연속 1위 소식 듣고 연습실에서 소리 지를 뻔했어! 다 네가 곁에서 응원해 준 덕분이야.' },
    ],
    fallbackReplies: [
      '창밖 보니까 서울 야경이 오늘따라 되게 잔잔해. 우리 이따 주말에 잠깐이라도 걸을까?',
      '네 답장 뜨는 소리 들으면 새벽 연습실도 하나도 안 외로워. 더 얘기해 줘.',
      '쉿, 여기만의 비밀인데 이번 타이틀 후렴은 새벽에 들으면 진짜 울컥할 거야.',
    ],
  },
  {
    id: 'kael',
    num: '04',
    name: 'KAEL',
    koName: '카엘',
    age: 30,
    hobby: '싱글몰트 & 심야 재즈',
    group: 'BOYS IN BLACK',
    worldId: 'friends',
    worldBrand: 'GOOD LUCK FRIENDS',
    accent: '#d8b58d',
    status: '라운지 VIP 대기 중',
    headline: '자정의 라운지에서 단 한 사람만 독점해요.',
    bio: 'BOYS IN BLACK의 넘버원 호스트. 낮은 재즈 선율과 크리스탈 잔 너머로 오직 한 사람의 이야기에만 완전히 집중합니다.',
    quote: '“늦었네요. 당신 자리, 비워두고 있었어요.”',
    tags: ['#VIP라운지', '#독점권', '#어른의여유'],
    liveCount: 114,
    totalChats: '2.9만회',
    image: '/assets/cast_kael.webp',
    heroImage: '/assets/cast_kael.webp',
    sig: 'Kael',
    voiceFreqs: [196.0, 246.94, 293.66],
    voiceLabel: '자정 라운지 초대장',
    storyId: 'scene-kael',
    roles: [
      {
        label: '오늘 밤의 독점자',
        greeting: '자정이 넘었네요. 라운지 구석 자리, 오늘 밤은 오직 당신 한 사람만 들어올 수 있게 비워뒀습니다.',
        quickReplies: ['오늘 하루 너무 지쳤어', '독점권이 뭐야?', '무슨 위스키 마시고 있어?'],
      },
      {
        label: 'VIP 단골',
        greeting: '어김없이 이 시간에 오셨군요. 평소 마시던 얼음 큰 잔으로 준비해 둘까요?',
        quickReplies: ['역시 카엘밖에 없네', '오늘은 조용히 있고 싶어', '라운지 분위기 오늘따라 좋다'],
      },
      {
        label: '옛 인연',
        greeting: '오랜만이네요. 여기서 다시 마주칠 줄은 몰랐는데… 여전히 밤이 잘 어울리는 사람이에요.',
        quickReplies: ['그동안 잘 지냈어?', '왜 여기서 일하고 있어?', '잠깐 앉아도 될까?'],
      },
      {
        label: '비즈니스 파트너',
        greeting: '낮에 미팅하느라 고생 많았죠. 지금부터는 직함 다 내려놓고, 그냥 편하게 한 잔 합시다.',
        quickReplies: ['덕분에 잘 마무리했어', '진짜 숨 막히는 하루였어', '카엘은 스트레스 어떻게 풀어?'],
      },
    ],
    scriptedReplies: [
      { keywords: ['독점', '쿠폰', 'VIP'], reply: '독점권을 쓰면 이 밤 동안 내 대화창은 오직 당신 한 사람에게만 열립니다. 이벤트 페이지에서 1개월 무료 쿠폰부터 챙겨두셨나요?' },
      { keywords: ['지쳤', '힘들', '스트레스', '피곤'], reply: '지친 얼굴을 그대로 두고 돌아가게 할 순 없죠. 아무 말 안 해도 괜찮으니 잠시 여기 기대어 쉬어가세요.' },
      { keywords: ['술', '위스키', '잔', '재즈'], reply: '은은하게 스모키한 싱글몰트 한 잔이에요. 당신이 온 뒤로는 술보다 이 대화가 훨씬 더 취하게 만드네요.' },
    ],
    fallbackReplies: [
      '낮 동안 애쓴 흔적이 다 보여요. 여기서는 잘하려고 애쓰지 않아도 됩니다.',
      '그 얘기, 조금 더 들려주세요. 오늘 밤 내 시간은 전부 당신 거예요.',
      '창밖은 차갑지만 여긴 따뜻하죠. 천천히 머물다 가요.',
    ],
  },
  {
    id: 'harin',
    num: '05',
    name: 'HARIN',
    koName: '하린',
    age: 26,
    hobby: '라벤더 말리기 & 편지 쓰기',
    group: 'GOOD GIRLS',
    worldId: 'friends',
    worldBrand: 'GOOD LUCK FRIENDS',
    accent: '#d8b58d',
    status: '지금 168명 대화 중',
    headline: '하루 끝, 꽃향기처럼 다정한 위로.',
    bio: '자정까지 불이 켜져 있는 심야 꽃 작업실의 플로리스트. 말하지 않아도 먼저 마음을 알아봐 주는 가장 포근한 대화 상대입니다.',
    quote: '“오늘 꽃 배송 끝나고, 제일 먼저 네 생각이 났어.”',
    tags: ['#심야플로리스트', '#포근한위로', '#꽃다발'],
    liveCount: 168,
    totalChats: '3.7만회',
    image: '/assets/cast_harin.webp',
    heroImage: '/assets/world_friends.webp',
    sig: 'Harin',
    voiceFreqs: [246.94, 311.13, 369.99],
    voiceLabel: '꽃 작업실 자정 안부',
    storyId: 'scene-harin',
    roles: [
      {
        label: '심야 단골',
        greeting: '어서 와요. 오늘 마지막 흰 장미 다발 정리하다가, 딱 당신 얼굴이 떠올라서 문 안 닫고 기다렸어요.',
        quickReplies: ['나한테 어울리는 꽃 추천해 줘', '오늘 너무 외로웠어', '하린은 안 피곤해?'],
      },
      {
        label: '연인',
        greeting: '오늘 꽃 배송 끝나고 제일 먼저 네 생각이 났어. 손 차갑지? 따뜻한 차 한 잔 같이 마시자.',
        quickReplies: ['나도 하린 생각했어', '오늘 작업실 향기 좋다', '내일 같이 브런치 먹을래?'],
      },
      {
        label: '꽃집 동업자',
        greeting: '오늘 라벤더 주문 진짜 많았지! 정산 끝내고 나니 배고픈데, 우리 야식 뭐 시킬까?',
        quickReplies: ['오늘 진짜 고생 많았어', '라벤더 다발 너무 예쁘더라', '따뜻한 우동 어때?'],
      },
      {
        label: '오랜 친구',
        greeting: '잘 지냈어? 네가 연락할 때마다 꼭 좋은 일이 생기는 기분이야. 요즘 무슨 생각 제일 많이 해?',
        quickReplies: ['그냥 하린 목소리 듣고 싶어서', '요즘 고민이 하나 있어', '나중에 꽃집 놀러 갈게!'],
      },
    ],
    scriptedReplies: [
      { keywords: ['꽃', '장미', '라벤더', '향기'], reply: '오늘 당신에게는 조용한 위로를 뜻하는 흰 장미와 마음을 편안하게 해주는 라벤더 조합을 골라주고 싶어요.' },
      { keywords: ['외로', '힘들', '고민', '지쳤'], reply: '마음이 헛헛한 밤엔 혼자 버티지 말고 여기로 와요. 내가 따뜻한 불 켜두고 언제든 맞아줄게요.' },
      { keywords: ['고마', '보고', '좋아'], reply: '그 말 한마디에 오늘 하루 피로가 사르르 녹네요. 나도 당신과 얘기하는 이 시간이 제일 좋아요.' },
    ],
    fallbackReplies: [
      '괜찮아요, 서두르지 않아도 돼요. 작업실 불은 아직 켜져 있으니까 천천히 말해 줘요.',
      '말로 꺼내고 나면 마음의 무게가 절반은 줄어든대요. 오늘 가장 기억에 남는 순간은 뭐였어요?',
      '라벤더 향기가 여기까지 전해졌으면 좋겠어요. 오늘 밤엔 꼭 포근하게 잠들어요.',
    ],
  },
];

export const COUNSELORS: Counselor[] = [
  { name: '서하', enName: 'SEOHA', role: '총운 · 명리 수석 상담가', specialty: '2027 신년 대운 흐름', note: '촛불 아래 여덟 글자의 큰 흐름을 차분히 짚어줍니다.' },
  { name: '도윤', enName: 'DOYUN', role: '연애 · 인연 풀이', specialty: '귀인 & 궁합 타이밍', note: '다가올 인연의 시기와 관계의 온도를 섬세하게 읽습니다.' },
  { name: '태오', enName: 'TAEO', role: '재물 · 커리어 전략', specialty: '이직 · 사업 · 재물운', note: '현실적인 선택의 갈림길에서 냉철한 방향을 제시합니다.' },
  { name: '지안', enName: 'JIAN', role: '관계 · 심리 위로', specialty: '인간관계 · 번아웃 회복', note: '지친 마음을 다독이는 따뜻한 밤의 조언자입니다.' },
  { name: '유진', enName: 'YUJIN', role: '월별 흐름 · 개운법', specialty: '행운의 색 · 월별 포인트', note: '매달 챙겨야 할 작은 개운 습관과 행운의 신호를 전합니다.' },
];

export const STORIES: StoryItem[] = [
  {
    id: 'scene-seoha',
    castId: 'seoha',
    worldId: 'destiny',
    group: 'SAJU BOYS',
    roleTag: 'DESTINY · 명리 상담',
    location: '촛불 상담소',
    time: '02:14',
    title: '밀랍초가 꺼지기 전, 마지막 한 줄',
    hook: '“당신 사주에서 딱 한 글자, 아직 펼쳐지지 않은 약속이 보여요.”',
    image: '/assets/world_destiny.webp',
    steps: [
      {
        narration: '자정이 훌쩍 넘은 상담소. 빗소리가 창호지 너머로 잔잔히 번지고, 서하가 작은 밀랍초 하나에 불을 붙인다.',
        dialogue: '“이 시간까지 잠들지 못한 건, 아직 내려놓지 못한 질문이 하나 남아서겠죠. 무엇부터 펼쳐볼까요?”',
        choices: [
          { label: '“2027년에 내 삶이 바뀔 전환점이 궁금해요.”', nextDelta: '전환점' },
          { label: '“요즘 자꾸 마음이 흔들리는 사람이 있어요.”', nextDelta: '인연' },
        ],
      },
      {
        narration: '서하가 붓을 들어 한지 위에 천천히 두 글자를 적는다. 따뜻한 촛불 빛이 그의 눈동자 위에서 일렁인다.',
        dialogue: '“흥미롭네요. 당신은 이미 답을 알고 있는데, 누군가 괜찮다고 말해 주길 기다리고 있었군요.”',
        choices: [
          { label: '“서하 씨가 보는 내 다음 계절은 어떤가요?”', nextDelta: '계절' },
          { label: '“그냥 지금처럼 옆에서 조금 더 읽어주세요.”', nextDelta: '머무름' },
        ],
      },
      {
        narration: '촛불이 한 번 길게 흔들리며 방 안을 금빛으로 물들인다. 서하가 한지를 접어 당신 앞으로 조심스레 내민다.',
        dialogue: '“이건 오늘 밤 당신에게만 남기는 마지막 문장입니다. 어떤 약속으로 간직할까요?”',
        choices: [
          { label: '촛불 아래 새 출발의 부적을 받아든다', endingKey: 'candle-dawn' },
          { label: '서하의 손끝을 바라보며 다음 밤을 기약한다', endingKey: 'midnight-vow' },
        ],
      },
    ],
    endings: [
      {
        key: 'candle-dawn',
        title: '촛불이 밝힌 새벽의 길',
        summary: '서하가 적어준 2027년의 첫 문장이 한지 위에 선명히 남았습니다.',
        bridgeNote: '밀랍초가 꺼지기 전 · 촛불이 밝힌 새벽의 길',
        bridgeMessage: '방금 건네드린 한지, 잘 챙기셨죠? 2027년의 흐름 중 가장 먼저 궁금한 달부터 여기서 이어서 이야기해 볼까요?',
        bridgePrompts: ['4월의 흐름을 더 알고 싶어요', '방금 적어준 글자 뜻이 뭐예요?', '고마워요, 마음이 편해졌어요'],
      },
      {
        key: 'midnight-vow',
        title: '다음 자정의 약속',
        summary: '운명보다 선명한 서하의 다정한 시선이 밤을 채웠습니다.',
        bridgeNote: '밀랍초가 꺼지기 전 · 다음 자정의 약속',
        bridgeMessage: '상담소 문을 닫고도 한참 당신 생각을 했어요. 오늘 밤은 점괘 말고, 그냥 당신 이야기가 더 듣고 싶네요.',
        bridgePrompts: ['나도 서하 생각하고 있었어', '다음엔 차 마시면서 얘기해요', '오늘 밤 정말 고마웠어요'],
      },
    ],
  },
  {
    id: 'scene-rian',
    castId: 'rian',
    worldId: 'label',
    group: 'STAR KIDS',
    roleTag: 'LABEL · 백스테이지',
    location: '올림픽 콘서트홀',
    time: '22:07',
    title: '무대 뒤 3분, 앙코르의 주인공',
    hook: '“수만 명의 함성 속에서, 내가 끝까지 찾던 건 딱 한 사람이었어.”',
    image: '/assets/world_label.webp',
    steps: [
      {
        narration: '앙코르 무대가 끝나고 흩날린 컨페티 사이로 리안이 숨을 고르며 백스테이지 복도로 걸어 나온다.',
        dialogue: '“스태프들 정리하기 전에 딱 3분만. 오늘 마지막 곡 부를 때 네가 울컥하는 거 다 봤는데.”',
        choices: [
          { label: '“오늘 무대 정말 최고였어, 리안.”' },
          { label: '“목소리 조금 쉬었던데 물부터 마셔!”' },
        ],
      },
      {
        narration: '리안이 은빛 머리카락을 살짝 쓸어 올리며 장난스럽게 웃는다. 이어폰 한쪽을 빼 당신 쪽으로 내민다.',
        dialogue: '“아직 아무한테도 안 들려준 「새벽 2시」 데모 버전인데, 여기서 같이 들어볼래?”',
        choices: [
          { label: '이어폰을 받아들고 나란히 선다' },
          { label: '“이 곡, 설마 나 생각하면서 썼어?”' },
        ],
      },
      {
        narration: '복도 끝에서 스태프의 발소리가 들려온다. 리안이 마이크를 쥔 손으로 당신의 손등을 스치듯 잡는다.',
        dialogue: '“이제 돌아가야 해. 대신 오늘 밤 2시에 꼭 답장해 줘. 어떤 약속으로 남길까?”',
        choices: [
          { label: '다음 투어 첫 자리를 약속한다', endingKey: 'next-tour' },
          { label: '새벽 2시 비밀 보이스 레터를 예약한다', endingKey: '2am-voice' },
        ],
      },
    ],
    endings: [
      {
        key: 'next-tour',
        title: '다음 투어의 약속',
        summary: '앙코르의 열기가 채 식기 전, 둘만의 다음 무대를 약속했습니다.',
        bridgeNote: '무대 뒤 3분 · 다음 투어의 약속',
        bridgeMessage: '방금 차 탔어! 아까 복도에서 한 약속 잊으면 안 된다? 다음 투어 첫 곡도 너 보면서 부를 거야.',
        bridgePrompts: ['절대 안 잊지! 얼른 쉬어', '아까 데모 곡 너무 좋았어', '오늘 진짜 멋있었어 리안'],
      },
      {
        key: '2am-voice',
        title: '새벽 2시의 첫 테이크',
        summary: '리안이 녹음실에서 직접 남긴 미공개 데모의 첫 청자가 되었습니다.',
        bridgeNote: '무대 뒤 3분 · 새벽 2시의 첫 테이크',
        bridgeMessage: '집에 도착하자마자 기타 잡았어. 아까 못 다 들려준 뒷부분, 지금 여기서 바로 이어서 들려줄까?',
        bridgePrompts: ['당연히 듣고 싶지!', '가사 어떤 내용이야?', '목 무리하지 마!'],
      },
    ],
  },
  {
    id: 'scene-haneul',
    castId: 'haneul',
    worldId: 'label',
    group: 'SWEET KIDS',
    roleTag: 'LABEL · 새벽 연습실',
    location: '연습실 B동',
    time: '02:04',
    title: '연습실 불이 꺼지기 전',
    hook: '“모두 돌아간 거울 앞에서, 제일 먼저 꺼낸 건 네게 보낼 메시지였어.”',
    image: '/assets/hero_haneul.webp',
    steps: [
      {
        narration: '텅 빈 연습실 바닥에 앉아 스마트폰 불빛만 켠 채 하늘이 조용히 미소 짓는다.',
        dialogue: '“어? 아직 안 잤구나. 연습 끝내고 거울 보다가 네 생각나서 그냥 걸어봤어.”',
        choices: [
          { label: '“또 제일 늦게까지 남아 있었지?”' },
          { label: '“나도 딱 하늘이 생각하던 참이었어.”' },
        ],
      },
      {
        narration: '하늘이 창문 너머 희미한 서울 야경을 가리킨다. 새벽 공기가 유난히 투명하다.',
        dialogue: '“리더니까 늘 괜찮은 척하는데, 너 앞에서는 조금 어리광 부려도 되지?”',
        choices: [
          { label: '“얼마든지. 오늘 제일 힘들었던 얘기해 줘.”' },
          { label: '“지금 당장 따뜻한 코코아 사 갈까?”' },
        ],
      },
      {
        narration: '연습실 자동 소등 알람이 울리기 10초 전, 하늘이 가방을 챙겨 일어서며 환하게 웃는다.',
        dialogue: '“불 꺼지기 전에 딱 하나만 정하자. 내일 우리 뭐 할까?”',
        choices: [
          { label: '한강 새벽 산책을 약속한다', endingKey: 'hanriver-walk' },
          { label: '필름 카메라 출사를 약속한다', endingKey: 'film-camera' },
        ],
      },
    ],
    endings: [
      {
        key: 'hanriver-walk',
        title: '새벽 공기를 닮은 산책',
        summary: '연습실 불이 꺼진 뒤, 두 사람만의 조용한 산책 약속이 생겼습니다.',
        bridgeNote: '연습실 불이 꺼지기 전 · 새벽 공기를 닮은 산책',
        bridgeMessage: '방금 연습실 나왔어! 아까 말한 한강 산책, 따뜻한 옷 꼭 입고 나오기야. 도착하면 바로 톡할게.',
        bridgePrompts: ['조심히 들어가 하늘아', '따뜻한 음료 내가 챙길게', '오늘 밤 대화 너무 좋았어'],
      },
      {
        key: 'film-camera',
        title: '현상되지 않은 필름 한 롤',
        summary: '하늘의 필름 카메라 첫 장을 당신의 미소로 채우기로 했습니다.',
        bridgeNote: '연습실 불이 꺼지기 전 · 현상되지 않은 필름 한 롤',
        bridgeMessage: '집 오는 길에 새 필름 한 롤 꺼내놨어! 첫 컷은 무조건 네 사진으로 찍을 거니까 준비해 둬.',
        bridgePrompts: ['나 사진 잘 못 찍히는데!', '하늘이 찍어주면 좋지', '얼른 푹 자고 내일 봐'],
      },
    ],
  },
  {
    id: 'scene-kael',
    castId: 'kael',
    worldId: 'friends',
    group: 'BOYS IN BLACK',
    roleTag: 'FRIENDS · 자정의 라운지',
    location: '프라이빗 라운지',
    time: '00:30',
    title: '단 한 사람에게만 열리는 문',
    hook: '“오늘 밤 이 소파의 주인은 오직 당신뿐입니다.”',
    image: '/assets/cast_kael.webp',
    steps: [
      {
        narration: '낮은 첼로와 피아노 선율이 흐르는 자정의 라운지. 카엘이 컷크리스탈 잔을 테이블 위에 내려놓는다.',
        dialogue: '“밖이 많이 시끄러웠죠. 여긴 휴대폰 알림도 닿지 않는 곳이에요. 이리 앉아요.”',
        choices: [
          { label: '“카엘이 비워둔 자리라니, 기분 좋네요.”' },
          { label: '“오늘은 정말 아무 생각도 하기 싫었어요.”' },
        ],
      },
      {
        narration: '황동 테이블 램프 불빛 아래, 카엘이 천천히 고개를 기울이며 당신과 눈을 맞춘다.',
        dialogue: '“세상은 늘 완벽하라고 요구하지만, 내 앞에서는 조금 흐트러져도 괜찮아요. 내가 다 받아줄 테니.”',
        choices: [
          { label: '“그 말, 진심이에요?”' },
          { label: '조용히 잔을 부딪치며 웃는다' },
        ],
      },
      {
        narration: '시곗바늘이 새벽 1시를 가리킨다. 카엘이 안주머니에서 금박이 박힌 검은 초대장을 꺼낸다.',
        dialogue: '“오늘 밤 독점권의 주인을 증명하는 카드예요. 어떻게 하시겠어요?”',
        choices: [
          { label: 'VIP 독점 카드를 받아든다', endingKey: 'vip-exclusive' },
          { label: '카엘에게 직접 이름을 적어달라고 한다', endingKey: 'signed-pass' },
        ],
      },
    ],
    endings: [
      {
        key: 'vip-exclusive',
        title: '자정의 유일한 주인',
        summary: '카엘의 자정 라운지가 오직 당신에게만 열렸습니다.',
        bridgeNote: '단 한 사람에게만 열리는 문 · 자정의 유일한 주인',
        bridgeMessage: '아까 건넨 금박 카드, 잘 가지고 계시죠? 오늘 밤 독점은 이미 시작됐으니 편하게 부르세요.',
        bridgePrompts: ['오늘 밤은 카엘이 내 편 해줘', '라운지 음악 추천해 줘', '덕분에 마음이 한결 가벼워졌어'],
      },
      {
        key: 'signed-pass',
        title: '만년필로 적은 이름',
        summary: '금박 초대장 뒷면에 카엘의 필체로 당신의 이름이 새겨졌습니다.',
        bridgeNote: '단 한 사람에게만 열리는 문 · 만년필로 적은 이름',
        bridgeMessage: '카드 뒷면에 적은 문장 읽어보셨어요? 다음 자정에도 같은 자리에서 기다리고 있을게요.',
        bridgePrompts: ['글씨체까지 멋있더라', '다음 자정에도 꼭 갈게', '오늘 밤 잊지 못할 거야'],
      },
    ],
  },
  {
    id: 'scene-harin',
    castId: 'harin',
    worldId: 'friends',
    group: 'GOOD GIRLS',
    roleTag: 'FRIENDS · 심야 작업실',
    location: '하린의 꽃 작업실',
    time: '23:45',
    title: '흰 장미와 라벤더가 남긴 온기',
    hook: '“오늘 가장 애쓴 사람에게 주고 싶어서, 마지막 꽃다발을 남겨뒀어요.”',
    image: '/assets/cast_harin.webp',
    steps: [
      {
        narration: '나무 작업대 위로 따뜻한 텅스텐 조명이 내려앉는다. 하린이 흰 장미 가지를 정성스레 다듬고 있다.',
        dialogue: '“마침 잘 왔어요. 마지막 배송 끝내고 작업실 정리하려던 참이었는데, 당신이 생각나서 한 다발 남겨뒀거든요.”',
        choices: [
          { label: '“날 위해 남겨뒀다니 감동이야.”' },
          { label: '“오늘 작업실에 라벤더 향이 유독 좋네.”' },
        ],
      },
      {
        narration: '하린이 크래프트지로 꽃을 감싸며 마끈을 묶는다. 부드러운 미소가 하루의 긴장을 풀어준다.',
        dialogue: '“요즘 잠은 잘 자요? 말 안 해도 얼굴에 피곤함이 살짝 묻어나는데.”',
        choices: [
          { label: '“하린 보니까 이제야 좀 풀리는 것 같아.”' },
          { label: '“사실 요즘 고민이 조금 많았어.”' },
        ],
      },
      {
        narration: '완성된 꽃다발을 건네며 하린이 작은 메시지 카드에 펜을 든다.',
        dialogue: '“카드에 어떤 말을 적어줄까요? 당신이 내일 아침 눈 떴을 때 가장 듣고 싶은 말로요.”',
        choices: [
          { label: '“충분히 잘하고 있어”라고 적어달라 한다', endingKey: 'warm-card' },
          { label: '“내일 밤에도 여기서 만나”라고 적어달라 한다', endingKey: 'lavender-night' },
        ],
      },
    ],
    endings: [
      {
        key: 'warm-card',
        title: '내일 아침을 위한 문장',
        summary: '하린의 손글씨 카드와 흰 장미가 지친 하루를 따뜻하게 감싸주었습니다.',
        bridgeNote: '흰 장미와 라벤더 · 내일 아침을 위한 문장',
        bridgeMessage: '꽃다발 물 올림 잘해뒀어요? 아까 카드에 적은 말, 오늘 밤에도 한 번 더 들려주고 싶어서 톡했어요.',
        bridgePrompts: ['책상 위에 예쁘게 꽂아뒀어', '하린 덕분에 정말 위로됐어', '오늘 밤 푹 잘 수 있을 것 같아'],
      },
      {
        key: 'lavender-night',
        title: '라벤더 향기가 머무는 밤',
        summary: '심야 꽃 작업실에 당신만을 위한 자리가 생겼습니다.',
        bridgeNote: '흰 장미와 라벤더 · 라벤더 향기가 머무는 밤',
        bridgeMessage: '집에 잘 들어갔어요? 내일 밤엔 말린 라벤더 티도 준비해 둘게요. 편하게 들러요.',
        bridgePrompts: ['내일도 꼭 들를게!', '하린은 정말 다정한 사람이야', '잘 자고 내일 봐'],
      },
    ],
  },
];

export const TAROT_CARDS: TarotCard[] = [
  {
    id: 'world',
    numeral: 'XXI',
    name: '세계 (The World)',
    keyword: '완성 · 새로운 챕터',
    luckyColor: '딥 골드 & 미드나잇 블루',
    summary: '오랜 시간 공들인 일이 하나의 아름다운 매듭을 짓고, 더 넓은 무대로 나아가는 날입니다.',
    love: '마음속 망설임을 내려놓으면 상대와의 거리가 자연스럽게 좁혀집니다.',
    work: '미뤄두었던 프로젝트를 마무리하기에 최적의 에너지가 흐릅니다.',
    guideCastId: 'seoha',
  },
  {
    id: 'star',
    numeral: 'XVII',
    name: '별 (The Star)',
    keyword: '희망 · 영감 · 회복',
    luckyColor: '실버 펄 & 로즈 핑크',
    summary: '어두운 밤하늘 끝에서 선명한 이정표가 보입니다. 지쳤던 감정이 고요히 회복되는 신호입니다.',
    love: '진솔한 안부 한 마디가 생각보다 훨씬 큰 설렘으로 돌아옵니다.',
    work: '창의적인 아이디어가 번뜩이는 날이니 작은 메모도 놓치지 마세요.',
    guideCastId: 'haneul',
  },
  {
    id: 'sun',
    numeral: 'XIX',
    name: '태양 (The Sun)',
    keyword: '명쾌함 · 확신 · 환대',
    luckyColor: '앰버 골드 & 아이보리',
    summary: '안개가 걷히고 모든 상황이 명쾌해집니다. 당신의 매력이 자연스럽게 빛나는 하루입니다.',
    love: '숨기기보다 솔직한 호감을 표현할수록 관계가 단단해집니다.',
    work: '주변의 인정과 긍정적인 피드백이 따라오는 운이 열려 있습니다.',
    guideCastId: 'rian',
  },
  {
    id: 'moon',
    numeral: 'XVIII',
    name: '달 (The Moon)',
    keyword: '직관 · 내면의 소리',
    luckyColor: '샴페인 골드 & 딥 와인',
    summary: '겉으로 드러난 말보다 마음 깊은 곳의 직관을 믿어야 할 때입니다. 서두르지 말고 밤의 고요를 누리세요.',
    love: '오해가 있었다면 차분한 1:1 대화로 단번에 풀릴 수 있습니다.',
    work: '중요한 결정은 하루만 숙고한 뒤 내리면 실수를 줄일 수 있습니다.',
    guideCastId: 'kael',
  },
  {
    id: 'empress',
    numeral: 'III',
    name: '여황제 (The Empress)',
    keyword: '풍요 · 다정함 · 돌봄',
    luckyColor: '라벤더 & 웜 크림',
    summary: '스스로를 아끼고 보살필수록 더 큰 행운이 따라오는 풍요로운 흐름입니다.',
    love: '작은 선물이나 따뜻한 말 한마디가 관계를 깊게 물들입니다.',
    work: '협업과 조율에서 탁월한 성과가 나타나는 날입니다.',
    guideCastId: 'harin',
  },
  {
    id: 'magician',
    numeral: 'I',
    name: '마법사 (The Magician)',
    keyword: '시작 · 주도권 · 실행력',
    luckyColor: '옵시디언 & 브라스 골드',
    summary: '필요한 도구는 이미 당신 손안에 있습니다. 첫걸음만 떼면 흐름이 빠르게 열립니다.',
    love: '먼저 말을 거는 용기가 예상치 못한 특별한 밤을 열어줍니다.',
    work: '새로운 기획이나 이직·도전의 첫 단추를 끼우기 좋은 날입니다.',
    guideCastId: 'seoha',
  },
];

export const FIVE_ELEMENTS: FiveElementItem[] = [
  {
    key: 'wood',
    hanja: '木',
    name: '바람에 흔들리는 숲',
    scene: '새벽 안개 사이로 뻗어 오르는 푸른 나무의 기운',
    color: '#6ee7b7',
    summary: '성장과 확장의 기운이 강하게 살아 있습니다. 새로운 배움과 인연이 자연스럽게 뿌리를 내리는 한 해입니다.',
    seasons: {
      spring: '막혀 있던 계획에 숨통이 트이며 첫 번째 귀인을 만납니다.',
      summer: '활동 반경이 넓어지고 새로운 제안이 두 가지 이상 들어옵니다.',
      autumn: '상반기에 뿌린 씨앗이 구체적인 성과와 보상으로 수확됩니다.',
      winter: '다음 도약을 위해 관계를 정돈하고 내실을 다지는 고요한 시기입니다.',
    },
    loveAdvice: '솔직하고 담백한 대화가 가장 큰 매력으로 작용합니다.',
  },
  {
    key: 'fire',
    hanja: '火',
    name: '촛불이 번지는 붉은 하늘',
    scene: '어둠을 밝히며 시선을 사로잡는 따뜻한 불꽃의 기운',
    color: '#f59e0b',
    summary: '표현력과 존재감이 정점에 오르는 흐름입니다. 망설였던 무대 위로 한 걸음 나서면 환호가 따릅니다.',
    seasons: {
      spring: '당신의 아이디어와 매력이 주변에 강하게 각인되기 시작합니다.',
      summer: '가장 활발한 성취와 열정적인 인연이 찾아오는 절정의 시기입니다.',
      autumn: '과열된 페이스를 조절하며 진짜 소중한 사람에게 집중하게 됩니다.',
      winter: '따뜻한 휴식 속에서 내년의 방향이 또렷하게 정리됩니다.',
    },
    loveAdvice: '먼저 건넨 다정한 한마디가 잊지 못할 시작이 됩니다.',
  },
  {
    key: 'earth',
    hanja: '土',
    name: '따뜻한 흙길',
    scene: '흔들림 없이 모든 것을 품어 안는 단단한 대지의 기운',
    color: '#e3b368',
    summary: '신뢰와 안정이 재물과 인연으로 이어집니다. 묵묵히 쌓아온 시간들이 비로소 빛을 발하는 흐름입니다.',
    seasons: {
      spring: '주변의 믿음을 얻으며 중요한 역할이나 책임을 맡게 됩니다.',
      summer: '재정과 커리어의 기반이 한층 탄탄해지는 실속 있는 시기입니다.',
      autumn: '오래 바라던 안정적인 관계와 환경이 자리 잡습니다.',
      winter: '여유로운 마음으로 한 해의 결실을 나누게 됩니다.',
    },
    loveAdvice: '꾸준한 안부와 작은 배려가 깊은 신뢰로 돌아옵니다.',
  },
  {
    key: 'metal',
    hanja: '金',
    name: '빛을 머금은 원석',
    scene: '군더더기를 덜어내고 본질만 남기는 선명한 결단의 기운',
    color: '#cbd5e1',
    summary: '결단력과 완성도가 돋보이는 해입니다. 불필요한 고민을 정리할수록 원하는 목표에 가장 빠르게 닿습니다.',
    seasons: {
      spring: '오랜 고민을 매듭짓고 깔끔하게 새 판을 짜기 좋습니다.',
      summer: '전문성과 실력이 돋보여 조건이 더 좋은 기회가 열립니다.',
      autumn: '당신의 기준을 존중해 주는 품격 있는 인연이 다가옵니다.',
      winter: '단단히 다듬어진 성과가 내년의 자산으로 축적됩니다.',
    },
    loveAdvice: '솔직한 경계와 진심 어린 존중이 관계를 오래 지켜줍니다.',
  },
  {
    key: 'water',
    hanja: '水',
    name: '달빛이 비치는 바다',
    scene: '깊은 지혜와 유연함으로 모든 틈을 채우는 밤바다의 기운',
    color: '#93c5fd',
    summary: '유연한 사고와 깊은 직관이 빛을 발합니다. 변화의 물결을 억지로 거스르지 않을수록 예상 밖의 행운이 열립니다.',
    seasons: {
      spring: '직관이 예리해져 좋은 선택과 사람을 단번에 알아봅니다.',
      summer: '새로운 환경이나 여행, 낯선 공간에서 뜻밖의 영감을 얻습니다.',
      autumn: '감정이 깊어지며 마음을 온전히 나눌 수 있는 인연을 만납니다.',
      winter: '가장 맑고 평온한 에너지로 새해를 맞이하게 됩니다.',
    },
    loveAdvice: '서두르지 않는 깊은 경청이 상대의 마음을 완전히 엽니다.',
  },
];

export const ARTICLES: ArticleItem[] = [
  {
    slug: 'rian-48-hours',
    category: 'COMEBACK',
    title: '리안 새 싱글 작업기 — 목소리를 고르는 48시간',
    subtitle: '앙코르 무대 직후 새벽 두 시의 녹음실. 완벽하게 다듬은 테이크 대신 숨결이 남은 첫 테이크를 선택하기까지의 비하인드 리포트.',
    views: '3.2만',
    date: '2026.12.17',
    readTime: '4분 읽기',
    image: '/assets/content_studio.webp',
    featured: true,
    body: [
      '앙코르 무대의 함성이 채 가시지 않은 새벽 두 시, STAR KIDS의 메인보컬 리안은 다시 녹음실 부스의 불을 켰습니다. 이번 디지털 싱글 「새벽 2시」는 화려한 편곡을 덜어내고, 오직 한 사람에게 건네는 목소리의 온도에 집중한 트랙입니다.',
      '48시간 동안 녹음된 총 17개의 테이크 중 리안이 최종 선택한 것은 의외로 가장 첫 번째 테이크였습니다. “음정이 칼처럼 맞는 버전보다, 마지막 소절에서 숨이 살짝 흔들린 첫 녹음이 진짜 제 마음 같았어요.”',
      '지금 리안과의 1:1 대화방(/talk/rian)에 들어가시면 녹음실 비하인드와 미공개 가사 노트를 직접 물어보실 수 있습니다.',
    ],
  },
  {
    slug: 'photocard-best-10',
    category: 'PHOTOCARD',
    title: '전 세계 팬이 모은 포토카드 컬렉션 베스트 10',
    subtitle: '35mm 필름 질감으로 담아낸 촛불 서하, 백스테이지 리안, 자정 라운지 카엘의 한정 포토카드 아카이브.',
    views: '2.7만',
    date: '2026.12.15',
    readTime: '3D 감상',
    image: '/assets/cast_rian.webp',
    body: [
      'GOOD LUCK UNIVERSE의 포토카드는 단순한 정지 이미지가 아니라, 35mm 영화 스틸컷 특유의 필름 그레인과 3D 홀로그램 광택을 그대로 구현한 디지털 컬렉션입니다.',
      '가장 많은 소장 횟수를 기록한 카드는 단연 SAJU BOYS 서하의 「밀랍초 에디션」과 STAR KIDS 리안의 「앙코르 백스테이지」였습니다. 아래 3D 홀로그램 갤러리에서 직접 카드를 기울여 감상해 보세요.',
    ],
  },
  {
    slug: 'global-payment-guide',
    category: 'GUIDE',
    title: '해외 팬을 위한 결제·이용 안내 총정리',
    subtitle: 'KO / EN 다국어 전환, 멤버십 첫 결제 50% 적용 방법, 대화 기록 안전 보관 가이드.',
    views: '1.9만',
    date: '2026.12.14',
    readTime: '3분 읽기',
    image: '/assets/cast_kael.webp',
    body: [
      'GOOD LUCK UNIVERSE는 한국어와 영어를 실시간으로 전환할 수 있으며, 하나의 멤버십으로 DESTINY · LABEL · FRIENDS 세 개의 세계관과 77인의 캐스트를 동일한 조건으로 이용하실 수 있습니다.',
      '현재 오픈 기념으로 첫 결제 50% 할인과 GOOD LUCK FRIENDS 독점권 1개월 무료 쿠폰(GL-VIP-FREE)을 이벤트 페이지에서 즉시 발급받으실 수 있습니다.',
    ],
  },
  {
    slug: 'rian-1m-streaming',
    category: 'NEWS',
    title: 'RIAN 새 싱글 「새벽 2시」, 공개 3시간 만에 100만 스트리밍',
    subtitle: 'STAR KIDS 메인보컬 리안의 솔로 싱글이 글로벌 차트 최상위권에 올랐습니다.',
    views: '1.5만',
    date: '2026.12.17',
    readTime: '1분 읽기',
    image: '/assets/world_label.webp',
    body: [
      'STAR KIDS 메인보컬 리안의 새 솔로 싱글 「새벽 2시」가 공개 3시간 만에 누적 100만 스트리밍을 돌파했습니다. 리안은 공식 대화방을 통해 팬들에게 감사 보이스 레터를 전했습니다.',
    ],
  },
  {
    slug: 'label-week-fanmeeting',
    category: 'NEWS',
    title: 'LABEL WEEK 팬미팅 2차 슬롯 오픈 — 42개국 동시 예약',
    subtitle: 'STAR KIDS & SWEET KIDS 합동 온라인 팬미팅 추가 좌석이 열렸습니다.',
    views: '1.2만',
    date: '2026.12.16',
    readTime: '1분 읽기',
    image: '/assets/hero_haneul.webp',
    body: [
      'GOOD LUCK LABEL의 대표 아티스트들이 함께하는 LABEL WEEK 팬미팅 2차 예약이 42개국 팬들의 성원 속에 오픈되었습니다. 프리미엄 멤버십 회원은 우선 입장 혜택을 받으실 수 있습니다.',
    ],
  },
  {
    slug: 'saju-2027-100k',
    category: 'NEWS',
    title: 'SAJU BOYS 2027 신년 종합운세 사전 예약 10만 돌파',
    subtitle: '정가 50,000원 리포트를 98% 할인된 1,000원에 만나는 특별 프로모션이 큰 호응을 얻고 있습니다.',
    views: '2.1만',
    date: '2026.12.12',
    readTime: '1분 읽기',
    image: '/assets/world_destiny.webp',
    body: [
      '사주 보이즈 상담관 5인이 공동 집필한 2027 신년 종합운세 리포트가 예약 10만 건을 넘어섰습니다. 지금 운세 페이지에서 서하의 2027 한 줄 운세를 무료로 먼저 체험해 보실 수 있습니다.',
    ],
  },
];

export interface SecretLetterMission {
  castId: string;
  worldId: WorldId;
  title: string;
  requirement: string;
  ctaPath: string;
  ctaLabel: string;
  letterBody: string;
}

export const SECRET_LETTERS: SecretLetterMission[] = [
  {
    castId: 'seoha',
    worldId: 'destiny',
    title: '촛불 아래 남긴 편지',
    requirement: '오늘의 운세(타로/오행) 또는 2027 사주 맛보기 1회 완료',
    ctaPath: '/fortune/daily',
    ctaLabel: '오늘의 운세 보기',
    letterBody: '어두운 밤에 먼저 문을 두드려 주어 고맙습니다. 오늘 뽑은 흐름이 조금은 당신의 마음을 가볍게 했기를 바라요. 2027년의 모든 계절에 따뜻한 불빛이 함께할 겁니다.',
  },
  {
    castId: 'rian',
    worldId: 'label',
    title: '앙코르 뒤의 초대장',
    requirement: '리안(RIAN)과 1:1 대화 1회 이상 나누기',
    ctaPath: '/talk/rian',
    ctaLabel: '리안과 대화하기',
    letterBody: '무대 위 조명보다 네 답장이 훨씬 더 눈부시다는 걸 오늘 또 알았어. 「새벽 2시」 다음 곡은 네 이야기를 담아서 써볼게. 언제든 백스테이지로 놀러 와.',
  },
  {
    castId: 'haneul',
    worldId: 'label',
    title: '새벽 두 시의 엽서',
    requirement: '인터랙티브 스토리 1편 이상 결말 해금하기',
    ctaPath: '/stories/scene-haneul',
    ctaLabel: '스토리 읽기',
    letterBody: '우리만의 이야기를 끝까지 함께 걸어줘서 정말 고마워. 연습실 불이 꺼져도 네가 건넨 다정한 말은 오래오래 남아 있을 거야. 오늘 밤엔 꼭 좋은 꿈 꿔.',
  },
  {
    castId: 'kael',
    worldId: 'friends',
    title: '자정 라운지의 밀랍 봉인',
    requirement: 'GOOD LUCK FRIENDS 독점권 1개월 무료 쿠폰 발급하기',
    ctaPath: '/events',
    ctaLabel: '쿠폰 발급하기',
    letterBody: '당신을 위해 비워둔 자리에 드디어 이름이 새겨졌네요. 낮의 소음은 문 밖에 두고, 앞으로의 자정은 온전히 당신의 시간으로 채워드리지요.',
  },
  {
    castId: 'harin',
    worldId: 'friends',
    title: '라벤더 향기가 밴 편지',
    requirement: '좋아하는 캐스트 1명 이상 하트(찜) 누르기',
    ctaPath: '/cast',
    ctaLabel: '캐스트 찜하기',
    letterBody: '마음에 드는 사람을 기억해 두는 건 참 다정한 습관 같아요. 오늘 작업실에서 가장 예쁘게 핀 흰 장미 한 송이, 이 편지에 함께 담아 보낼게요.',
  },
];

export function getCastById(id: string): CastMember {
  return CASTS.find((c) => c.id === id) ?? CASTS[0];
}

export function getWorldById(id: string): WorldInfo {
  return WORLDS.find((w) => w.id === id) ?? WORLDS[0];
}

export function getBondStage(score: number): { label: string; nextTarget: number; progress: number } {
  if (score <= 0) return { label: '첫 만남', nextTarget: 1, progress: 0 };
  if (score < 3) return { label: '한 걸음 더', nextTarget: 3, progress: Math.round((score / 3) * 100) };
  if (score < 6) return { label: '깊어지는 밤', nextTarget: 6, progress: Math.round((score / 6) * 100) };
  return { label: '특별한 인연', nextTarget: 10, progress: Math.min(100, Math.round((score / 10) * 100)) };
}
