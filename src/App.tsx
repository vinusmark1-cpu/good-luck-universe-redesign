import { Component, lazy, ReactNode, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AppShell } from './components/shell/AppShell';
import { useUniverseStore } from './store/useUniverseStore';
import { recordTelemetry } from './lib/telemetry';

// Eager Home for fastest LCP, lazy-load secondary categories for optimal bundle splitting
import HomePage from './pages/HomePage';

const WorldsPage = lazy(() => import('./pages/WorldsPage'));
const CastListPage = lazy(() => import('./pages/CastListPage'));
const CastProfilePage = lazy(() => import('./pages/CastProfilePage'));
const ChatInboxPage = lazy(() => import('./pages/ChatInboxPage'));
const TalkRoomPage = lazy(() => import('./pages/TalkRoomPage'));
const StoriesPage = lazy(() => import('./pages/StoriesPage'));
const SceneReaderPage = lazy(() => import('./pages/SceneReaderPage'));
const EventsPage = lazy(() => import('./pages/EventsPage'));
const ContentsPage = lazy(() => import('./pages/ContentsPage'));
const MembershipPage = lazy(() => import('./pages/MembershipPage'));
const OpsCommandPage = lazy(() => import('./pages/OpsCommandPage'));

const FortuneHubPage = lazy(() =>
  import('./pages/FortunePages').then((m) => ({ default: m.FortuneHubPage }))
);
const Report2027Page = lazy(() =>
  import('./pages/FortunePages').then((m) => ({ default: m.Report2027Page }))
);
const DailyFortunePage = lazy(() =>
  import('./pages/FortunePages').then((m) => ({ default: m.DailyFortunePage }))
);
const FortuneArchivePage = lazy(() =>
  import('./pages/FortunePages').then((m) => ({ default: m.FortuneArchivePage }))
);

const MyPage = lazy(() =>
  import('./pages/MyHubPages').then((m) => ({ default: m.MyPage }))
);
const SavedCastsPage = lazy(() =>
  import('./pages/MyHubPages').then((m) => ({ default: m.SavedCastsPage }))
);
const BondsPage = lazy(() =>
  import('./pages/MyHubPages').then((m) => ({ default: m.BondsPage }))
);
const PrivacyPage = lazy(() =>
  import('./pages/MyHubPages').then((m) => ({ default: m.PrivacyPage }))
);

/**
 * SEC-05: Top-Level GlobalErrorBoundary wrapping AppShell + Routes
 * Offers 1-click corrupted localStorage recovery so the app can never stay white-screened.
 */
class GlobalErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    recordTelemetry('error', 'GlobalErrorBoundary', error.message || 'Unhandled render error');
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#08080b] text-[#f5f3ee] flex items-center justify-center p-6">
          <div className="rounded-[24px] border border-white/15 bg-[#121218] p-8 text-center space-y-4 max-w-[460px] w-full">
            <h2 className="text-[19px] font-bold">화면을 불러오는 중 일시적인 오류가 발생했어요.</h2>
            <p className="text-[13.5px] text-white/65 leading-relaxed">
              새로고침하거나, 기기 저장 상태가 손상된 경우 초기화 후 바로 복구할 수 있습니다.
            </p>
            <div className="flex flex-wrap justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-5 py-2.5 rounded-full bg-[#f5f2eb] text-[#0a0a0d] text-[13.5px] font-semibold cursor-pointer"
              >
                새로고침
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    window.localStorage.removeItem('good-luck-universe-v2');
                  } catch {
                    // ignore
                  }
                  window.location.href = '/';
                }}
                className="px-4 py-2.5 rounded-full border border-white/20 text-white/85 text-[13px] font-medium cursor-pointer"
              >
                로컬 상태 초기화 후 복구
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

interface RouteErrorBoundaryProps {
  /** Current pathname — when it changes after a crash, the boundary resets automatically. */
  resetKey: string;
  children: ReactNode;
}

class RouteErrorBoundary extends Component<RouteErrorBoundaryProps, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: Error) {
    recordTelemetry('error', 'RouteErrorBoundary', error.message || 'Route render error');
  }
  componentDidUpdate(prevProps: RouteErrorBoundaryProps) {
    // v2.3: navigating away from a crashed route must recover without a full reload.
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="surface-card rounded-[24px] p-10 text-center space-y-4 max-w-[480px] mx-auto my-12">
          <h2 className="text-[18px] font-bold">화면을 불러오는 중 일시적인 오류가 발생했어요.</h2>
          <p className="text-[13.5px] text-[var(--text-muted)]">새로고침하면 최신 화면으로 바로 복구됩니다.</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-ivory px-5 py-2.5 rounded-full text-[13.5px] font-semibold cursor-pointer"
          >
            새로고침
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

/** Binds RouteErrorBoundary to the router location (must render inside <BrowserRouter>). */
function LocationAwareRouteBoundary({ children }: { children: ReactNode }) {
  const location = useLocation();
  return <RouteErrorBoundary resetKey={location.pathname}>{children}</RouteErrorBoundary>;
}

function PageFallback() {
  return (
    <div className="py-16 flex items-center justify-center">
      <div className="w-7 h-7 rounded-full border-2 border-[var(--border-strong)] border-t-[var(--world-destiny)] animate-spin" />
    </div>
  );
}

export default function App() {
  const theme = useUniverseStore((s) => s.theme);

  return (
    <GlobalErrorBoundary>
      <BrowserRouter>
        <AppShell>
          <LocationAwareRouteBoundary>
            <Suspense fallback={<PageFallback />}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/worlds" element={<WorldsPage />} />
                <Route path="/worlds/:slug" element={<WorldsPage />} />
                <Route path="/cast" element={<CastListPage />} />
                <Route path="/cast/:id" element={<CastProfilePage />} />
                <Route path="/chat" element={<ChatInboxPage />} />
                <Route path="/talk/:id" element={<TalkRoomPage />} />
                <Route path="/stories" element={<StoriesPage />} />
                <Route path="/stories/:id" element={<SceneReaderPage />} />
                <Route path="/fortune" element={<FortuneHubPage />} />
                <Route path="/fortune/report-2027" element={<Report2027Page />} />
                <Route path="/fortune/daily" element={<DailyFortunePage />} />
                <Route path="/fortune/archive" element={<FortuneArchivePage />} />
                <Route path="/events" element={<EventsPage />} />
                <Route path="/contents" element={<ContentsPage />} />
                <Route path="/contents/:slug" element={<ContentsPage />} />
                <Route path="/membership" element={<MembershipPage />} />
                <Route path="/me" element={<MyPage />} />
                <Route path="/saved" element={<SavedCastsPage />} />
                <Route path="/bonds" element={<BondsPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/ops" element={<OpsCommandPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </LocationAwareRouteBoundary>
        </AppShell>
        <Toaster
          position="bottom-right"
          theme={theme}
          toastOptions={{
            style: {
              background: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-strong)',
            },
          }}
        />
      </BrowserRouter>
    </GlobalErrorBoundary>
  );
}
