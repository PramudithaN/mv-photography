import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { useLenis } from './hooks/useLenis';
import { PortfolioProvider } from './context/PortfolioContext';
import { ThemeProvider } from './context/ThemeContext';
import { DesignVersionProvider, useDesignVersion } from './context/DesignVersionContext';
import { ApertureLoader } from './components/ui/ApertureLoader';
import { BackToTopButton } from './components/ui/BackToTopButton';
import { DesignVersionSwitcher } from './components/ui/DesignVersionSwitcher';
import { ViewfinderCursor } from './components/ui/ViewfinderCursor';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { LegacyNavbar } from './legacy/layout/LegacyNavbar';
import { LegacyFooter } from './legacy/layout/LegacyFooter';
import { LegacyBackToTopButton } from './legacy/ui/LegacyBackToTopButton';
import { LegacyDesignWorksPage } from './legacy/pages/LegacyDesignWorksPage';
import { LegacyDesignDetailPage } from './legacy/pages/LegacyDesignDetailPage';
import { HomePage } from './pages/HomePage';
import { SouthframePage } from './pages/SouthframePage';
import { MininduPhotoPage } from './pages/MininduPhotoPage';
import { DesignDetailPage } from './pages/DesignDetailPage';
import { DesignWorksPage } from './pages/DesignWorksPage';
import { AdminPage } from './pages/AdminPage';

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
  const { designVersion } = useDesignVersion();
  const isAdmin = pathname.startsWith('/admin');
  const isPrevious = !isAdmin && designVersion === 'previous';
  useLenis(false);

  return (
    <div className="film-grain min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {!isAdmin && <ApertureLoader />}
      <ScrollReset />
      <ViewfinderCursor />
      {!isAdmin && (isPrevious ? <LegacyNavbar /> : <Navbar />)}
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route
          path="/design"
          element={isPrevious ? <LegacyDesignWorksPage /> : <DesignWorksPage />}
        />
        <Route
          path="/design/:slug"
          element={isPrevious ? <LegacyDesignDetailPage /> : <DesignDetailPage />}
        />
        <Route path="/photography/southframe" element={<SouthframePage />} />
        <Route path="/photography/minindu" element={<MininduPhotoPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<HomePage />} />
      </Routes>
      {!isAdmin && (isPrevious ? <LegacyFooter /> : <Footer />)}
      {!isAdmin && (isPrevious ? <LegacyBackToTopButton /> : <BackToTopButton />)}
      {!isAdmin && <DesignVersionSwitcher />}
    </div>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <DesignVersionProvider>
        <PortfolioProvider>
          <BrowserRouter basename={import.meta.env.BASE_URL}>
            <AppShell />
          </BrowserRouter>
        </PortfolioProvider>
      </DesignVersionProvider>
    </ThemeProvider>
  );
}

export default App;
