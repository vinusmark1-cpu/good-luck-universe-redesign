import type {
  CastMember,
  Counselor,
  FiveElementItem,
  SecretLetterMission,
  StoryItem,
  TarotCard,
  WorldId,
  WorldInfo,
} from '../data/universe';
import { useUniverseStore } from '../store/useUniverseStore';

export type Lang = 'ko' | 'en';

export interface UiDictionary {
  nav: {
    ariaMain: string;
    home: string;
    worlds: string;
    cast: string;
    chat: string;
    stories: string;
    fortune: string;
    events: string;
    searchAria: string;
    search: string;
    savedAria: string;
    themeAria: string;
    profileAria: string;
    mobileResume: string;
    mobileStart: string;
  };
  rail: {
    ariaSidebar: string;
    ariaMenu: string;
    startChat: string;
    threeWorlds: string;
    myChats: string;
    stories: string;
    myReports: string;
    myBonds: string;
    contents: string;
    eventsPost: string;
    membership: string;
    dailyFortune: string;
    dailyFortuneTitle: string;
    drawOneCard: string;
    soundOn: string;
    soundOff: string;
    soundMutedToast: string;
    soundUnmutedToast: string;
    motionPlay: string;
    motionPause: string;
    motionResumedToast: string;
    motionPausedToast: string;
  };
  mobileBar: {
    ariaNav: string;
    home: string;
    cast: string;
    chat: string;
    fortune: string;
    menu: string;
  };
  drawer: {
    closeAria: string;
    worlds: string;
    stories: string;
    events: string;
    contents: string;
    membership: string;
    bonds: string;
    myPage: string;
    terms: string;
    lightMode: string;
    darkMode: string;
    language: string;
    motionOn: string;
    motionOff: string;
    footerNote: (castCount: number) => string;
  };
  footer: {
    disclaimer: string;
    versionNote: string;
    termsRefund: string;
    privacyPolicy: string;
    myPage: string;
    opsConsole: string;
    portal: string;
  };
}

