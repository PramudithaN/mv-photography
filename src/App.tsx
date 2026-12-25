import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { useLenis } from './hooks/useLenis';
import { PortfolioProvider } from './context/PortfolioContext';
import { ThemeProvider } from './context/ThemeContext';
import { ApertureLoader, ApertureOverlay, RouteTransitionLoader } from './components/ui/ApertureLoader';
import { BackToTopButton } from './components/ui/BackToTopButton';
import { SeasonalFrost } from './components/ui/SeasonalFrost';
import { NewYearCelebration } from './components/ui/NewYearCelebration';
import { ViewfinderCursor } from './components/ui/ViewfinderCursor';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { HomePage } from './pages/HomePage';

const SouthframePage = lazy(() =>
  import('./pages/SouthframePage').then((m) => ({ default: m.SouthframePage }))
);
const MininduPhotoPage = lazy(() =>
  import('./pages/MininduPhotoPage').then((m) => ({ default: m.MininduPhotoPage }))
);
const DesignDetailPage = lazy(() =>
  import('./pages/DesignDetailPage').then((m) => ({ default: m.DesignDetailPage }))
);
const DesignWorksPage = lazy(() =>
  import('./pages/DesignWorksPage').then((m) => ({ default: m.DesignWorksPage }))
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);

function ScrollReset() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [pathname, hash]);
  return null;
}

function AppShell() {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith('/admin');
  useLenis(false);

  return (
    <div className="film-grain min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {!isAdmin && <ApertureLoader />}
      {!isAdmin && <RouteTransitionLoader />}
      {!isAdmin && <SeasonalFrost />}
      {!isAdmin && <NewYearCelebration />}
      <ScrollReset />
      <ViewfinderCursor />
      {!isAdmin && <Navbar />}
      <Suspense fallback={<ApertureOverlay />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/design" element={<DesignWorksPage />} />
          <Route path="/design/:slug" element={<DesignDetailPage />} />
          <Route path="/photography/southframe" element={<SouthframePage />} />
          <Route path="/photography/minindu" element={<MininduPhotoPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </Suspense>
      {!isAdmin && <Footer />}
      {!isAdmin && <BackToTopButton />}
    </div>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <PortfolioProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <AppShell />
        </BrowserRouter>
      </PortfolioProvider>
    </ThemeProvider>
  );
}

export default App;
