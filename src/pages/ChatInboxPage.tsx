import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { CASTS, getCastById, WORLDS, WorldId } from '../data/universe';
import { useUniverseStore } from '../store/useUniverseStore';
import { parseSafeRoleIndex } from '../lib/security';

export default function ChatInboxPage() {
  const [worldFilter, setWorldFilter] = useState<WorldId | 'all'>('all');
  const { threads, deleteThread } = useUniverseStore();

  useEffect(() => {
    document.title = '대화하기 · 내 대화 기록 | GOOD LUCK UNIVERSE';
  }, []);

  const activeThreads = Object.entries(threads)
    .map(([key, msgs]) => {
      const [castId, roleStr] = key.split(':');
      const cast = getCastById(castId);
      const roleIdx = parseSafeRoleIndex(roleStr, cast.roles.length);
      const role = cast.roles[roleIdx] ?? cast.roles[0];
      const lastMsg = msgs[msgs.length - 1];
      return { key, cast, roleIdx, role, lastMsg, count: msgs.length };
    })
    .reverse();

  const visibleCasts = CASTS.filter((c) => worldFilter === 'all' || c.worldId === worldFilter);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[var(--text-muted)]">— CHAT HUB</p>
        <h1 className="mt-1.5 text-[28px] md:text-[34px] font-extrabold tracking-[-0.03em]">대화하기</h1>
        <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
          최근 나누던 대화를 이어가거나, 원하는 캐스트와 새로운 1:1 롤플레이를 시작해 보세요.
        </p>
      </div>

      {/* Recent Active Conversations */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[17px] font-bold">최근 대화 ({activeThreads.length})</h2>
        </div>

        {activeThreads.length === 0 ? (
          <div className="surface-card rounded-[22px] p-8 text-center space-y-2.5">
            <p className="text-[14.5px] font-semibold">아직 시작한 대화가 없어요.</p>
            <p className="text-[13px] text-[var(--text-muted)]">
              아래에서 마음에 드는 캐스트를 선택하면 바로 2분할 스플릿 채팅방이 열립니다.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {activeThreads.map(({ key, cast, roleIdx, role, lastMsg, count }) => (
              <div
                key={key}
                className="surface-card rounded-2xl p-4 flex items-center justify-between gap-3 hover:border-[var(--border-strong)]"
              >
                <Link to={`/talk/${cast.id}?r=${roleIdx}`} className="flex items-center gap-3.5 min-w-0 flex-1">
                  <img src={cast.image} alt={cast.koName} className="w-12 h-12 rounded-full object-cover object-top shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[15px] font-bold">{cast.name} · {cast.koName}</span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)]" style={{ color: cast.accent }}>
                        {role.label}
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)]">{lastMsg?.time} · 메시지 {count}건</span>
                    </div>
                    <p className="mt-1 text-[13px] text-[var(--text-secondary)] truncate">{lastMsg?.text}</p>
                  </div>
                </Link>
                <button
                  type="button"
                  aria-label={`${cast.koName} 대화 삭제`}
                  onClick={() => {
                    deleteThread(key);
                    toast(`${cast.koName} (${role.label}) 대화 기록을 삭제했습니다.`);
                  }}
                  className="w-10 h-10 rounded-full hover:bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-red-400 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* New Chat Directory */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[17px] font-bold">새 대화 시작하기</h2>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-1 pr-4 sm:pr-0">
            <button
              type="button"
              onClick={() => setWorldFilter('all')}
              className={`shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold border cursor-pointer ${
                worldFilter === 'all'
                  ? 'bg-[var(--cta-bg)] text-[var(--cta-text)] border-transparent'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
              }`}
            >
              전체
            </button>
            {WORLDS.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => setWorldFilter(w.id)}
                className={`shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold border cursor-pointer ${
                  worldFilter === w.id
                    ? 'text-[#0a0a0d] border-transparent'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                }`}
                style={worldFilter === w.id ? { backgroundColor: w.accent } : undefined}
              >
                {w.code}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          {visibleCasts.map((c) => (
            <div
              key={c.id}
              className="surface-card rounded-2xl p-4 flex items-center justify-between gap-4 hover:border-[var(--border-strong)]"
            >
              <Link to={`/cast/${c.id}`} className="flex items-center gap-3.5 min-w-0 flex-1">
                <img src={c.image} alt={c.koName} className="w-12 h-12 rounded-full object-cover object-top shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[15px] font-bold">{c.name} · {c.koName}</span>
                    <span className="text-[11px] font-semibold" style={{ color: c.accent }}>{c.group}</span>
                  </div>
                  <p className="text-[13px] text-[var(--text-muted)] truncate mt-0.5">{c.headline}</p>
                </div>
              </Link>
              <Link
                to={`/talk/${c.id}`}
                className="btn-ivory shrink-0 whitespace-nowrap min-h-[40px] px-4 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" /> 대화
              </Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