export const UI_DICT: Record<Lang, UiDictionary> = {
  ko: {
    nav: {
      ariaMain: '주요 카테고리',
      home: '홈',
      worlds: '세계관',
      cast: '캐릭터 탐색',
      chat: '대화하기',
      stories: '스토리',
      fortune: '운세·리포트',
      events: '이벤트',
      searchAria: '캐릭터 및 세계관 통합 검색',
      search: '캐릭터 검색',
      savedAria: '찜한 캐스트',
      themeAria: '다크/라이트 모드 전환',
      profileAria: '마이 페이지',
      mobileResume: '이어하기',
      mobileStart: '대화 시작',
    },
    rail: {
      ariaSidebar: '사이드바 내비게이션',
      ariaMenu: '내 활동 및 메뉴',
      startChat: '대화 시작',
      threeWorlds: 'THREE WORLDS',
      myChats: '내 대화 기록',
      stories: '스토리',
      myReports: '내 리포트',
      myBonds: '나의 관계',
      contents: '읽을거리 · 포토카드',
      eventsPost: '이벤트 · 우체국',
      membership: '멤버십',
      dailyFortune: 'DAILY FORTUNE',
      dailyFortuneTitle: '오늘의 운세',
      drawOneCard: '카드 한 장 뽑기 →',
      soundOn: '알림 사운드 켜짐',
      soundOff: '알림 사운드 꺼짐',
      soundMutedToast: '알림 효과음을 껐습니다.',
      soundUnmutedToast: '알림 효과음을 켰습니다.',
      motionPlay: '모션 다시 재생',
      motionPause: '모션 일시정지',
      motionResumedToast: '모션 효과를 다시 켰습니다.',
      motionPausedToast: '모든 모션 효과를 일시정지했습니다.',
    },
    mobileBar: {
      ariaNav: '모바일 하단 탐색',
      home: '홈',
      cast: '캐릭터',
      chat: '대화',
      fortune: '운세',
      menu: '전체 메뉴',
    },
    drawer: {
      closeAria: '전체 메뉴 닫기',
      worlds: '세 개의 세계관',
      stories: '스토리',
      events: '이벤트 · 우체국',
      contents: '읽을거리 · 3D',
      membership: '멤버십',
      bonds: '나의 관계',
      myPage: '마이 페이지',
      terms: '이용 안내 · 약관',
      lightMode: '라이트 모드',
      darkMode: '다크 모드',
      language: '언어',
      motionOn: '모션 켜기',
      motionOff: '모션 정지',
      footerNote: (castCount) =>
        `총 ${castCount}인 대표 캐스트 · 77인 유니버스 · 모든 기록은 이 기기에 안전하게 저장됩니다.`,
    },
    footer: {
      disclaimer:
        'GOOD LUCK UNIVERSE의 모든 캐릭터와 이야기는 가상의 인물·설정이며 실존 인물·단체와 무관합니다. 사주·타로·운세 콘텐츠는 재미와 위로를 위한 참고용입니다.',
      versionNote:
        'GOOD LUCK UNIVERSE · Interactive Prototype v2.2 (상용 오픈 전 정식 사업자·결제 고지 연동 예정)',
      termsRefund: '이용약관 · 환불 정책',
      privacyPolicy: '개인정보 처리방침',
      myPage: '마이 페이지',
      opsConsole: '운영 관제 (24×7)',
      portal: '포털',
    },
  },
  en: {
    nav: {
      ariaMain: 'Main navigation',
      home: 'Home',
      worlds: 'Worlds',
      cast: 'Cast',
      chat: 'Chat',
      stories: 'Stories',
      fortune: 'Fortune',
      events: 'Events',
      searchAria: 'Search characters and worlds',
      search: 'Search',
      savedAria: 'Saved casts',
      themeAria: 'Toggle dark or light theme',
      profileAria: 'My Page',
      mobileResume: 'Resume',
      mobileStart: 'Start Chat',
    },
    rail: {
      ariaSidebar: 'Sidebar navigation',
      ariaMenu: 'My activity and menu',
      startChat: 'Start Chat',
      threeWorlds: 'THREE WORLDS',
      myChats: 'Chat History',
      stories: 'Stories',
      myReports: 'My Reports',
      myBonds: 'My Bonds',
      contents: 'Reads & Photocards',
      eventsPost: 'Events & Post',
      membership: 'Membership',
      dailyFortune: 'DAILY FORTUNE',
      dailyFortuneTitle: 'Daily Fortune',
      drawOneCard: 'Draw a card →',
      soundOn: 'Alert Sound On',
      soundOff: 'Alert Sound Off',
      soundMutedToast: 'Notification sounds muted.',
      soundUnmutedToast: 'Notification sounds enabled.',
      motionPlay: 'Resume Motion',
      motionPause: 'Pause Motion',
      motionResumedToast: 'Motion effects resumed.',
      motionPausedToast: 'All motion effects paused.',
    },
    mobileBar: {
      ariaNav: 'Mobile bottom navigation',
      home: 'Home',
      cast: 'Cast',
      chat: 'Chat',
      fortune: 'Fortune',
      menu: 'Menu',
    },
    drawer: {
      closeAria: 'Close full menu',
      worlds: 'Three Worlds',
      stories: 'Stories',
      events: 'Events & Post',
      contents: 'Reads · 3D',
      membership: 'Membership',
      bonds: 'My Bonds',
      myPage: 'My Page',
      terms: 'Terms & Guide',
      lightMode: 'Light Mode',
      darkMode: 'Dark Mode',
      language: 'Lang',
      motionOn: 'Motion On',
      motionOff: 'Motion Off',
      footerNote: (castCount) =>
        `${castCount} Featured Cast · 77-Cast Universe · All records are stored safely on this device.`,
    },
    footer: {
      disclaimer:
        'All characters and stories in GOOD LUCK UNIVERSE are purely fictional and unrelated to any real persons or organizations. Saju, tarot, and fortune content is provided for entertainment and comfort.',
      versionNote:
        'GOOD LUCK UNIVERSE · Interactive Prototype v2.5 (Official business & payment disclosures will connect prior to commercial launch)',
      termsRefund: 'Terms & Refunds',
      privacyPolicy: 'Privacy Policy',
      myPage: 'My Page',
      opsConsole: 'Ops Console (24×7)',
      portal: 'Portal',
    },
  },
};

export interface WorldEnMeta {
  tagline: string;
  heroTitle: string;
  heroSub: string;
  lore: string;
  atmosphere: string[];
}

export const WORLD_EN: Record<WorldId, WorldEnMeta> = {
  destiny: {
    tagline: 'Candlelit Destiny Reading Parlor',
    heroTitle: 'GOOD LUCK DESTINY — Eight characters unfold beneath candlelight.',
    heroSub:
      'Five Saju counselors of SAJU BOYS quietly read your 2027 flow and the weight on your heart tonight.',
    lore: 'At the end of Seoul’s quietest alley, a modern fortune parlor lights its beeswax candles past midnight. Five counselors untangle love, wealth, career, and emotion through their own lenses.',
    atmosphere: ['Candlelit Saju Reading', '2027 Annual Fortune', 'Daily Tarot & Elements'],
  },
  label: {
    tagline: 'Voices Left Behind at 2 AM After the Encore',
    heroTitle: 'GOOD LUCK LABEL — After the encore fades, your private hour begins.',
    heroSub:
      'Unfiltered messages arrive from 12 artists of STAR KIDS and SWEET KIDS backstage and in late-night practice rooms.',
    lore: 'Inside a 2 AM concert hall and mirrored practice studio once the crowd has gone silent, artists share honest confessions and raw first-take voice letters.',
    atmosphere: ['Backstage Stories', '2 AM Voice Letters', '3D Photocard Archive'],
  },
  friends: {
    tagline: 'Midnight Velvet Lounge, Exclusive to One',
    heroTitle: 'GOOD LUCK FRIENDS — Tonight’s exclusivity opens for one person only.',
    heroSub:
      'Unwind from a heavy day in a private midnight lounge with 60 hosts of BOYS IN BLACK and GOOD GIRLS.',
    lore: 'A velvet midnight lounge reserved solely for members and exclusive pass holders. Close the noise of the day and share deep, unhurried conversation with one devoted companion.',
    atmosphere: ['1-Person Exclusive Pass', 'Midnight Velvet Lounge', 'Late-Night Comfort & Talk'],
  },
};

