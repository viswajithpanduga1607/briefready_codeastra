import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import AboutSection from './components/AboutSection';
import AccessPortalModal from './components/AccessPortalModal';
import ApiKeyModal from './components/ApiKeyModal';
import Capabilities from './components/Capabilities';
import Footer from './components/Footer';
import Hero from './components/Hero';
import HistoryDrawer from './components/HistoryDrawer';
import HowItWorks from './components/HowItWorks';
import Navbar from './components/Navbar';
import PageTransition from './components/PageTransition';
import Workspace from './components/Workspace';

const SESSION_STORAGE_KEY = 'briefready_session';

/**
 * Normalizes pathname to either '/' (Homepage) or '/workspace' (Dedicated Workbench).
 */
function normalizeRoute(pathname) {
  return pathname === '/workspace' ? '/workspace' : '/';
}

/**
 * Restores persisted `{ token, user }` auth session from localStorage (never stores API keys).
 */
function loadStoredSession() {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.token && parsed?.user) {
      return {
        mode: parsed.user.isDemoTester ? 'tester' : 'user',
        token: parsed.token,
        user: parsed.user,
      };
    }
  } catch {
    // Ignore malformed localStorage state
  }
  return null;
}

/**
 * Root BriefReady application shell coordinating:
 *  - Distinct `/` Homepage and `/workspace` Workbench routes
 *  - Kinetic 3-strip editorial page transition (`PageTransition`)
 *  - MongoDB Atlas JWT auth (`AccessPortalModal`: Tester, Sign In, Sign Up, Guest)
 *  - Per-user MongoDB saved brief history (`HistoryDrawer`)
 *  - In-memory BYOK Gemini API key (`ApiKeyModal`)
 */
