import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Gift, Heart, MessageCircle, ShieldCheck, Sparkles, Trash2, User } from 'lucide-react';
import { toast } from 'sonner';
import { CASTS, getBondStage, STORIES } from '../data/universe';
import { useUniverseStore } from '../store/useUniverseStore';

/* =====================================================================
   1. MY HUB PAGE (/me)
   ===================================================================== */
export function MyPage() {
  const {
    nickname,
    setNickname,
    threads,
    unlockedEndings,
    reportArchive,
    savedCastIds,
    claimedCoupons,
    claimedLetters,
    resetAllData,
  } = useUniverseStore();
  const [draftName, setDraftName] = useState(nickname);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    document.title = '마이 페이지 | GOOD LUCK UNIVERSE';
  }, []);

  const totalEndings = STORIES.reduce((s, x) => s + x.endings.length, 0);
  const unlockedCount = Object.values(unlockedEndings).reduce((s, arr) => s + arr.length, 0);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    setNickname(draftName);
    toast.success(`닉네임이 ‘${draftName.trim() || '여행자'}’(으)로 저장되었습니다.`);
  };

  return (
    <div className="max-w-[780px] mx-auto space-y-8">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[var(--text-muted)]">— MY UNIVERSE</p>
        <h1 className="mt-1.5 text-[28px] md:text-[34px] font-extrabold tracking-[-0.03em]">마이 페이지</h1>
      </div>

      {/* Profile & Nickname Card */}
      <form onSubmit={handleSaveName} className="surface-card rounded-[24px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="w-14 h-14 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] flex items-center justify-center text-[var(--world-destiny)]">
            <User className="w-6 h-6" />
          </span>
          <div>
            <div className="text-[12px] text-[var(--text-muted)]">대화 및 비밀 편지에 표시되는 이름</div>
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              maxLength={16}
              className="mt-1 px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[15px] font-bold w-[180px]"
            />
          </div>
        </div>
        <button type="submit" className="btn-ivory px-5 min-h-[42px] rounded-full text-[13.5px] font-semibold cursor-pointer">
          닉네임 저장
        </button>
      </form>

      {/* Activity Summary Rows */}
      <div className="surface-card rounded-[24px] divide-y divide-[var(--border-subtle)] overflow-hidden">
        <Link to="/chat" className="p-4 sm:px-6 flex items-center justify-between hover:bg-[var(--bg-surface)]/70">
          <span className="flex items-center gap-3 font-semibold"><MessageCircle className="w-4 h-4 text-[var(--world-destiny)]" /> 내 대화 기록</span>
          <span className="text-[13.5px] text-[var(--text-muted)] tabular-nums">{Object.keys(threads).length}개 대화방 →</span>
        </Link>
        <Link to="/stories" className="p-4 sm:px-6 flex items-center justify-between hover:bg-[var(--bg-surface)]/70">
          <span className="flex items-center gap-3 font-semibold"><BookOpen className="w-4 h-4 text-[var(--world-label)]" /> 수집한 스토리 결말</span>
          <span className="text-[13.5px] text-[var(--text-muted)] tabular-nums">{unlockedCount} / {totalEndings} →</span>
        </Link>
        <Link to="/fortune/archive" className="p-4 sm:px-6 flex items-center justify-between hover:bg-[var(--bg-surface)]/70">
          <span className="flex items-center gap-3 font-semibold"><Sparkles className="w-4 h-4 text-[var(--world-destiny)]" /> 내 운세 리포트 보관함</span>
          <span className="text-[13.5px] text-[var(--text-muted)] tabular-nums">{reportArchive.length}건 →</span>
        </Link>
        <Link to="/saved" className="p-4 sm:px-6 flex items-center justify-between hover:bg-[var(--bg-surface)]/70">
          <span className="flex items-center gap-3 font-semibold"><Heart className="w-4 h-4 text-[var(--world-label)]" /> 찜한 캐스트</span>
          <span className="text-[13.5px] text-[var(--text-muted)] tabular-nums">{savedCastIds.length}명 →</span>
        </Link>
        <Link to="/events" className="p-4 sm:px-6 flex items-center justify-between hover:bg-[var(--bg-surface)]/70">
          <span className="flex items-center gap-3 font-semibold"><Gift className="w-4 h-4 text-[var(--world-friends)]" /> 보유 쿠폰 & 비밀 편지</span>
          <span className="text-[13.5px] text-[var(--text-muted)] tabular-nums">쿠폰 {claimedCoupons.length} · 편지 {claimedLetters.length}/5 →</span>
        </Link>
        <Link to="/ops" className="p-4 sm:px-6 flex items-center justify-between hover:bg-[var(--bg-surface)]/70">
          <span className="flex items-center gap-3 font-semibold"><ShieldCheck className="w-4 h-4 text-[#34d399]" /> 24×7 무인 운영 관제탑 (Ops)</span>
          <span className="text-[13.5px] text-[#34d399] font-medium">9-에이전트 현황 →</span>
        </Link>
      </div>

      {/* Destructive Local Wipe (SEC-11: 2-Step Confirmation) */}
      <div className="surface-card rounded-[24px] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[14px] font-bold">기기 저장 기록 초기화</div>
          <p className="text-[12.5px] text-[var(--text-muted)]">이 브라우저의 localStorage에 저장된 대화·관계·운세 기록을 완전히 삭제합니다.</p>
        </div>
        {confirmReset ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="btn-ghost px-3.5 py-2 rounded-full text-[12.5px] font-medium cursor-pointer"
            >
              취소
            </button>
            <button
              type="button"
              onClick={() => {
                resetAllData();
                setDraftName('여행자');
                setConfirmReset(false);
                toast('이 기기에 저장된 모든 기록을 완전히 삭제했습니다.');
              }}
              className="px-4 py-2 rounded-full bg-red-500 text-white hover:bg-red-600 text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> 정말 모두 삭제
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="px-4 py-2 rounded-full border border-red-500/40 text-red-400 hover:bg-red-500/10 text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" /> 기록 모두 지우기
          </button>
        )}
      </div>
    </div>
  );
}