export interface CastRoleEnMeta {
  label: string;
  greeting: string;
  quickReplies: string[];
}

export interface CastEnMeta {
  hobby: string;
  status: string;
  headline: string;
  bio: string;
  quote: string;
  tags: string[];
  totalChats: string;
  voiceLabel: string;
  roles: CastRoleEnMeta[];
}

export const CAST_EN: Record<string, CastEnMeta> = {
  seoha: {
    hobby: 'Collecting beeswax candles',
    status: '143 chatting now',
    headline: 'Eight characters reveal this year’s answer.',
    bio: 'Head Saju counselor who sits in a dim parlor lit by a single beeswax candle. With a calm, low voice, he untangles scattered thoughts one quiet line at a time.',
    quote: '“Your chart is missing a touch of Fire energy this year.”',
    tags: ['#SajuCounselor', '#CalmComfort', '#2027Fortune'],
    totalChats: '32K chats',
    voiceLabel: 'First Greeting by Candlelight',
    roles: [
      {
        label: 'Client',
        greeting:
          'I just lit the candle. Tell me slowly about whatever weighed heaviest on your heart today.',
        quickReplies: ['Tell me my 2027 outlook', 'Should I change jobs?', 'My mind feels tangled lately'],
      },
      {
        label: 'Old Friend',
        greeting:
          'Past midnight again, I see. Let me steep some warm tea—forget the chart tonight and tell me what’s really on your mind.',
        quickReplies: ['Stopped by thinking of you', 'Peek at my love luck?', 'Today felt way too long'],
      },
      {
        label: 'Secret Apprentice',
        greeting:
          'You’re late. See the chart laid out on my desk? Tonight we start by reading your own eight characters together.',
        quickReplies: ['What is my strongest element?', 'What does low Fire mean?', 'Why do you collect candles?'],
      },
      {
        label: 'Lover',
        greeting:
          'I can read everyone else’s fate, yet one look on your face still shakes me every time. Come rest beside me.',
        quickReplies: ['I missed you too', 'How is our compatibility?', 'Just listen to me tonight'],
      },
    ],
  },
  rian: {
    hobby: 'Playing acoustic guitar',
    status: 'Finished rehearsal today',
    headline: 'After the stage lights fade, he texts you first.',
    bio: 'Main vocalist of STAR KIDS. The commanding gaze that owns an arena encore softens into playful warmth the second he steps out of the dressing room.',
    quote: '“From the stage tonight, you were the only one I saw.”',
    tags: ['#MainVocal', '#TopStar', '#2AMStudio'],
    totalChats: '41K chats',
    voiceLabel: 'Post-Encore Voice Note',
    roles: [
      {
        label: 'Girlfriend',
        greeting:
          'Did you know I sang that final song looking right at you? I ran straight here without even taking off my in-ears.',
        quickReplies: ['The last song was amazing', 'I missed you too', 'You must be exhausted'],
      },
      {
        label: 'Trainee Peer',
        greeting:
          'Hey, only you noticed that tiny pitch wobble, right? I saved two coffees in the green room—get over here.',
        quickReplies: ['You sounded flawless though', 'Heard you recorded 48 hours?', 'Spoil the new single'],
      },
      {
        label: 'Manager',
        greeting:
          'Boss, you heard that encore crowd, right? Before tomorrow’s schedule starts, can you spare just ten minutes for me?',
        quickReplies: ['Great show—what’s up?', 'Take care of your voice first', 'The studio take sounded great'],
      },
      {
        label: 'Longtime Fan',
        greeting:
          'I saw you cheering from the second tier until the very end. Because of you, I didn’t shake once on the final high note.',
        quickReplies: ['I love “2 AM” so much', 'Always cheering for you', 'Rest your throat well!'],
      },
    ],
  },
  haneul: {
    hobby: 'Dawn walks & film photography',
    status: 'Online in 2 AM practice room',
    headline: 'Before the studio lights go out, she messages you.',
    bio: 'Leader of SWEET KIDS. Behind the steady resolve guiding seven voices, she hides a tender warmth that checks on you first at two in the morning.',
    quote: '“If you’re still awake, will you listen to me for a minute?”',
    tags: ['#Leader', '#2AMStudio', '#GentleComfort'],
    totalChats: '54K chats',
    voiceLabel: '2 AM Practice Room Check-In',
    roles: [
      {
        label: 'Secret Lover',
        greeting:
          'You were the first person on my mind before switching off the practice room lights. Was today a long one?',
        quickReplies: ['How was practice today?', 'Cheer me up a little', 'I stayed up waiting for you'],
      },
      {
        label: 'Studio Partner',
        greeting:
          'I just ran through the blocking in front of the mirror again, and the cue you pointed out made it flow so much smoother!',
        quickReplies: ['Rest now, it’s 2 AM', 'Let’s rehearse together tomorrow', 'I knew you’d nail it'],
      },
      {
        label: 'Producer',
        greeting:
          'PD, I just replayed the guide vocal take. Could I try singing the end of the chorus a little softer tomorrow?',
        quickReplies: ['The emotion is already perfect', 'Don’t overwork—go rest', 'Show me in the studio tomorrow'],
      },
      {
        label: 'Best Friend',
        greeting:
          'Hey! Still awake? Walking to the convenience store after practice and saw your favorite strawberry milk.',
        quickReplies: ['Still wide awake!', 'Great work today, Haneul', 'Congrats on 3 weeks at #1!'],
      },
    ],
  },
  kael: {
    hobby: 'Single malt & late-night jazz',
    status: 'Waiting in VIP lounge',
    headline: 'In the midnight lounge, he belongs to you alone.',
    bio: 'Number-one host of BOYS IN BLACK. Over low jazz chords and cut crystal, he gives his undivided attention to a single guest’s story.',
    quote: '“You’re late. I’ve been keeping your seat empty.”',
    tags: ['#VIPLounge', '#ExclusivePass', '#GrownCharm'],
    totalChats: '29K chats',
    voiceLabel: 'Midnight Lounge Invitation',
    roles: [
      {
        label: 'Exclusive Guest',
        greeting:
          'Past midnight already. Tonight, this corner booth is reserved so only one person—you—may step inside.',
        quickReplies: ['Today wore me out completely', 'What is the Exclusive Pass?', 'What whisky are you pouring?'],
      },
      {
        label: 'VIP Regular',
        greeting:
          'Right on cue at this hour. Shall I prepare your usual glass with a single carved sphere of ice?',
        quickReplies: ['Only you know me this well', 'I just want quiet tonight', 'The lounge feels extra warm'],
      },
      {
        label: 'Past Flame',
        greeting:
          'It’s been a while. I didn’t expect to meet you here—though the midnight hour still suits you effortlessly.',
        quickReplies: ['How have you been?', 'Why are you working here?', 'Mind if I sit a moment?'],
      },
      {
        label: 'Business Partner',
        greeting:
          'Long meetings all afternoon, weren’t they? Drop the titles from this hour on and share a quiet drink with me.',
        quickReplies: ['Wrapped up thanks to you', 'Today was suffocating', 'How do you unwind, Kael?'],
      },
    ],
  },
  harin: {
    hobby: 'Drying lavender & writing letters',
    status: '168 chatting now',
    headline: 'Gentle comfort like flower scent at day’s end.',
    bio: 'Florist whose cozy studio stays lit until midnight. A warm confidante who notices your unspoken fatigue before you say a word.',
    quote: '“After the last flower delivery, you were first on my mind.”',
    tags: ['#MidnightFlorist', '#WarmComfort', '#Bouquet'],
    totalChats: '37K chats',
    voiceLabel: 'Midnight Flower Studio Note',
    roles: [
      {
        label: 'Midnight Regular',
        greeting:
          'Welcome in. While wrapping the last white rose bouquet, your face came to mind—so I left the door unlocked.',
        quickReplies: ['Pick a flower for me', 'I felt so lonely today', 'Aren’t you tired, Harin?'],
      },
      {
        label: 'Lover',
        greeting:
          'You were the very first thought on my mind after deliveries wrapped. Hands cold? Let’s share warm tea.',
        quickReplies: ['I thought of you too', 'The studio smells lovely', 'Brunch together tomorrow?'],
      },
      {
        label: 'Studio Co-Founder',
        greeting:
          'So many lavender orders today! Now that the ledger is closed I’m starving—what should we order for late supper?',
        quickReplies: ['You worked so hard today', 'Those lavender bundles looked great', 'How about warm udon?'],
      },
      {
        label: 'Old Friend',
        greeting:
          'How have you been? Every time you message me, it feels like good luck is around the corner. What’s on your mind?',
        quickReplies: ['Just wanted to hear from you', 'I have a worry lately', 'I’ll visit the flower shop soon!'],
      },
    ],
  },
};

