import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { ARTICLES, CASTS } from '../data/universe';
import { useUniverseStore } from '../store/useUniverseStore';
import { TiltCard } from '../components/media/TiltCard';

export default function ContentsPage() {
  const { slug } = useParams();
  const [catFilter, setCatFilter] = useState<'ALL' | 'COMEBACK' | 'PHOTOCARD' | 'GUIDE' | 'NEWS'>('ALL');
  const collectedPhotocards = useUniverseStore((s) => s.collectedPhotocards);

  const article = slug ? ARTICLES.find((a) => a.slug === slug) ?? ARTICLES[0] : null;

  useEffect(() => {
    document.title = article
      ? `${article.title} | GOOD LUCK UNIVERSE`
      : '읽을거리 · 3D 포토카드 | GOOD LUCK UNIVERSE';
  }, [article]);

  // Individual Article Detail View (/contents/:slug)
  if (article) {
    return (
      <article className="max-w-[780px] mx-auto space-y-7">
        <Link to="/contents" className="inline-flex items-center gap-1.5 text-[13px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
          <ArrowLeft className="w-4 h-4" /> 읽을거리 목록으로
        </Link>

        <header className="space-y-3">
          <div className="flex items-center gap-2 text-[12px]">
            <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] font-semibold text-[var(--world-destiny)]">
              {article.category}
            </span>
            <span className="text-[var(--text-muted)]">{article.date} · 조회 {article.views} · {article.readTime}</span>
          </div>
          <h1 className="text-[28px] md:text-[36px] font-extrabold leading-[1.26] tracking-[-0.03em]">{article.title}</h1>
          <p className="text-[15.5px] text-[var(--text-secondary)] leading-[1.68]">{article.subtitle}</p>
        </header>

        <div className="rounded-[24px] overflow-hidden border border-[var(--border-subtle)] aspect-[16/9] bg-[#0e0d12]">
          <img src={article.image} alt={article.title} className="w-full h-full object-cover" />
        </div>

        <div className="space-y-4 text-[15.5px] leading-[1.85] text-[var(--text-secondary)]">
          {article.body.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>

        {/* If photocard article, embed live 3D gallery */}
        {article.category === 'PHOTOCARD' && (
          <div className="pt-4 space-y-4">
            <h2 className="text-[18px] font-bold">3D 홀로그램 포토카드 체험</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {CASTS.map((c) => {
                const collected = collectedPhotocards.includes(c.id);
                return (
                  <TiltCard key={c.id} spotColor={`${c.accent}44`} className="rounded-2xl overflow-hidden border border-[var(--border-strong)] aspect-[3/4] relative bg-[#0e0d12]">
                    <img src={c.image} alt={c.koName} className="w-full h-full object-cover object-top" />
                    {collected && (
                      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/70 border border-[var(--world-destiny)]/60 text-[10px] font-bold text-[var(--world-destiny)]">
                        ✦ 소장 중
                      </span>
                    )}
                    <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/90 to-transparent">
                      <div className="text-[10px] tracking-[0.16em] uppercase" style={{ color: c.accent }}>{c.group}</div>
                      <div className="text-[14px] font-bold text-white">{c.name}</div>
                    </div>
                  </TiltCard>
                );
              })}
            </div>
          </div>
        )}
      </article>
    );
  }

  // Contents Hub (/contents)
  const featured = ARTICLES[0];
  const rest = ARTICLES.filter((a) => catFilter === 'ALL' || a.category === catFilter);

  return (
    <div className="space-y-10">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[var(--text-muted)]">— CONTENT & PHOTOCARD</p>
        <h1 className="mt-1.5 text-[28px] md:text-[34px] font-extrabold tracking-[-0.03em]">읽을거리 · 포토카드</h1>
        <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
          세계관 인터뷰, 작업기, 3D 홀로그램 포토카드 컬렉션과 새 소식을 한눈에 둘러보세요.
        </p>
      </div>

      {/* Featured Story */}
      <Link
        to={`/contents/${featured.slug}`}
        className="group relative rounded-[26px] overflow-hidden border border-[var(--border-subtle)] bg-[#0f0e12] min-h-[340px] flex flex-col justify-end"
      >
        <img src={featured.image} alt={featured.title} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/70 to-black/15" />
        <div className="relative z-10 p-6 md:p-9 max-w-[640px] space-y-2.5">
          <span className="inline-block px-3 py-1 rounded-full text-[11px] font-semibold tracking-[0.16em] uppercase bg-white/15 text-white border border-white/20">
            {featured.category}
          </span>
          <h2 className="text-[24px] md:text-[32px] font-extrabold text-[#f6f4ef] leading-[1.26]">{featured.title}</h2>
          <p className="text-[14px] text-[#ded9d0]">{featured.subtitle}</p>
          <div className="pt-1 text-[12.5px] text-white/75">리포트 · 조회 {featured.views} · {featured.date} →</div>
        </div>
      </Link>

      {/* Interactive 3D Holographic Photocard Strip */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[20px] font-extrabold flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[var(--world-label)]" /> 3D 홀로그램 포토카드 컬렉션
          </h2>
          <span className="text-[12px] text-[var(--text-muted)]">
            수집 {collectedPhotocards.length} / {CASTS.length} · 마우스를 움직여 기울여 보세요
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          {CASTS.map((c) => {
            const collected = collectedPhotocards.includes(c.id);
            return (
              <TiltCard
                key={c.id}
                spotColor={`${c.accent}44`}
                className="rounded-2xl overflow-hidden border border-[var(--border-strong)] bg-[#0d0d12] aspect-[3/4] relative"
              >
                <Link to={`/cast/${c.id}`} className="block w-full h-full">
                  <img src={c.image} alt={`${c.koName} 3D 포토카드`} loading="lazy" className="w-full h-full object-cover object-top" />
                  {collected && (
                    <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/70 border border-[var(--world-destiny)]/60 text-[10px] font-bold text-[var(--world-destiny)]">
                      ✦ 소장 중
                    </span>
                  )}
                  <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/90 via-black/40 to-transparent">
                    <div className="text-[10px] tracking-[0.16em] uppercase font-semibold" style={{ color: c.accent }}>{c.group}</div>
                    <div className="text-[14px] font-bold text-white">{c.name}</div>
                  </div>
                </Link>
              </TiltCard>
            );
          })}
        </div>
      </section>

      {/* Filterable Editorial & News List */}
      <section className="space-y-4">
        <div className="flex gap-2 overflow-x-auto no-scrollbar py-1 pr-4">
          {(['ALL', 'COMEBACK', 'PHOTOCARD', 'GUIDE', 'NEWS'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFilter(cat)}
              className={`shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold border cursor-pointer ${
                catFilter === cat
                  ? 'bg-[var(--cta-bg)] text-[var(--cta-text)] border-transparent'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
              }`}
            >
              {cat === 'ALL' ? '전체' : cat}
            </button>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {rest.map((a) => (
            <Link
              key={a.slug}
              to={`/contents/${a.slug}`}
              className="surface-card rounded-2xl p-4 flex items-center gap-4 hover:border-[var(--border-strong)] min-w-0"
            >
              <img src={a.image} alt={a.title} loading="lazy" className="w-20 h-20 rounded-xl object-cover shrink-0" />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-[11px] font-semibold tracking-[0.14em] text-[var(--world-destiny)]">
                  {a.category} · {a.date}
                </div>
                <h3 className="text-[15px] font-bold leading-snug line-clamp-2">{a.title}</h3>
                <div className="text-[12px] text-[var(--text-muted)]">조회 {a.views} · {a.readTime}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
