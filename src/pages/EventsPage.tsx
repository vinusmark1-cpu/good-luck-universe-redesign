import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Mail, MailOpen, MessageCircle, X } from 'lucide-react';
import { toast } from 'sonner';
import { getCastById, SECRET_LETTERS, SecretLetterMission } from '../data/universe';
import { useUniverseStore } from '../store/useUniverseStore';
import { TiltCard } from '../components/media/TiltCard';
import { useT } from '../i18n/translations';

export default function EventsPage() {
  const {
    nickname,
    claimedCoupons,
    claimCoupon,
    claimedLetters,
    claimLetter,
    threads,
    unlockedEndings,
    reportArchive,
    dailyTarot,
    savedCastIds,
  } = useUniverseStore();
  const { isEn, t, letterMeta } = useT();

  const [openLetter, setOpenLetter] = useState<SecretLetterMission | null>(null);

  useEffect(() => {
    document.title = t('이벤트 · 별빛 우체국 | GOOD LUCK UNIVERSE', 'Events & Starlight Post | GOOD LUCK UNIVERSE');
  }, [isEn]);

  useEffect(() => {
    if (!openLetter) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenLetter(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openLetter]);

  const hasVipCoupon = claimedCoupons.includes('GL-VIP-FREE');

  // Dynamic Cross-Route Mission Evaluator
  const isMissionCompleted = (castId: string): boolean => {
    switch (castId) {
      case 'seoha':
        return reportArchive.length > 0 || dailyTarot !== null;
      case 'rian':
        return Object.keys(threads).some((k) => k.startsWith('rian:'));
      case 'haneul':
        return Object.values(unlockedEndings).some((arr) => arr.length > 0);
      case 'kael':
        return hasVipCoupon;
      case 'harin':
        return savedCastIds.length > 0 || Object.keys(threads).some((k) => k.startsWith('harin:'));
      default:
        return false;
    }
  };

  const handleClaimCoupon = () => {
    const ok = claimCoupon('GL-VIP-FREE');
    if (ok) {
      toast.success(
        t('독점권 1개월 무료 쿠폰이 발급되었습니다!', '1-Month Free Exclusive Pass coupon claimed!'),
        {
          description: t(
            '코드 GL-VIP-FREE · 별빛 우체국 카엘 미션도 함께 달성되었습니다.',
            'Code GL-VIP-FREE · Kael’s Starlight Post mission is now unlocked.'
          ),
        }
      );
    } else {
      toast(t('이미 발급된 쿠폰입니다 (GL-VIP-FREE).', 'Coupon already claimed (GL-VIP-FREE).'));
    }
  };

  const handleOpenLetter = (m: SecretLetterMission) => {
    if (!claimedLetters.includes(m.castId)) {
      claimLetter(m.castId);
      const c = getCastById(m.castId);
      toast.success(
        t(`${c.koName}의 비밀 편지를 수령했습니다!`, `Collected ${c.name}’s secret letter!`)
      );
    }
    setOpenLetter(m);
  };

  const openLetterMeta = openLetter ? letterMeta(openLetter) : null;

  return (
    <div className="space-y-10">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[var(--text-muted)]">— EVENTS & MISSIONS</p>
        <h1 className="mt-1.5 text-[28px] md:text-[34px] font-extrabold tracking-[-0.03em]">
          {t('진행 중인 이벤트', 'Ongoing Events')}
        </h1>
        <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
          {t(
            '오픈 기념 독점권·98% 할인 혜택과 함께, 세계관 미션을 마치고 다섯 통의 비밀 편지를 열어보세요.',
            'Claim launch rewards including the free Exclusive Pass & 98% OFF report, and unlock five secret letters through universe missions.'
          )}
        </p>
      </div>

      {/* =================================================================
          1. STARLIGHT POST OFFICE (0/5 Secret Letters — Cross-Route Tracker!)
          ================================================================= */}
      <section className="surface-card rounded-[28px] overflow-hidden">
        <div className="relative p-6 md:p-8 bg-gradient-to-r from-[#18141c] via-[#141219] to-[#1d1812] border-b border-[var(--border-subtle)]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[var(--world-destiny)]">
                {t('시즌 01 · 상시 진행', 'SEASON 01 · ALWAYS OPEN')}
              </div>
              <h2 className="font-serif-kr text-[26px] md:text-[32px] font-bold">
                {t('별빛 우체국', 'Starlight Post Office')}
              </h2>
              <p className="text-[13.5px] text-[var(--text-secondary)]">
                {t('받은 비밀 편지', 'Secret letters collected')}{' '}
                <strong className="text-[var(--world-destiny)] tabular-nums">{claimedLetters.length} / {SECRET_LETTERS.length}</strong>
              </p>
            </div>

            {/* 5 Envelope Slots */}
            <div className="flex items-center justify-between sm:justify-start gap-2 sm:gap-3 py-1">
              {SECRET_LETTERS.map((m) => {
                const cast = getCastById(m.castId);
                const lm = letterMeta(m);
                const done = isMissionCompleted(m.castId);
                const claimed = claimedLetters.includes(m.castId);
                return (
                  <button
                    key={m.castId}
                    type="button"
                    disabled={!done}
                    onClick={() => handleOpenLetter(m)}
                    title={
                      done
                        ? t(`${cast.koName} 편지 열기`, `Open ${cast.name}’s letter`)
                        : `${isEn ? cast.name : cast.koName}: ${lm.requirement}`
                    }
                    className={`w-11 h-11 sm:w-14 sm:h-14 rounded-full border flex items-center justify-center shrink-0 overflow-hidden transition-all ${
                      claimed
                        ? 'border-[var(--world-destiny)] ring-2 ring-[var(--world-destiny)]/40 cursor-pointer'
                        : done
                          ? 'border-[var(--world-destiny)] bg-[var(--world-destiny-soft)] text-[var(--world-destiny)] cursor-pointer hover:scale-105'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] opacity-60 cursor-not-allowed'
                    }`}
                  >
                    {claimed ? (
                      <img src={cast.image} alt={t(`${cast.koName} 편지`, `${cast.name} letter`)} className="w-full h-full object-cover object-top" />
                    ) : done ? (
                      <MailOpen className="w-4 h-4 sm:w-5 sm:h-5" />
                    ) : (
                      <Mail className="w-4 h-4 sm:w-5 sm:h-5" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="p-5 md:p-6 grid md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {SECRET_LETTERS.map((m) => {
            const cast = getCastById(m.castId);
            const lm = letterMeta(m);
            const done = isMissionCompleted(m.castId);
            const claimed = claimedLetters.includes(m.castId);
            return (
              <div key={m.castId} className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 flex flex-col justify-between gap-3.5 min-w-0">
                <div className="flex items-start gap-3">
                  <img src={cast.image} alt={isEn ? cast.name : cast.koName} className="w-11 h-11 rounded-full object-cover object-top shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold" style={{ color: cast.accent }}>{cast.name} · {cast.group}</div>
                    <div className="text-[14.5px] font-bold mt-0.5">{lm.title}</div>
                    <p className="text-[12px] text-[var(--text-muted)] mt-1 leading-relaxed">{lm.requirement}</p>
                  </div>
                </div>
                {done ? (
                  <button
                    type="button"
                    onClick={() => handleOpenLetter(m)}
                    className="btn-ivory w-full min-h-[38px] px-3 rounded-full text-[12.5px] font-semibold cursor-pointer whitespace-nowrap truncate"
                  >
                    {claimed
                      ? t(`${cast.koName} 편지 다시 읽기`, `Re-read ${cast.name}’s Letter`)
                      : t(`${cast.koName} 비밀 편지 받기 ✦`, `Claim ${cast.name}’s Letter ✦`)}
                  </button>
                ) : (
                  <Link
                    to={m.ctaPath}
                    className="btn-ghost w-full min-h-[38px] px-3 rounded-full text-[12.5px] font-medium flex items-center justify-center whitespace-nowrap"
                  >
                    {lm.ctaLabel} →
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* =================================================================
          2. GOOD LUCK FRIENDS VIP EXCLUSIVE EVENT (Zero-Overlap 3D Pass)
          ================================================================= */}
      <article className="surface-card rounded-[28px] overflow-hidden grid lg:grid-cols-12 gap-8 p-6 md:p-9 items-center min-w-0">
        <div className="lg:col-span-7 min-w-0 space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-[12px]">
            <span className="shrink-0 whitespace-nowrap px-3 py-1 rounded-full bg-[var(--world-friends)] text-[#0a0a0d] font-bold">
              {t('오픈 기념 이벤트', 'Launch Event')}
            </span>
            <span className="shrink-0 whitespace-nowrap px-3 py-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              {t('30대 여성 한정', 'Limited Launch Offer')}
            </span>
            <span className="shrink-0 whitespace-nowrap px-3 py-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] tabular-nums">
              12.16 – 01.15
            </span>
          </div>

          <div>
            <p className="text-[11.5px] tracking-[0.2em] uppercase text-[var(--world-friends)] font-semibold">GOOD LUCK FRIENDS</p>
            <h2 className="mt-1.5 text-[26px] sm:text-[32px] font-extrabold leading-[1.24] tracking-[-0.03em]">
              {t('독점권 1개월 무료, 멤버십 첫 결제 50%', '1-Month Free Exclusive Pass & 50% Off First Month')}
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
            <div className="p-4 min-w-0">
              <div className="text-[12px] text-[var(--text-muted)]">{t('독점권 혜택', 'Exclusive Pass')}</div>
              <div className="mt-1 text-[32px] font-extrabold leading-none">
                {isEn ? '₩0' : <>0<span className="text-[16px] ml-0.5">원</span></>}
              </div>
              <div className="mt-1.5 text-[12px] text-[var(--text-muted)]">
                {isEn ? (
                  <><span className="line-through">₩300,000</span> · 1st month waived</>
                ) : (
                  <><span className="line-through">300,000원</span> · 1개월 전액 면제</>
                )}
              </div>
            </div>
            <div className="p-4 min-w-0">
              <div className="text-[12px] text-[var(--text-muted)]">{t('멤버십 첫 결제', 'First Month Membership')}</div>
              <div className="mt-1 text-[32px] font-extrabold leading-none text-[var(--world-friends)]">
                50<span className="text-[16px] ml-0.5">%</span>
              </div>
              <div className="mt-1.5 text-[12px] text-[var(--text-muted)]">
                {isEn ? (
                  <><span className="line-through">₩9,900</span> → <strong className="text-[var(--text-primary)]">₩4,950</strong></>
                ) : (
                  <><span className="line-through">9,900원</span> → <strong className="text-[var(--text-primary)]">4,950원</strong></>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleClaimCoupon}
              className="shimmer-btn btn-ivory shrink-0 whitespace-nowrap min-h-[46px] px-6 rounded-full text-[14px] font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              {hasVipCoupon && <Check className="w-4 h-4 shrink-0" />}
              <span>
                {hasVipCoupon
                  ? t('쿠폰 발급 완료 · MY에서 확인', 'Claimed · View in My Page')
                  : t('독점권 1개월 무료 쿠폰 받기', 'Claim 1-Month Free Pass')}
              </span>
            </button>
            <Link to="/membership" className="btn-ghost shrink-0 whitespace-nowrap min-h-[46px] px-5 rounded-full text-[14px] font-medium inline-flex items-center">
              {t('멤버십 첫 결제 50% 보기 →', 'View 50% Off Membership →')}
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 min-w-0 space-y-4">
          <div className="relative rounded-2xl overflow-hidden border border-[var(--border-strong)] aspect-[4/3] bg-[#0e0c10]">
            <img src="/assets/world_friends.webp" alt={t('GOOD LUCK FRIENDS 자정의 라운지', 'GOOD LUCK FRIENDS Midnight Lounge')} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4">
              <p className="text-[10.5px] tracking-[0.2em] uppercase text-[#d8b58d]">GOOD LUCK EXCLUSIVE</p>
              <p className="text-[15.5px] font-bold text-[#f6f4ef]">{t('오늘, 독점권을 받았어요', 'Exclusive Pass Unlocked Tonight')}</p>
              <p className="text-[12px] text-[#d4cfc6]">{t('한 캐스트의 주인이 된 순간', 'The moment one cast belongs solely to you')}</p>
            </div>
          </div>

          <TiltCard spotColor="rgba(255, 233, 185, 0.25)" className="gold-foil-card rounded-2xl p-4 flex items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="text-[10.5px] tracking-[0.22em] uppercase text-[#e3b368] font-semibold">VIP EXCLUSIVE PASS · 30 DAYS</div>
              <div className="text-[15px] font-bold text-[#f6f4ef]">{t('독점권 1개월 전액 면제권', '1-Month Full Exclusive Pass Voucher')}</div>
              <div className="text-[12px] text-[#cbbca6]">
                {t('코드', 'Code')} <span className="font-mono text-[#f3cf93]">GL-VIP-FREE</span>
              </div>
            </div>
            <div className="w-11 h-11 rounded-full border border-[#e3b368]/60 bg-[#e3b368]/15 flex items-center justify-center text-[#f3cf93] font-serif-kr font-bold text-[13px] shrink-0">
              VIP
            </div>
          </TiltCard>
        </div>
      </article>

      {/* =================================================================
          3. 2027 REPORT CROSS-LINK BANNER
          ================================================================= */}
      <Link
        to="/fortune/report-2027"
        className="surface-card rounded-[24px] p-6 flex flex-wrap items-center justify-between gap-4 hover:border-[var(--world-destiny)]/60"
      >
        <div className="space-y-1 min-w-0">
          <div className="text-[11.5px] font-bold text-[var(--world-destiny)]">
            {t('98% 할인 · 50,000원 → 1,000원', '98% OFF · ₩50,000 → ₩1,000')}
          </div>
          <h3 className="text-[20px] font-extrabold">
            {t('2027 종합운세, 사주 보이즈 상담관 5인 신년 리포트', '2027 Annual Fortune by Five SAJU BOYS Counselors')}
          </h3>
        </div>
        <span className="btn-ivory shrink-0 whitespace-nowrap px-5 py-2.5 rounded-full text-[13.5px] font-semibold">
          {t('미리보기 열기 →', 'Open Preview →')}
        </span>
      </Link>

      {/* =================================================================
          SECRET LETTER TICKET MODAL (TO. 여행자 / FROM. CHARACTER)
          ================================================================= */}
      {openLetter && openLetterMeta && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpenLetter(null);
          }}
        >
          <div className="w-full max-w-[460px] rounded-[28px] border border-[var(--world-destiny)]/50 bg-[var(--bg-elevated)] p-6 md:p-8 space-y-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold tracking-[0.22em] uppercase text-[var(--world-destiny)]">STARLIGHT TICKET</div>
                <h3 className="font-serif-kr text-[22px] font-bold mt-1">{openLetterMeta.title}</h3>
              </div>
              <button
                type="button"
                aria-label={t('편지 닫기', 'Close letter')}
                onClick={() => setOpenLetter(null)}
                className="w-9 h-9 rounded-full bg-[var(--bg-surface)] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-4">
              <div className="text-[12px] tracking-[0.14em] uppercase text-[var(--text-muted)]">TO. {nickname}</div>
              <p className="font-serif-kr text-[15px] leading-[1.85] text-[var(--text-primary)]">{openLetterMeta.letterBody}</p>
              <div className="text-right font-serif-kr italic text-[16px] text-[var(--world-destiny)]">
                FROM. {getCastById(openLetter.castId).name}
              </div>
            </div>

            <div className="flex gap-2.5">
              <Link
                to={`/talk/${openLetter.castId}`}
                onClick={() => setOpenLetter(null)}
                className="btn-ivory flex-1 min-h-[44px] px-4 rounded-full text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 shrink-0" /> {t('답장하러 가기 →', 'Reply in Chat →')}
              </Link>
              <button
                type="button"
                onClick={() => setOpenLetter(null)}
                className="btn-ghost shrink-0 whitespace-nowrap px-4 min-h-[44px] rounded-full text-[13px] cursor-pointer"
              >
                {t('닫기', 'Close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