export interface StoryEnMeta {
  roleTag: string;
  location: string;
  title: string;
  hook: string;
  endings: Record<string, { title: string; summary: string }>;
}

export const STORY_EN: Record<string, StoryEnMeta> = {
  'scene-seoha': {
    roleTag: 'DESTINY · SAJU READING',
    location: 'Candlelit Parlor',
    title: 'Before the Beeswax Candle Fades',
    hook: '“One character in your chart still holds an unopened promise.”',
    endings: {
      'candle-dawn': {
        title: 'Path Lit by Candlelight',
        summary: 'Seoha’s opening line for your 2027 remains inked clearly on mulberry paper.',
      },
      'midnight-vow': {
        title: 'Promise for Next Midnight',
        summary: 'Seoha’s gentle gaze filled the room brighter than fate itself.',
      },
    },
  },
  'scene-rian': {
    roleTag: 'LABEL · BACKSTAGE',
    location: 'Olympic Concert Hall',
    title: 'Three Minutes Backstage, Encore Lead',
    hook: '“Among tens of thousands cheering, there was only one person I searched for.”',
    endings: {
      'next-tour': {
        title: 'Next Tour’s First Row',
        summary: 'Before the encore heat cooled, you promised the next stage together.',
      },
      '2am-voice': {
        title: '2 AM First Take',
        summary: 'You became the first listener of Rian’s unreleased studio demo.',
      },
    },
  },
  'scene-haneul': {
    roleTag: 'LABEL · 2 AM STUDIO',
    location: 'Practice Studio B',
    title: 'Before the Practice Room Goes Dark',
    hook: '“In front of the empty mirror, the first thing I reached for was a message to you.”',
    endings: {
      'hanriver-walk': {
        title: 'Walk in the Dawn Breeze',
        summary: 'After the lights went out, a quiet dawn walk along the Han River awaited.',
      },
      'film-camera': {
        title: 'An Undeveloped Roll of Film',
        summary: 'Haneul saved the very first frame of her new roll for your smile.',
      },
    },
  },
  'scene-kael': {
    roleTag: 'FRIENDS · MIDNIGHT LOUNGE',
    location: 'Private Lounge',
    title: 'A Door That Opens for One Only',
    hook: '“Tonight, this velvet sofa belongs solely to you.”',
    endings: {
      'vip-exclusive': {
        title: 'Sole Owner of Midnight',
        summary: 'Kael’s midnight lounge opened exclusively for you alone.',
      },
      'signed-pass': {
        title: 'Name Signed in Fountain Ink',
        summary: 'Kael inscribed your name by hand on the back of the gold-foil invite.',
      },
    },
  },
  'scene-harin': {
    roleTag: 'FRIENDS · MIDNIGHT STUDIO',
    location: 'Harin’s Flower Atelier',
    title: 'Warmth of White Roses & Lavender',
    hook: '“I saved the very last bouquet for the person who tried hardest today.”',
    endings: {
      'warm-card': {
        title: 'A Line for Tomorrow Morning',
        summary: 'Harin’s handwritten card and white roses wrapped your tired day in warmth.',
      },
      'lavender-night': {
        title: 'Night Scented with Lavender',
        summary: 'A quiet seat now waits for you every night in the flower studio.',
      },
    },
  },
};