/* =====================================================================
   2. SAVED CASTS PAGE (/saved)
   ===================================================================== */
export function SavedCastsPage() {
  const { savedCastIds, toggleSaveCast } = useUniverseStore();
  const savedCasts = CASTS.filter((c) => savedCastIds.includes(c.id));

  useEffect(() => {
    document.title = '찜한 캐스트 | GOOD LUCK UNIVERSE';
  }, []);

  return (
    <div className="space-y-7">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[var(--world-label)]">— SAVED</p>
        <h1 className="mt-1.5 text-[28px] md:text-[34px] font-extrabold tracking-[-0.03em]">찜한 캐스트 ({savedCasts.length})</h1>
      </div>

      {savedCasts.length === 0 ? (
        <div className="surface-card rounded-[24px] p-12 text-center space-y-3">
          <p className="text-[15px] font-semibold">아직 찜한 캐스트가 없어요.</p>
          <p className="text-[13px] text-[var(--text-muted)]">캐릭터 카드 우측 상단의 하트를 눌러 마음에 드는 캐스트를 모아 보세요.</p>
          <Link to="/cast" className="btn-ivory inline-flex px-5 py-2.5 rounded-full text-[13px] font-semibold mt-2">
            캐릭터 탐색하러 가기 →
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {savedCasts.map((c) => (
            <div key={c.id} className="surface-card rounded-[22px] overflow-hidden">
              <Link to={`/cast/${c.id}`} className="block relative aspect-[3/4]">
                <img src={c.image} alt={c.koName} className="w-full h-full object-cover object-top" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                <div className="absolute bottom-3.5 left-3.5 right-3.5 text-white">
                  <div className="text-[10.5px]" style={{ color: c.accent }}>{c.group}</div>
                  <div className="text-[20px] font-extrabold">{c.name} · {c.koName}</div>
                </div>
              </Link>
              <div className="p-3.5 flex gap-2">
                <Link to={`/talk/${c.id}`} className="btn-ivory flex-1 min-h-[38px] rounded-full text-[12.5px] font-semibold flex items-center justify-center">
                  대화하기
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    toggleSaveCast(c.id);
                    toast(`${c.koName} 찜을 해제했습니다.`);
                  }}
                  className="btn-ghost px-3 min-h-[38px] rounded-full text-[12px] cursor-pointer"
                >
                  해제
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* =====================================================================
   3. BONDS PAGE (/bonds)
   ===================================================================== */
export function BondsPage() {
  const bonds = useUniverseStore((s) => s.bonds);

  useEffect(() => {
    document.title = '나의 관계 · 친밀도 | GOOD LUCK UNIVERSE';
  }, []);

  return (
    <div className="space-y-7">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[var(--text-muted)]">— BONDS</p>
        <h1 className="mt-1.5 text-[28px] md:text-[34px] font-extrabold tracking-[-0.03em]">나의 관계</h1>
        <p className="mt-1 text-[14px] text-[var(--text-secondary)]">대화와 스토리를 나눌수록 캐스트와의 관계 단계가 깊어집니다.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {CASTS.map((c) => {
          const score = bonds[c.id] ?? 0;
          const bond = getBondStage(score);
          return (
            <Link key={c.id} to={`/talk/${c.id}`} className="surface-card rounded-[22px] p-5 flex items-center gap-4 hover:border-[var(--border-strong)]">
              <img src={c.image} alt={c.koName} className="w-16 h-16 rounded-2xl object-cover object-top shrink-0" />
              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-[15.5px] truncate">{c.name} · {c.koName}</div>
                  <span className="text-[12px] font-semibold shrink-0" style={{ color: c.accent }}>{bond.label}</span>
                </div>
                <div className="h-2 rounded-full bg-[var(--bg-surface)] overflow-hidden">
                  <div className="h-full rounded-full transition-all" style={{ width: `${bond.progress}%`, backgroundColor: c.accent }} />
                </div>
                <div className="flex items-center justify-between text-[11.5px] text-[var(--text-muted)]">
                  <span>{c.group}</span>
                  <span className="tabular-nums">대화 {score} / {bond.nextTarget}</span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

/* =====================================================================
   4. PRIVACY & LEGAL PAGE (/privacy)
   ===================================================================== */
export function PrivacyPage() {
  useEffect(() => {
    document.title = '이용 안내 · 개인정보 처리방침 | GOOD LUCK UNIVERSE';
  }, []);

  return (
    <div className="max-w-[780px] mx-auto space-y-8">
      <div>
        <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold tracking-[0.2em] uppercase text-[var(--world-destiny)]">
          <ShieldCheck className="w-4 h-4" /> POLICY & GUIDE
        </div>
        <h1 className="mt-1.5 text-[28px] md:text-[34px] font-extrabold tracking-[-0.03em]">이용 안내 · 약관 · 개인정보 처리방침</h1>
      </div>

      <section className="surface-card rounded-[24px] p-6 space-y-3">
        <h2 className="text-[17px] font-bold">1. 체험 데이터 및 개인정보 보관 원칙</h2>
        <p className="text-[14px] leading-[1.75] text-[var(--text-secondary)]">
          현재 멀티페이지 프로토타입의 모든 대화 기록(방당 최대 240건), 운세 보관함(최대 36건), 찜한 캐스트, 닉네임은 사용자의 브라우저 <code>localStorage</code>에만 저장됩니다. 외부 광고 쿠키를 사용하지 않으며, <Link to="/me" className="underline text-[var(--text-primary)]">마이 페이지</Link>에서 언제든 즉시 삭제할 수 있습니다.
        </p>
      </section>

      <section className="surface-card rounded-[24px] p-6 space-y-3">
        <h2 className="text-[17px] font-bold">2. 유료 리포트 및 멤버십 환불 정책</h2>
        <p className="text-[14px] leading-[1.75] text-[var(--text-secondary)]">
          정식 서비스 결제 시, 구매 후 7일 이내에 디지털 콘텐츠(2027 종합운세 리포트 열람, 보이스 레터 사용 등)를 이용하지 않은 경우 전액 환불이 가능합니다. 정기 구독 멤버십은 언제든 해지할 수 있으며 남은 기간은 정상 이용됩니다.
        </p>
      </section>

      <section className="surface-card rounded-[24px] p-6 space-y-3">
        <h2 className="text-[17px] font-bold">3. 가상 인물 고지 및 폰트 라이선스</h2>
        <p className="text-[14px] leading-[1.75] text-[var(--text-secondary)]">
          GOOD LUCK UNIVERSE에 등장하는 모든 캐스트와 세계관은 가상의 창작물이며 실존 인물·단체와 관련이 없습니다. 본 사이트는 오픈소스 폰트 Pretendard (SIL OFL) 및 Noto Serif KR (SIL OFL)을 사용하며 Vercel 정적 호스팅을 통해 제공됩니다.
        </p>
      </section>
    </div>
  );
}