export default function App() {
  // Active route synced with History API
  const [route, setRoute] = useState(() => normalizeRoute(window.location.pathname));

  // Kinetic curtain transition state
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [transitionKey, setTransitionKey] = useState(0);
  const transitionTimersRef = useRef([]);

  // Restored JWT auth session from localStorage (`null` before choosing a mode)
  const [session, setSession] = useState(() => loadStoredSession());
  const [savedBriefsCount, setSavedBriefsCount] = useState(0);
  const [loadedBriefEntry, setLoadedBriefEntry] = useState(null);
  const [workspaceLoadKey, setWorkspaceLoadKey] = useState(0);

  // Shared modals & drawers
  const [isPortalOpen, setIsPortalOpen] = useState(() => {
    const initialRoute = normalizeRoute(window.location.pathname);
    return initialRoute === '/workspace' && !loadStoredSession();
  });
  const [portalInitialTab, setPortalInitialTab] = useState('signin');
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);

  // Temporary in-memory BYOK Gemini API key (never written to localStorage or cookies)
  const [apiKey, setApiKey] = useState('');

  // Keep route synced with browser Back/Forward navigation
  useEffect(() => {
    const handlePopState = () => {
      setRoute(normalizeRoute(window.location.pathname));
      setIsHistoryOpen(false);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Clear pending curtain timers on unmount
  useEffect(() => {
    return () => {
      transitionTimersRef.current.forEach((t) => clearTimeout(t));
    };
  }, []);

  /**
   * Refreshes saved brief count from MongoDB (`GET /api/history`) for authenticated sessions.
   */
  const syncSavedBriefsCount = useCallback(async (tokenOverride) => {
    const token = tokenOverride ?? session?.token;
    if (!token) {
      setSavedBriefsCount(0);
      return;
    }
    try {
      const response = await fetch('/api/history', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json().catch(() => null);
      if (response.ok && Array.isArray(data?.briefs)) {
        setSavedBriefsCount(data.briefs.length);
      }
    } catch {
      // Ignore transient count fetch errors
    }
  }, [session?.token]);

  useEffect(() => {
    const token = session?.token;
    if (!token) return;
    let cancelled = false;
    fetch('/api/history', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!cancelled && ok && Array.isArray(data?.briefs)) {
          setSavedBriefsCount(data.briefs.length);
        }
      })
      .catch(() => {
        // Ignore transient count fetch errors
      });
    return () => {
      cancelled = true;
    };
  }, [session?.token]);

  /**
   * Navigates between '/' and '/workspace' behind the GPU-accelerated 0.42s 3-strip curtain wipe.
   * Pass `{ force: true }` to replay the kinetic transition on account switches or logo clicks.
   */
  const navigateWithTransition = useCallback(
    (targetRoute, { force = false } = {}) => {
      const normalized = normalizeRoute(targetRoute);
      if (normalized === route && !force) return;

      transitionTimersRef.current.forEach((t) => clearTimeout(t));
      transitionTimersRef.current = [];

      setTransitionKey((k) => k + 1);
      setIsTransitioning(true);

      const swapTimer = setTimeout(() => {
        if (window.location.pathname !== normalized) {
          window.history.pushState({}, '', normalized);
        }
        setRoute(normalized);
        setIsHistoryOpen(false);
        window.scrollTo({
          top: 0,
          behavior: normalized === '/' ? 'smooth' : 'instant',
        });
      }, 190);

      const endTimer = setTimeout(() => {
        setIsTransitioning(false);
      }, 490);

      transitionTimersRef.current.push(swapTimer, endTimer);
    },
    [route]
  );

  /**
   * Opens `/workspace` directly if user already has a session, or opens the Access Portal.
   */
  const handleWorkspaceEntryRequest = (preferredTab = 'signin') => {
    if (session) {
      navigateWithTransition('/workspace');
      return;
    }
    setPortalInitialTab(preferredTab);
    setIsPortalOpen(true);
  };

  /**
   * Handles successful Tester / Login / Signup responses from `POST /api/auth`.
   */
  const handleAuthSuccess = async ({ token, user }) => {
    const nextSession = {
      mode: user.isDemoTester ? 'tester' : 'user',
      token,
      user,
    };
    setSession(nextSession);
    setLoadedBriefEntry(null);
    setWorkspaceLoadKey((k) => k + 1);
    setIsPortalOpen(false);

    // Fetch saved briefs immediately so Demo Tester / returning users see their latest count & brief
    try {
      const res = await fetch('/api/history', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => null);
      if (res.ok && Array.isArray(data?.briefs)) {
        setSavedBriefsCount(data.briefs.length);
        if (data.briefs.length > 0 && user.isDemoTester) {
          setLoadedBriefEntry(data.briefs[0]);
          setWorkspaceLoadKey((k) => k + 1);
        }
      }
    } catch {
      // Ignore background history preload failure
    }

    navigateWithTransition('/workspace', { force: true });
  };

  /**
   * Enters stateless Guest Mode and clears any stored JWT session.
   */
  const handleContinueGuest = () => {
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setSession({
      mode: 'guest',
      token: '',
      user: null,
    });
    setSavedBriefsCount(0);
    setLoadedBriefEntry(null);
    setWorkspaceLoadKey((k) => k + 1);
    setIsPortalOpen(false);
    navigateWithTransition('/workspace', { force: true });
  };

  /**
   * 1-click Demo Tester switch triggered from inside Guest Mode HistoryDrawer.
   */
  const handleSwitchToTesterFromDrawer = async () => {
    try {
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'tester' }),
      });
      const data = await response.json().catch(() => null);
      if (response.ok && data?.token && data?.user) {
        try {
          localStorage.setItem(
            SESSION_STORAGE_KEY,
            JSON.stringify({ token: data.token, user: data.user })
          );
        } catch {
          // Ignore storage errors
        }
        await handleAuthSuccess({ token: data.token, user: data.user });
        return;
      }
    } catch {
      // Fallback to opening Access Portal if request fails
    }
    setIsPortalOpen(true);
  };

  /**
   * Loads a MongoDB Brief document from HistoryDrawer into the active Workspace.
   */
  const handleLoadBriefFromHistory = (entry) => {
    setLoadedBriefEntry(structuredClone(entry));
    setWorkspaceLoadKey((k) => k + 1);
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F1EDE3] text-[#142139]">
      {/* Kinetic 3-Strip Editorial Page Curtain */}
      <PageTransition isTransitioning={isTransitioning} transitionKey={transitionKey} />

      <AnimatePresence mode="wait">
        {route === '/' ? (
          <motion.div
            key="route-home"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
          >
            <Navbar
              apiKey={apiKey}
              onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
              onOpenWorkspace={() => handleWorkspaceEntryRequest('signin')}
              onLogoClick={() => navigateWithTransition('/', { force: true })}
            />
            <main>
              <Hero
                onEnterWorkspace={() => handleWorkspaceEntryRequest('signin')}
                onDemoTesterAccess={() => handleWorkspaceEntryRequest('signin')}
              />
              <HowItWorks />
              <Capabilities />
              <AboutSection />
            </main>
            <Footer />
          </motion.div>
        ) : (
          <motion.div
            key="route-workspace"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
          >
            <Workspace
              key={workspaceLoadKey}
              apiKey={apiKey}
              session={session}
              savedBriefsCount={savedBriefsCount}
              initialBriefEntry={loadedBriefEntry}
              onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
              onOpenHistory={() => setIsHistoryOpen(true)}
              onSwitchAccount={() => setIsPortalOpen(true)}
              onBackToHome={() => navigateWithTransition('/', { force: true })}
              onHistoryChanged={() => syncSavedBriefsCount()}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 4-Mode Access Portal Modal */}
      <AccessPortalModal
        isOpen={isPortalOpen}
        initialTab={portalInitialTab}
        onAuthSuccess={handleAuthSuccess}
        onContinueGuest={handleContinueGuest}
        onClose={() => setIsPortalOpen(false)}
      />

      {/* Saved History Slide-Over Drawer */}
      <HistoryDrawer
        isOpen={isHistoryOpen}
        session={session}
        onLoadBrief={handleLoadBriefFromHistory}
        onBriefsLoaded={setSavedBriefsCount}
        onSwitchToTester={handleSwitchToTesterFromDrawer}
        onClose={() => setIsHistoryOpen(false)}
      />

      {/* In-Memory BYOK Gemini API Key Modal */}
      <ApiKeyModal
        isOpen={isApiKeyModalOpen}
        apiKey={apiKey}
        onSaveApiKey={setApiKey}
        onClose={() => setIsApiKeyModalOpen(false)}
      />
    </div>
  );
}