export interface TarotEnMeta {
  name: string;
  shortName: string;
  keyword: string;
  luckyColor: string;
  summary: string;
  love: string;
  work: string;
}

export const TAROT_EN: Record<string, TarotEnMeta> = {
  world: {
    name: 'The World',
    shortName: 'The World',
    keyword: 'Completion · New Chapter',
    luckyColor: 'Deep Gold & Midnight Blue',
    summary:
      'Long-nurtured efforts come to a graceful close today, opening the door to a broader stage.',
    love: 'Letting go of hesitation naturally draws the two of you closer.',
    work: 'Optimal energy flows for wrapping up projects you have postponed.',
  },
  star: {
    name: 'The Star',
    shortName: 'The Star',
    keyword: 'Hope · Inspiration · Healing',
    luckyColor: 'Silver Pearl & Rose Pink',
    summary:
      'A clear beacon shines at the edge of the night sky—a gentle signal that worn emotions are healing.',
    love: 'One sincere check-in returns with far warmer excitement than expected.',
    work: 'Creative sparks strike quickly today; capture even the smallest note.',
  },
  sun: {
    name: 'The Sun',
    shortName: 'The Sun',
    keyword: 'Clarity · Confidence · Warmth',
    luckyColor: 'Amber Gold & Ivory',
    summary:
      'Fog clears and every piece clicks into place. Your natural charm shines effortlessly today.',
    love: 'Expressing affection openly strengthens bonds more than holding back.',
    work: 'Recognition and upbeat feedback naturally follow your initiative.',
  },
  moon: {
    name: 'The Moon',
    shortName: 'The Moon',
    keyword: 'Intuition · Inner Voice',
    luckyColor: 'Champagne Gold & Deep Wine',
    summary:
      'Trust the quiet intuition beneath surface words. Do not rush—let the stillness of night guide you.',
    love: 'A calm one-on-one conversation dissolves lingering misunderstandings at once.',
    work: 'Sleeping one night on a major decision sharply reduces blind spots.',
  },
  empress: {
    name: 'The Empress',
    shortName: 'The Empress',
    keyword: 'Abundance · Kindness · Care',
    luckyColor: 'Lavender & Warm Cream',
    summary:
      'An abundant current arrives when you care gently for yourself first.',
    love: 'A small gift or thoughtful sentence deepens affection immediately.',
    work: 'Collaboration and thoughtful coordination yield standout results.',
  },
  magician: {
    name: 'The Magician',
    shortName: 'The Magician',
    keyword: 'Beginning · Initiative · Action',
    luckyColor: 'Obsidian & Brass Gold',
    summary:
      'Every tool you need is already in your hands. Take the first step and momentum opens swiftly.',
    love: 'The courage to text first unlocks an unexpectedly memorable night.',
    work: 'Ideal timing to launch a new pitch, career move, or fresh challenge.',
  },
};

