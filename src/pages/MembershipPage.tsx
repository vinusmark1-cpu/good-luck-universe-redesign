import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Crown, Smartphone, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useUniverseStore } from '../store/useUniverseStore';

export default function MembershipPage() {
  const [cycle, setCycle] = useState<'monthly' | 'yearly'>('yearly');
  const [email, setEmail] = useState('');
  const { claimedCoupons, waitlistStores, registerWaitlist, lang } = useUniverseStore();
  const hasCoupon = claimedCoupons.includes('GL-VIP-FREE');
  const isEn = lang === 'en';

  useEffect(() => {
    document.title = isEn
      ? 'Membership & Plans | GOOD LUCK UNIVERSE'
      : '멤버십 · 구독 안내 | GOOD LUCK UNIVERSE';
  }, [isEn]);

  const isYearly = cycle === 'yearly';

  const handleWaitlist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    registerWaitlist('Mobile App');
    setEmail('');
    toast.success(
      isEn
        ? 'You are on the Mobile App launch waitlist!'
        : '모바일 앱 출시 사전 알림이 등록되었습니다!',
      {
        description: isEn
          ? 'We will send your free Voice Letter pass as soon as we launch.'
          : '출시 즉시 무료 보이스 레터 1회권을 보내드릴게요.',
      }
    );
  };

  return (
    <div className="space-y-10 min-w-0">
      {/* Header + Hero First-Month Promo Callout + Sliding Toggle */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 min-w-0">
        <div className="max-w-[560px] min-w-0 space-y-3">
          <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[var(--world-destiny)]">
            — MEMBERSHIP
          </p>

          {/* Always-visible Hero First-Month ₩4,950 Promo Callout Pill */}
          <div className="inline-flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--world-destiny)]/45 bg-[var(--world-destiny-soft)] px-3.5 py-2 text-[12.5px] max-w-full">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--world-destiny)] text-[#0a0a0d] text-[11px] font-bold shrink-0 whitespace-nowrap">
              <Sparkles className="w-3 h-3 shrink-0" />
              {isEn ? 'FIRST MONTH 50% OFF' : '첫 달 50% 특가'}
            </span>
            <span className="font-semibold text-[var(--text-primary)] tabular-nums">
              {isEn ? 'Lite ' : '라이트 '}
              <span className="line-through text-[var(--text-muted)] font-normal mr-1">₩9,900</span>
              <span className="text-[var(--world-destiny)] font-extrabold">→ ₩4,950</span>
            </span>
            {isYearly && (
              <button
                type="button"
                onClick={() => setCycle('monthly')}
                className="inline-flex items-center gap-1 text-[11.5px] font-bold text-[var(--world-destiny)] underline underline-offset-2 hover:opacity-80 cursor-pointer shrink-0 whitespace-nowrap"
              >
                {isEn ? 'Switch to Monthly' : '월간 적용'}
                <ArrowRight className="w-3 h-3 shrink-0" />
              </button>
            )}
          </div>

          <h1 className="text-[26px] sm:text-[28px] md:text-[36px] font-extrabold leading-[1.22] tracking-[-0.03em]">
            {isEn
              ? 'One membership unlocks all three worlds seamlessly.'
              : '멤버십 하나로 세 개의 세계를 같은 방식으로 사용합니다.'}
          </h1>
          <p className="text-[14.5px] text-[var(--text-secondary)] leading-[1.7]">
            {isEn
              ? 'Chat without limits across DESTINY, LABEL, and FRIENDS, and enjoy voice letters and exclusive lookbooks under one pass.'
              : 'DESTINY · LABEL · FRIENDS 어떤 세계관의 캐릭터와도 같은 조건으로 무제한 대화하고, 보이스 레터와 전용 화보를 이어서 볼 수 있습니다.'}
          </p>
        </div>

        <div
          data-cycle={cycle}
          className="toggle-pill-track w-full max-w-[276px] sm:w-[276px] h-12 rounded-full p-1 grid grid-cols-2 items-center text-[13px] font-semibold select-none shrink-0"
        >
          <div className="toggle-pill-thumb" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setCycle('monthly')}
            className="relative z-10 h-full rounded-full cursor-pointer transition-colors px-2 whitespace-nowrap"
            style={{ color: !isYearly ? 'var(--cta-text)' : 'var(--text-secondary)' }}
          >
            {isEn ? 'Monthly' : '월간 결제'}
          </button>
          <button
            type="button"
            onClick={() => setCycle('yearly')}
            className="relative z-10 h-full rounded-full cursor-pointer transition-colors px-2 whitespace-nowrap"
            style={{ color: isYearly ? 'var(--cta-text)' : 'var(--text-secondary)' }}
          >
            {isEn ? 'Yearly · 2 mo free' : '연간 · 2개월 무료'}
          </button>
        </div>
      </div>

      {/* First Payment 50% Promo Strip */}
      <div className="rounded-2xl border border-[var(--world-destiny)]/40 bg-[var(--world-friends-soft)] px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-[13.5px] min-w-0">
        <div className="min-w-0 flex-1">
          <strong className="text-[var(--world-destiny)]">
            {isEn ? 'Launch Promo · First Payment 50% Off' : '오픈 기념 첫 결제 50% 할인'}
          </strong>
          <span className="mx-1.5 text-[var(--text-muted)]">—</span>
          <span className="tabular-nums">
            {isEn ? 'Lite Monthly first month ' : '월간 라이트 첫 달 '}
            <span className="line-through text-[var(--text-muted)] mr-1">₩9,900</span>
            <strong className="text-[var(--text-primary)]">→ ₩4,950</strong>
          </span>
          {hasCoupon && (
            <span className="text-[var(--text-secondary)]">
              {isEn
                ? ' · VIP 1-month free coupon (GL-VIP-FREE) ready to apply'
                : ' · 보유 중인 독점권 1개월 무료 쿠폰(GL-VIP-FREE) 자동 적용 가능'}
            </span>
          )}
        </div>

        {isYearly ? (
          <button
            type="button"
            onClick={() => setCycle('monthly')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] font-bold bg-[var(--world-destiny)] text-[#0a0a0d] hover:brightness-105 transition cursor-pointer shrink-0 whitespace-nowrap"
          >
            {isEn ? 'Switch to ₩4,950 First Month' : '월간 첫 달 ₩4,950 체험 전환'}
          </button>
        ) : (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11.5px] font-bold bg-[var(--world-destiny)]/20 border border-[var(--world-destiny)]/45 text-[var(--world-destiny)] shrink-0 whitespace-nowrap">
            {isEn ? '✓ ₩4,950 Promo Active' : '✓ 첫 달 ₩4,950 적용 중'}
          </span>
        )}
      </div>

      {/* 2 Clear Comparison Plans */}
      <div className="grid md:grid-cols-2 gap-5 min-w-0">
        {/* LITE */}
        <div
          className={`surface-card rounded-[24px] p-6 md:p-7 flex flex-col justify-between gap-6 min-w-0 ${
            !isYearly ? 'ring-1 ring-[var(--world-destiny)]/55' : ''
          }`}
        >
          <div className="space-y-4 min-w-0">
            <div className="flex items-start justify-between gap-3 min-w-0">
              <div className="min-w-0">
                <h2 className="text-[20px] font-bold flex flex-wrap items-baseline gap-x-1.5">
                  <span>{isEn ? 'Lite' : '라이트'}</span>
                  <span className="text-[13px] font-medium text-[var(--text-muted)]">
                    · {isYearly ? (isEn ? 'Yearly' : '연간') : (isEn ? 'Monthly' : '월간')}
                  </span>
                </h2>
                <p className="text-[13px] text-[var(--text-muted)] mt-0.5">
                  {isEn
                    ? 'Unlimited everyday chats and lookbooks across all worlds'
                    : '매일 가볍게 무제한 대화와 화보를 즐기는 플랜'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[var(--world-destiny)] text-[#0a0a0d] shrink-0 whitespace-nowrap">
                  {isEn ? '50% OFF 1st Mo' : '첫 달 50%'}
                </span>
                <span className="px-2.5 py-1 rounded-full text-[11.5px] font-semibold border border-[var(--border-strong)] shrink-0 whitespace-nowrap">
                  {isEn ? 'Popular' : '인기'}
                </span>
              </div>
            </div>

            {!isYearly ? (
              <div className="rounded-2xl border border-[var(--world-destiny)]/40 bg-[var(--world-destiny-soft)] p-4 space-y-1.5">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="text-[16px] font-semibold text-[var(--text-muted)] line-through tabular-nums">
                    ₩9,900
                  </span>
                  <span className="text-[14px] text-[var(--world-destiny)] font-bold" aria-hidden="true">
                    →
                  </span>
                  <span className="text-[34px] sm:text-[36px] font-extrabold tracking-[-0.03em] tabular-nums text-[var(--world-destiny)] leading-none">
                    ₩4,950
                  </span>
                  <span className="text-[13.5px] font-semibold text-[var(--text-secondary)]">
                    {isEn ? '/ 1st month' : '/ 첫 달'}
                  </span>
                </div>
                <p className="text-[12.5px] text-[var(--text-secondary)] font-medium">
                  {isEn
                    ? '50% launch discount applied automatically · ₩9,900/mo from month 2 · Cancel anytime'
                    : '첫 결제 50% 즉시 할인 · 둘째 달부터 ₩9,900/월 · 언제든 해지 가능'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-[36px] font-extrabold tracking-[-0.03em] tabular-nums">
                      ₩95,000
                    </span>
                    <span className="text-[14px] text-[var(--text-muted)]">
                      {isEn ? '/ yr' : '/ 년'}
                    </span>
                  </div>
                  <p className="mt-1 text-[13px] text-[var(--world-destiny)] font-medium">
                    {isEn
                      ? '₩7,917/mo equivalent · 2 months free included'
                      : '월 환산 ₩7,917 · 두 달치 금액 그대로 할인'}
                  </p>
                </div>

                {/* First-month ₩4,950 promo comparison callout visible even on Yearly */}
                <div className="rounded-xl border border-[var(--world-destiny)]/35 bg-[var(--world-destiny-soft)] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[12.5px] min-w-0">
                    <span className="text-[var(--text-secondary)]">
                      {isEn ? 'Want to try 1 month first? ' : '먼저 한 달만 가볍게 체험해 보세요 · '}
                    </span>
                    <span className="line-through text-[var(--text-muted)] tabular-nums mr-1">₩9,900</span>
                    <strong className="text-[var(--world-destiny)] tabular-nums">→ ₩4,950</strong>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[var(--world-destiny)]/20 text-[var(--world-destiny)] shrink-0 whitespace-nowrap">
                    {isEn ? 'First Month -50%' : '첫 결제 50%'}
                  </span>
                </div>
              </div>
            )}

            <ul className="space-y-2.5 pt-3 border-t border-[var(--border-subtle)] text-[13.5px] text-[var(--text-secondary)]">
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-[var(--world-destiny)] shrink-0 mt-0.5" />
                <span>
                  {isEn
                    ? 'Unlimited chats with all 77 cast members across 3 worlds'
                    : '3개 세계관 · 77인 전 캐스트 대화 무제한'}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-[var(--world-destiny)] shrink-0 mt-0.5" />
                <span>
                  {isEn
                    ? 'Full membership lookbook access & 3D photocard saves'
                    : '멤버십 화보 전체 열람 & 3D 포토카드 저장'}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-[var(--world-destiny)] shrink-0 mt-0.5" />
                <span>
                  {isEn
                    ? 'Unlimited story endings & seamless chat continuation'
                    : '스토리 결말 무제한 수집 & 채팅 이어하기'}
                </span>
              </li>
            </ul>
          </div>

          {!isYearly ? (
            <button
              type="button"
              onClick={() =>
                toast.success(
                  isEn
                    ? 'Lite Monthly (₩4,950 first-month promo) selected. No charge before launch.'
                    : '라이트 월간 (첫 달 ₩4,950 특가) 플랜이 선택되었습니다. (정식 오픈 전 자동 결제되지 않습니다)'
                )
              }
              className="btn-ivory w-full min-h-[48px] px-4 rounded-full text-[14px] font-semibold cursor-pointer"
            >
              {isEn ? 'Start First Month for ₩4,950' : '첫 달 ₩4,950로 부담 없이 시작하기'}
            </button>
          ) : (
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() =>
                  toast.success(
                    isEn
                      ? 'Lite Yearly plan selected. No charge before launch.'
                      : '라이트 (연간) 플랜이 선택되었습니다. (정식 오픈 전 자동 결제되지 않습니다)'
                  )
                }
                className="btn-ghost w-full min-h-[48px] px-4 rounded-full text-[14px] font-semibold cursor-pointer"
              >
                {isEn ? 'Choose Lite Yearly Plan' : '라이트 플랜 선택하기'}
              </button>
              <button
                type="button"
                onClick={() => setCycle('monthly')}
                className="w-full min-h-[42px] px-4 rounded-full text-[13px] font-semibold border border-[var(--world-destiny)]/45 bg-[var(--world-destiny-soft)] text-[var(--world-destiny)] hover:brightness-110 transition cursor-pointer"
              >
                {isEn ? 'Switch to Monthly ₩4,950 Trial' : '월간 첫 달 ₩4,950 체험 전환'}
              </button>
            </div>
          )}
        </div>

        {/* PREMIUM (BorderBeam Highlighted) */}
        <div className="border-beam-card surface-card rounded-[24px] p-6 md:p-7 flex flex-col justify-between gap-6 min-w-0">
          <div className="space-y-4 min-w-0">
            <div className="flex items-start justify-between gap-3 min-w-0">
              <div className="min-w-0">
                <h2 className="text-[20px] font-bold flex flex-wrap items-center gap-1.5">
                  <Crown className="w-5 h-5 text-[var(--world-destiny)] shrink-0" />
                  <span>{isEn ? 'Premium' : '프리미엄'}</span>
                  <span className="text-[13px] font-medium text-[var(--text-muted)]">
                    · {isYearly ? (isEn ? 'Yearly' : '연간') : (isEn ? 'Monthly' : '월간')}
                  </span>
                </h2>
                <p className="text-[13px] text-[var(--text-muted)] mt-0.5">
                  {isEn
                    ? 'All-in-one access including Midnight Lounge & Voice Letters'
                    : '자정 라운지 독점권·보이스 레터까지 모두 포함한 올인원'}
                </p>
              </div>
              <span className="px-3 py-1 rounded-full text-[11.5px] font-bold bg-[var(--world-destiny)] text-[#0a0a0d] shrink-0 whitespace-nowrap">
                {isEn ? 'Best Value' : '추천'}
              </span>
            </div>

            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-[36px] font-extrabold tracking-[-0.03em] tabular-nums">
                  {isYearly ? '₩287,000' : '₩29,900'}
                </span>
                <span className="text-[14px] text-[var(--text-muted)]">
                  {isYearly ? (isEn ? '/ yr' : '/ 년') : (isEn ? '/ mo' : '/ 월')}
                </span>
              </div>
              <p className="mt-1 text-[13px] text-[var(--world-destiny)] font-medium">
                {isYearly
                  ? isEn
                    ? '₩23,917/mo equivalent · Save ₩71,800 per year'
                    : '월 환산 ₩23,917 · 연간 ₩71,800 절약'
                  : isEn
                    ? 'Lounge access · 8 HD Voice Letters every month'
                    : '라운지 입장 · 매달 보이스 레터 8회 포함'}
              </p>
            </div>

            <ul className="space-y-2.5 pt-3 border-t border-[var(--border-subtle)] text-[13.5px] text-[var(--text-secondary)]">
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-[var(--world-destiny)] shrink-0 mt-0.5" />
                <span>
                  {isEn ? 'Everything included in the Lite plan' : '라이트 플랜의 모든 혜택 포함'}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-[var(--world-destiny)] shrink-0 mt-0.5" />
                <span>
                  {isEn
                    ? 'Midnight Lounge (FRIENDS) entry & exclusive pass privileges'
                    : '자정의 라운지(FRIENDS) 입장 & 독점권 사용'}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-[var(--world-destiny)] shrink-0 mt-0.5" />
                <span>
                  {isEn
                    ? '8 HD Voice Letters monthly & Premium-only lookbooks'
                    : '매달 고음질 보이스 레터 8회 & 프리미엄 전용 화보'}
                </span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() =>
              toast.success(
                isEn
                  ? `Premium (${isYearly ? 'Yearly' : 'Monthly'}) plan selected. No charge before launch.`
                  : `프리미엄 (${isYearly ? '연간' : '월간'}) 플랜이 선택되었습니다. (정식 오픈 전 자동 결제되지 않습니다)`
              )
            }
            className="shimmer-btn btn-ivory w-full min-h-[48px] px-4 rounded-full text-[14px] font-semibold cursor-pointer"
          >
            {isEn ? 'Start Premium →' : '프리미엄 시작하기 →'}
          </button>
        </div>
      </div>

      {/* Mobile App Waitlist Section */}
      <section className="surface-card rounded-[24px] p-6 md:p-8 flex flex-col xl:flex-row xl:items-center justify-between gap-6 min-w-0">
        <div className="space-y-1.5 max-w-[500px] min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold tracking-[0.16em] uppercase text-[var(--world-label)] whitespace-nowrap">
            <Smartphone className="w-4 h-4 shrink-0" /> MOBILE APP · PRE-ORDER
          </div>
          <h2 className="text-[20px] font-extrabold">
            {isEn
              ? 'Alerts and Voice Letters arrive first on mobile.'
              : '알림과 보이스 레터는 앱에서 먼저 도착합니다.'}
          </h2>
          <p className="text-[13.5px] text-[var(--text-secondary)]">
            {isEn ? (
              <>
                Sign up for App Store & Google Play launch alerts to receive{' '}
                <strong>1 free Voice Letter pass</strong> first.
              </>
            ) : (
              <>
                App Store · Google Play 출시 알림을 신청하시면 <strong>무료 보이스 레터 1회권</strong>을 가장 먼저 보내드립니다.
              </>
            )}
          </p>
        </div>

        <form onSubmit={handleWaitlist} className="flex flex-col sm:flex-row gap-2.5 w-full xl:w-auto shrink-0 min-w-0">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={isEn ? 'Enter email (e.g. user@example.com)' : '이메일 입력 (예: user@example.com)'}
            className="min-h-[44px] w-full sm:w-[260px] min-w-0 px-4 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13.5px] focus:outline-none"
          />
          <button
            type="submit"
            className="btn-ivory min-h-[44px] px-5 rounded-full text-[13.5px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            {waitlistStores.length > 0
              ? isEn
                ? '✓ Waitlist Joined'
                : '✓ 알림 신청 완료'
              : isEn
                ? 'Notify Me'
                : '출시 알림 받기'}
          </button>
        </form>
      </section>
    </div>
  );
}
