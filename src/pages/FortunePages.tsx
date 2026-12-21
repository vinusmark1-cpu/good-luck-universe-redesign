import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Archive, Flame, MessageCircle, RotateCcw, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { COUNSELORS, FIVE_ELEMENTS, FiveElementItem, getCastById, TAROT_CARDS } from '../data/universe';
import { getTodayKey, useUniverseStore } from '../store/useUniverseStore';
import { TiltCard } from '../components/media/TiltCard';
import { useT } from '../i18n/translations';

/* =====================================================================
   1. FORTUNE HUB (/fortune)
   ===================================================================== */
export function FortuneHubPage() {
  const { dailyTarot, reportArchive } = useUniverseStore();
  const { isEn, t } = useT();
  const todayDrawn = dailyTarot?.dateKey === getTodayKey();

  useEffect(() => {
    document.title = t('운세 · 리포트 허브 | GOOD LUCK UNIVERSE', 'Fortune & Reports Hub | GOOD LUCK UNIVERSE');
  }, [isEn]);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[var(--world-destiny)]">— FORTUNE & ORACLE</p>
        <h1 className="mt-1.5 text-[28px] md:text-[34px] font-extrabold tracking-[-0.03em]">
          {t('운세 · 리포트', 'Fortune & Reports')}
        </h1>
        <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
          {t(
            '무료 데일리 타로·오행 리추얼부터 사주 보이즈 상담관 5인의 2027 신년 종합운세까지 한곳에서 확인하세요.',
            'Explore free daily tarot & Five Elements rituals alongside the 2027 annual fortune written by five SAJU BOYS counselors.'
          )}
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <Link to="/fortune/report-2027" className="surface-card rounded-[24px] p-6 flex flex-col justify-between gap-5 hover:border-[var(--world-destiny)]/65 group min-w-0">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
              <span className="shrink-0 whitespace-nowrap px-2.5 py-0.5 rounded-full bg-[var(--world-destiny)] text-[#0a0a0d] font-bold">
                {t('98% 할인', '98% OFF')}
              </span>
              <span className="text-[var(--world-destiny)] font-semibold">
                {t('SAJU BOYS 5인 공동 집필', 'Co-authored by 5 SAJU BOYS')}
              </span>
            </div>
            <h2 className="text-[22px] font-extrabold">{t('2027 신년 종합운세 리포트', '2027 Annual Fortune Report')}</h2>
            <p className="text-[13.5px] text-[var(--text-secondary)]">
              {isEn ? (
                <>
                  Regular <span className="line-through">₩50,000</span> → <strong className="text-[var(--text-primary)]">₩1,000</strong> · Includes Seoha’s free 1-Step preview
                </>
              ) : (
                <>
                  정가 <span className="line-through">50,000원</span> → <strong className="text-[var(--text-primary)]">1,000원</strong> · 서하의 1-Step 무료 맛보기 포함
                </>
              )}
            </p>
          </div>
          <span className="text-[13px] font-semibold text-[var(--world-destiny)] group-hover:translate-x-1 transition-transform">
            {t('촛불 켜고 미리보기 →', 'Light Candle & Preview →')}
          </span>
        </Link>

        <Link to="/fortune/daily" className="surface-card rounded-[24px] p-6 flex flex-col justify-between gap-5 hover:border-[var(--world-label)]/65 group min-w-0">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
              <span className="shrink-0 whitespace-nowrap px-2.5 py-0.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] font-semibold">
                {todayDrawn ? t('오늘 확인 완료', 'Checked Today') : t('오늘 미확인', 'Not Drawn Yet')}
              </span>
              <span className="text-[var(--world-label)] font-semibold">{t('무료 데일리 리추얼', 'Free Daily Ritual')}</span>
            </div>
            <h2 className="text-[22px] font-extrabold">{t('오늘의 타로 & 나의 오행', 'Daily Tarot & Five Elements')}</h2>
            <p className="text-[13.5px] text-[var(--text-secondary)]">
              {t(
                '자정마다 새로 열리는 3장 타로 뽑기와 木·火·土·金·水 4계절 심볼릭 리포트',
                '3-card tarot draw refreshed every midnight plus a symbolic 4-season report across Wood, Fire, Earth, Metal & Water.'
              )}
            </p>
          </div>
          <span className="text-[13px] font-semibold text-[var(--world-label)] group-hover:translate-x-1 transition-transform">
            {t('카드 뽑으러 가기 →', 'Draw Your Card →')}
          </span>
        </Link>

        <Link to="/fortune/archive" className="surface-card rounded-[24px] p-6 sm:col-span-2 flex items-center justify-between gap-4 hover:border-[var(--border-strong)] min-w-0">
          <div className="flex items-center gap-4 min-w-0">
            <span className="w-12 h-12 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--world-destiny)] shrink-0">
              <Archive className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[17px] font-bold">
                {t(`내 리포트 보관함 (${reportArchive.length})`, `My Report Archive (${reportArchive.length})`)}
              </h2>
              <p className="text-[13px] text-[var(--text-muted)]">
                {t(
                  '뽑은 타로 카드, 오행 분석, 2027 운세 맛보기 기록이 최대 36건 저장됩니다.',
                  'Stores up to 36 drawn tarot cards, Five Elements analyses, and 2027 fortune previews.'
                )}
              </p>
            </div>
          </div>
          <span className="text-[13px] font-semibold shrink-0 whitespace-nowrap">{t('보관함 →', 'Archive →')}</span>
        </Link>
      </div>
    </div>
  );
}

