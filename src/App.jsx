import React, { useState, useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import Navbar from './components/navbar/Navbar';
import Hero from './components/hero/Hero';
import AppsHero from './components/hero/AppsHero';
import FilterBar from './components/filter-bar/FilterBar';
import CardGrid from './components/card-grid/CardGrid';
import Footer from './components/footer/Footer';
import { Agentation } from 'agentation';
import { Routes, Route, Outlet, useLocation } from 'react-router-dom';
import Fonts from './pages/Fonts';
import FontDetails from './pages/font-details/FontDetails';
import UITastesPage from './pages/ui-tastes/UITastesPage';
import SearchResults from './pages/search-results/SearchResults';
import Websites from './pages/Websites';
import WebsiteDetailPage from './pages/website-detail/WebsiteDetailPage';
import SubmitPage from './pages/submit/SubmitPage';
import Preloader from './components/preloader/Preloader';
import NotFound from './pages/404/NotFound';
import Changelog from './pages/changelog/Changelog';
import SkillsPage from './skills/pages/SkillsPage';
import SectionsPage from './pages/sections/SectionsPage';
import SectionDetailPage from './pages/sections/SectionDetailPage';
import AdminRoute from './components/auth/AdminRoute';
import AddWebsite from './pages/admin/AddWebsite';
import ErrorBoundary from './components/common/ErrorBoundary';
import { SoundProvider } from '@/lib/sounds';
import { uiSounds } from '@/lib/sounds/ui';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

function RouteReveal({ children }) {
  const location = useLocation();
  const containerRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.48, ease: 'power3.out', clearProps: 'transform,opacity' }
      );
    }, containerRef);
    return () => ctx.revert();
  }, [location.pathname]);

  return <div ref={containerRef}>{children}</div>;
}

function App() {
  const location = useLocation();
  const [showLoader, setShowLoader] = useState(true);
  const [savedItems, setSavedItems] = useState(() => {
    const saved = localStorage.getItem('dv-saved-items');
    return saved ? JSON.parse(saved) : {};
  });

  // Always start reloads and route switches at the hero instead of restoring stale footer scroll
  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [location.pathname]);

  useEffect(() => {
    if (showLoader) {
      document.body.dataset.preloaderDone = '0';
      document.body.style.overflow = 'hidden';
      document.body.style.height = '100vh';
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    } else {
      document.body.dataset.preloaderDone = '1';
      document.body.style.overflow = '';
      document.body.style.height = '';
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      window.dispatchEvent(new Event('ref-preloader-done'));
      gsap.registerPlugin(ScrollTrigger);
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
        ScrollTrigger.refresh();
      });
    }
  }, [showLoader]);

  useEffect(() => {
    localStorage.setItem('dv-saved-items', JSON.stringify(savedItems));
  }, [savedItems]);

  const toggleSave = (id) => {
    setSavedItems(prev => {
      const nextSaved = !prev[id];
      if (nextSaved) {
        uiSounds.heart();
      } else {
        uiSounds.pop();
      }
      return {
        ...prev,
        [id]: nextSaved
      };
    });
  };

  const savedCount = Object.values(savedItems).filter(Boolean).length;
  const [theme, setTheme] = useState('light');
  const [soundEnabled, setSoundEnabled] = useState(() => {
    const saved = localStorage.getItem('dv-sound-enabled');
    return saved === null ? true : saved === 'true';
  });

  useEffect(() => {
    localStorage.setItem('dv-sound-enabled', String(soundEnabled));
  }, [soundEnabled]);

  const toggleSound = () => {
    setSoundEnabled(prev => {
      const next = !prev;
      if (next) {
        setTimeout(() => uiSounds.toggleOn(), 0);
      }
      return next;
    });
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    if (nextTheme === 'dark') {
      uiSounds.toggleOn();
    } else {
      uiSounds.toggleOff();
    }

    // View Transitions API: browser snapshots OLD state,
    // we switch theme synchronously, browser animates NEW state revealing over old snapshot.
    // The old snapshot stays visible throughout → zero blank screen.
    if (!document.startViewTransition) {
      // Fallback for unsupported browsers (Safari etc.)
      setTheme(nextTheme);
      return;
    }

    document.startViewTransition(() => {
      flushSync(() => {
        setTheme(nextTheme);
      });
    });
  };

  return (
    <SoundProvider enabled={soundEnabled} volume={0.62}>
      <div className="app-container">
        {showLoader && <Preloader onComplete={() => setShowLoader(false)} />}
        
        <Routes>
          {/* Core Layout containing global Navbar and Footer */}
          <Route element={
            <>
              <Navbar
                savedCount={savedCount}
                theme={theme}
                toggleTheme={toggleTheme}
                soundEnabled={soundEnabled}
                toggleSound={toggleSound}
              />
              <ErrorBoundary>
                <RouteReveal>
                  <Outlet />
                </RouteReveal>
              </ErrorBoundary>
              <Footer />
            </>
          }>
          <Route path="/" element={
            <>
              <Hero />
              <FilterBar />
              <CardGrid savedItems={savedItems} toggleSave={toggleSave} />
            </>
          } />
          <Route path="/apps" element={
            <>
              <AppsHero />
              <FilterBar />
              <CardGrid savedItems={savedItems} toggleSave={toggleSave} />
            </>
          } />
          <Route path="/fonts" element={<Fonts />} />
          <Route path="/fonts/:fontId" element={<FontDetails />} />
          <Route path="/websites" element={<Websites />} />
          <Route path="/websites/:slug" element={<WebsiteDetailPage savedItems={savedItems} toggleSave={toggleSave} />} />
          <Route path="/submit" element={<SubmitPage />} />
          <Route path="/ui-tastes" element={<UITastesPage savedItems={savedItems} toggleSave={toggleSave} />} />
          <Route path="/search-results" element={<SearchResults savedItems={savedItems} toggleSave={toggleSave} />} />
          <Route path="/changelog" element={<Changelog />} />
          <Route path="/skills" element={<SkillsPage />} />
          <Route path="/sections" element={<SectionsPage />} />
          <Route path="/sections/:id" element={<SectionDetailPage />} />
          
          {/* Admin Routes */}
          <Route path="/admin/websites/new" element={
            <AdminRoute>
              <AddWebsite />
            </AdminRoute>
          } />
          <Route path="/admin/websites/edit/:id" element={
            <AdminRoute>
              <AddWebsite />
            </AdminRoute>
          } />

          {/* Fallback route for 404 page now INSIDE the layout */}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
      
      <Agentation />
    </div>
    </SoundProvider>
  );
}

export default App;