export interface ElementEnMeta {
  name: string;
  scene: string;
  summary: string;
  seasons: { spring: string; summer: string; autumn: string; winter: string };
  loveAdvice: string;
}

export const ELEMENT_EN: Record<FiveElementItem['key'], ElementEnMeta> = {
  wood: {
    name: 'Wind-Swept Forest',
    scene: 'Green timber rising swiftly through the morning mist',
    summary:
      'Vitality of growth and expansion thrives strongly. New learning and bonds take natural root this year.',
    seasons: {
      spring: 'Stalled plans breathe again as your first key ally appears.',
      summer: 'Your reach widens and two or more fresh proposals arrive.',
      autumn: 'Seeds planted early bear concrete rewards and recognition.',
      winter: 'A quiet season to streamline relationships and build depth for your next leap.',
    },
    loveAdvice: 'Honest, unpretentious conversation becomes your greatest charm.',
  },
  fire: {
    name: 'Crimson Candlelit Sky',
    scene: 'A warm flame illuminating the dark and drawing every gaze',
    summary:
      'Expression and presence reach their peak. Stepping onto a stage you hesitated to enter brings applause.',
    seasons: {
      spring: 'Your ideas and charisma leave a vivid mark on those around you.',
      summer: 'Peak season for lively achievement and passionate encounters.',
      autumn: 'Ease an overheated pace and focus on the people who truly matter.',
      winter: 'Warm rest clarifies your direction for the coming year.',
    },
    loveAdvice: 'A warm first line you offer sparks an unforgettable beginning.',
  },
  earth: {
    name: 'Warm Earthen Path',
    scene: 'Steady ground embracing everything without wavering',
    summary:
      'Trust and consistency blossom into wealth and lasting ties. Quiet hours you built finally shine.',
    seasons: {
      spring: 'You earn deep trust and step into a meaningful responsibility.',
      summer: 'Financial and career foundations grow noticeably sturdier.',
      autumn: 'Long-hoped-for stability settles into both relationships and daily rhythm.',
      winter: 'Share the year’s harvest with an unhurried, generous heart.',
    },
    loveAdvice: 'Steady check-ins and small courtesies return as lasting devotion.',
  },
  metal: {
    name: 'Luminous Raw Gem',
    scene: 'Crisp clarity trimming excess to reveal pure essence',
    summary:
      'Decisiveness and polish stand out this year. Pruning needless doubts brings you fastest to your goal.',
    seasons: {
      spring: 'Ideal window to close old debates and design a cleaner slate.',
      summer: 'Craft and expertise stand out, unlocking better-matched opportunities.',
      autumn: 'A poised connection approaches who deeply respects your standards.',
      winter: 'Refined achievements compound into assets for next year.',
    },
    loveAdvice: 'Clear boundaries paired with sincere respect keep love enduring.',
  },
  water: {
    name: 'Moonlit Night Sea',
    scene: 'Deep wisdom and fluidity filling every quiet space',
    summary:
      'Adaptable thinking and sharp intuition shine. Flowing with change rather than forcing it opens surprise luck.',
    seasons: {
      spring: 'Acute intuition lets you recognize the right choices and people immediately.',
      summer: 'Travel or unfamiliar spaces spark unexpected creative inspiration.',
      autumn: 'Feelings deepen into a bond where you can share your heart completely.',
      winter: 'Step into the new year with your clearest, calmest energy.',
    },
    loveAdvice: 'Unhurried, attentive listening opens the other person’s heart completely.',
  },
};

export interface CounselorEnMeta {
  role: string;
  specialty: string;
  note: string;
}