/* =====================================================================
   2. 2027 SAJU REPORT PAGE (/fortune/report-2027)
   ===================================================================== */
export function Report2027Page() {
  const seoha = getCastById('seoha');
  const saveReport = useUniverseStore((s) => s.saveReport);
  const { isEn, t, counselorMeta } = useT();
  const [birthYear, setBirthYear] = useState('1995');
  const [topicKey, setTopicKey] = useState<'overall' | 'love' | 'career'>('overall');
  const [previewText, setPreviewText] = useState<string | null>(null);

  const TOPIC_LABELS: Record<'overall' | 'love' | 'career', { ko: string; en: string }> = {
    overall: { ko: '2027 신년 총운', en: '2027 Overall Fortune' },
    love: { ko: '연애 · 인연운', en: 'Love & Relationships' },
    career: { ko: '재물 · 커리어운', en: 'Wealth & Career' },
  };

  useEffect(() => {
    document.title = t(
      '2027 종합운세 1,000원 (98% 할인) | GOOD LUCK UNIVERSE',
      '2027 Annual Fortune ₩1,000 (98% OFF) | GOOD LUCK UNIVERSE'
    );
  }, [isEn]);

  const handlePreview = (e: React.FormEvent) => {
    e.preventDefault();
    const yr = birthYear || '1995';
    const topicLabel = isEn ? TOPIC_LABELS[topicKey].en : TOPIC_LABELS[topicKey].ko;
    const text = isEn
      ? `“For those born in ${yr}, 2027 is a year when quiet embers steadily come alive. Especially in ${topicLabel}, an unexpected ally knocks in April and September. Detailed readings from the other four counselors (Doyun, Taeo, Jian, Yujin) continue inside the full report.”`
      : `“${yr}년생의 2027년은 묵은 불씨가 잔잔히 살아나는 해입니다. 특히 ${topicLabel}에서는 4월과 9월에 예상치 못한 귀인이 문을 두드릴 흐름이 선명해요. 나머지 네 상담관(도윤·태오·지안·유진)의 상세 풀이는 전체 리포트에서 이어집니다.”`;
    setPreviewText(text);
    saveReport({
      id: `saju2027-${yr}-${topicKey}`,
      kind: 'saju2027',
      title: isEn ? `2027 ${topicLabel} Preview (${yr})` : `2027 ${topicLabel} 맛보기 (${yr}년생)`,
      subtitle: isEn ? 'SAJU BOYS · Seoha Lead Counselor' : 'SAJU BOYS · 서하 명리 상담가',
      summary: text,
      date: getTodayKey(),
    });
    toast.success(
      t('서하의 2027 한 줄 운세가 내 보관함에 저장되었습니다.', 'Seoha’s 2027 preview has been saved to your archive.')
    );
  };

  return (
    <div className="space-y-10">
      <Link to="/fortune" className="inline-flex items-center gap-1.5 text-[13px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
        <ArrowLeft className="w-4 h-4 shrink-0" /> {t('운세 허브로', 'Back to Fortune Hub')}
      </Link>

      {/* Hero Promo Card */}
      <section className="surface-card rounded-[28px] overflow-hidden grid lg:grid-cols-12 gap-8 p-6 md:p-10 items-center min-w-0">
        <div className="lg:col-span-7 min-w-0 space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
            <span className="tracking-[0.18em] uppercase text-[var(--world-destiny)] font-semibold whitespace-nowrap">— GOOD LUCK EVENT</span>
            <span className="shrink-0 whitespace-nowrap px-2.5 py-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]">SAJU BOYS EDITION</span>
            <span className="shrink-0 whitespace-nowrap px-2.5 py-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              {t('상담관 5인 공동 집필', '5 Counselors Co-Authored')}
            </span>
          </div>

          <h1 className="text-[28px] sm:text-[36px] font-extrabold leading-[1.24] tracking-[-0.03em]">
            {isEn ? (
              <>
                2027 Annual Fortune, read personally by{' '}
                <span className="font-serif-kr font-semibold text-[var(--world-destiny)]">SAJU BOYS</span>.
              </>
            ) : (
              <>
                2027 종합운세, <span className="font-serif-kr font-semibold text-[var(--world-destiny)]">사주 보이즈</span>가 직접 읽어드립니다.
              </>
            )}
          </h1>

          <div className="flex flex-wrap items-baseline gap-3">
            <span className="text-[17px] line-through text-[var(--text-muted)]">{t('50,000원', '₩50,000')}</span>
            <span className="text-[36px] font-extrabold tracking-[-0.03em]">{t('1,000원', '₩1,000')}</span>
            <span className="shrink-0 whitespace-nowrap px-2.5 py-1 rounded-md text-[12px] font-bold bg-[var(--world-destiny)] text-[#0a0a0d]">
              {t('98% 할인', '98% OFF')}
            </span>
          </div>

          <p className="text-[14.5px] leading-[1.7] text-[var(--text-secondary)]">
            {t(
              '촛불을 켜고 여덟 글자를 펼치면, 다섯 상담관이 2027년의 흐름을 총운·연애·재물·관계·월별 개운법까지 한 권의 리포트로 정리해 드려요.',
              'Light the candle and unfold your eight characters. Five counselors map your 2027 across overall fate, love, wealth, relationships, and monthly lucky rituals.'
            )}
          </p>

          {/* 1-Step Free Preview Form */}
          <form onSubmit={handlePreview} className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 sm:p-5 space-y-3.5">
            <div className="text-[13px] font-bold flex items-center gap-1.5 text-[var(--world-destiny)]">
              <Flame className="w-4 h-4 shrink-0" />{' '}
              {t('서하의 2027 첫 마디 무료 미리보기', 'Seoha’s Free 2027 First-Line Preview')}
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="text-[12px] text-[var(--text-muted)] space-y-1 block min-w-0">
                {t('출생 연도', 'Birth Year')}
                <input
                  type="number"
                  min={1950}
                  max={2010}
                  value={birthYear}
                  onChange={(e) => setBirthYear(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[14px] text-[var(--text-primary)]"
                />
              </label>
              <label className="text-[12px] text-[var(--text-muted)] space-y-1 block min-w-0">
                {t('가장 궁금한 흐름', 'Focus Area')}
                <select
                  value={topicKey}
                  onChange={(e) => setTopicKey(e.target.value as 'overall' | 'love' | 'career')}
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[14px] text-[var(--text-primary)]"
                >
                  <option value="overall">{isEn ? TOPIC_LABELS.overall.en : TOPIC_LABELS.overall.ko}</option>
                  <option value="love">{isEn ? TOPIC_LABELS.love.en : TOPIC_LABELS.love.ko}</option>
                  <option value="career">{isEn ? TOPIC_LABELS.career.en : TOPIC_LABELS.career.ko}</option>
                </select>
              </label>
            </div>
            <button type="submit" className="shimmer-btn btn-ivory w-full min-h-[46px] rounded-full text-[14px] font-semibold cursor-pointer">
              {t('촛불 켜고 첫 마디 보기 →', 'Light Candle & Reveal Preview →')}
            </button>

            {previewText && (
              <div className="rounded-xl p-4 border border-[var(--world-destiny)]/45 bg-[var(--world-destiny-soft)] space-y-3">
                <p className="font-serif-kr text-[14.5px] leading-[1.75] text-[var(--text-primary)]">{previewText}</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      toast.success(
                        t(
                          '2027 종합운세 1,000원(98% 할인) 결제 시뮬레이션이 준비되었습니다.',
                          '2027 Annual Fortune ₩1,000 (98% OFF) checkout preview is ready.'
                        )
                      )
                    }
                    className="btn-ivory shrink-0 whitespace-nowrap px-4 py-2 rounded-full text-[12.5px] font-semibold cursor-pointer"
                  >
                    {t('전체 리포트 1,000원으로 열기', 'Unlock Full Report for ₩1,000')}
                  </button>
                  <Link to="/talk/seoha" className="btn-ghost shrink-0 whitespace-nowrap px-4 py-2 rounded-full text-[12.5px] font-medium">
                    {t('서하와 이어서 상담 →', 'Continue with Seoha →')}
                  </Link>
                </div>
              </div>
            )}
          </form>
        </div>

        {/* Right Arched Seoha Visual */}
        <div className="lg:col-span-5 min-w-0 flex flex-col items-center">
          <div className="w-full max-w-[330px] space-y-3">
            <div className="flex items-center justify-between gap-2 text-[12px]">
              <span className="inline-flex shrink-0 items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--world-destiny-soft)] text-[var(--world-destiny)] font-medium whitespace-nowrap">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--world-destiny)] shrink-0" />{' '}
                {t('촛불 켜짐 · 상담 대기', 'Candle Lit · Ready')}
              </span>
              <span className="text-[var(--text-muted)] whitespace-nowrap">
                {t('명리 상담가 서하', 'Saju Master Seoha')}
              </span>
            </div>
            <div className="relative rounded-t-[165px] rounded-b-[20px] overflow-hidden border border-[var(--border-strong)] aspect-[3/4] bg-[#0e0c10]">
              <img src={seoha.image} alt={t('명리 상담가 서하', 'Saju Master Seoha')} className="w-full h-full object-cover object-top" />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/92 via-black/55 to-transparent p-5 pt-14">
                <p className="font-serif-kr text-[14.5px] leading-[1.6] text-[#f5efe4]">
                  {t('“여덟 글자, 제가 한 줄씩 읽어드릴게요.”', '“Let me read your eight characters, one quiet line at a time.”')}
                </p>
                <p className="mt-2 text-[11px] tracking-[0.14em] uppercase text-[#e3b368]">SAJU BOYS · SEOHA</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5 Counselors Roster */}
      <section className="space-y-4">
        <h2 className="text-[22px] font-extrabold">{t('사주 보이즈 상담관 5인 소개', 'Meet the 5 SAJU BOYS Counselors')}</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {COUNSELORS.map((c, idx) => {
            const cm = counselorMeta(c);
            return (
              <div key={c.enName} className="surface-card rounded-2xl p-5 space-y-2.5 flex flex-col justify-between min-w-0">
                <div className="space-y-1.5 min-w-0">
                  <div className="text-[11px] font-semibold tracking-[0.16em] text-[var(--world-destiny)]">0{idx + 1} · {c.enName}</div>
                  <div className="text-[17px] font-bold">
                    {cm.displayName} <span className="text-[12.5px] font-normal text-[var(--text-muted)]">{cm.role}</span>
                  </div>
                  <div className="text-[12px] px-2.5 py-0.5 rounded-full bg-[var(--bg-surface)] inline-block text-[var(--text-secondary)]">
                    {cm.specialty}
                  </div>
                  <p className="text-[13px] text-[var(--text-secondary)] leading-[1.6] pt-1">{cm.note}</p>
                </div>
                <Link to="/talk/seoha" className="text-[12.5px] font-semibold text-[var(--world-destiny)] pt-2 inline-flex items-center gap-1">
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" /> {t('상담관과 대화하기 →', 'Chat with Counselor →')}
                </Link>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

/* =====================================================================
   3. DAILY TAROT & FIVE ELEMENTS PAGE (/fortune/daily)
   ===================================================================== */
export function DailyFortunePage() {
  const { dailyTarot, drawDailyTarot, saveReport } = useUniverseStore();
  const { isEn, t, tarotMeta, elementMeta } = useT();
  const [tab, setTab] = useState<'tarot' | 'element'>('tarot');
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [selectedElement, setSelectedElement] = useState<FiveElementItem | null>(null);

  useEffect(() => {
    document.title = t('오늘의 타로 & 나의 오행 | GOOD LUCK UNIVERSE', 'Daily Tarot & Five Elements | GOOD LUCK UNIVERSE');
  }, [isEn]);

  const todayCard =
    dailyTarot && dailyTarot.dateKey === getTodayKey()
      ? TAROT_CARDS.find((c) => c.id === dailyTarot.cardId) ?? null
      : null;
  const todayCardMeta = todayCard ? tarotMeta(todayCard) : null;
  const selectedElMeta = selectedElement ? elementMeta(selectedElement) : null;

  const handleDrawCard = (slotIdx: number) => {
    const picked = TAROT_CARDS[(slotIdx + shuffleSeed + new Date().getDate()) % TAROT_CARDS.length];
    const pm = tarotMeta(picked);
    drawDailyTarot(picked.id, {
      id: `tarot-${getTodayKey()}`,
      kind: 'tarot',
      title: isEn ? `Daily Tarot · ${picked.numeral} ${pm.name}` : `오늘의 타로 · ${picked.numeral} ${picked.name}`,
      subtitle: pm.keyword,
      summary: pm.summary,
      date: getTodayKey(),
    });
    toast.success(
      isEn
        ? `Today’s card revealed: ${picked.numeral} ${pm.name}`
        : `오늘의 카드가 열렸습니다: ${picked.numeral} ${picked.name}`,
      {
        description: t(
          '좌측 사이드바와 내 리포트 보관함에 자동 저장되었습니다.',
          'Automatically saved to your sidebar and report archive.'
        ),
      }
    );
  };

  const handlePickElement = (el: FiveElementItem) => {
    const em = elementMeta(el);
    setSelectedElement(el);
    saveReport({
      id: `element-${el.key}-${getTodayKey()}`,
      kind: 'element',
      title: isEn ? `My Element · ${el.hanja} ${em.name}` : `나의 오행 · ${el.hanja} ${el.name}`,
      subtitle: t('사계절 흐름 리포트', 'Four-Season Flow Report'),
      summary: em.summary,
      date: getTodayKey(),
    });
    toast.success(
      t(`${el.hanja} (${el.name}) 리포트가 보관함에 저장되었습니다.`, `${el.hanja} (${em.name}) report saved to your archive.`)
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to="/fortune" className="inline-flex items-center gap-1.5 text-[13px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] mb-2">
            <ArrowLeft className="w-4 h-4 shrink-0" /> {t('운세 허브로', 'Back to Fortune Hub')}
          </Link>
          <h1 className="text-[28px] md:text-[34px] font-extrabold tracking-[-0.03em]">{t('데일리 리추얼', 'Daily Ritual')}</h1>
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setTab('tarot')}
            className={`shrink-0 whitespace-nowrap px-4 min-h-[40px] rounded-full text-[13px] font-semibold border cursor-pointer ${
              tab === 'tarot'
                ? 'bg-[var(--cta-bg)] text-[var(--cta-text)] border-transparent'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
            }`}
          >
            {t('오늘의 타로', 'Daily Tarot')}
          </button>
          <button
            type="button"
            onClick={() => setTab('element')}
            className={`shrink-0 whitespace-nowrap px-4 min-h-[40px] rounded-full text-[13px] font-semibold border cursor-pointer ${
              tab === 'element'
                ? 'bg-[var(--cta-bg)] text-[var(--cta-text)] border-transparent'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
            }`}
          >
            {t('나의 오행 (木火土金水)', 'Five Elements (木火土金水)')}
          </button>
        </div>
      </div>

      {tab === 'tarot' ? (
        <section className="surface-card rounded-[28px] p-6 md:p-10 text-center space-y-8">
          <div className="space-y-2">
            <div className="text-[11.5px] font-semibold tracking-[0.22em] uppercase text-[var(--world-destiny)]">
              DAILY TAROT · {getTodayKey()}
            </div>
            <h2 className="font-serif-kr text-[28px] md:text-[34px] font-bold">{t('오늘의 타로', 'Daily Tarot')}</h2>
            <p className="text-[14px] text-[var(--text-secondary)]">
              {todayCard
                ? t(
                    '오늘 당신에게 도착한 카드입니다. 자정이 지나면 새 카드가 열려요.',
                    'Here is the card drawn for you today. A fresh draw unlocks at midnight.'
                  )
                : t(
                    '마음속 질문을 떠올리고, 가장 끌리는 카드 한 장을 골라 보세요.',
                    'Hold a question in mind and pick the card that draws your gaze.'
                  )}
            </p>
          </div>

          {!todayCard || !todayCardMeta ? (
            <div className="space-y-6">
              <div className="flex items-center justify-center gap-4 sm:gap-7 py-4">
                {[-6, 0, 6].map((deg, idx) => (
                  <TiltCard
                    key={`${idx}-${shuffleSeed}`}
                    role="button"
                    tabIndex={0}
                    aria-label={t(`오늘의 타로 카드 ${idx + 1}번 선택`, `Select daily tarot card ${idx + 1}`)}
                    spotColor="rgba(227, 179, 104, 0.3)"
                    className="w-[100px] sm:w-[155px] aspect-[2/3] rounded-2xl border border-[#e3b368]/55 bg-gradient-to-b from-[#211b13] via-[#131119] to-[#1e1812] shadow-2xl cursor-pointer flex flex-col items-center justify-center gap-3 hover:-translate-y-2 focus-visible:outline-2 focus-visible:outline-[#e3b368] transition-transform"
                    style={{ transform: `rotate(${deg}deg)` }}
                    onClick={() => handleDrawCard(idx)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleDrawCard(idx);
                      }
                    }}
                  >
                    <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full border border-[#e3b368]/45 flex items-center justify-center text-[#e3b368] text-[22px] font-serif-kr">
                      ☽
                    </div>
                    <span className="text-[10.5px] tracking-[0.2em] uppercase text-[#e3b368]/80">CARD 0{idx + 1}</span>
                  </TiltCard>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setShuffleSeed((s) => s + 1);
                  toast(t('타로 카드를 다시 섞었습니다.', 'Shuffled the tarot deck.'));
                }}
                className="btn-ghost px-4 py-2 rounded-full text-[13px] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> {t('다시 섞기', 'Shuffle Again')}
              </button>
            </div>
          ) : (
            <div className="max-w-[580px] mx-auto text-left space-y-5">
              <div className="rounded-2xl border border-[var(--world-destiny)]/45 bg-[var(--bg-surface)] p-6 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[12px] font-semibold tracking-[0.2em] text-[var(--world-destiny)]">{todayCard.numeral}</div>
                    <h3 className="font-serif-kr text-[24px] font-bold mt-0.5">{todayCardMeta.name}</h3>
                    <div className="text-[12.5px] text-[var(--text-muted)] mt-0.5">
                      {todayCardMeta.keyword} · {t(`오늘의 색 ${todayCard.luckyColor}`, `Lucky Color: ${todayCardMeta.luckyColor}`)}
                    </div>
                  </div>
                  <div className="w-14 h-20 rounded-xl border border-[var(--world-destiny)]/50 bg-[#181410] flex items-center justify-center font-serif-kr text-[20px] text-[var(--world-destiny)] shrink-0">
                    {todayCard.numeral}
                  </div>
                </div>
                <p className="font-serif-kr text-[15px] leading-[1.75] text-[var(--text-primary)]">{todayCardMeta.summary}</p>
                <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border-subtle)] text-[13px]">
                  <div className="p-3 rounded-xl bg-[var(--bg-elevated)] min-w-0">
                    <div className="text-[11px] font-bold text-[var(--world-label)] mb-1">{t('사랑과 관계', 'Love & Ties')}</div>
                    <p className="text-[var(--text-secondary)] leading-relaxed">{todayCardMeta.love}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-[var(--bg-elevated)] min-w-0">
                    <div className="text-[11px] font-bold text-[var(--world-destiny)] mb-1">{t('일과 성장', 'Work & Growth')}</div>
                    <p className="text-[var(--text-secondary)] leading-relaxed">{todayCardMeta.work}</p>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap justify-center gap-3">
                <Link to={`/talk/${todayCard.guideCastId}`} className="btn-ivory shrink-0 whitespace-nowrap px-5 py-2.5 rounded-full text-[13.5px] font-semibold">
                  {t(
                    `${getCastById(todayCard.guideCastId).koName}와 이 카드 이야기하기 →`,
                    `Discuss with ${getCastById(todayCard.guideCastId).name} →`
                  )}
                </Link>
                <Link to="/fortune/archive" className="btn-ghost shrink-0 whitespace-nowrap px-5 py-2.5 rounded-full text-[13.5px] font-medium">
                  {t('보관함 보기', 'View Archive')}
                </Link>
              </div>
            </div>
          )}
        </section>
      ) : (
        <section className="space-y-6">
          <div className="surface-card rounded-[26px] p-6 md:p-8 space-y-5">
            <div>
              <h2 className="text-[22px] font-extrabold">
                {t('오늘 가장 끌리는 풍경을 골라 보세요', 'Choose the landscape that speaks to you today')}
              </h2>
              <p className="text-[13.5px] text-[var(--text-muted)] mt-1">
                {t(
                  '생년월일 계산 대신 상징적 오행(木·火·土·金·水)으로 사계절 흐름을 읽어드리는 무료 심볼릭 리포트입니다.',
                  'A free symbolic four-season report reading Wood, Fire, Earth, Metal & Water energy—no birth time required.'
                )}
              </p>
            </div>
            <div className="space-y-2.5">
              {FIVE_ELEMENTS.map((el) => {
                const em = elementMeta(el);
                const active = selectedElement?.key === el.key;
                return (
                  <button
                    key={el.key}
                    type="button"
                    onClick={() => handlePickElement(el)}
                    className={`w-full text-left p-4 rounded-2xl border flex items-center justify-between gap-4 transition-all cursor-pointer ${
                      active
                        ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)]'
                        : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span
                        className="w-11 h-11 rounded-xl flex items-center justify-center font-serif-kr text-[20px] font-bold shrink-0 border"
                        style={{ color: el.color, borderColor: `${el.color}55`, backgroundColor: `${el.color}18` }}
                      >
                        {el.hanja}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[15px] font-bold">{em.name}</div>
                        <div className="text-[12.5px] text-[var(--text-muted)] truncate">{em.scene}</div>
                      </div>
                    </div>
                    <span className="text-[12.5px] font-semibold shrink-0 whitespace-nowrap" style={{ color: el.color }}>
                      {t('보기 →', 'Read →')}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {selectedElement && selectedElMeta && (
            <div className="surface-card rounded-[26px] p-6 md:p-8 space-y-5">
              <div className="flex items-center gap-3">
                <span className="font-serif-kr text-[28px] font-bold shrink-0" style={{ color: selectedElement.color }}>{selectedElement.hanja}</span>
                <div className="min-w-0">
                  <h3 className="text-[20px] font-extrabold">
                    {t(`${selectedElement.name} · 사계절 리포트`, `${selectedElMeta.name} · Four-Season Report`)}
                  </h3>
                  <p className="text-[13.5px] text-[var(--text-secondary)] mt-0.5">{selectedElMeta.summary}</p>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3 text-[13.5px]">
                <div className="p-4 rounded-2xl bg-[var(--bg-surface)] min-w-0">
                  <strong className="block mb-1">{t('봄 · 시작', 'Spring · Beginning')}</strong>
                  <span className="text-[var(--text-secondary)]">{selectedElMeta.seasons.spring}</span>
                </div>
                <div className="p-4 rounded-2xl bg-[var(--bg-surface)] min-w-0">
                  <strong className="block mb-1">{t('여름 · 확장', 'Summer · Expansion')}</strong>
                  <span className="text-[var(--text-secondary)]">{selectedElMeta.seasons.summer}</span>
                </div>
                <div className="p-4 rounded-2xl bg-[var(--bg-surface)] min-w-0">
                  <strong className="block mb-1">{t('가을 · 수확', 'Autumn · Harvest')}</strong>
                  <span className="text-[var(--text-secondary)]">{selectedElMeta.seasons.autumn}</span>
                </div>
                <div className="p-4 rounded-2xl bg-[var(--bg-surface)] min-w-0">
                  <strong className="block mb-1">{t('겨울 · 정돈', 'Winter · Stillness')}</strong>
                  <span className="text-[var(--text-secondary)]">{selectedElMeta.seasons.winter}</span>
                </div>
              </div>
              <div className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-3">
                <span className="text-[13.5px]">
                  <strong>{t('사랑과 관계:', 'Love & Ties:')}</strong> {selectedElMeta.loveAdvice}
                </span>
                <Link to="/talk/seoha" className="btn-ivory shrink-0 whitespace-nowrap px-4 py-2 rounded-full text-[12.5px] font-semibold">
                  {t('서하와 자세히 풀기 →', 'Explore with Seoha →')}
                </Link>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

/* =====================================================================
   4. FORTUNE ARCHIVE PAGE (/fortune/archive)
   ===================================================================== */
export function FortuneArchivePage() {
  const reportArchive = useUniverseStore((s) => s.reportArchive);
  const { isEn, t } = useT();

  useEffect(() => {
    document.title = t('내 리포트 보관함 | GOOD LUCK UNIVERSE', 'My Report Archive | GOOD LUCK UNIVERSE');
  }, [isEn]);

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link to="/fortune" className="inline-flex items-center gap-1.5 text-[13px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] mb-2">
            <ArrowLeft className="w-4 h-4 shrink-0" /> {t('운세 허브로', 'Back to Fortune Hub')}
          </Link>
          <h1 className="text-[28px] md:text-[34px] font-extrabold tracking-[-0.03em]">
            {t(`내 리포트 보관함 (${reportArchive.length})`, `My Report Archive (${reportArchive.length})`)}
          </h1>
        </div>
        <Link to="/fortune/daily" className="btn-ivory shrink-0 whitespace-nowrap px-4 py-2 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 shrink-0" /> {t('새 운세 뽑기', 'New Reading')}
        </Link>
      </div>

      {reportArchive.length === 0 ? (
        <div className="surface-card rounded-[24px] p-12 text-center space-y-3">
          <p className="text-[15px] font-semibold">{t('아직 저장된 운세 리포트가 없어요.', 'No fortune reports saved yet.')}</p>
          <p className="text-[13px] text-[var(--text-muted)]">
            {t(
              '오늘의 타로, 오행 리포트, 또는 2027 종합운세 맛보기를 완료하면 이곳에 자동 보관됩니다.',
              'Draw a daily tarot card, pick a Five Elements landscape, or try the 2027 preview to archive it here.'
            )}
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <Link to="/fortune/daily" className="btn-ivory shrink-0 whitespace-nowrap px-5 py-2.5 rounded-full text-[13px] font-semibold">
              {t('오늘의 타로 뽑기', 'Draw Daily Tarot')}
            </Link>
            <Link to="/fortune/report-2027" className="btn-ghost shrink-0 whitespace-nowrap px-5 py-2.5 rounded-full text-[13px]">
              {t('2027 운세 맛보기', '2027 Fortune Preview')}
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {reportArchive.map((r) => (
            <article key={r.id} className="surface-card rounded-2xl p-5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11.5px] text-[var(--text-muted)]">
                <span className="uppercase tracking-[0.16em] text-[var(--world-destiny)] font-semibold">{r.kind} · {r.subtitle}</span>
                <span className="tabular-nums shrink-0">{r.date}</span>
              </div>
              <h2 className="text-[17px] font-bold">{r.title}</h2>
              <p className="font-serif-kr text-[14px] text-[var(--text-secondary)] leading-[1.7]">{r.summary}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
