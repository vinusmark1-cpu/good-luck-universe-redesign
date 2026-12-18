import React, { useEffect, useState } from 'react';
import { Check, Crown, Smartphone } from 'lucide-react';
import { toast } from 'sonner';
import { useUniverseStore } from '../store/useUniverseStore';

export default function MembershipPage() {
  const [cycle, setCycle] = useState<'monthly' | 'yearly'>('yearly');
  const [email, setEmail] = useState('');
  const { claimedCoupons, waitlistStores, registerWaitlist } = useUniverseStore();
  const hasCoupon = claimedCoupons.includes('GL-VIP-FREE');

  useEffect(() => {
    document.title = '멤버십 · 구독 안내 | GOOD LUCK UNIVERSE';
  }, []);

  const isYearly = cycle === 'yearly';

  const handleWaitlist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    registerWaitlist('Mobile App');
    setEmail('');
    toast.success('모바일 앱 출시 사전 알림이 등록되었습니다!', {
      description: '출시 즉시 무료 보이스 레터 1회권을 보내드릴게요.',
    });
  };

  return (
    <div className="space-y-10">
      {/* Header + Sliding Toggle */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-[540px] space-y-2">
          <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[var(--world-destiny)]">— MEMBERSHIP</p>
          <h1 className="text-[28px] md:text-[36px] font-extrabold leading-[1.22] tracking-[-0.03em]">
            멤버십 하나로 세 개의 세계를 같은 방식으로 사용합니다.
          </h1>
          <p className="text-[14.5px] text-[var(--text-secondary)] leading-[1.7]">
            DESTINY · LABEL · FRIENDS 어떤 세계관의 캐릭터와도 같은 조건으로 무제한 대화하고, 보이스 레터와 전용 화보를 이어서 볼 수 있습니다.
          </p>
        </div>

        <div
          data-cycle={cycle}
          className="toggle-pill-track w-[268px] h-12 rounded-full p-1 grid grid-cols-2 items-center text-[13px] font-semibold select-none shrink-0"
        >
          <div className="toggle-pill-thumb" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setCycle('monthly')}
            className="relative z-10 h-full rounded-full cursor-pointer transition-colors"
            style={{ color: !isYearly ? 'var(--cta-text)' : 'var(--text-secondary)' }}
          >
            월간 결제
          </button>
          <button
            type="button"
            onClick={() => setCycle('yearly')}
            className="relative z-10 h-full rounded-full cursor-pointer transition-colors"
            style={{ color: isYearly ? 'var(--cta-text)' : 'var(--text-secondary)' }}
          >
            연간 · 2개월 무료
          </button>
        </div>
      </div>

      {/* First Payment 50% Promo Strip */}
      <div className="rounded-2xl border border-[var(--world-friends)]/40 bg-[var(--world-friends-soft)] px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 text-[13.5px]">
        <span>
          <strong className="text-[var(--world-friends)]">오픈 기념 첫 결제 50% 할인</strong> — 월간 라이트 첫 달 <strong>₩4,950</strong>
          {hasCoupon && ' · 보유 중인 독점권 1개월 무료 쿠폰(GL-VIP-FREE) 자동 적용 가능'}
        </span>
      </div>

      {/* 2 Clear Comparison Plans */}
      <div className="grid md:grid-cols-2 gap-5">
        {/* LITE */}
        <div className="surface-card rounded-[24px] p-6 md:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[20px] font-bold">라이트 <span className="text-[13px] font-medium text-[var(--text-muted)]">· {isYearly ? '연간' : '월간'}</span></h2>
                <p className="text-[13px] text-[var(--text-muted)] mt-0.5">매일 가볍게 무제한 대화와 화보를 즐기는 플랜</p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[11.5px] font-semibold border border-[var(--border-strong)]">인기</span>
            </div>

            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-[36px] font-extrabold tracking-[-0.03em] tabular-nums">
                  {isYearly ? '₩95,000' : '₩9,900'}
                </span>
                <span className="text-[14px] text-[var(--text-muted)]">{isYearly ? '/ 년' : '/ 월'}</span>
              </div>
              <p className="mt-1 text-[13px] text-[var(--world-destiny)] font-medium">
                {isYearly ? '월 환산 ₩7,917 · 두 달치 금액 그대로 할인' : '첫 결제 50% 이벤트 적용 시 ₩4,950'}
              </p>
            </div>

            <ul className="space-y-2.5 pt-3 border-t border-[var(--border-subtle)] text-[13.5px] text-[var(--text-secondary)]">
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[var(--world-destiny)] shrink-0" /> 3개 세계관 · 77인 전 캐스트 대화 무제한</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[var(--world-destiny)] shrink-0" /> 멤버십 화보 전체 열람 & 3D 포토카드 저장</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[var(--world-destiny)] shrink-0" /> 스토리 결말 무제한 수집 & 채팅 이어하기</li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => toast.success(`라이트 (${isYearly ? '연간' : '월간'}) 플랜이 선택되었습니다. (정식 오픈 전 자동 결제되지 않습니다)`)}
            className="btn-ghost w-full min-h-[48px] rounded-full text-[14px] font-semibold cursor-pointer"
          >
            라이트 플랜 선택하기
          </button>
        </div>

        {/* PREMIUM (BorderBeam Highlighted) */}
        <div className="border-beam-card surface-card rounded-[24px] p-6 md:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[20px] font-bold flex items-center gap-1.5">
                  <Crown className="w-5 h-5 text-[var(--world-destiny)]" /> 프리미엄
                  <span className="text-[13px] font-medium text-[var(--text-muted)]">· {isYearly ? '연간' : '월간'}</span>
                </h2>
                <p className="text-[13px] text-[var(--text-muted)] mt-0.5">자정 라운지 독점권·보이스 레터까지 모두 포함한 올인원</p>
              </div>
              <span className="px-3 py-1 rounded-full text-[11.5px] font-bold bg-[var(--world-destiny)] text-[#0a0a0d]">추천</span>
            </div>

            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-[36px] font-extrabold tracking-[-0.03em] tabular-nums">
                  {isYearly ? '₩287,000' : '₩29,900'}
                </span>
                <span className="text-[14px] text-[var(--text-muted)]">{isYearly ? '/ 년' : '/ 월'}</span>
              </div>
              <p className="mt-1 text-[13px] text-[var(--world-destiny)] font-medium">
                {isYearly ? '월 환산 ₩23,917 · 연간 ₩71,800 절약' : '라운지 입장 · 매달 보이스 레터 8회 포함'}
              </p>
            </div>

            <ul className="space-y-2.5 pt-3 border-t border-[var(--border-subtle)] text-[13.5px] text-[var(--text-secondary)]">
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[var(--world-destiny)] shrink-0" /> 라이트 플랜의 모든 혜택 포함</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[var(--world-destiny)] shrink-0" /> 자정의 라운지(FRIENDS) 입장 & 독점권 사용</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[var(--world-destiny)] shrink-0" /> 매달 고음질 보이스 레터 8회 & 프리미엄 전용 화보</li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => toast.success(`프리미엄 (${isYearly ? '연간' : '월간'}) 플랜이 선택되었습니다. (정식 오픈 전 자동 결제되지 않습니다)`)}
            className="shimmer-btn btn-ivory w-full min-h-[48px] rounded-full text-[14px] font-semibold cursor-pointer"
          >
            프리미엄 시작하기 →
          </button>
        </div>
      </div>

      {/* Mobile App Waitlist Section */}
      <section className="surface-card rounded-[24px] p-6 md:p-8 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
        <div className="space-y-1.5 max-w-[500px] min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold tracking-[0.16em] uppercase text-[var(--world-label)] whitespace-nowrap">
            <Smartphone className="w-4 h-4 shrink-0" /> MOBILE APP · PRE-ORDER
          </div>
          <h2 className="text-[20px] font-extrabold">알림과 보이스 레터는 앱에서 먼저 도착합니다.</h2>
          <p className="text-[13.5px] text-[var(--text-secondary)]">
            App Store · Google Play 출시 알림을 신청하시면 <strong>무료 보이스 레터 1회권</strong>을 가장 먼저 보내드립니다.
          </p>
        </div>

        <form onSubmit={handleWaitlist} className="flex flex-col sm:flex-row gap-2.5 w-full xl:w-auto shrink-0">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="이메일 입력 (예: user@example.com)"
            className="min-h-[44px] sm:w-[260px] px-4 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13.5px] focus:outline-none"
          />
          <button type="submit" className="btn-ivory min-h-[44px] px-5 rounded-full text-[13.5px] font-semibold whitespace-nowrap cursor-pointer">
            {waitlistStores.length > 0 ? '✓ 알림 신청 완료' : '출시 알림 받기'}
          </button>
        </form>
      </section>
    </div>
  );
}
