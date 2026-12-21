import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Gift, Heart, MessageCircle, ShieldCheck, Sparkles, Trash2, User } from 'lucide-react';
import { toast } from 'sonner';
import { CASTS, getBondStage, STORIES } from '../data/universe';
import { useUniverseStore } from '../store/useUniverseStore';
import { useT } from '../i18n/translations';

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
  const { isEn, t } = useT();
  const [draftName, setDraftName] = useState(nickname);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    document.title = t('마이 페이지 | GOOD LUCK UNIVERSE', 'My Page | GOOD LUCK UNIVERSE');
  }, [isEn]);

  const totalEndings = STORIES.reduce((s, x) => s + x.endings.length, 0);
  const unlockedCount = Object.values(unlockedEndings).reduce((s, arr) => s + arr.length, 0);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    setNickname(draftName);
    const saved = draftName.trim() || '여행자';
    toast.success(
      t(`닉네임이 ‘${saved}’(으)로 저장되었습니다.`, `Nickname saved as ‘${saved}’.`)
    );
  };

  return (
    <div className="max-w-[780px] mx-auto space-y-8">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[var(--text-muted)]">— MY UNIVERSE</p>
        <h1 className="mt-1.5 text-[28px] md:text-[34px] font-extrabold tracking-[-0.03em]">{t('마이 페이지', 'My Page')}</h1>
      </div>

      {/* Profile & Nickname Card */}
      <form onSubmit={handleSaveName} className="surface-card rounded-[24px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <span className="w-14 h-14 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] flex items-center justify-center text-[var(--world-destiny)] shrink-0">
            <User className="w-6 h-6" />
          </span>
          <div className="min-w-0">
            <div className="text-[12px] text-[var(--text-muted)]">
              {t('대화 및 비밀 편지에 표시되는 이름', 'Display name for chats and secret letters')}
            </div>
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              maxLength={16}
              className="mt-1 px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[15px] font-bold w-[180px]"
            />
          </div>
        </div>
        <button type="submit" className="btn-ivory shrink-0 whitespace-nowrap px-5 min-h-[42px] rounded-full text-[13.5px] font-semibold cursor-pointer">
          {t('닉네임 저장', 'Save Nickname')}
        </button>
      </form>

      {/* Activity Summary Rows */}
      <div className="surface-card rounded-[24px] divide-y divide-[var(--border-subtle)] overflow-hidden">
        <Link to="/chat" className="p-4 sm:px-6 flex items-center justify-between gap-3 hover:bg-[var(--bg-surface)]/70">
          <span className="flex items-center gap-3 font-semibold min-w-0">
            <MessageCircle className="w-4 h-4 shrink-0 text-[var(--world-destiny)]" />
            <span className="truncate">{t('내 대화 기록', 'Chat History')}</span>
          </span>
          <span className="text-[13.5px] text-[var(--text-muted)] tabular-nums shrink-0 whitespace-nowrap">
            {t(`${Object.keys(threads).length}개 대화방 →`, `${Object.keys(threads).length} rooms →`)}
          </span>
        </Link>
        <Link to="/stories" className="p-4 sm:px-6 flex items-center justify-between gap-3 hover:bg-[var(--bg-surface)]/70">
          <span className="flex items-center gap-3 font-semibold min-w-0">
            <BookOpen className="w-4 h-4 shrink-0 text-[var(--world-label)]" />
            <span className="truncate">{t('수집한 스토리 결말', 'Story Endings Collected')}</span>
          </span>
          <span className="text-[13.5px] text-[var(--text-muted)] tabular-nums shrink-0 whitespace-nowrap">
            {unlockedCount} / {totalEndings} →
          </span>
        </Link>
        <Link to="/fortune/archive" className="p-4 sm:px-6 flex items-center justify-between gap-3 hover:bg-[var(--bg-surface)]/70">
          <span className="flex items-center gap-3 font-semibold min-w-0">
            <Sparkles className="w-4 h-4 shrink-0 text-[var(--world-destiny)]" />
            <span className="truncate">{t('내 운세 리포트 보관함', 'Fortune Report Archive')}</span>
          </span>
          <span className="text-[13.5px] text-[var(--text-muted)] tabular-nums shrink-0 whitespace-nowrap">
            {t(`${reportArchive.length}건 →`, `${reportArchive.length} saved →`)}
          </span>
        </Link>
        <Link to="/saved" className="p-4 sm:px-6 flex items-center justify-between gap-3 hover:bg-[var(--bg-surface)]/70">
          <span className="flex items-center gap-3 font-semibold min-w-0">
            <Heart className="w-4 h-4 shrink-0 text-[var(--world-label)]" />
            <span className="truncate">{t('찜한 캐스트', 'Saved Casts')}</span>
          </span>
          <span className="text-[13.5px] text-[var(--text-muted)] tabular-nums shrink-0 whitespace-nowrap">
            {t(`${savedCastIds.length}명 →`, `${savedCastIds.length} cast →`)}
          </span>
        </Link>
        <Link to="/events" className="p-4 sm:px-6 flex items-center justify-between gap-3 hover:bg-[var(--bg-surface)]/70">
          <span className="flex items-center gap-3 font-semibold min-w-0">
            <Gift className="w-4 h-4 shrink-0 text-[var(--world-friends)]" />
            <span className="truncate">{t('보유 쿠폰 & 비밀 편지', 'Coupons & Secret Letters')}</span>
          </span>
          <span className="text-[13.5px] text-[var(--text-muted)] tabular-nums shrink-0 whitespace-nowrap">
            {t(
              `쿠폰 ${claimedCoupons.length} · 편지 ${claimedLetters.length}/5 →`,
              `Coupons ${claimedCoupons.length} · Letters ${claimedLetters.length}/5 →`
            )}
          </span>
        </Link>
        {import.meta.env.VITE_APP_MODE !== 'consumer' && (
          <Link to="/ops" className="p-4 sm:px-6 flex items-center justify-between gap-3 hover:bg-[var(--bg-surface)]/70">
            <span className="flex items-center gap-3 font-semibold min-w-0">
              <ShieldCheck className="w-4 h-4 shrink-0 text-[#34d399]" />
              <span className="truncate">{t('24×7 무인 운영 관제탑 (Ops)', '24×7 Autonomous Ops Console')}</span>
            </span>
            <span className="text-[13.5px] text-[#34d399] font-medium shrink-0 whitespace-nowrap">
              {t('9-에이전트 현황 →', '9-Agent Status →')}
            </span>
          </Link>
        )}
      </div>

      {/* Destructive Local Wipe (SEC-11: 2-Step Confirmation) */}
      <div className="surface-card rounded-[24px] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-[14px] font-bold">{t('기기 저장 기록 초기화', 'Reset Local Device Data')}</div>
          <p className="text-[12.5px] text-[var(--text-muted)]">
            {t(
              '이 브라우저의 localStorage에 저장된 대화·관계·운세 기록을 완전히 삭제합니다.',
              'Permanently deletes chats, bonds, and fortune records stored in this browser’s localStorage.'
            )}
          </p>
        </div>
        {confirmReset ? (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="btn-ghost shrink-0 whitespace-nowrap px-3.5 py-2 rounded-full text-[12.5px] font-medium cursor-pointer"
            >
              {t('취소', 'Cancel')}
            </button>
            <button
              type="button"
              onClick={() => {
                resetAllData();
                setDraftName('여행자');
                setConfirmReset(false);
                toast(
                  t(
                    '이 기기에 저장된 모든 기록을 완전히 삭제했습니다.',
                    'All records stored on this device have been permanently cleared.'
                  )
                );
              }}
              className="shrink-0 whitespace-nowrap px-4 py-2 rounded-full bg-red-500 text-white hover:bg-red-600 text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" /> {t('정말 모두 삭제', 'Confirm Wipe')}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="shrink-0 whitespace-nowrap px-4 py-2 rounded-full border border-red-500/40 text-red-400 hover:bg-red-500/10 text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-4 h-4 shrink-0" /> {t('기록 모두 지우기', 'Clear All Data')}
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
  const { isEn, t } = useT();
  const savedCasts = CASTS.filter((c) => savedCastIds.includes(c.id));

  useEffect(() => {
    document.title = t('찜한 캐스트 | GOOD LUCK UNIVERSE', 'Saved Casts | GOOD LUCK UNIVERSE');
  }, [isEn]);

  return (
    <div className="space-y-7">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[var(--world-label)]">— SAVED</p>
        <h1 className="mt-1.5 text-[28px] md:text-[34px] font-extrabold tracking-[-0.03em]">
          {t(`찜한 캐스트 (${savedCasts.length})`, `Saved Casts (${savedCasts.length})`)}
        </h1>
      </div>

      {savedCasts.length === 0 ? (
        <div className="surface-card rounded-[24px] p-12 text-center space-y-3">
          <p className="text-[15px] font-semibold">{t('아직 찜한 캐스트가 없어요.', 'No saved cast members yet.')}</p>
          <p className="text-[13px] text-[var(--text-muted)]">
            {t(
              '캐릭터 카드 우측 상단의 하트를 눌러 마음에 드는 캐스트를 모아 보세요.',
              'Tap the heart icon on any cast card to keep your favorites close.'
            )}
          </p>
          <Link to="/cast" className="btn-ivory inline-flex px-5 py-2.5 rounded-full text-[13px] font-semibold mt-2">
            {t('캐릭터 탐색하러 가기 →', 'Explore Cast →')}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {savedCasts.map((c) => (
            <div key={c.id} className="surface-card rounded-[22px] overflow-hidden min-w-0">
              <Link to={`/cast/${c.id}`} className="block relative aspect-[3/4]">
                <img src={c.image} alt={isEn ? c.name : c.koName} className="w-full h-full object-cover object-top" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                <div className="absolute bottom-3.5 left-3.5 right-3.5 text-white">
                  <div className="text-[10.5px]" style={{ color: c.accent }}>{c.group}</div>
                  <div className="text-[20px] font-extrabold">{c.name} · {c.koName}</div>
                </div>
              </Link>
              <div className="p-3.5 flex gap-2">
                <Link to={`/talk/${c.id}`} className="btn-ivory flex-1 min-w-0 min-h-[38px] px-2 rounded-full text-[12.5px] font-semibold flex items-center justify-center whitespace-nowrap">
                  {t('대화하기', 'Chat')}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    toggleSaveCast(c.id);
                    toast(t(`${c.koName} 찜을 해제했습니다.`, `Removed ${c.name} from saved.`));
                  }}
                  className="btn-ghost shrink-0 whitespace-nowrap px-3 min-h-[38px] rounded-full text-[12px] cursor-pointer"
                >
                  {t('해제', 'Remove')}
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
  const { isEn, t, bondLabel } = useT();

  useEffect(() => {
    document.title = t('나의 관계 · 친밀도 | GOOD LUCK UNIVERSE', 'My Bonds & Affinity | GOOD LUCK UNIVERSE');
  }, [isEn]);

  return (
    <div className="space-y-7">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[var(--text-muted)]">— BONDS</p>
        <h1 className="mt-1.5 text-[28px] md:text-[34px] font-extrabold tracking-[-0.03em]">{t('나의 관계', 'My Bonds')}</h1>
        <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
          {t(
            '대화와 스토리를 나눌수록 캐스트와의 관계 단계가 깊어집니다.',
            'Your bond deepens with every conversation and interactive story you share.'
          )}
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {CASTS.map((c) => {
          const score = bonds[c.id] ?? 0;
          const bond = getBondStage(score);
          return (
            <Link key={c.id} to={`/talk/${c.id}`} className="surface-card rounded-[22px] p-5 flex items-center gap-4 hover:border-[var(--border-strong)] min-w-0">
              <img src={c.image} alt={isEn ? c.name : c.koName} className="w-16 h-16 rounded-2xl object-cover object-top shrink-0" />
              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-[15.5px] truncate">{c.name} · {c.koName}</div>
                  <span className="text-[12px] font-semibold shrink-0 whitespace-nowrap" style={{ color: c.accent }}>
                    {bondLabel(bond.label)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[var(--bg-surface)] overflow-hidden">
                  <div className="h-full rounded-full transition-all" style={{ width: `${bond.progress}%`, backgroundColor: c.accent }} />
                </div>
                <div className="flex items-center justify-between text-[11.5px] text-[var(--text-muted)]">
                  <span>{c.group}</span>
                  <span className="tabular-nums whitespace-nowrap">
                    {t(`대화 ${score} / ${bond.nextTarget}`, `Chats ${score} / ${bond.nextTarget}`)}
                  </span>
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
  const { isEn, t } = useT();

  useEffect(() => {
    document.title = t(
      '이용 안내 · 개인정보 처리방침 | GOOD LUCK UNIVERSE',
      'Terms & Privacy Policy | GOOD LUCK UNIVERSE'
    );
  }, [isEn]);

  return (
    <div className="max-w-[780px] mx-auto space-y-8">
      <div>
        <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold tracking-[0.2em] uppercase text-[var(--world-destiny)]">
          <ShieldCheck className="w-4 h-4" /> POLICY & GUIDE
        </div>
        <h1 className="mt-1.5 text-[28px] md:text-[34px] font-extrabold tracking-[-0.03em]">
          {t('이용 안내 · 약관 · 개인정보 처리방침', 'Terms of Service & Privacy Policy')}
        </h1>
      </div>

      <section className="surface-card rounded-[24px] p-6 space-y-3">
        <h2 className="text-[17px] font-bold">
          {t('1. 체험 데이터 및 개인정보 보관 원칙', '1. Local Prototype Data & Privacy')}
        </h2>
        <p className="text-[14px] leading-[1.75] text-[var(--text-secondary)]">
          {isEn ? (
            <>
              All chat logs (up to 240 messages per room), fortune reports (up to 36 entries), saved casts, and nicknames in this interactive prototype are stored solely in your browser’s <code>localStorage</code>. No third-party advertising cookies are used, and you may erase all data immediately from{' '}
              <Link to="/me" className="underline text-[var(--text-primary)]">My Page</Link>.
            </>
          ) : (
            <>
              현재 멀티페이지 프로토타입의 모든 대화 기록(방당 최대 240건), 운세 보관함(최대 36건), 찜한 캐스트, 닉네임은 사용자의 브라우저 <code>localStorage</code>에만 저장됩니다. 외부 광고 쿠키를 사용하지 않으며,{' '}
              <Link to="/me" className="underline text-[var(--text-primary)]">마이 페이지</Link>에서 언제든 즉시 삭제할 수 있습니다.
            </>
          )}
        </p>
      </section>

      <section className="surface-card rounded-[24px] p-6 space-y-3">
        <h2 className="text-[17px] font-bold">
          {t('2. 유료 리포트 및 멤버십 환불 정책', '2. Paid Reports & Membership Refund Policy')}
        </h2>
        <p className="text-[14px] leading-[1.75] text-[var(--text-secondary)]">
          {t(
            '정식 서비스 결제 시, 구매 후 7일 이내에 디지털 콘텐츠(2027 종합운세 리포트 열람, 보이스 레터 사용 등)를 이용하지 않은 경우 전액 환불이 가능합니다. 정기 구독 멤버십은 언제든 해지할 수 있으며 남은 기간은 정상 이용됩니다.',
            'Once commercial billing is active, full refunds are available within 7 days of purchase if digital content (2027 Annual Fortune report, voice letters, etc.) has not been accessed. Subscriptions may be canceled anytime while retaining access through the billing cycle.'
          )}
        </p>
      </section>

      <section className="surface-card rounded-[24px] p-6 space-y-3">
        <h2 className="text-[17px] font-bold">
          {t('3. 가상 인물 고지 및 폰트 라이선스', '3. Fictional Character Notice & Font Licenses')}
        </h2>
        <p className="text-[14px] leading-[1.75] text-[var(--text-secondary)]">
          {t(
            'GOOD LUCK UNIVERSE에 등장하는 모든 캐스트와 세계관은 가상의 창작물이며 실존 인물·단체와 관련이 없습니다. 본 사이트는 오픈소스 폰트 Pretendard (SIL OFL) 및 Noto Serif KR (SIL OFL)을 사용하며 Vercel 정적 호스팅을 통해 제공됩니다.',
            'All cast members and worlds appearing in GOOD LUCK UNIVERSE are works of fiction unrelated to any real individuals or organizations. This site uses open-source fonts Pretendard (SIL OFL) and Noto Serif KR (SIL OFL) and is served via Vercel.'
          )}
        </p>
      </section>
    </div>
  );
}