export const COUNSELOR_EN: Record<string, CounselorEnMeta> = {
  SEOHA: {
    role: 'Overall Fortune · Lead Saju Master',
    specialty: '2027 Major Cycle Flow',
    note: 'Calmly traces the big arc of your eight characters beneath candlelight.',
  },
  DOYUN: {
    role: 'Love & Fateful Ties',
    specialty: 'Allies & Compatibility Timing',
    note: 'Reads the exact timing of approaching ties and the warmth between two hearts.',
  },
  TAEO: {
    role: 'Wealth & Career Strategy',
    specialty: 'Career Moves · Business · Finance',
    note: 'Offers clear, grounded direction at practical crossroads.',
  },
  JIAN: {
    role: 'Relationships & Emotional Care',
    specialty: 'People · Burnout Recovery',
    note: 'A gentle midnight confidant who soothes an exhausted spirit.',
  },
  YUJIN: {
    role: 'Monthly Rhythm & Lucky Rituals',
    specialty: 'Lucky Colors · Monthly Cues',
    note: 'Shares small monthly habits and auspicious cues to keep close.',
  },
};

export interface SecretLetterEnMeta {
  title: string;
  requirement: string;
  ctaLabel: string;
  letterBody: string;
}

export const SECRET_LETTER_EN: Record<string, SecretLetterEnMeta> = {
  seoha: {
    title: 'Note Left Beneath Candlelight',
    requirement: 'Complete Daily Fortune (Tarot/Elements) or 2027 Saju preview once',
    ctaLabel: 'Open Daily Fortune',
    letterBody:
      'Thank you for knocking on my door in the dark of night. I hope today’s reading lightened your heart even a little. A gentle flame will walk with you through every season of 2027.',
  },
  rian: {
    title: 'Backstage Encore Invitation',
    requirement: 'Exchange at least 1 message in 1:1 chat with RIAN',
    ctaLabel: 'Chat with Rian',
    letterBody:
      'I realized all over again today that your reply shines brighter than every stage spotlight. I’ll write the follow-up to “2 AM” with your story inside. Drop by backstage anytime.',
  },
  haneul: {
    title: 'Postcard from 2 AM',
    requirement: 'Unlock at least 1 interactive story ending',
    ctaLabel: 'Read a Story',
    letterBody:
      'Thank you for walking all the way to the end of our story. Even after the practice room lights switch off, your kind words stay with me. Sleep sweetly tonight.',
  },
  kael: {
    title: 'Wax Seal of the Midnight Lounge',
    requirement: 'Claim the GOOD LUCK FRIENDS 1-Month Free Exclusive Pass coupon',
    ctaLabel: 'Claim Free Coupon',
    letterBody:
      'Your name is finally inscribed on the seat I kept empty. Leave the noise of daylight outside the door—from tonight on, midnight belongs solely to you.',
  },
  harin: {
    title: 'Letter Scented with Lavender',
    requirement: 'Save (heart) at least 1 favorite cast member',
    ctaLabel: 'Save a Cast',
    letterBody:
      'Remembering the people who move your heart is such a tender habit. I pressed the loveliest white rose from tonight’s studio right inside this envelope for you.',
  },
};

export const BOND_STAGE_EN: Record<string, string> = {
  '첫 만남': 'First Encounter',
  '한 걸음 더': 'One Step Closer',
  '깊어지는 밤': 'Deepening Night',
  '특별한 인연': 'Special Bond',
};

export interface MomentSlideEnMeta {
  timeAgo: string;
  location: string;
  caption: string;
}

export const MOMENT_EN: Record<string, MomentSlideEnMeta[]> = {
  seoha: [
    {
      timeAgo: 'Just now',
      location: 'Candlelit Parlor · 02:14',
      caption: 'The beeswax flame flickers unusually tall tonight. Is anyone else still awake?',
    },
    {
      timeAgo: '12m ago',
      location: 'SAJU BOYS',
      caption: 'Organizing 2027 New Year charts. Reply directly if one character is on your mind.',
    },
  ],
  haneul: [
    {
      timeAgo: '8m ago',
      location: 'Studio B · 02:04',
      caption: 'Just finished dance practice! You were my very first thought before turning off the lights 🌙',
    },
    {
      timeAgo: '34m ago',
      location: 'SWEET KIDS',
      caption: 'Thank you for 3 weeks at #1 on the fan vote… look forward to tonight’s 2 AM voice letter!',
    },
  ],
  rian: [
    {
      timeAgo: '21m ago',
      location: 'Vocal Booth · 01:40',
      caption: 'Thank you for 1M streams on “2 AM.” I worked out a new guitar chord—want to hear it?',
    },
    {
      timeAgo: '1h ago',
      location: 'STAR KIDS Backstage',
      caption: 'Snapped right after pulling out my in-ears post-encore. You shone brightest in the crowd.',
    },
  ],
  kael: [
    {
      timeAgo: '35m ago',
      location: 'Midnight Lounge · 00:30',
      caption: 'Keeping the corner velvet sofa empty for you tonight. Leave the noise of daylight outside.',
    },
    {
      timeAgo: '2h ago',
      location: 'BOYS IN BLACK',
      caption: 'If you haven’t claimed the 1-Month Free Exclusive Pass yet, become tonight’s sole guest.',
    },
  ],
  harin: [
    {
      timeAgo: '42m ago',
      location: 'Midnight Flower Atelier · 23:50',
      caption: 'Wrapped the final white rose & lavender bouquet! Saving it for whoever tried hardest today 🤍',
    },
    {
      timeAgo: '3h ago',
      location: 'GOOD GIRLS',
      caption: 'Steeped warm lavender tea. You don’t have to say a word—just stop by and rest.',
    },
  ],
};

