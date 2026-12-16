import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { useLenis } from './hooks/useLenis';
import { ViewfinderCursor } from './components/ui/ViewfinderCursor';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { HomePage } from './pages/HomePage';
import { SouthframePage } from './pages/SouthframePage';
import { MininduPhotoPage } from './pages/MininduPhotoPage';
import { DesignDetailPage } from './pages/DesignDetailPage';
import { DesignWorksPage } from './pages/DesignWorksPage';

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
  useLenis(false);

  return (
    <div className="film-grain min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <ScrollReset />
      <ViewfinderCursor />
      <Navbar />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/design" element={<DesignWorksPage />} />
        <Route path="/design/:slug" element={<DesignDetailPage />} />
        <Route path="/photography/southframe" element={<SouthframePage />} />
        <Route path="/photography/minindu" element={<MininduPhotoPage />} />
        <Route path="*" element={<HomePage />} />
      </Routes>
      <Footer />
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AppShell />
    </BrowserRouter>
  );
}

export default App;