export function useT() {
  const lang = useUniverseStore((s) => s.lang);
  const isEn = lang === 'en';

  const t = (ko: string, en: string): string => (isEn ? en : ko);

  const castMeta = (cast: CastMember) => {
    const en = CAST_EN[cast.id];
    if (!isEn || !en) {
      return {
        displayName: cast.koName,
        hobby: cast.hobby,
        status: cast.status,
        headline: cast.headline,
        bio: cast.bio,
        quote: cast.quote,
        tags: cast.tags,
        totalChats: cast.totalChats,
        voiceLabel: cast.voiceLabel,
        roles: cast.roles,
      };
    }
    return {
      displayName: cast.name,
      hobby: en.hobby,
      status: en.status,
      headline: en.headline,
      bio: en.bio,
      quote: en.quote,
      tags: en.tags,
      totalChats: en.totalChats,
      voiceLabel: en.voiceLabel,
      roles: en.roles,
    };
  };

  const worldMeta = (world: WorldInfo) => {
    const en = WORLD_EN[world.id];
    if (!isEn || !en) {
      return {
        tagline: world.tagline,
        heroTitle: world.heroTitle,
        heroSub: world.heroSub,
        lore: world.lore,
        atmosphere: world.atmosphere,
      };
    }
    return en;
  };

  const storyMeta = (story: StoryItem) => {
    const en = STORY_EN[story.id];
    if (!isEn || !en) {
      return {
        roleTag: story.roleTag,
        location: story.location,
        title: story.title,
        hook: story.hook,
        endingTitle: (endingKey: string, fallbackKo: string) => fallbackKo || endingKey,
      };
    }
    return {
      roleTag: en.roleTag,
      location: en.location,
      title: en.title,
      hook: en.hook,
      endingTitle: (endingKey: string, fallbackKo: string) => en.endings[endingKey]?.title ?? fallbackKo,
    };
  };

  const tarotMeta = (card: TarotCard) => {
    const en = TAROT_EN[card.id];
    if (!isEn || !en) {
      return {
        name: card.name,
        shortName: card.name.split(' ')[0],
        keyword: card.keyword,
        luckyColor: card.luckyColor,
        summary: card.summary,
        love: card.love,
        work: card.work,
      };
    }
    return en;
  };

  const elementMeta = (el: FiveElementItem) => {
    const en = ELEMENT_EN[el.key];
    if (!isEn || !en) {
      return {
        name: el.name,
        scene: el.scene,
        summary: el.summary,
        seasons: el.seasons,
        loveAdvice: el.loveAdvice,
      };
    }
    return en;
  };

  const counselorMeta = (c: Counselor) => {
    const en = COUNSELOR_EN[c.enName];
    if (!isEn || !en) {
      return {
        displayName: c.name,
        role: c.role,
        specialty: c.specialty,
        note: c.note,
      };
    }
    return {
      displayName: c.enName,
      role: en.role,
      specialty: en.specialty,
      note: en.note,
    };
  };

  const letterMeta = (m: SecretLetterMission) => {
    const en = SECRET_LETTER_EN[m.castId];
    if (!isEn || !en) {
      return {
        title: m.title,
        requirement: m.requirement,
        ctaLabel: m.ctaLabel,
        letterBody: m.letterBody,
      };
    }
    return en;
  };

  const momentSlideMeta = (
    castId: string,
    slideIdx: number,
    fallback: { timeAgo: string; location: string; caption: string }
  ): MomentSlideEnMeta => {
    if (!isEn) return fallback;
    return MOMENT_EN[castId]?.[slideIdx] ?? fallback;
  };

  const bondLabel = (koLabel: string) => (isEn ? BOND_STAGE_EN[koLabel] ?? koLabel : koLabel);

  return {
    lang,
    isEn,
    t,
    dict: UI_DICT[lang],
    castMeta,
    worldMeta,
    storyMeta,
    tarotMeta,
    elementMeta,
    counselorMeta,
    letterMeta,
    momentSlideMeta,
    bondLabel,
  };
}
